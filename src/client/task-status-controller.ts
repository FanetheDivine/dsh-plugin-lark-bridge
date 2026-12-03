/** 共享活跃任务状态控制器：按订阅按需拉取与轮询 `/lark-bridge/tasks`，供通知卡片实时判定任务是否已结束。 */
import { useSyncExternalStore } from 'react';

import { type ActiveTasksSnapshot, type ApiResult, fetchActiveTasks } from './api.ts';

/** 控制器依赖。 */
export interface TaskStatusControllerOptions {
  readonly fetchActiveTasks?: () => Promise<ApiResult<ActiveTasksSnapshot>>;
  /** 是否在有订阅者时自动发起拉取与轮询；SSR 环境可关闭。 */
  readonly autoPoll?: boolean;
  /** 轮询间隔，默认 3000 毫秒。 */
  readonly intervalMs?: number;
}

/** 初始快照：未加载完成时不判定任何任务已结束。 */
export const EMPTY_ACTIVE_TASKS: ActiveTasksSnapshot = {
  available: false,
  tasks: [],
};

/** 判断两份活跃任务快照内容是否一致，避免轮询无变化时触发组件重渲染。 */
function sameSnapshot(a: ActiveTasksSnapshot, b: ActiveTasksSnapshot): boolean {
  if (a.available !== b.available || a.tasks.length !== b.tasks.length) return false;
  for (let index = 0; index < a.tasks.length; index += 1) {
    const left = a.tasks[index];
    const right = b.tasks[index];
    if (
      left === undefined ||
      right === undefined ||
      left.id !== right.id ||
      left.title !== right.title ||
      left.sessionId !== right.sessionId
    ) {
      return false;
    }
  }
  return true;
}

/** 规范化接口返回的快照，过滤非法结构。 */
function normalizeSnapshot(value: unknown): ActiveTasksSnapshot | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const record = value as Record<string, unknown>;
  if (typeof record['available'] !== 'boolean' || !Array.isArray(record['tasks'])) {
    return undefined;
  }
  const tasks = record['tasks'].flatMap((item) => {
    if (typeof item !== 'object' || item === null) return [];
    const entry = item as Record<string, unknown>;
    if (
      typeof entry['id'] !== 'string' ||
      typeof entry['title'] !== 'string' ||
      typeof entry['sessionId'] !== 'string'
    ) {
      return [];
    }
    return [{ id: entry['id'], title: entry['title'], sessionId: entry['sessionId'] }];
  });
  return { available: record['available'], tasks };
}

/** 按需订阅的活跃任务控制器：仅在存在订阅者时拉取与轮询。 */
export class TaskStatusController {
  private readonly fetchTasks: () => Promise<ApiResult<ActiveTasksSnapshot>>;
  private readonly autoPoll: boolean;
  private readonly intervalMs: number;
  private snapshot: ActiveTasksSnapshot = EMPTY_ACTIVE_TASKS;
  private readonly listeners = new Set<() => void>();
  private timer: ReturnType<typeof setInterval> | undefined;
  private inFlight: Promise<void> | undefined;
  private generation = 0;
  private disposed = false;

  constructor(options: TaskStatusControllerOptions = {}) {
    this.fetchTasks = options.fetchActiveTasks ?? fetchActiveTasks;
    this.autoPoll = options.autoPoll ?? true;
    this.intervalMs = options.intervalMs ?? 3000;
  }

  /** 读取当前活跃任务快照。 */
  getSnapshot = (): ActiveTasksSnapshot => this.snapshot;

  /** 订阅快照变化；首个订阅者触发拉取与轮询，最后一个退订时停止轮询。 */
  subscribe = (listener: () => void): (() => void) => {
    if (this.disposed) return () => undefined;
    this.listeners.add(listener);
    if (this.autoPoll && this.listeners.size === 1) {
      this.startPolling();
    }
    return () => {
      this.listeners.delete(listener);
      if (this.listeners.size === 0) {
        this.stopPolling();
      }
    };
  };

  /** 手动刷新一次活跃任务快照；并发调用共享同一次请求。 */
  refresh(): Promise<void> {
    if (this.disposed) return Promise.resolve();
    if (this.inFlight !== undefined) return this.inFlight;
    const generation = this.generation;
    this.inFlight = this.fetchTasks()
      .then((result) => {
        if (this.disposed || generation !== this.generation || !result.ok) return;
        const normalized = normalizeSnapshot(result.data);
        if (normalized === undefined || sameSnapshot(this.snapshot, normalized)) return;
        this.snapshot = normalized;
        for (const listener of this.listeners) listener();
      })
      .finally(() => {
        if (generation === this.generation) {
          this.inFlight = undefined;
        }
      });
    return this.inFlight;
  }

  /** 停止轮询并清理所有订阅。 */
  dispose(): void {
    this.disposed = true;
    this.generation += 1;
    this.stopPolling();
    this.inFlight = undefined;
    this.listeners.clear();
  }

  private startPolling(): void {
    if (this.disposed || this.timer !== undefined) return;
    this.timer = setInterval(() => {
      void this.refresh();
    }, this.intervalMs);
    void this.refresh();
  }

  private stopPolling(): void {
    if (this.timer !== undefined) clearInterval(this.timer);
    this.timer = undefined;
  }
}

const NOOP_SUBSCRIBE = (): (() => void) => () => undefined;
const EMPTY_SNAPSHOT = (): ActiveTasksSnapshot => EMPTY_ACTIVE_TASKS;

/** 在 React 组件中订阅活跃任务快照；控制器缺席时返回不可用空快照。 */
export function useActiveTasks(controller?: TaskStatusController): ActiveTasksSnapshot {
  return useSyncExternalStore(
    controller === undefined ? NOOP_SUBSCRIBE : controller.subscribe,
    controller === undefined ? EMPTY_SNAPSHOT : controller.getSnapshot,
    controller === undefined ? EMPTY_SNAPSHOT : controller.getSnapshot,
  );
}
