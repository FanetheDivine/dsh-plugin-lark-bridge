// 前端纯状态与控制器测试：工作区选项归一化、AuthOverlay 状态机与签名、StatusController、TaskStatusController 与 PresetSelect 数据投影。
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ActiveTasksSnapshot, ApiResult, BridgeStatus } from '../src/client/api.ts';
import {
  getAuthOverlaySignature,
  INITIAL_AUTH_OVERLAY_STATE,
  reduceAuthOverlayState,
} from '../src/client/auth-overlay.tsx';
import { emptyModelProjection, workspaceOptions } from '../src/client/config-page.tsx';
import {
  inject as clientInject,
  REMOTE_AGENT_PRESETS_SERVICE,
  REMOTE_MODELS_SERVICE,
} from '../src/client/index.ts';
import type { PresetDefaultsState } from '../src/client/preset-defaults.ts';
import { currentText, menuItems } from '../src/client/preset-select.tsx';
import { StatusController } from '../src/client/status-controller.ts';
import { EMPTY_ACTIVE_TASKS, TaskStatusController } from '../src/client/task-status-controller.ts';

/** 构造只含浏览器安全字段的连接状态。 */
function statusFor(states: Partial<Pick<BridgeStatus, 'cli' | 'bot' | 'user'>> = {}): BridgeStatus {
  const cli = states.cli ?? 'connected';
  const bot = states.bot ?? 'connected';
  const user = states.user ?? 'connected';
  return {
    cli,
    bot,
    user,
    ready: cli === 'connected' && bot === 'connected' && user === 'connected',
    checkedAt: 1,
  };
}

/** 构造成功的连接状态路由响应。 */
function okStatus(data: BridgeStatus): ApiResult<BridgeStatus> {
  return { ok: true, data };
}

/** 构造可手动完成的异步结果。 */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

/** 推进微任务队列，等待已 resolve 的异步链收敛。 */
async function flushMicrotasks(): Promise<void> {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
}

describe('workspaceOptions', () => {
  it('把注册列表归一化为 Linux 风格路径并保持顺序，空列表返回空数组', () => {
    expect(workspaceOptions([])).toEqual([]);
    expect(
      workspaceOptions([
        { workspaceId: 'one', path: 'C:\\work\\demo\\One', title: '项目一' },
        { workspaceId: 2, path: 'c:/work/demo/Two/', title: '项目二' },
      ]),
    ).toEqual([
      { id: 'one', title: '项目一', path: '/c/work/demo/One' },
      { id: '2', title: '项目二', path: '/c/work/demo/Two' },
    ]);
  });
});

