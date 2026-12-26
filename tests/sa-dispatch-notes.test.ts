// SA-调度会话的调度笔记工具与提示词规则测试：参数校验、契约转换、待建任务、任务级笔记与 429 覆盖规则。
import { ToolArgsError, type ToolDefinition } from '@deepseek-ai/dsh-tools';
import { describe, expect, it, vi } from 'vitest';

import type { LarkSuperAgentService } from '../src/lark-super-agent/api.ts';
import { apply } from '../src/sa-dispatch/index.ts';
import { SA_DISPATCH_PROMPT } from '../src/sa-dispatch/prompt.ts';
import type { Context } from '../src/types.ts';
import { makeCtx } from './helpers.ts';

function makeService() {
  return {
    taskModel: () => undefined,
    taskPreset: () => '',
    bridgeSessionId: vi.fn(),
    managedTask: vi.fn(),
    createTask: vi.fn(),
    setManagedSessionListener: vi.fn(),
    setTakeoverReporter: vi.fn(),
    assertDispatchable: vi.fn(),
    manageSession: vi.fn(),
    updateTask: vi.fn(),
    endTask: vi.fn(),
    pruneTasks: vi.fn(),
    restoreSession: vi.fn(),
    setWorkspaceNote: vi.fn(),
    removeWorkspaceNote: vi.fn(),
    listDispatchNotes: vi.fn(),
    addDispatchNote: vi.fn(),
    updateDispatchNote: vi.fn(),
    removeDispatchNote: vi.fn(),
    sendReport: vi.fn(),
    appendTaskLog: vi.fn(),
    taskLogContext: vi.fn(),
    notifyFailure: vi.fn(),
    notifyArchived: vi.fn(),
    notifyDeleted: vi.fn(),
  } satisfies LarkSuperAgentService;
}

function mount() {
  const base = makeCtx();
  const service = makeService();
  const injected = Object.assign(base, {
    larkSuperAgent: service,
    systemPrompt: { section: () => () => true },
  });
  const ctx = Object.assign(injected, {
    inject(_deps: string[], callback: (context: unknown) => void) {
      callback(injected);
      return () => true;
    },
  });
  apply(ctx as unknown as Context);
  return { service, tools: base._registeredTools as unknown as ToolDefinition[] };
}

function tool(tools: ToolDefinition[], toolName: string): ToolDefinition {
  const found = tools.find((entry) => entry.name === toolName);
  if (found === undefined) throw new Error(`missing tool ${toolName}`);
  return found;
}

function section(title: string): string {
  return SA_DISPATCH_PROMPT.split(`## ${title}\n`)[1]?.split('\n## ')[0] ?? '';
}

