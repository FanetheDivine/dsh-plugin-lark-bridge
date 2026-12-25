// 实机测试浏览器驱动：用 Playwright 驱动无头 Chrome 打开隔离 GUI，验证对话、插件页、主行/调度行配置页与控制台零报错。
// 用法：在插件仓库运行 node .dsh/skills/real-device-test/scripts/browser-test.mjs
// env：DSH_HOME、RDT_REPO、RDT_WORKSPACE、RDT_PROFILE_DIR、RDT_GUI_URL 必填（由 setup-env.sh 与 gui-up.sh 导出）。
// 结果写入 browser-results.json，全部通过时退出码为 0。

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = process.env.RDT_PROFILE_DIR ?? dirname(fileURLToPath(import.meta.url));
const url = process.env.RDT_GUI_URL;
if (!url)
  throw new Error(
    'RDT_GUI_URL 必填：先 eval "$(.dsh/skills/real-device-test/scripts/gui-up.sh <profile名>)"',
  );
const REPO = process.env.RDT_REPO;
if (!REPO) throw new Error('RDT_REPO 必填：插件仓库绝对路径');
const WORKSPACE = process.env.RDT_WORKSPACE;
if (!WORKSPACE) throw new Error('RDT_WORKSPACE 必填：独立测试工作区路径（禁止指向插件仓库）');
const DSH_HOME = process.env.DSH_HOME;
if (!DSH_HOME) throw new Error('DSH_HOME 必填：隔离 DSH_HOME 路径');

/** 规范化路径用于重叠比较。 */
function normalizePath(target) {
  const normalized = resolve(target).replace(/\\+/g, '/').replace(/\/+$/, '');
  return process.platform === 'win32' ? normalized.toLowerCase() : normalized;
}

/** 判断两个目录是否存在包含或相等关系。 */
function overlaps(a, b) {
  return a === b || a.startsWith(`${b}/`) || b.startsWith(`${a}/`);
}

if (overlaps(normalizePath(DSH_HOME), normalizePath(join(homedir(), '.dsh')))) {
  throw new Error(`隔离校验失败：DSH_HOME (${DSH_HOME}) 不得与用户 ~/.dsh 重叠`);
}
if (overlaps(normalizePath(WORKSPACE), normalizePath(REPO))) {
  throw new Error(`隔离校验失败：RDT_WORKSPACE (${WORKSPACE}) 严禁与插件仓库 (${REPO}) 重叠`);
}

const PLUGIN = JSON.parse(readFileSync(join(REPO, 'package.json'), 'utf8')).name;
/** 读取包及子行在界面上可能的显示名。 */
function readTitles(relDir) {
  return ['zh', 'en'].flatMap((lang) => {
    try {
      const meta = JSON.parse(readFileSync(join(REPO, relDir, `${lang}.json`), 'utf8')).meta;
      return typeof meta?.title === 'string' ? [meta.title] : [];
    } catch {
      return [];
    }
  });
}

const DISPLAY_NAMES = [...new Set([...readTitles('locale'), PLUGIN])];
const TASK_DISPLAY_NAMES = [
  ...new Set([...readTitles('rows/lark-super-agent/locale'), 'lark-super-agent']),
];
const withNames = (prefixes, names = DISPLAY_NAMES) =>
  prefixes.flatMap((prefix) => names.map((name) => `${prefix} ${name}`));

const shots = process.env.RDT_SHOTS ?? join(root, 'shots');
mkdirSync(shots, { recursive: true });

/** GUI 的中英文标签，按顺序尝试，取第一个存在的。 */
const LABELS = {
  welcome: ['继续', 'Continue'],
  closeOverlay: ['关闭', 'Close'],
  workspace: ['选择工作区', 'Choose workspace'],
  send: ['发送消息', 'Send message'],
  plugins: ['插件', 'Plugins'],
  installed: ['已安装', 'Installed'],
  settingsTab: ['设置', 'Settings'],
  configure: ['配置', 'Configure'],
  save: ['保存', 'Save'],
  setDefault: ['设为默认', 'Set as default'],
};

const results = [];
const consoleErrors = [];
const pageErrors = [];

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