describe('AuthOverlay 状态机与签名', () => {
  it('路径归一化后生成有效空签名，连接或工作区失效时生成非空签名', () => {
    const paths = ['/c/work/demo/One'];
    expect(getAuthOverlaySignature(statusFor(), 'C:\\work\\demo\\One', paths)).toBe('');
    expect(getAuthOverlaySignature(statusFor(), '', paths)).toContain('invalid:');
    expect(
      getAuthOverlaySignature(statusFor({ user: 'disconnected' }), '/c/work/demo/One', paths),
    ).toContain('connected/connected/disconnected|valid:');
  });

  it('关闭后同签名不重复打开，新的失效签名或先有效再失效会重开', () => {
    const invalid = getAuthOverlaySignature(statusFor(), '', ['/c/work/demo/One']);
    const opened = reduceAuthOverlayState(INITIAL_AUTH_OVERLAY_STATE, {
      type: 'sync',
      signature: invalid,
    });
    expect(opened.open).toBe(true);

    const dismissed = reduceAuthOverlayState(opened, { type: 'dismiss' });
    expect(dismissed.open).toBe(false);
    expect(reduceAuthOverlayState(dismissed, { type: 'sync', signature: invalid }).open).toBe(
      false,
    );
    expect(reduceAuthOverlayState(dismissed, { type: 'sync', signature: 'new-invalid' }).open).toBe(
      true,
    );

    const valid = reduceAuthOverlayState(dismissed, { type: 'sync', signature: '' });
    expect(valid.open).toBe(false);
    expect(reduceAuthOverlayState(valid, { type: 'sync', signature: invalid }).open).toBe(true);
  });

  it('关闭并放弃草稿时吞掉恢复旧签名的一次同步，后续新失效仍打开', () => {
    const opened = reduceAuthOverlayState(INITIAL_AUTH_OVERLAY_STATE, {
      type: 'sync',
      signature: 'draft-valid',
    });
    const dismissed = reduceAuthOverlayState(opened, { type: 'discard' });
    const settled = reduceAuthOverlayState(dismissed, {
      type: 'sync',
      signature: 'saved-invalid',
    });
    expect(settled.open).toBe(false);
    expect(settled.signature).toBe('saved-invalid');
    expect(reduceAuthOverlayState(settled, { type: 'sync', signature: 'next-invalid' }).open).toBe(
      true,
    );
  });

  it('有效草稿编辑中不自动关闭，未发起保存的 saveSettled 保持原引用', () => {
    const closed = reduceAuthOverlayState(INITIAL_AUTH_OVERLAY_STATE, {
      type: 'sync',
      signature: '',
    });
    const editing = reduceAuthOverlayState(closed, { type: 'editStart' });
    expect(editing.open).toBe(true);
    expect(reduceAuthOverlayState(editing, { type: 'sync', signature: '' }).open).toBe(true);
    expect(
      reduceAuthOverlayState(editing, {
        type: 'saveSettled',
        saving: false,
        dirty: false,
        failed: false,
      }),
    ).toBe(editing);
  });

  it('保存中、仍脏或失败保持打开，只有保存成功关闭', () => {
    const editing = reduceAuthOverlayState(INITIAL_AUTH_OVERLAY_STATE, { type: 'editStart' });
    const saving = reduceAuthOverlayState(editing, { type: 'saveStart' });
    for (const result of [
      { saving: true, dirty: true, failed: false },
      { saving: false, dirty: true, failed: false },
      { saving: false, dirty: false, failed: true },
    ]) {
      expect(reduceAuthOverlayState(saving, { type: 'saveSettled', ...result }).open).toBe(true);
    }
    const done = reduceAuthOverlayState(saving, {
      type: 'saveSettled',
      saving: false,
      dirty: false,
      failed: false,
    });
    expect(done.open).toBe(false);
    expect(done.signature).toBe('');
  });
});

describe('PresetSelect 数据投影', () => {
  const keyT = ((key: string) => key) as Parameters<typeof currentText>[1];
  const makeState = (overrides: Partial<PresetDefaultsState> = {}): PresetDefaultsState => ({
    status: 'ready',
    error: null,
    rows: [],
    current: '',
    ...overrides,
  });

  it('currentText 按状态、当前值与可用性投影对应键值或预设名', () => {
    expect(currentText(makeState({ status: 'loading' }), keyT)).toBe(
      'config.sessionPreset.loading',
    );
    expect(currentText(makeState({ status: 'noService' }), keyT)).toBe(
      'config.sessionPreset.noService',
    );
    expect(currentText(makeState({ status: 'error' }), keyT)).toBe(
      'config.sessionPreset.loadFailed',
    );
    expect(currentText(makeState(), keyT)).toBe('config.sessionPreset.followHost');
    expect(currentText(makeState({ rows: [{ id: 'a', name: 'A' }], current: 'a' }), keyT)).toBe(
      'A',
    );
    expect(currentText(makeState({ rows: [{ id: 'a', name: '  ' }], current: 'a' }), keyT)).toBe(
      'a',
    );
    expect(currentText(makeState({ current: 'gone' }), keyT)).toBe(
      'gone · config.sessionPreset.unavailable',
    );
  });

  it('menuItems 列出可用预设并以禁用项补足不可用的已存值，不含空 id 项', () => {
    const items = menuItems(makeState({ rows: [{ id: 'a', name: 'A' }], current: 'gone' }), keyT);
    expect(items).toEqual([
      { id: 'a', label: 'A' },
      { id: 'gone', label: 'gone · config.sessionPreset.unavailable', disabled: true },
    ]);
    expect(menuItems(makeState({ rows: [{ id: 'a' }], current: '' }), keyT)).toEqual([
      { id: 'a', label: 'a' },
    ]);
  });
});

