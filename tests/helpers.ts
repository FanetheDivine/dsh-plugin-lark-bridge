// 单元测试公共设施：最小后端 ctx 模拟、热重载引用与配置表单 scope 桩。
import type {
  SettingsFormPathOp,
  SettingsFormScope,
  SettingsFormScopeSnapshot,
} from '@deepseek-ai/dsh-client-ui-primitives/client';

import type { Context } from '../src/types.ts';

/**
 * 可编程后端 ctx 模拟：记录 tools.register / tools.include / ctx.on / logger 调用，
 * 测试据此断言 apply 的工具注册、事件监听、服务提供与日志输出。
 */
export function makeCtx(options: { services?: Record<string, unknown> } = {}) {
  const services = new Map<string, unknown>(Object.entries(options.services ?? {}));
  const onCallbacks = new Map<string, ((...args: unknown[]) => unknown)[]>();
  const registeredTools: unknown[] = [];
  const includedRegistries = new Set<{
    get(name: string, scope?: unknown): unknown;
    getAll(scope?: unknown): readonly unknown[];
  }>();
  const activeTools = new Set<unknown>();
  const effectDisposers: Array<() => void> = [];
  const loggerCalls: Array<{ level: 'debug' | 'info' | 'warn'; args: unknown[] }> = [];
  const logger = {
    debug: (...args: unknown[]) => {
      loggerCalls.push({ level: 'debug', args });
    },
    info: (...args: unknown[]) => {
      loggerCalls.push({ level: 'info', args });
    },
    warn: (...args: unknown[]) => {
      loggerCalls.push({ level: 'warn', args });
    },
  };
  const ctx = {
    logger,
    tools: {
      register: (def: unknown) => {
        registeredTools.push(def);
        activeTools.add(def);
        return () => {
          activeTools.delete(def);
        };
      },
      include: (registry: {
        get(name: string, scope?: unknown): unknown;
        getAll(scope?: unknown): readonly unknown[];
      }) => {
        const defs = [...registry.getAll()];
        for (const def of defs) {
          registeredTools.push(def);
          activeTools.add(def);
        }
        includedRegistries.add(registry);
        return () => {
          includedRegistries.delete(registry);
          for (const def of defs) activeTools.delete(def);
        };
      },
    },
    effect(fn: () => unknown) {
      const disposer = fn();
      if (typeof disposer === 'function') effectDisposers.push(disposer as () => void);
      return () => true;
    },
    on(type: string, fn: (...args: unknown[]) => unknown) {
      let list = onCallbacks.get(type);
      if (!list) {
        list = [];
        onCallbacks.set(type, list);
      }
      list.push(fn);
      return () => true;
    },
    get(name: string) {
      return services.get(name);
    },
    provide(name: string, value: unknown) {
      services.set(name, value);
      return () => {
        if (services.get(name) === value) services.delete(name);
      };
    },
    _onCallbacks: onCallbacks,
    _registeredTools: registeredTools,
    /** 按 agent 求值工具可见性：先派发 agent/created，再查询包含的 AgentToolRegistry。 */
    _toolWhen: async (name: string, context: unknown): Promise<boolean> => {
      const agent = (context as { agent?: unknown } | undefined)?.agent;
      if (agent === undefined) return false;
      for (const fn of onCallbacks.get('agent/created') ?? []) {
        await fn({ agent });
      }
      for (const registry of includedRegistries) {
        if (registry.get(name, agent as never) !== undefined) return true;
      }
      if (includedRegistries.size > 0) return false;
      return [...activeTools].some((tool) => (tool as { name?: string }).name === name);
    },
    _services: services,
    _activeTools: activeTools,
    /** 触发某事件的全部监听。 */
    _emit: (type: string, ...args: unknown[]) => {
      for (const fn of onCallbacks.get(type) ?? []) fn(...args);
    },
    /** 模拟插件卸载：执行全部 effect 清理函数。 */
    _dispose: () => {
      for (const fn of effectDisposers.splice(0)) fn();
    },
    _loggerCalls: loggerCalls,
  };
  return ctx as unknown as Context & {
    _onCallbacks: Map<string, ((...args: unknown[]) => unknown)[]>;
    _registeredTools: Array<{ name?: string; description?: string }>;
    _toolWhen: (name: string, context: unknown) => Promise<boolean>;
    _activeTools: Set<{ name?: string; description?: string }>;
    _emit: (type: string, ...args: unknown[]) => void;
    _dispose: () => void;
    _loggerCalls: Array<{ level: 'debug' | 'info' | 'warn'; args: unknown[] }>;
  };
}

/** 热重载引用：`.get()` 读取实时值，`set` 模拟宿主写入新值。 */
export interface FakeVolatile<T> {
  get(): T;
  set(value: T): void;
}

/** 构造一个热重载引用。 */
export function volatile<T>(initial: T): FakeVolatile<T> {
  let value = initial;
  return {
    get: () => value,
    set: (next) => {
      value = next;
    },
  };
}

/** 宿主配置表单的假实现：可写入快照、记录写操作并控制提交结果。 */
export interface FakeConfigFormScope<T> {
  scope: SettingsFormScope<T>;
  /** 每次 `mutate` 提交的写操作。 */
  writes: SettingsFormPathOp[][];
  /** 替换宿主快照并通知订阅者。 */
  publish(next?: Partial<SettingsFormScopeSnapshot<T>>): void;
  /** 当前的订阅者数量。 */
  subscriberCount(): number;
}

/**
 * 构造一个宿主配置表单。
 * @param initial - 初始快照字段，`status` 默认 `ready`、`writable` 默认 `true`、`mutateResult` 默认 `true`。
 */
export function makeConfigFormScope<T>(initial: {
  value?: T | undefined;
  base?: unknown;
  user?: unknown;
  status?: 'loading' | 'ready' | 'unavailable';
  writable?: boolean;
  revision?: number | undefined;
  mutateResult?: boolean;
}): FakeConfigFormScope<T> {
  let snapshot: SettingsFormScopeSnapshot<T> = {
    status: initial.status ?? 'ready',
    value: initial.value,
    base: initial.base,
    user: initial.user,
    writable: initial.writable ?? true,
    revision: initial.revision ?? 1,
  };
  const listeners = new Set<() => void>();
  const writes: SettingsFormPathOp[][] = [];
  const mutateResult = initial.mutateResult ?? true;
  return {
    scope: {
      getSnapshot: () => snapshot,
      subscribe: (listener) => {
        listeners.add(listener);
        return () => {
          listeners.delete(listener);
        };
      },
      mutate: async (ops) => {
        writes.push([...ops]);
        return mutateResult;
      },
    },
    writes,
    publish: (next) => {
      snapshot = { ...snapshot, ...next };
      for (const listener of listeners) listener();
    },
    subscriberCount: () => listeners.size,
  };
}