/** 关闭可能出现的欢迎弹窗或首次鉴权弹窗。 */
async function dismissInitialModals(page) {
  for (const name of LABELS.welcome) {
    const btn = page.getByRole('button', { name, exact: true });
    if (await btn.count()) {
      await btn.first().click();
      await page.waitForTimeout(1000);
    }
  }
  const overlayPanel = page.locator('[data-dsh-lark-auth-panel]');
  if (await overlayPanel.count()) {
    for (const name of LABELS.closeOverlay) {
      const btn = page.getByRole('button', { name, exact: true });
      if (await btn.count()) {
        await btn.first().click();
        await page.waitForTimeout(600);
        break;
      }
    }
  }
}

/** 输入框。 */
const composer = (page) => page.locator('textarea, [contenteditable="true"]').first();

/** 按中英文标签依次尝试点击一个按钮。 */
async function clickLabel(page, names, exact = true) {
  for (const name of names) {
    const btn = page.getByRole('button', { name, exact });
    if (await btn.count()) {
      await btn.first().click();
      return true;
    }
  }
  return false;
}

/** 尝试点击面包屑返回按钮回到上级或插件列表。 */
async function clickBackCrumb(page) {
  for (const label of ['返回插件', 'Back to plugins']) {
    const btn = page.getByRole('button', { name: label, exact: true });
    if (await btn.count()) {
      await btn.first().click();
      await page.waitForTimeout(500);
      return true;
    }
  }
  const anyBack = page.locator('button[aria-label^="返回 "], button[aria-label^="Back to "]');
  if (await anyBack.count()) {
    await anyBack.first().click();
    await page.waitForTimeout(500);
    return true;
  }
  return false;
}

/** 打开插件页并进入包详情的设置选项卡。 */
async function openPackageDetail(page) {
  if (!(await clickLabel(page, LABELS.plugins))) throw new Error('找不到插件页入口');
  await page.waitForTimeout(800);
  const card = page.locator(`[data-plugin-package="${PLUGIN}"]`);
  if (!(await card.isVisible().catch(() => false))) {
    await clickBackCrumb(page);
    await clickBackCrumb(page);
  }
  await card.waitFor({ state: 'visible', timeout: 60000 });
  const detail = page.locator(`[data-plugin-detail="${PLUGIN}"]`);
  if (!(await detail.isVisible().catch(() => false))) {
    await card.locator('button').first().click();
    await detail.waitFor({ state: 'visible', timeout: 30000 });
  }
  for (const tabName of LABELS.settingsTab) {
    const tab = detail.getByRole('tab', { name: tabName, exact: true });
    if (await tab.count()) {
      if ((await tab.first().getAttribute('aria-selected')) !== 'true') {
        await tab.first().click();
        await page.waitForTimeout(400);
      }
      break;
    }
  }
  return detail;
}

/** 打开指定行的配置页。 */
async function openRowConfig(page, names) {
  await openPackageDetail(page);
  if (!(await clickLabel(page, withNames(LABELS.configure, names)))) {
    throw new Error(`找不到行 ${names.join(' / ')} 的配置入口`);
  }
  await page.locator('[data-plugin-config]').waitFor({ state: 'visible', timeout: 30000 });
}

const browser = await chromium.launch({
  channel: 'chrome',
  headless: process.env.RDT_HEADLESS !== '0',
});
const context = await browser.newContext({ viewport: { width: 1280, height: 1000 } });
const page = await context.newPage();
page.setDefaultTimeout(20000);
page.on('console', (msg) => {
  if (msg.type() === 'error') consoleErrors.push(msg.text());
});
page.on('pageerror', (err) => {
  pageErrors.push(err?.stack ?? String(err));
});

