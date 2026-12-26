/**
 * 调度笔记快照注入器：调度会话新建或发生上下文压缩后，在下一次 pre-step 自动注入一次活跃笔记快照。
 * 常规未压缩轮次不重复注入，空台账时不注入。导出 DISPATCH_NOTES_SOURCE_KIND 与 DispatchNotesInjector。
 */
import { createUserMessage } from '@deepseek-ai/dsh-llm';
import type { UserMessage } from '@deepseek-ai/dsh-llm/types';

import type { DispatchNote, LarkSuperAgentService } from '../api.ts';
import { dispatchNotesSnapshot } from '../blocks.ts';

declare module '@deepseek-ai/dsh-llm/types' {
  interface MessageSourceMap {
    'lark-dispatch-notes': {
      kind: 'lark-dispatch-notes';
    };
  }
}

/** 调度笔记快照消息的来源标识。 */
export const DISPATCH_NOTES_SOURCE_KIND = 'lark-dispatch-notes';

/** 读取表层所需的最小会话结构。 */
export interface NotesSessionLike {
  readonly surface?: {
    readonly nodes?: Iterable<number>;
    readonly replaceGeneration?: number;
  };
  eventAt?(seq: never): unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** 判断一条消息是否为调度笔记快照。 */
export function isDispatchNotesMessage(message: unknown): boolean {
  if (!isRecord(message)) return false;
  const source = isRecord(message.source) ? message.source : undefined;
  return source?.kind === DISPATCH_NOTES_SOURCE_KIND;
}

/** 判断调度会话表层是否已包含调度笔记快照。 */
export function surfaceHasDispatchNotes(session: NotesSessionLike | undefined): boolean {
  const nodes = session?.surface?.nodes;
  if (nodes === undefined || typeof session?.eventAt !== 'function') return false;
  for (const seq of nodes) {
    const event = session.eventAt(seq as never);
    if (isRecord(event) && event.type === 'user/message' && isDispatchNotesMessage(event.data)) {
      return true;
    }
  }
  return false;
}

/** 构造一条调度笔记快照用户消息。 */
export function createDispatchNotesMessage(notes: readonly DispatchNote[]): UserMessage {
  return createUserMessage({
    content: [{ type: 'text', text: dispatchNotesSnapshot(notes) }],
    source: { kind: DISPATCH_NOTES_SOURCE_KIND },
  });
}

/** 新建会话与压缩后自动注入一次活跃调度笔记快照。 */
export class DispatchNotesInjector {
  private readonly service: LarkSuperAgentService;
  /** 记录空台账时已检查过的表层 replaceGeneration，避免同代次常规轮次新增笔记后意外注入。 */
  private readonly emptyGeneration = new Map<string, number>();

  constructor(service: LarkSuperAgentService) {
    this.service = service;
  }

  /**
   * 构造本次 pre-step 需注入的调度笔记快照消息；无需注入时返回 undefined。
   */
  async build(
    sessionId: string,
    session: NotesSessionLike | undefined,
  ): Promise<UserMessage | undefined> {
    if (surfaceHasDispatchNotes(session)) {
      this.emptyGeneration.delete(sessionId);
      return undefined;
    }
    const generation = session?.surface?.replaceGeneration;
    if (generation !== undefined && this.emptyGeneration.get(sessionId) === generation) {
      return undefined;
    }
    const { notes } = await this.service.listDispatchNotes();
    if (notes.length === 0) {
      if (generation !== undefined) this.emptyGeneration.set(sessionId, generation);
      return undefined;
    }
    this.emptyGeneration.delete(sessionId);
    return createDispatchNotesMessage(notes);
  }
}