describe('StatusController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('加载时完整检测一次，定时轮询只读取状态并通知订阅者', async () => {
    const initial = statusFor({ user: 'disconnected' });
    const polled = statusFor();
    const checkAuth = vi.fn(async (): Promise<ApiResult<BridgeStatus>> => okStatus(initial));
    const fetchStatus = vi.fn(async (): Promise<ApiResult<BridgeStatus>> => okStatus(polled));
    const controller = new StatusController({ fetchStatus, checkAuth });

    expect(checkAuth).toHaveBeenCalledTimes(1);
    expect(fetchStatus).not.toHaveBeenCalled();
    expect(controller.getSnapshot().busy).toBe(true);
    await flushMicrotasks();
    expect(controller.getSnapshot()).toMatchObject({ status: initial, busy: false });

    const listener = vi.fn();
    controller.subscribe(listener);
    listener.mockClear();
    await vi.advanceTimersToNextTimerAsync();
    await flushMicrotasks();

    expect(checkAuth).toHaveBeenCalledTimes(1);
    expect(fetchStatus).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot()).toMatchObject({ status: polled, busy: false });
    expect(listener).toHaveBeenLastCalledWith(expect.objectContaining({ status: polled }));
    controller.dispose();
  });

  it('并发手动检测共享同一次请求与 busy 状态，失败或拒绝后也清除 busy', async () => {
    const initial = statusFor({ bot: 'disconnected' });
    const checked = statusFor();
    const pending = deferred<ApiResult<BridgeStatus>>();
    const checkAuth = vi
      .fn<() => Promise<ApiResult<BridgeStatus>>>()
      .mockResolvedValueOnce(okStatus(initial))
      .mockReturnValueOnce(pending.promise)
      .mockResolvedValueOnce({ ok: false, error: { code: 'err', message: 'fail' } });
    const fetchStatus = vi.fn(async (): Promise<ApiResult<BridgeStatus>> => okStatus(initial));
    const controller = new StatusController({ fetchStatus, checkAuth });
    await flushMicrotasks();

    const listener = vi.fn();
    controller.subscribe(listener);
    listener.mockClear();

    const first = controller.check();
    const second = controller.check();
    expect(checkAuth).toHaveBeenCalledTimes(2);
    expect(controller.getSnapshot().busy).toBe(true);
    expect(listener).toHaveBeenLastCalledWith(expect.objectContaining({ busy: true }));

    pending.resolve(okStatus(checked));
    await Promise.all([first, second]);
    await flushMicrotasks();
    expect(controller.getSnapshot()).toMatchObject({ status: checked, busy: false });

    await controller.check();
    expect(controller.getSnapshot()).toMatchObject({ status: checked, busy: false });
    controller.dispose();
  });

  it('dispose 清理轮询计时器与订阅监听并丢弃未决结果', async () => {
    const pending = deferred<ApiResult<BridgeStatus>>();
    const checkAuth = vi.fn((): Promise<ApiResult<BridgeStatus>> => pending.promise);
    const fetchStatus = vi.fn(async (): Promise<ApiResult<BridgeStatus>> => okStatus(statusFor()));
    const controller = new StatusController({ fetchStatus, checkAuth });
    const listener = vi.fn();
    controller.subscribe(listener);
    listener.mockClear();

    expect(vi.getTimerCount()).toBe(1);
    controller.dispose();
    expect(vi.getTimerCount()).toBe(0);

    pending.resolve(okStatus(statusFor()));
    await flushMicrotasks();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(fetchStatus).not.toHaveBeenCalled();
    expect(listener).not.toHaveBeenCalled();
  });

  it('轮询状态无变化或请求失败时保持快照引用并跳过通知，任一字段变化时通知', async () => {
    const initial = statusFor({ user: 'disconnected' });
    let nextResult: ApiResult<BridgeStatus> = okStatus({ ...initial });
    const checkAuth = vi.fn(async (): Promise<ApiResult<BridgeStatus>> => okStatus(initial));
    const fetchStatus = vi.fn(async (): Promise<ApiResult<BridgeStatus>> => nextResult);
    const controller = new StatusController({ fetchStatus, checkAuth });
    await flushMicrotasks();

    const baseSnapshot = controller.getSnapshot();
    const listener = vi.fn();
    controller.subscribe(listener);
    listener.mockClear();

    for (let round = 0; round < 3; round += 1) {
      nextResult = okStatus({ ...initial });
      await vi.advanceTimersToNextTimerAsync();
      await flushMicrotasks();
    }
    expect(fetchStatus).toHaveBeenCalledTimes(3);
    expect(controller.getSnapshot()).toBe(baseSnapshot);
    expect(listener).not.toHaveBeenCalled();

    nextResult = { ok: false, error: { code: 'network', message: 'offline' } };
    await vi.advanceTimersToNextTimerAsync();
    await flushMicrotasks();
    expect(controller.getSnapshot()).toBe(baseSnapshot);
    expect(listener).not.toHaveBeenCalled();

    nextResult = okStatus({ ...initial, checkedAt: initial.checkedAt + 1 });
    await vi.advanceTimersToNextTimerAsync();
    await flushMicrotasks();
    const afterCheckedAt = controller.getSnapshot();
    expect(afterCheckedAt).not.toBe(baseSnapshot);
    expect(afterCheckedAt.status.checkedAt).toBe(initial.checkedAt + 1);
    expect(listener).toHaveBeenCalledTimes(1);

    nextResult = okStatus({ ...statusFor(), checkedAt: initial.checkedAt + 1 });
    await vi.advanceTimersToNextTimerAsync();
    await flushMicrotasks();
    expect(controller.getSnapshot().status.ready).toBe(true);
    expect(listener).toHaveBeenCalledTimes(2);
    controller.dispose();
  });
});

