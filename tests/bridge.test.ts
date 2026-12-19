// 事件桥测试：过滤、去重、静默窗口合批、按创建时间排序投递与生命周期。
import { EventEmitter } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { AuthSnapshot } from '../src/auth.ts';
import { acceptEvent, EventBridge, type FeishuEvent, formatLarkMessage } from '../src/bridge.ts';
import { StateStore } from '../src/state.ts';

const createdDirs: string[] = [];
const pendingStoreOps: Promise<unknown>[] = [];

async function freshDir(): Promise<string> {
  const dir = await mkdtemp(path.join(tmpdir(), 'lark-bridge-events-'));
  createdDirs.push(dir);
  return dir;
}

afterEach(async () => {
  await Promise.allSettled(pendingStoreOps.splice(0));
  await Promise.all(createdDirs.splice(0).map((dir) => rm(dir, { recursive: true, force: true })));
});

/** 就绪的鉴权快照。 */
function ready(): AuthSnapshot {
  return {
    cli: 'connected',
    bot: 'connected',
    user: 'connected',
    ready: true,
    appId: 'cli_x',
    userName: '袁',
    ownerOpenId: 'ou_1',
    checkedAt: 1,
    detail: undefined,
  };
}

/** 可控事件消费者。 */
function consumer() {
  const spawn = vi.fn(() => {
    const child = new EventEmitter() as EventEmitter & {
      stdout: PassThrough;
      stderr: PassThrough;
      kill: () => void;
    };
    child.kill = vi.fn();
    child.stdout = new PassThrough();
    child.stderr = new PassThrough();
    return child;
  });
  return { spawn };
}

/** 私聊事件。 */
function event(overrides: Partial<FeishuEvent> = {}): FeishuEvent {
  return {
    message_id: 'om_1',
    chat_type: 'p2p',
    sender_id: 'ou_1',
    sender_type: 'user',
    message_type: 'text',
    content: '你好',
    timestamp: '1730000000000',
    ...overrides,
  };
}

/** 测试用的静默窗口毫秒数：配合假时钟或异步栅栏验证合批边界。 */
const WINDOW_MS = 80;

/** 构造桥，并返回用于同步观测 markSeen 完成的异步栅栏。 */
async function bridge(
  auth: AuthSnapshot = ready(),
  workspaceReady = true,
  options: {
    injectImpl?: () => Promise<{ sessionId: string; created: boolean }>;
    json?: () => Promise<unknown>;
    windowMs?: number;
  } = {},
) {
  const dir = await freshDir();
  const store = new StateStore(path.join(dir, 'state.json'));
  const seenPromises = new Map<string, Promise<boolean>>();
  const origMarkSeen = store.markSeen.bind(store);
  store.markSeen = (id, createdAt) => {
    const task = origMarkSeen(id, createdAt);
    pendingStoreOps.push(task);
    if (!seenPromises.has(id)) seenPromises.set(id, task);
    return task;
  };
  const waitSeen = async (id: string) => {
    while (!seenPromises.has(id)) {
      await Promise.resolve();
    }
    await seenPromises.get(id);
    await new Promise<void>((resolve) => setImmediate(resolve));
  };
  const inject = vi.fn(options.injectImpl ?? (async () => ({ sessionId: 's1', created: true })));
  const logger = { info: vi.fn(), warn: vi.fn() };
  const json = vi.fn(options.json ?? (async () => ({ messages: [] })));
  const instance = new EventBridge({
    getCli: () => ({ spawn: vi.fn(), json }) as never,
    getAuth: () => auth,
    getWorkspaceReady: () => workspaceReady,
    store,
    sessions: { inject } as never,
    logger,
    messageWindowMs: options.windowMs ?? WINDOW_MS,
  });
  return { instance, inject, logger, store, json, waitSeen };
}

