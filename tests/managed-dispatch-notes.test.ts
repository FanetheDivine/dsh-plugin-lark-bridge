// 调度笔记快照自动注入测试：新建会话、常规轮次不重复、压缩后重注、空台账跳过、非调度会话与插入顺序。
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createUserMessage, type UserMessage } from '@deepseek-ai/dsh-llm';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

import { runGit } from '../src/lark-super-agent/git.ts';
import { apply } from '../src/lark-super-agent/index.ts';
import { DISPATCH_NOTES_SOURCE_KIND } from '../src/lark-super-agent/managed/dispatch-notes-injector.ts';
import type { SuperAgentService } from '../src/lark-super-agent/service.ts';
import { LARK_SOURCE } from '../src/message.ts';
import { createReminderMessage } from '../src/reminder.ts';
import type { Context } from '../src/types.ts';
import { makeCtx } from './helpers.ts';

type RowCtx = ReturnType<typeof makeCtx>;

interface Decision {
  kind: string;
  messages: UserMessage[];
}

let home: string;
let root: string;

beforeAll(async () => {
  await runGit(['--version']);
  process.env.GIT_CONFIG_COUNT = '2';
  process.env.GIT_CONFIG_KEY_0 = 'user.name';
  process.env.GIT_CONFIG_VALUE_0 = 'Lark Super Agent Test';
  process.env.GIT_CONFIG_KEY_1 = 'user.email';
  process.env.GIT_CONFIG_VALUE_1 = 'lark-super-agent@example.invalid';
});

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), 'dispatch-notes-home-'));
  root = mkdtempSync(join(tmpdir(), 'dispatch-notes-root-'));
  process.env['DSH_HOME'] = home;
  mkdirSync(join(home, 'lark-bridge'), { recursive: true });
  writeFileSync(
    join(home, 'lark-bridge', 'state.json'),
    JSON.stringify({ workspaceRoot: root, sessionId: 'dispatch' }),
    'utf8',
  );
});

afterEach(() => {
  rmSync(home, { recursive: true, force: true });
  rmSync(root, { recursive: true, force: true });
  delete process.env['DSH_HOME'];
});

function startRow() {
  const base = makeCtx();
  const provided: Array<[string, unknown]> = [];
  const ctx = Object.assign(base, {
    provide(name: string, value: unknown) {
      provided.push([name, value]);
      return () => undefined;
    },
    inject(deps: string[], callback: (scoped: unknown) => void) {
      if (deps.every((dep) => base.get(dep) !== undefined)) callback(ctx);
      return () => true;
    },
  });
  apply(ctx as unknown as Context);
  return { base: base as RowCtx, service: provided[0]?.[1] as SuperAgentService };
}

function larkMessage(text = '你好'): UserMessage {
  return createUserMessage({
    content: [{ type: 'text', text: `<lark-message message_id="om_1">\n${text}\n</lark-message>` }],
    source: LARK_SOURCE,
  });
}

function makeDispatchSession(id = 'dispatch') {
  const events: unknown[] = [];
  let surfaceNodes: number[] = [];
  let replaceGeneration = 0;
  return {
    push(message: UserMessage) {
      const seq = events.length;
      events.push({ type: 'user/message', seq, data: message });
      surfaceNodes.push(seq);
    },
    compact() {
      replaceGeneration += 1;
      const summarySeq = events.length;
      events.push({
        type: 'user/message',
        seq: summarySeq,
        data: createUserMessage({
          content: [{ type: 'text', text: 'compaction summary' }],
          source: { kind: 'user' },
        }),
      });
      surfaceNodes = [summarySeq];
    },
    session: {
      id,
      get seq() {
        return events.length;
      },
      surface: {
        get nodes() {
          return surfaceNodes;
        },
        get replaceGeneration() {
          return replaceGeneration;
        },
      },
      eventAt: (seq: number) => events[seq],
    },
  };
}

async function runPreStep(
  base: RowCtx,
  session: ReturnType<typeof makeDispatchSession>['session'],
  messages: UserMessage[],
  step = 1,
): Promise<Decision> {
  const listeners = (base._onCallbacks.get('agent/pre-step') ?? []) as Array<
    (payload: unknown, next: () => Promise<Decision>) => Promise<Decision>
  >;
  const invoke = (index: number): Promise<Decision> => {
    const listener = listeners[index];
    if (listener === undefined) return Promise.resolve({ kind: 'enter', messages });
    return listener({ agent: { session }, step }, () => invoke(index + 1));
  };
  return invoke(0);
}

