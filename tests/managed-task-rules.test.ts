// S 正文测试：作为提问的回答，告知本轮最后一段文本反馈用户并要求自足提问后结束本轮。
import { describe, expect, it } from 'vitest';

import {
  hasTaskRules,
  TASK_RULES_SOURCE_KIND,
  TASK_RULES_TEXT,
  taskRulesMessage,
} from '../src/lark-super-agent/managed/task-rules.ts';

describe('TASK_RULES_TEXT', () => {
  it('明确告知未收到回答、本轮最后一段文本将反馈用户、提供背景与详细问题并结束本轮', () => {
    expect(TASK_RULES_TEXT).toContain('No user answer was received.');
    expect(TASK_RULES_TEXT).toContain('Do not call ask_user_question again.');
    expect(TASK_RULES_TEXT).toContain(
      'The last text you output in this turn will be sent back to the user.',
    );
    expect(TASK_RULES_TEXT).toContain(
      'Provide sufficient background and detailed questions in that final text, then end this turn.',
    );
  });

  it('要求最终文本自足：任务目标、当前进展、阻塞点与详细问题选项', () => {
    expect(TASK_RULES_TEXT).toContain('may not remember this task');
    expect(TASK_RULES_TEXT).toContain('The task goal and current state');
    expect(TASK_RULES_TEXT).toContain('Each question in detail, its options');
    expect(TASK_RULES_TEXT).toContain('end this turn without further tool calls');
  });

  it('不再提及 send_report、card 或被拦截问题清单', () => {
    expect(TASK_RULES_TEXT).not.toContain('send_report');
    expect(TASK_RULES_TEXT).not.toContain('Blocked questions');
    expect(TASK_RULES_TEXT).not.toMatch(/card/i);
  });
});

describe('taskRulesMessage', () => {
  it('正文为 S，来源为 lark-task-rules', () => {
    const message = taskRulesMessage();
    const block = message.content[0] as { type: string; text?: string } | undefined;
    expect(block?.text).toBe(TASK_RULES_TEXT);
    expect(message.source.kind).toBe(TASK_RULES_SOURCE_KIND);
    expect(hasTaskRules([message])).toBe(true);
    expect(hasTaskRules([])).toBe(false);
  });
});
