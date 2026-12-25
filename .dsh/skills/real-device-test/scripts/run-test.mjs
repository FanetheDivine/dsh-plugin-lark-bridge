// 实机测试后端驱动：在隔离真实宿主中加载 dsh-plugin-lark-bridge 三行与 mock provider，逐条运行用例。
// 用法：在隔离 profile 目录运行 node run-test.mjs；RDT_KEEPALIVE=1 时结束后保留运行时。
// env：DSH_HOME、RDT_REPO、RDT_WORKSPACE、RDT_DSH_PKG 必填（由 setup-env.sh --export 导出）。
// 结果写入 results.json，全部通过时退出码为 0。
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { homedir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { NOTIFY_TOOL_NAME, plain } from './mock-provider.mjs';

const root = process.env.RDT_PROFILE_DIR ?? dirname(fileURLToPath(import.meta.url));
const REPO = process.env.RDT_REPO;
const WORKSPACE = process.env.RDT_WORKSPACE;
const DSH_HOME = process.env.DSH_HOME;
const dshPkg = process.env.RDT_DSH_PKG;
if (!REPO) throw new Error('RDT_REPO 必填：插件仓库绝对路径');
if (!WORKSPACE) throw new Error('RDT_WORKSPACE 必填：独立测试工作区路径（禁止指向插件仓库）');
if (!DSH_HOME) throw new Error('DSH_HOME 必填：隔离 DSH_HOME 路径（禁止使用用户 ~/.dsh）');
if (!dshPkg) throw new Error('RDT_DSH_PKG 必填：隔离宿主 package.json 路径');

/** 规范化路径用于重叠比较。 */
function normalizePath(target) {
  const normalized = resolve(target).replace(/\\+/g, '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

/** 转为 Linux 风格工作区路径。 */
function toLinuxWorkspace(target) {
  const forward = resolve(target).replace(/\\+/g, '/').replace(/\/+$/, '');
  const m = /^([A-Za-z]):(\/.*)?$/.exec(forward);
  return m ? `/${m[1].toLowerCase()}${m[2] ?? ''}` : forward;
}

/** 判断两个目录是否存在包含或相等关系。 */
function overlaps(a, b) {
  return a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`);
}

const userDsh = normalizePath(join(homedir(), '.dsh'));
const repoNorm = normalizePath(REPO);
const wsNorm = normalizePath(WORKSPACE);
const homeNorm = normalizePath(DSH_HOME);
if (overlaps(homeNorm, userDsh)) {
  throw new Error(`隔离校验失败：DSH_HOME (${DSH_HOME}) 不得与用户目录 (${userDsh}) 重叠`);
}
if (overlaps(wsNorm, repoNorm)) {
  throw new Error(`隔离校验失败：RDT_WORKSPACE (${WORKSPACE}) 严禁与插件仓库 (${REPO}) 重叠`);
}

const repoManifest = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8'));
const PLUGIN = repoManifest.name;
const lockedDshVersions = new Set();
for (const field of ['dependencies', 'devDependencies', 'optionalDependencies']) {
  for (const [dep, ver] of Object.entries(repoManifest[field] ?? {})) {
    if (dep.startsWith('@deepseek-ai/dsh-')) lockedDshVersions.add(String(ver));
  }
}
const expectedDshVersion = [...lockedDshVersions][0];
const actualDshVersion = JSON.parse(readFileSync(dshPkg, 'utf8')).version;

// 清理上一轮残留，固定的 sessionId 会与落盘会话冲突
for (const f of ['test-sessions', 'requests.jsonl', 'results.json', 'fatal.txt'])
  rmSync(join(root, f), { recursive: true, force: true });
rmSync(join(DSH_HOME, 'lark-bridge'), { recursive: true, force: true });

const require = createRequire(dshPkg);
const { createUserMessage } = await import(pathToFileURL(require.resolve('@deepseek-ai/dsh-llm')));
const { createLaunchEnvironmentSnapshot } = await import(
  pathToFileURL(require.resolve('@deepseek-ai/dsh-launch-environment'))
);
const { runProfile } = await loadRunProfile(join(dirname(dshPkg), 'lib'));

/** 加载宿主的 runProfile。新版宿主提供 lib/profile-boot.js，旧版只有带 hash 的 profile-boot-*.js。 */
async function loadRunProfile(libDir) {
  const files = readdirSync(libDir)
    .filter((f) => /^profile-boot.*\.js$/.test(f))
    .sort((a, b) => a.length - b.length);
  for (const f of files) {
    const mod = await import(pathToFileURL(join(libDir, f)));
    if (typeof mod.runProfile === 'function') return mod;
  }
  throw new Error(`${libDir} 中找不到 runProfile`);
}

process.env.DSH_PROFILE = process.env.RDT_PROFILE ?? basename(root);
process.env.DSH_PROFILE_DIR = root;
process.env.DSH_TELEMETRY_DISABLED = '1';
const runtime = await runProfile({
  profile: process.env.DSH_PROFILE,
  environment: createLaunchEnvironmentSnapshot([{ source: 'process', values: process.env }]),
  patchFiles: [],
  args: ['--no-open', '--port', '0'],
});
const app = runtime.ctx;
const adapter = app.get('rdtMock');
const mainEntry = [...app.loader.entries()].find((e) => e.options.name === PLUGIN);
const superAgentEntry = [...app.loader.entries()].find(
  (e) => e.options.name === `${PLUGIN}/lark-super-agent`,
);
const presetEntry = [...app.loader.entries()].find((e) => e.options.id === 'preset-sa-dispatch');
const results = [];
const handles = [];

/** cordis fiber 状态：2 为已激活，3 为 apply 抛错。 */
const FIBER_ACTIVE = 2;
const FIBER_FAILED = 3;

const WORKSPACE_LINUX = toLinuxWorkspace(WORKSPACE);
const base = { workspaceRoot: WORKSPACE_LINUX };

/** 热更新主行插件配置并等待插件重新激活。 */
async function config(patch = {}) {
  await mainEntry.update({ config: { ...base, ...patch } });
  await app.loader.await();
}

/** 用 mock 模型在独立隔离工作区创建会话。 */
async function create(id, extra = {}) {
  const h = await app.agents.create({
    sessionId: id,
    meta: { cwd: WORKSPACE },
    agentOptions: { provider: 'mock', model: 'mock-model' },
    ...extra,
  });
  handles.push(h);
  return h.agent;
}

/** 发送一条用户消息并等待本轮结束，返回本轮的模型请求。 */
async function turn(agent, text, timeout = 20000) {
  const n = adapter.calls.length;
  agent.followup(
    createUserMessage({ content: [{ type: 'text', text }], source: { kind: 'user' } }),
  );
  let timer;
  try {
    await Promise.race([
      agent.whenIdle(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`TEST_TIMEOUT ${agent.session.id}`)), timeout);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
  const calls = adapter.calls.slice(n);
  assert(
    calls.every((c) => c.provider === 'mock'),
    '出现了发往真实模型的请求',
  );
  return calls;
}

/** 请求中是否携带指定工具。 */
const hasTool = (call, toolName) => (call.tools ?? []).some((t) => t.name === toolName);

/** 运行一条用例并记录结果。 */
async function check(label, fn) {
  try {
    const detail = await fn();
    results.push({ label, status: 'PASS', detail });
    console.log('PASS', label, JSON.stringify(detail ?? {}));
  } catch (e) {
    results.push({ label, status: 'FAIL', error: e?.stack ?? String(e) });
    console.error('FAIL', label, e?.stack ?? e);
  }
}

try {
  await check('A1 隔离环境、版本对齐、三行装载与仓库 dist 一致', async () => {
    assert.equal(lockedDshVersions.size, 1, 'package.json 中 @deepseek-ai/dsh-* 版本必须唯一');
    assert.equal(actualDshVersion, expectedDshVersion, '隔离宿主版本与插件锁定版本不一致');
    assert(adapter, 'mock provider 未加载');
    assert(mainEntry, `loader 中找不到 ${PLUGIN}`);
    assert(superAgentEntry, `loader 中找不到 ${PLUGIN}/lark-super-agent`);
    assert(presetEntry, 'loader 中找不到 preset-sa-dispatch');
    assert.equal(mainEntry.fiber.state, FIBER_ACTIVE, '主行未激活');
    assert.equal(superAgentEntry.fiber.state, FIBER_ACTIVE, '调度服务行未激活');
    assert.equal(presetEntry.fiber.state, FIBER_ACTIVE, '调度预设行未激活');
    assert(app.get('larkBridgeSessions'), '缺少 larkBridgeSessions 服务');
    assert(app.get('larkSuperAgent'), '缺少 larkSuperAgent 服务');
    const providers = await app.llm.listProviders();
    assert(
      providers.some((p) => p.id === 'mock'),
      'provider 列表缺少 mock',
    );
    const installed = join(root, 'node_modules', PLUGIN);
    const version = (dir) => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')).version;
    assert.equal(version(installed), version(REPO), '加载的版本与仓库不一致');
    const hash = (f) => createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 12);
    for (const rel of ['index.mjs', 'lark-super-agent.mjs', 'sa-dispatch.mjs']) {
      assert.equal(
        hash(join(installed, 'dist', rel)),
        hash(join(REPO, 'dist', rel)),
        `dist/${rel} 与仓库不一致`,
      );
    }
    return {
      dshVersion: actualDshVersion,
      version: version(installed),
      sha: hash(join(installed, 'dist', 'index.mjs')),
    };
  });
  if (results.at(-1)?.status !== 'PASS') throw new Error('装载失败，中止后续用例');

  await check('B1 lark_notify 仅对桥接会话可见', async () => {
    const stateDir = join(DSH_HOME, 'lark-bridge');
    mkdirSync(stateDir, { recursive: true });
    writeFileSync(
      join(stateDir, 'state.json'),
      JSON.stringify({
        sessionId: 'rdt-bridge-session',
        workspaceRoot: WORKSPACE_LINUX,
        title: '用飞书和DSH对话',
        seen: {},
        updatedAt: new Date().toISOString(),
      }),
      'utf8',
    );
    app.emit('lark-bridge/session-changed');

    const bridgeAgent = await create('rdt-bridge-session');
    const bridgeCalls = await turn(bridgeAgent, 'NOTIFY_CASE:hello');
    assert(hasTool(bridgeCalls[0], NOTIFY_TOOL_NAME), '桥接会话首个请求未携带 lark_notify');

    const otherAgent = await create('rdt-other-session');
    const otherCalls = await turn(otherAgent, 'NOTIFY_CASE:off');
    assert(!otherCalls.some((c) => hasTool(c, NOTIFY_TOOL_NAME)), '非桥接会话不应携带 lark_notify');
    return { bridgeRequests: bridgeCalls.length, otherRequests: otherCalls.length };
  });

  await check('B2 热更新不重启与未知配置键恢复', async () => {
    const uid = mainEntry.fiber?.uid;
    assert(uid, '主行未激活');
    await config({
      sessionPreset: 'sa-dispatch',
      sessionProvider: 'mock',
      sessionModel: 'mock-model',
    });
    assert.equal(mainEntry.fiber.state, FIBER_ACTIVE);
    assert.equal(mainEntry.fiber?.uid, uid, 'volatile 配置不应重新挂载插件');

    let rejected = false;
    try {
      await config({ unknownKey: 1 });
    } catch (e) {
      rejected = true;
      assert.match(String(e), /unknown config key/, `错误信息应指出未知键：${e}`);
    }
    if (!rejected) assert.equal(mainEntry.fiber.state, FIBER_FAILED, '未知键时插件应加载失败');

    await config();
    assert.equal(mainEntry.fiber.state, FIBER_ACTIVE, '恢复配置后主行应重新激活');
    return { uid, rejectedAtUpdate: rejected, recovered: true };
  });

  await check('B3 SA-调度会话预设与调度工具加载', async () => {
    const presets = app.get('agentPresets');
    assert(presets, '缺少 agentPresets 服务');
    const roster = await presets.list();
    assert(
      roster.some((entry) => entry.id === 'sa-dispatch'),
      '预设名册缺少 sa-dispatch',
    );
    const controller = app.get('sessionController');
    assert(controller, '缺少 sessionController 服务');
    const created = await controller.create({
      workspaceId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      agentPreset: 'sa-dispatch',
    });
    const resolved = await controller.resolveAgent(created.sessionId);
    assert(!resolved.error && resolved.agent, '无法解析 SA-调度会话 agent');
    const calls = await turn(resolved.agent, 'RDT_DISPATCH_PING');
    assert(hasTool(calls[0], 'task_update'), 'SA-调度会话缺少 task_update');
    assert(hasTool(calls[0], 'workspace_note_set'), 'SA-调度会话缺少 workspace_note_set');
    assert(hasTool(calls[0], 'session_create'), 'SA-调度会话缺少 session_create');
    assert(hasTool(calls[0], 'session_fork'), 'SA-调度会话缺少 session_fork');
    assert(!hasTool(calls[0], 'ask_user'), 'SA-调度会话不应携带 ask_user');
    return { sessionId: created.sessionId, tools: calls[0].tools.length };
  });

  await check('B5 session_fork 从最末端分叉已完成与运行中会话且不加入任务', async () => {
    const controller = app.get('sessionController');
    const superAgent = app.get('larkSuperAgent');
    assert(controller, '缺少 sessionController 服务');
    assert(superAgent, '缺少 larkSuperAgent 服务');

    const dispatch = await controller.create({
      workspaceId: 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee',
      agentPreset: 'sa-dispatch',
    });
    const dispatchResolved = await controller.resolveAgent(dispatch.sessionId);
    assert(!dispatchResolved.error && dispatchResolved.agent, '无法解析 SA-调度会话 agent');

    const completedSrc = await create('rdt-fork-completed-src');
    await turn(completedSrc, 'RDT_FORK_COMPLETED_SEED');
    await turn(dispatchResolved.agent, `FORK_CASE:${completedSrc.session.id}`);
    const completedToolResult = dispatchResolved.agent.session
      .snapshotEvents()
      .findLast((e) => e.type === 'tool/result');
    assert(completedToolResult, '缺少已完成会话的 session_fork tool/result');
    assert(!completedToolResult.data.message?.isError, '已完成会话分叉不应失败');
    const completedText = (completedToolResult.data.message?.content ?? [])
      .map((b) => b.text ?? '')
      .join('');
    const completedMatch = /^forked session (\S+) from (\S+)$/.exec(completedText);
    assert(completedMatch, `已完成会话分叉返回格式异常: ${completedText}`);
    const completedForkId = completedMatch[1];
    assert.equal(
      await superAgent.managedTask(completedForkId),
      undefined,
      '被 fork 会话不得自动加入任务',
    );
    const forkedCompleted = await controller.resolveAgent(completedForkId);
    assert(!forkedCompleted.error && forkedCompleted.agent, '无法解析已完成分支会话');

    const runningSrc = await create('rdt-fork-running-src');
    const holdKey = 'fork-running-1';
    adapter.createHold(holdKey);
    runningSrc.followup(
      createUserMessage({
        content: [{ type: 'text', text: `HOLD_CASE:${holdKey}` }],
        source: { kind: 'user' },
      }),
    );
    const runningPromise = runningSrc.whenIdle();
    // 等待流式分片进入会话事件，确保源会话处于运行中状态
    for (let i = 0; i < 40; i++) {
      if (runningSrc.session.snapshotEvents().some((e) => e.type === 'turn/start')) break;
      await new Promise((r) => setTimeout(r, 25));
    }
    assert(
      runningSrc.session.snapshotEvents().some((e) => e.type === 'turn/start'),
      '运行中源会话未开始轮次',
    );

    const releaseHold = () => adapter.releaseHold(holdKey);
    try {
      await turn(dispatchResolved.agent, `FORK_CASE:${runningSrc.session.id}`);
      const runningToolResult = dispatchResolved.agent.session
        .snapshotEvents()
        .findLast((e) => e.type === 'tool/result');
      assert(runningToolResult, '缺少运行中会话的 session_fork tool/result');
      assert(!runningToolResult.data.message?.isError, '运行中会话分叉不应失败');
      const runningText = (runningToolResult.data.message?.content ?? [])
        .map((b) => b.text ?? '')
        .join('');
      const runningMatch = /^forked session (\S+) from (\S+)$/.exec(runningText);
      assert(runningMatch, `运行中会话分叉返回格式异常: ${runningText}`);
      const runningForkId = runningMatch[1];
      assert.equal(
        await superAgent.managedTask(runningForkId),
        undefined,
        '运行中分支不得自动加入任务',
      );

      const forkedRunning = await controller.resolveAgent(runningForkId);
      assert(!forkedRunning.error && forkedRunning.agent, '无法解析运行中分支会话');
      await turn(forkedRunning.agent, 'FORK_CONTINUATION');

      releaseHold();
      await runningPromise;
      assert(
        runningSrc.session
          .snapshotEvents()
          .some((e) => e.type === 'turn/end' && e.data.reason.kind === 'completed'),
        '运行中源会话被中断或未正常完成',
      );

      const blankSrc = await create('rdt-fork-blank-src');
      await turn(dispatchResolved.agent, `FORK_CASE:${blankSrc.session.id}`);
      const blankToolResult = dispatchResolved.agent.session
        .snapshotEvents()
        .findLast((e) => e.type === 'tool/result');
      assert(
        blankToolResult && blankToolResult.data.message?.isError === true,
        '空白源会话分叉应返回错误',
      );

      return {
        completedForkId,
        runningForkId,
        blankErrored: true,
      };
    } finally {
      releaseHold();
    }
  });

  await check('B4 同源 JSON 路由 /lark-bridge/status 与 /lark-bridge/tasks 正常响应', async () => {
    const webServer = app.get('webServer');
    assert(webServer, '缺少 webServer 服务');
    const origin = webServer.getOrigin();

    // 未携带认证凭据时应被宿主连接信任校验拒绝
    const unauth = await fetch(`${origin}/lark-bridge/status`);
    assert.equal(unauth.status, 401);

    const entries = [];
    app.emit(webServer, 'webserver/entry-url', origin, entries);
    const entryUrl = entries.find((e) => e.url)?.url;
    assert(entryUrl, '未能获取带 token 的入口地址');
    const loginRes = await fetch(entryUrl, { redirect: 'manual' });
    const setCookies =
      typeof loginRes.headers.getSetCookie === 'function'
        ? loginRes.headers.getSetCookie()
        : [loginRes.headers.get('set-cookie')].filter(Boolean);
    const cookie = setCookies.map((c) => c.split(';')[0]).join('; ');
    assert(cookie, '入口 token 未换取会话 cookie');

    const statusRes = await fetch(`${origin}/lark-bridge/status`, { headers: { cookie } });
    assert.equal(statusRes.status, 200);
    const statusBody = await statusRes.json();
    assert.equal(statusBody.ok, true);
    assert('cli' in statusBody.data && 'bot' in statusBody.data && 'user' in statusBody.data);
    assert.equal('ownerOpenId' in statusBody.data, false, '状态路由不得泄漏 ownerOpenId');

    const tasksRes = await fetch(`${origin}/lark-bridge/tasks`, { headers: { cookie } });
    assert.equal(tasksRes.status, 200);
    const tasksBody = await tasksRes.json();
    assert.equal(tasksBody.ok, true);
    assert.equal(typeof tasksBody.data.available, 'boolean');
    return { origin, statusOk: statusBody.ok, tasksAvailable: tasksBody.data.available };
  });

  writeFileSync(join(root, 'results.json'), JSON.stringify(results, null, 2));
  const fail = results.filter((r) => r.status === 'FAIL').length;
  console.log('RDT_DONE', JSON.stringify({ pass: results.length - fail, fail }));
  if (process.env.RDT_KEEPALIVE === '1') {
    console.log('RDT_KEEPALIVE');
  } else {
    for (const h of handles.reverse()) await h.dispose();
    await runtime.shutdown.shutdown(fail ? 1 : 0);
    process.exit(fail ? 1 : 0);
  }
} catch (e) {
  console.error(e);
  writeFileSync(join(root, 'fatal.txt'), e?.stack ?? String(e));
  writeFileSync(join(root, 'results.json'), JSON.stringify(results, null, 2));
  for (const h of handles.reverse()) {
    try {
      await h.dispose();
    } catch {}
  }
  await runtime.shutdown.shutdown(1);
  process.exit(1);
}