describe('EventBridge.start', () => {
  it('以 bot 身份消费事件且不指定档案', async () => {
    const { spawn } = consumer();
    const dir = await freshDir();
    const instance = new EventBridge({
      getCli: () => ({ spawn }) as never,
      getAuth: () => ready(),
      getWorkspaceReady: () => true,
      store: new StateStore(path.join(dir, 'state.json')),
      sessions: { inject: vi.fn() } as never,
      logger: { info: vi.fn(), warn: vi.fn() },
    });
    instance.sync(ready());
    instance.stop();
    expect(spawn).toHaveBeenCalledTimes(1);
    const args = spawn.mock.calls[0] as unknown as string[][];
    expect(args[0]).toEqual([
      'event',
      'consume',
      'im.message.receive_v1',
      '--as',
      'bot',
      '--quiet',
      '--timeout',
      '0',
    ]);
  });

  it('工作区无效时 start 不启动消费者', async () => {
    const { spawn } = consumer();
    const dir = await freshDir();
    const instance = new EventBridge({
      getCli: () => ({ spawn }) as never,
      getAuth: () => ready(),
      getWorkspaceReady: () => false,
      store: new StateStore(path.join(dir, 'state.json')),
      sessions: { inject: vi.fn() } as never,
      logger: { info: vi.fn(), warn: vi.fn() },
    });

    instance.start();

    expect(spawn).not.toHaveBeenCalled();
    expect(instance.running).toBe(false);
  });

  it('工作区无效时 sync 保持消费者运行', async () => {
    let workspaceReady = true;
    const { spawn } = consumer();
    const dir = await freshDir();
    const instance = new EventBridge({
      getCli: () => ({ spawn }) as never,
      getAuth: () => ready(),
      getWorkspaceReady: () => workspaceReady,
      store: new StateStore(path.join(dir, 'state.json')),
      sessions: { inject: vi.fn() } as never,
      logger: { info: vi.fn(), warn: vi.fn() },
    });
    instance.sync(ready());
    expect(instance.running).toBe(true);

    workspaceReady = false;
    instance.sync(ready());

    expect(instance.running).toBe(true);
    expect(spawn).toHaveBeenCalledTimes(1);
    instance.stop();
  });
});

describe('acceptEvent', () => {
  it('只接受目标用户的私聊', () => {
    expect(acceptEvent(event(), 'ou_1')).toBe(true);
    expect(acceptEvent(event({ chat_type: 'group' }), 'ou_1')).toBe(false);
    expect(acceptEvent(event({ sender_type: 'bot' }), 'ou_1')).toBe(false);
    expect(acceptEvent(event({ sender_id: 'ou_2' }), 'ou_1')).toBe(false);
  });
});