describe('SA-调度会话笔记工具与提示词规则', () => {
  it('dispatch_note_list 透传过滤条件并在台账损坏时返回 warning', async () => {
    const host = mount();
    host.service.listDispatchNotes.mockResolvedValueOnce({
      notes: [
        {
          id: 'note-20261219050000-a1b2',
          kind: 'global_note',
          title: '429 policy',
          content: 'Retry after 3m',
          createdAt: '2026-12-19T05:00:00.000+08:00',
          updatedAt: '2026-12-19T05:00:00.000+08:00',
        },
      ],
    });
    const ok = await tool(host.tools, 'dispatch_note_list').execute(
      { kind: 'global_note' },
      {} as never,
    );
    expect(host.service.listDispatchNotes).toHaveBeenCalledWith({ kind: 'global_note' });
    expect(ok).toMatchObject({ invalid: false, notes: [{ id: 'note-20261219050000-a1b2' }] });

    host.service.listDispatchNotes.mockResolvedValueOnce({ notes: [], invalid: true });
    const bad = await tool(host.tools, 'dispatch_note_list').execute({}, {} as never);
    expect(bad).toMatchObject({
      notes: [],
      invalid: true,
      warning: expect.stringContaining('dispatch-notes.json failed validation'),
    });
  });

  it('dispatch_note_add 校验三类字段约束并转换参数', async () => {
    const host = mount();
    host.service.addDispatchNote.mockResolvedValue({
      noteId: 'note-20261219050000-a1b2',
      kind: 'pending_task',
    });

    const res = await tool(host.tools, 'dispatch_note_add').execute(
      {
        kind: 'pending_task',
        title: 'Cloud check',
        content: 'Check after release',
        workspace_id: 'ws-1',
        trigger: 'After task A ends',
        message_id: 'om_1',
      },
      {} as never,
    );
    expect(host.service.addDispatchNote).toHaveBeenCalledWith({
      kind: 'pending_task',
      title: 'Cloud check',
      content: 'Check after release',
      workspaceId: 'ws-1',
      trigger: 'After task A ends',
      messageId: 'om_1',
    });
    expect(res).toEqual({ noteId: 'note-20261219050000-a1b2', kind: 'pending_task' });

    const add = tool(host.tools, 'dispatch_note_add');
    await expect(
      add.execute({ kind: 'task_note', title: 'Missing task', content: 'x' }, {} as never),
    ).rejects.toBeInstanceOf(ToolArgsError);
    await expect(
      add.execute(
        {
          kind: 'task_note',
          title: 'Bad ws',
          content: 'x',
          task_id: 'task-20261219000000-0001',
          workspace_id: 'ws-1',
        },
        {} as never,
      ),
    ).rejects.toBeInstanceOf(ToolArgsError);
    await expect(
      add.execute(
        {
          kind: 'pending_task',
          title: 'Bad task',
          content: 'x',
          task_id: 'task-20261219000000-0001',
        },
        {} as never,
      ),
    ).rejects.toBeInstanceOf(ToolArgsError);
    await expect(
      add.execute(
        { kind: 'global_note', title: 'Bad ws', content: 'x', workspace_id: 'ws-1' },
        {} as never,
      ),
    ).rejects.toBeInstanceOf(ToolArgsError);
    expect(host.service.addDispatchNote).toHaveBeenCalledTimes(1);
  });

  it('dispatch_note_update 要求至少一个字段并支持空串清空，dispatch_note_remove 代理删除', async () => {
    const host = mount();
    host.service.updateDispatchNote.mockResolvedValue({
      noteId: 'note-20261219050000-a1b2',
      updatedAt: '2026-12-19T05:05:00.000+08:00',
    });
    host.service.removeDispatchNote.mockResolvedValue({
      noteId: 'note-20261219050000-a1b2',
      removed: true,
    });

    const update = tool(host.tools, 'dispatch_note_update');
    await expect(
      update.execute({ note_id: 'note-20261219050000-a1b2' }, {} as never),
    ).rejects.toBeInstanceOf(ToolArgsError);

    const updated = await update.execute(
      { note_id: 'note-20261219050000-a1b2', title: 'Updated', trigger: '' },
      {} as never,
    );
    expect(host.service.updateDispatchNote).toHaveBeenCalledWith({
      noteId: 'note-20261219050000-a1b2',
      title: 'Updated',
      trigger: '',
    });
    expect(updated).toEqual({
      noteId: 'note-20261219050000-a1b2',
      updatedAt: '2026-12-19T05:05:00.000+08:00',
    });

    const removed = await tool(host.tools, 'dispatch_note_remove').execute(
      { note_id: 'note-20261219050000-a1b2' },
      {} as never,
    );
    expect(host.service.removeDispatchNote).toHaveBeenCalledWith('note-20261219050000-a1b2');
    expect(removed).toEqual({ noteId: 'note-20261219050000-a1b2', removed: true });
  });

  it('提示词覆盖待建任务、任务级特殊要求、429 笔记优先覆盖与 AGENTS.md 分工', () => {
    const respond = section('Respond to the user');
    expect(respond).toContain('dispatch_notes_snapshot');

    const answer = section('Answer questions about DSH yourself');
    expect(answer).toContain('dispatch_note_*');
    expect(answer).toContain('dispatch_note_list');

    const start = section('Start a task');
    expect(start).toContain('kind: "pending_task"');
    expect(start).toContain('dispatch_note_remove');

    const reports = section('Handle reports');
    expect(reports).toContain('dispatch_note_list');
    expect(reports).toContain('task_note overriding global_note');
    expect(reports).toContain('pending_task notes for any task waiting on this task');

    const other = section('Other messages from the service');
    expect(other).toContain('failure or 429 handling rule');
    expect(other).toContain('task_note over global_note');
    expect(other).toContain('follow the default rule');
    expect(other).toContain('without mentioning the failure, 429, rate limit, or error');

    const choose = section('Choose tasks');
    expect(choose).toContain('pending_task note');

    const notes = section('Notes');
    expect(notes).toContain('dispatch-notes.json only through dispatch_note_list');
    expect(notes).toContain('dispatch_notes_snapshot');
    expect(notes).toContain('automatically archived and restored with the task');
    expect(notes).toContain('AGENTS.md only for long-term stable conventions');
  });
});
