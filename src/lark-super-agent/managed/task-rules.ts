/**
 * S：被管理会话的提问以它作答的指令，告知本轮最后一段输出文本将反馈给用户，要求提供充足背景与详细问题并结束本轮。
 * 导出 TASK_RULES_SOURCE_KIND、TASK_RULES_TEXT 与任务提醒的识别与构造。
 */
import { createUserMessage } from '@deepseek-ai/dsh-llm';
import type { UserMessage } from '@deepseek-ai/dsh-llm/types';

/** 提醒消息的来源标识。 */
export const TASK_RULES_SOURCE_KIND = 'lark-task-rules';

/** 提问工具的返回正文；也用于已在等待的提问被取消后的提醒。 */
export const TASK_RULES_TEXT = `This session is managed by the dispatch session. No user answer was received. Do not call ask_user_question again.

The last text you output in this turn will be sent back to the user. Provide sufficient background and detailed questions in that final text, then end this turn.

The user reads your final text away from this session and may not remember this task. Make it self-contained:
- The task goal and current state: what is done, what you tried, and what blocks you.
- Each question in detail, its options and their implications, and your recommendation where appropriate.

Put everything the user needs to decide into your final text, then end this turn without further tool calls or extra follow-up messages.`;

declare module '@deepseek-ai/dsh-llm/types' {
  interface MessageSourceMap {
    'lark-task-rules': {
      kind: 'lark-task-rules';
      form: 'notice';
    };
  }
}

/** 构造一条内容为 S 的用户消息。 */
export function taskRulesMessage(): UserMessage {
  return createUserMessage({
    content: [{ type: 'text', text: TASK_RULES_TEXT }],
    source: { kind: TASK_RULES_SOURCE_KIND, form: 'notice' },
  });
}

/** 本批消息中是否已包含 S。 */
export function hasTaskRules(messages: readonly UserMessage[]): boolean {
  return messages.some((message) => message.source.kind === TASK_RULES_SOURCE_KIND);
}