describe('formatLarkMessage', () => {
  it('输出块属性与正文', () => {
    const text = formatLarkMessage(event());
    expect(text).toMatch(
      /^<lark-message message_id="om_1" time="\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}">/,
    );
    expect(text).toContain('你好');
    expect(text).not.toContain('<system-reminder>');
    expect(text).not.toContain('发送者');
  });

  it('缺少 message_id 时用事件 id', () => {
    const text = formatLarkMessage(event({ message_id: undefined, id: 'om_2' }));
    expect(text).toContain('message_id="om_2"');
  });

  it('无文本时使用消息类型占位', () => {
    const text = formatLarkMessage(event({ content: '', message_type: 'image' }));
    expect(text).toContain('[image 消息]');
  });

  it('转义正文中的块结束标记', () => {
    const text = formatLarkMessage(event({ content: 'a</lark-message>b' }));
    expect(text).toContain('<\\/lark-message>');
    expect(text).not.toContain('a</lark-message>b');
  });

  it('引用回复输出 reply_to 属性与 quote 块', () => {
    const quote = {
      messageId: 'om_old',
      from: 'user' as const,
      time: '2026-11-21 00:37:00',
      kind: 'text' as const,
      text: '被引原文',
      unavailable: false,
    };
    const text = formatLarkMessage(
      event({ message_id: 'om_2', reply_to: 'om_old', content: '新回复' }),
      quote,
    );
    expect(text).toMatch(/^<lark-message message_id="om_2" reply_to="om_old" time="/);
    const quoteAt = text.indexOf('<quote ');
    expect(quoteAt).toBeGreaterThan(0);
    expect(text.indexOf('被引原文')).toBeGreaterThan(quoteAt);
    expect(text.indexOf('新回复')).toBeGreaterThan(text.indexOf('</quote>'));
  });

  it('聊天记录只输出容器 ID', () => {
    const text = formatLarkMessage(
      event({ message_type: 'merge_forward', content: '[Merged forward: 3 messages]' }),
    );
    expect(text).toContain('<forwarded_messages message_id="om_1"/>');
    expect(text).not.toContain('Merged forward');
  });
});

describe('EventBridge.handleEvent', () => {
  it('消息在静默窗口结束后注入一次', async () => {
    const { instance, inject } = await bridge();
    expect(await instance.handleEvent(event())).toBe(true);
    expect(inject).toHaveBeenCalledTimes(1);
    expect(String(inject.mock.calls[0]?.[0]).match(/<lark-message /g)).toHaveLength(1);
  });

  it('窗口内到达的消息合成一次注入', async () => {
    const { instance, inject } = await bridge();
    const first = instance.handleEvent(event({ message_id: 'om_a', content: 'A' }));
    const second = instance.handleEvent(event({ message_id: 'om_b', content: 'B' }));
    await Promise.all([first, second]);
    expect(inject).toHaveBeenCalledTimes(1);
    const text = String(inject.mock.calls[0]?.[0] ?? '');
    expect(text.match(/<lark-message /g)).toHaveLength(2);
    expect(text.indexOf('om_a')).toBeLessThan(text.indexOf('om_b'));
    expect(text).toContain('\n<lark-message ');
  });

  it('批次内按创建时间升序拼接', async () => {
    const { instance, inject } = await bridge();
    const now = Date.now();
    const late = instance.handleEvent(
      event({ message_id: 'om_late', timestamp: String(now + 2_000), content: 'LATE' }),
    );
    const early = instance.handleEvent(
      event({ message_id: 'om_early', timestamp: String(now + 1_000), content: 'EARLY' }),
    );
    await Promise.all([late, early]);
    expect(inject).toHaveBeenCalledTimes(1);
    const text = String(inject.mock.calls[0]?.[0] ?? '');
    expect(text.indexOf('om_early')).toBeLessThan(text.indexOf('om_late'));
  });

  it('窗口内到达的第二条消息重置计时', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const { instance, inject, waitSeen } = await bridge(ready(), true, { windowMs: 80 });
      const first = instance.handleEvent(event({ message_id: 'om_a', content: 'A' }));
      await waitSeen('om_a');
      await vi.advanceTimersByTimeAsync(60);
      const second = instance.handleEvent(event({ message_id: 'om_b', content: 'B' }));
      await waitSeen('om_b');
      await vi.advanceTimersByTimeAsync(60);
      expect(inject).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(30);
      await Promise.all([first, second]);
      expect(inject).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('引用读取较慢时仍与转发消息合批', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      let releaseQuote!: () => void;
      const quoteGate = new Promise<void>((resolve) => {
        releaseQuote = resolve;
      });
      let notifyQuoteStarted!: () => void;
      const quoteStarted = new Promise<void>((resolve) => {
        notifyQuoteStarted = resolve;
      });
      const { instance, inject, waitSeen } = await bridge(ready(), true, {
        json: async () => {
          notifyQuoteStarted();
          await quoteGate;
          return {
            messages: [
              {
                message_id: 'om_forward',
                msg_type: 'text',
                content: '转发内容',
                create_time: '2026-12-03 16:41',
                sender: { sender_type: 'user' },
              },
            ],
          };
        },
      });
      const forward = instance.handleEvent(
        event({ message_id: 'om_forward', timestamp: String(Date.now()), content: '转发内容' }),
      );
      await waitSeen('om_forward');
      await vi.advanceTimersByTimeAsync(WINDOW_MS / 2);
      const comment = instance.handleEvent(
        event({
          message_id: 'om_comment',
          timestamp: String(Date.now() + 500),
          content: '评论',
          reply_to: 'om_forward',
        }),
      );
      await quoteStarted;
      releaseQuote();
      await vi.runAllTimersAsync();
      await Promise.all([forward, comment]);
      expect(inject).toHaveBeenCalledTimes(1);
      const text = String(inject.mock.calls[0]?.[0] ?? '');
      expect(text.match(/<lark-message /g)).toHaveLength(2);
      expect(text).not.toContain('<quote');
    } finally {
      vi.useRealTimers();
    }
  });

  it('注入进行中到达的消息进入下一批', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      let release: (() => void) | undefined;
      let notifyFirstInject!: () => void;
      const firstInjectStarted = new Promise<void>((resolve) => {
        notifyFirstInject = resolve;
      });
      let notifySecondInject!: () => void;
      const secondInjectStarted = new Promise<void>((resolve) => {
        notifySecondInject = resolve;
      });
      let call = 0;
      const { instance, inject, waitSeen } = await bridge(ready(), true, {
        injectImpl: () => {
          call += 1;
          if (call === 1) {
            notifyFirstInject();
            return new Promise((resolve) => {
              release = () => resolve({ sessionId: 's1', created: true });
            });
          }
          notifySecondInject();
          return Promise.resolve({ sessionId: 's1', created: true });
        },
      });
      const first = instance.handleEvent(event({ message_id: 'om_a', content: 'A' }));
      await waitSeen('om_a');
      await vi.advanceTimersByTimeAsync(WINDOW_MS + 10);
      await firstInjectStarted;

      const second = instance.handleEvent(event({ message_id: 'om_b', content: 'B' }));
      await waitSeen('om_b');
      await vi.advanceTimersByTimeAsync(WINDOW_MS + 10);
      expect(inject).toHaveBeenCalledTimes(1);

      release?.();
      await secondInjectStarted;
      await Promise.all([first, second]);
      expect(inject).toHaveBeenCalledTimes(2);
      expect(String(inject.mock.calls[1]?.[0]).match(/<lark-message /g)).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('整批注入失败只记录一次并继续', async () => {
    let fail = true;
    const { instance, inject, logger } = await bridge(ready(), true, {
      injectImpl: async () => {
        if (fail) throw new Error('workspace-unregistered');
        return { sessionId: 's1', created: true };
      },
    });
    const first = instance.handleEvent(event({ message_id: 'om_a', content: 'A' }));
    const second = instance.handleEvent(event({ message_id: 'om_b', content: 'B' }));
    await Promise.all([first, second]);
    expect(inject).toHaveBeenCalledTimes(1);
    const failed = logger.warn.mock.calls
      .map((call) => String(call[0]))
      .find((line) => line.includes('failed 2 message'));
    expect(failed).toContain('om_a@');
    expect(failed).toContain('om_b@');
    fail = false;
    expect(await instance.handleEvent(event({ message_id: 'om_c', content: 'C' }))).toBe(true);
    expect(inject).toHaveBeenCalledTimes(2);
  });

  it('重复消息只入队一次', async () => {
    const { instance, inject } = await bridge();
    expect(await instance.handleEvent(event({ message_id: 'om_a' }))).toBe(true);
    expect(await instance.handleEvent(event({ message_id: 'om_a' }))).toBe(false);
    expect(inject).toHaveBeenCalledTimes(1);
    expect(String(inject.mock.calls[0]?.[0]).match(/<lark-message /g)).toHaveLength(1);
  });

  it('停止时清空待注入队列', async () => {
    let release: (() => void) | undefined;
    let call = 0;
    const { instance, inject, logger, waitSeen } = await bridge(ready(), true, {
      injectImpl: () => {
        call += 1;
        if (call === 1) {
          return new Promise((resolve) => {
            release = () => resolve({ sessionId: 's1', created: true });
          });
        }
        return Promise.resolve({ sessionId: 's1', created: true });
      },
    });
    const first = instance.handleEvent(event({ message_id: 'om_a' }));
    await vi.waitFor(() => expect(inject).toHaveBeenCalledTimes(1));
    const second = instance.handleEvent(event({ message_id: 'om_b' }));
    await waitSeen('om_b');
    instance.stop();
    release?.();
    await Promise.all([first, second]);
    expect(inject).toHaveBeenCalledTimes(1);
    const dropped = logger.warn.mock.calls
      .map((call) => String(call[0]))
      .find((line) => line.includes('dropped 1 queued message'));
    expect(dropped).toContain('om_b@');
  });

  it('早于监听启动的消息被过滤', async () => {
    const { spawn } = consumer();
    const dir = await freshDir();
    const inject = vi.fn(async () => ({ sessionId: 's1', created: true }));
    const logger = { info: vi.fn(), warn: vi.fn() };
    const instance = new EventBridge({
      getCli: () => ({ spawn }) as never,
      getAuth: () => ready(),
      getWorkspaceReady: () => true,
      store: new StateStore(path.join(dir, 'state.json')),
      sessions: { inject } as never,
      logger,
    });
    instance.start();
    const old = String(Date.now() - 60_000);
    expect(await instance.handleEvent(event({ message_id: 'om_old', timestamp: old }))).toBe(false);
    expect(inject).not.toHaveBeenCalled();
    const filtered = logger.warn.mock.calls
      .map((call) => String(call[0]))
      .find((line) => line.includes('filtered om_old'));
    expect(filtered).toMatch(/created=\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/);
    expect(filtered).toMatch(/received=\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}/);
    instance.stop();
  });

  it('鉴权未就绪时记录丢弃', async () => {
    const { instance, inject, logger } = await bridge({
      ...ready(),
      ready: false,
      user: 'disconnected',
    });
    expect(await instance.handleEvent(event())).toBe(false);
    expect(inject).not.toHaveBeenCalled();
    expect(logger.warn.mock.calls.some((call) => String(call[0]).includes('auth not ready'))).toBe(
      true,
    );
  });

  it('工作区无效时注入失败并记录，不创建会话', async () => {
    const { instance, inject, logger } = await bridge(ready(), false, {
      injectImpl: async () => {
        throw new Error('workspace-unregistered');
      },
    });
    expect(await instance.handleEvent(event())).toBe(true);
    expect(inject).toHaveBeenCalledTimes(1);
    expect(
      logger.warn.mock.calls.some((call) => String(call[0]).includes('failed 1 message')),
    ).toBe(true);
  });

  it('忽略群聊、bot 消息与其他用户', async () => {
    const { instance, inject } = await bridge();
    expect(await instance.handleEvent(event({ chat_type: 'group' }))).toBe(false);
    expect(await instance.handleEvent(event({ sender_type: 'bot' }))).toBe(false);
    expect(await instance.handleEvent(event({ sender_id: 'ou_2' }))).toBe(false);
    expect(inject).not.toHaveBeenCalled();
  });

  it('缺少消息标识时丢弃', async () => {
    const { instance, inject } = await bridge();
    expect(await instance.handleEvent(event({ message_id: '', id: '' }))).toBe(false);
    expect(inject).not.toHaveBeenCalled();
  });

  it('引用回复读取被引消息后只注入一次', async () => {
    const { instance, inject, json } = await bridge(ready(), true, {
      json: async () => ({
        messages: [
          {
            message_id: 'om_old',
            msg_type: 'text',
            content: '被引原文',
            create_time: '2026-11-21 00:37',
            sender: { sender_type: 'user' },
          },
        ],
      }),
    });
    expect(await instance.handleEvent(event({ reply_to: 'om_old' }))).toBe(true);
    expect(inject).toHaveBeenCalledTimes(1);
    const block = inject.mock.calls[0]?.[0] ?? '';
    expect(block).toContain('<quote message_id="om_old" from="user"');
    expect(block).toContain('被引原文');
    expect(json.mock.calls[0]?.[0]).toContain('user');
  });

  it('同一批内的引用回复省略引用块', async () => {
    const { instance, inject } = await bridge(ready(), true, {
      json: async () => ({
        messages: [
          {
            message_id: 'om_forward',
            msg_type: 'merge_forward',
            content: '[Merged forward: 1 messages]',
            create_time: '2026-12-03 15:34',
            sender: { sender_type: 'user' },
          },
        ],
      }),
    });
    const forward = instance.handleEvent(
      event({ message_id: 'om_forward', message_type: 'merge_forward', content: '占位' }),
    );
    const comment = instance.handleEvent(
      event({
        message_id: 'om_comment',
        timestamp: String(Date.now() + 1_000),
        content: '先读评论',
        reply_to: 'om_forward',
      }),
    );
    await Promise.all([forward, comment]);
    expect(inject).toHaveBeenCalledTimes(1);
    const text = String(inject.mock.calls[0]?.[0] ?? '');
    expect(text.match(/<lark-message /g)).toHaveLength(2);
    expect(text).toContain('<forwarded_messages message_id="om_forward"/>');
    expect(text).toContain('reply_to="om_forward"');
    expect(text).toContain('先读评论');
    expect(text).not.toContain('<quote');
  });

  it('引用读取失败仍注入并记录警告', async () => {
    const { instance, inject, logger } = await bridge(ready(), true, {
      json: async () => {
        throw new Error('mget failed');
      },
    });
    expect(await instance.handleEvent(event({ reply_to: 'om_missing' }))).toBe(true);
    const block = inject.mock.calls[0]?.[0] ?? '';
    expect(block).toContain('[引用内容读取失败]');
    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('cannot read quoted message om_missing'),
    );
  });
});