describe('TaskStatusController', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('无订阅者时不拉取，首个订阅者触发拉取与定时轮询，退订后停止轮询', async () => {
    let payload: ActiveTasksSnapshot = {
      available: true,
      tasks: [{ id: 'task-1', title: '任务一', sessionId: 's-1' }],
    };
    const fetchTasks = vi.fn(
      async (): Promise<ApiResult<ActiveTasksSnapshot>> => ({
        ok: true,
        data: payload,
      }),
    );
    const controller = new TaskStatusController({
      fetchActiveTasks: fetchTasks,
      intervalMs: 3000,
    });
    expect(fetchTasks).not.toHaveBeenCalled();
    expect(controller.getSnapshot()).toBe(EMPTY_ACTIVE_TASKS);

    const listener = vi.fn();
    const unsubscribe = controller.subscribe(listener);
    await flushMicrotasks();
    expect(fetchTasks).toHaveBeenCalledTimes(1);
    expect(controller.getSnapshot()).toEqual(payload);
    expect(listener).toHaveBeenCalledTimes(1);

    payload = { available: true, tasks: [] };
    await vi.advanceTimersByTimeAsync(3000);
    await flushMicrotasks();
    expect(fetchTasks).toHaveBeenCalledTimes(2);
    expect(controller.getSnapshot()).toEqual({ available: true, tasks: [] });
    expect(listener).toHaveBeenCalledTimes(2);

    unsubscribe();
    await vi.advanceTimersByTimeAsync(9000);
    expect(fetchTasks).toHaveBeenCalledTimes(2);
    controller.dispose();
  });

  it('接口失败、非法结构或数据未变化时不覆写状态也不触发多余通知', async () => {
    const initial: ActiveTasksSnapshot = {
      available: true,
      tasks: [{ id: 'task-1', title: '任务一', sessionId: 's-1' }],
    };
    let next: ApiResult<ActiveTasksSnapshot> = { ok: true, data: initial };
    const fetchTasks = vi.fn(async (): Promise<ApiResult<ActiveTasksSnapshot>> => next);
    const controller = new TaskStatusController({
      fetchActiveTasks: fetchTasks,
      autoPoll: false,
    });
    const listener = vi.fn();
    controller.subscribe(listener);

    await controller.refresh();
    const firstSnapshot = controller.getSnapshot();
    expect(listener).toHaveBeenCalledTimes(1);

    next = {
      ok: true,
      data: { available: true, tasks: [{ id: 'task-1', title: '任务一', sessionId: 's-1' }] },
    };
    await controller.refresh();
    expect(controller.getSnapshot()).toBe(firstSnapshot);
    expect(listener).toHaveBeenCalledTimes(1);

    next = { ok: false, error: { code: 'unavailable', message: 'offline' } };
    await controller.refresh();
    expect(controller.getSnapshot()).toBe(firstSnapshot);
    expect(listener).toHaveBeenCalledTimes(1);

    next = { ok: true, data: null as unknown as ActiveTasksSnapshot };
    await controller.refresh();
    expect(controller.getSnapshot()).toBe(firstSnapshot);
    expect(listener).toHaveBeenCalledTimes(1);

    controller.dispose();
  });
});

describe('0.4 宿主客户端契约', () => {
  it('emptyModelProjection 在无会话上下文下安全返回缺省投影', () => {
    expect(emptyModelProjection('agentTeam')).toBeUndefined();
    expect(emptyModelProjection('agentTeam', (team) => team?.enabled === true)).toBe(false);
  });

  it('客户端远程服务键名使用冒号分隔', () => {
    expect(REMOTE_MODELS_SERVICE).toBe('remote:models');
    expect(REMOTE_AGENT_PRESETS_SERVICE).toBe('remote:agentPresets');
    expect(clientInject).toContain('remote:models');
    expect(clientInject).not.toContain('remote.models');
  });
});