describe('dispatch notes snapshot injection', { timeout: 30000 }, () => {
  it('新建调度会话自动注入一次快照，排在桥接提醒之后、lark-message 之前；常规轮次不重复；压缩后重新注入', async () => {
    const { base, service } = startRow();
    await service.addDispatchNote({
      kind: 'global_note',
      title: '429 policy',
      content: 'Wait 3 minutes and retry up to 3 times',
    });

    const host = makeDispatchSession();
    const reminder = createReminderMessage();
    const first = await runPreStep(base, host.session, [reminder, larkMessage()]);
    const notesMsgs = first.messages.filter(
      (m) => (m.source as { kind?: string }).kind === DISPATCH_NOTES_SOURCE_KIND,
    );
    expect(notesMsgs).toHaveLength(1);
    expect(first.messages[0]).toBe(reminder);
    expect(first.messages.at(-1)?.source).toEqual(LARK_SOURCE);
    const firstText = (notesMsgs[0]?.content[0] as { text?: string } | undefined)?.text ?? '';
    expect(firstText).toContain('<dispatch_notes_snapshot>');
    expect(firstText).toContain('429 policy');

    // 落盘到表层后，常规未压缩轮次不再重复注入
    for (const msg of first.messages) host.push(msg);
    const second = await runPreStep(base, host.session, [larkMessage('下一条')]);
    expect(
      second.messages.filter(
        (m) => (m.source as { kind?: string }).kind === DISPATCH_NOTES_SOURCE_KIND,
      ),
    ).toHaveLength(0);

    // 压缩替换表层后，新增的笔记随新快照自动注入一次
    await service.addDispatchNote({
      kind: 'pending_task',
      title: 'Post-compaction pending task',
      content: 'Create after user confirms workspace',
    });
    host.compact();
    const afterCompact = await runPreStep(base, host.session, [larkMessage('压缩后')]);
    const refreshed = afterCompact.messages.filter(
      (m) => (m.source as { kind?: string }).kind === DISPATCH_NOTES_SOURCE_KIND,
    );
    expect(refreshed).toHaveLength(1);
    const refreshedText = (refreshed[0]?.content[0] as { text?: string } | undefined)?.text ?? '';
    expect(refreshedText).toContain('Post-compaction pending task');
  });

  it('空台账不注入，同表层代次新增笔记后常规轮次不误注，压缩后再注入', async () => {
    const { base, service } = startRow();
    const host = makeDispatchSession();

    const first = await runPreStep(base, host.session, [larkMessage()]);
    expect(
      first.messages.filter(
        (m) => (m.source as { kind?: string }).kind === DISPATCH_NOTES_SOURCE_KIND,
      ),
    ).toHaveLength(0);
    for (const msg of first.messages) host.push(msg);

    // 常规轮次新增一条笔记：未发生压缩不主动注入
    await service.addDispatchNote({
      kind: 'global_note',
      title: 'New rule',
      content: 'Keep quiet on minor updates',
    });
    const nextNormal = await runPreStep(base, host.session, [larkMessage('第二条')]);
    expect(
      nextNormal.messages.filter(
        (m) => (m.source as { kind?: string }).kind === DISPATCH_NOTES_SOURCE_KIND,
      ),
    ).toHaveLength(0);

    // 发生压缩后自动注入一次
    host.compact();
    const afterCompact = await runPreStep(base, host.session, [larkMessage('压缩后')]);
    expect(
      afterCompact.messages.filter(
        (m) => (m.source as { kind?: string }).kind === DISPATCH_NOTES_SOURCE_KIND,
      ),
    ).toHaveLength(1);
  });

  it('注入消息未写入表层（请求失败）时下次 pre-step 继续注入；非调度会话不注入', async () => {
    const { base, service } = startRow();
    await service.addDispatchNote({
      kind: 'global_note',
      title: 'Keep retrying',
      content: 'Wait and retry on 429',
    });

    const dispatchHost = makeDispatchSession('dispatch');
    const attempt1 = await runPreStep(base, dispatchHost.session, [larkMessage()]);
    expect(
      attempt1.messages.filter(
        (m) => (m.source as { kind?: string }).kind === DISPATCH_NOTES_SOURCE_KIND,
      ),
    ).toHaveLength(1);

    // 模拟请求失败未写入表层 -> 下次仍注入
    const attempt2 = await runPreStep(base, dispatchHost.session, [larkMessage()]);
    expect(
      attempt2.messages.filter(
        (m) => (m.source as { kind?: string }).kind === DISPATCH_NOTES_SOURCE_KIND,
      ),
    ).toHaveLength(1);

    // 非调度会话不注入
    const workerHost = makeDispatchSession('worker');
    const workerDecision = await runPreStep(base, workerHost.session, [larkMessage()]);
    expect(
      workerDecision.messages.filter(
        (m) => (m.source as { kind?: string }).kind === DISPATCH_NOTES_SOURCE_KIND,
      ),
    ).toHaveLength(0);
  });
});