try {
  const resp = await page.goto(url, { waitUntil: 'domcontentloaded' });
  if (resp?.status() !== 200) throw new Error(`打开 GUI 失败：HTTP ${resp?.status()}`);
  await page.waitForTimeout(5000);
  await dismissInitialModals(page);

  await check('C1 对话冒烟：在隔离工作区发送消息并收到 mock 回复', async () => {
    const placeholder = await composer(page).getAttribute('placeholder');
    if (placeholder && /选择.*工作区|Choose a workspace/.test(placeholder)) {
      await clickLabel(page, LABELS.workspace, false);
      await page.waitForTimeout(1500);
      await page.getByRole('treeitem').first().click();
      await page.waitForTimeout(2000);
    }
    const box = composer(page);
    await box.click();
    await box.fill('RDT_GUI_PING');
    await clickLabel(page, LABELS.send, false);
    await page.getByText('mock：已收到', { exact: false }).first().waitFor({ timeout: 60000 });
    await page.screenshot({ path: join(shots, 'c1-reply.png'), fullPage: true });
    return { reply: true };
  });

  await check('C2 插件页：被测插件已安装且启用', async () => {
    const detail = await openPackageDetail(page);
    await page.getByText(LABELS.installed[0], { exact: true }).first().waitFor({ timeout: 60000 });
    const toggle = detail.getByRole('switch');
    if (!(await toggle.count())) throw new Error(`${PLUGIN} 没有启用开关`);
    const enabled = (await toggle.first().getAttribute('aria-checked')) === 'true';
    await page.screenshot({ path: join(shots, 'c2-plugins.png'), fullPage: true });
    if (!enabled) throw new Error(`${PLUGIN} 的启用开关为关闭状态`);
    return { plugin: PLUGIN, listed: true, enabled };
  });

  await check('C3 主行配置页：连接面板、工作区、模型与预设选择器可用', async () => {
    await openRowConfig(page, DISPLAY_NAMES);
    await page.locator('[data-dsh-lark-auth-panel]').waitFor({ state: 'visible', timeout: 30000 });
    await page.locator('[data-dsh-lark-config-workspace]').waitFor({ state: 'visible' });
    const modelField = page.locator('[data-dsh-lark-config-model]');
    await modelField.waitFor({ state: 'visible' });
    await modelField.locator('button').first().click();
    await page.locator('[data-model-menu]').waitFor({ state: 'visible', timeout: 15000 });
    await page.keyboard.press('Escape');
    await page.locator('[data-dsh-lark-config-preset]').waitFor({ state: 'visible' });
    await page.screenshot({ path: join(shots, 'c3-main-config.png'), fullPage: true });
    return { mainConfigVisible: true, modelMenuOpened: true };
  });

  await check('C4 调度行配置页：切换默认任务类型并保存写入配置', async () => {
    await openRowConfig(page, TASK_DISPLAY_NAMES);
    const setDefaultBtns = page.getByRole('button', { name: LABELS.setDefault[0] });
    const fallbackBtns = page.getByRole('button', { name: LABELS.setDefault[1] });
    const targetBtn = (await setDefaultBtns.count())
      ? setDefaultBtns.first()
      : fallbackBtns.first();
    await targetBtn.waitFor({ state: 'visible', timeout: 15000 });
    await targetBtn.click();

    let saveBtn = page.getByRole('button', { name: LABELS.save[0], exact: true });
    if (!(await saveBtn.count())) {
      saveBtn = page.getByRole('button', { name: LABELS.save[1], exact: true });
    }
    if (await saveBtn.isDisabled()) throw new Error('修改默认任务类型后保存按钮应可用');
    await saveBtn.click();

    let patch = '';
    for (let waited = 0; waited < 15000; waited += 500) {
      await page.waitForTimeout(500);
      patch = readFileSync(join(root, 'cordis.patch.yml'), 'utf8');
      if (patch.includes('defaultTaskType: complex')) break;
    }
    if (!patch.includes('defaultTaskType: complex')) {
      throw new Error('cordis.patch.yml 未写入 defaultTaskType: complex');
    }
    await page.screenshot({ path: join(shots, 'c4-task-config.png'), fullPage: true });
    return { saved: true };
  });

  await check('C5 控制台零报错：无 console.error 与未捕获 pageerror', async () => {
    if (consoleErrors.length > 0 || pageErrors.length > 0) {
      throw new Error(
        `控制台存在报错：console=${JSON.stringify(consoleErrors)} page=${JSON.stringify(pageErrors)}`,
      );
    }
    return { consoleErrors: 0, pageErrors: 0 };
  });
} finally {
  writeFileSync(
    join(root, 'browser-results.json'),
    JSON.stringify({ results, consoleErrors, pageErrors }, null, 2),
  );
  await browser.close();
}

const fail = results.filter((r) => r.status === 'FAIL').length;
console.log('RDT_BROWSER_DONE', JSON.stringify({ pass: results.length - fail, fail }));
process.exit(fail ? 1 : 0);
