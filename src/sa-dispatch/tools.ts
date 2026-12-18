/** SA-调度会话的工具：任务维护、会话管理、工作区笔记与调度笔记。参数与结果的契约转换只在这里做。 */
import { defineTool, ToolArgsError } from '@deepseek-ai/dsh-tools';

import {
  DISPATCH_NOTE_KINDS,
  type LarkSuperAgentService,
  type TaskStatus,
} from '../lark-super-agent/api.ts';
import type { Context } from '../types.ts';

export type DispatchContext = Context & { readonly larkSuperAgent: LarkSuperAgentService };

const STATUS_VALUES: readonly TaskStatus[] = ['in_progress', 'waiting_user', 'failed'];

function renderJson(value: unknown) {
  return [{ type: 'text' as const, text: JSON.stringify(value) ?? 'null' }];
}

/** 注册任务、会话管理、工作区笔记与调度笔记工具。 */
export function registerDispatchTools(ctx: DispatchContext): void {
  const service = ctx.larkSuperAgent;

  ctx.tools.register(
    defineTool({
      name: 'task_update',
      description:
        'Update an unfinished task: its status, title, or messages. Ending a task needs task_end.',
      parameters: {
        task_id: { type: 'string', required: true, description: 'Existing task id.' },
        status: {
          type: 'string',
          enum: [...STATUS_VALUES],
          description:
            'in_progress while work continues, waiting_user when the report asks the user for a decision or confirmation, failed when the session failed a turn.',
        },
        add_message: {
          type: 'object',
          additionalProperties: false,
          description: 'A follow-up, supplement, or answer to append to the task.',
          properties: {
            text: { type: 'string', required: true, description: 'Message text.' },
            message_id: { type: 'string', description: 'Optional remote message id.' },
          },
        },
        title: { type: 'string', description: 'Replacement task title.' },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            taskId: { type: 'string', required: true },
            status: { type: 'string', required: true, enum: [...STATUS_VALUES] },
          },
        },
        render: (_args, value) => renderJson(value),
      },
      execute: (args) => {
        if (
          args.status === undefined &&
          args.add_message === undefined &&
          args.title === undefined
        ) {
          throw new ToolArgsError([
            'task_update needs at least one of status, add_message, or title',
          ]);
        }
        return service.updateTask({
          taskId: args.task_id,
          ...(args.status === undefined ? {} : { status: args.status }),
          ...(args.title === undefined ? {} : { title: args.title }),
          ...(args.add_message === undefined
            ? {}
            : {
                addMessage: {
                  text: args.add_message.text,
                  ...(args.add_message.message_id === undefined
                    ? {}
                    : { messageId: args.add_message.message_id }),
                },
              }),
        });
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'task_end',
      description: 'End a task and archive it with its reports. The session stays unarchived.',
      parameters: {
        task_id: { type: 'string', required: true, description: 'Existing task id.' },
        reason: {
          type: 'string',
          required: true,
          enum: ['completed', 'cancelled'],
          description:
            'completed after the user confirms the task is done. cancelled when the user asks to finish or cancel it.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: { taskId: { type: 'string', required: true } },
        },
        render: (_args, value) => renderJson(value),
      },
      execute: async (args) => {
        const { taskId } = await service.endTask(args.task_id, args.reason);
        return { taskId };
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'session_manage',
      description:
        'Manage an existing session: create its task, named from the session title, so its turn reports and follow-ups reach the user through this session.',
      parameters: {
        session_id: { type: 'string', required: true, description: 'Existing session id.' },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            sessionId: { type: 'string', required: true },
            taskId: { type: 'string', required: true },
            title: { type: 'string', required: true },
          },
        },
        render: (_args, value) => renderJson(value),
      },
      execute: (args, exec) => service.manageSession(args.session_id, exec.signal),
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'session_unmanage',
      description: 'Stop managing a session: end its task and keep the session.',
      parameters: {
        session_id: { type: 'string', required: true, description: 'Managed session id.' },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            sessionId: { type: 'string', required: true },
            taskId: { type: 'string', required: true },
          },
        },
        render: (_args, value) => renderJson(value),
      },
      execute: async (args) => {
        const task = await service.managedTask(args.session_id);
        if (task === undefined) {
          throw new Error(`session ${args.session_id} is not managed`);
        }
        await service.endTask(task.id, 'unmanaged');
        return { sessionId: args.session_id, taskId: task.id };
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'session_restore',
      description:
        'Restore an archived session: unarchive it, restore the task that its archive ended with its reports and task log, and pin it again. Use this instead of session_archive remove: true when the session should return as a managed task.',
      parameters: {
        session_id: { type: 'string', required: true, description: 'Archived session id.' },
        pin: {
          type: 'boolean',
          description: 'Pin the restored session again. Defaults to true.',
        },
      },
      output: {
        schema: { type: 'json' as const },
        render: (_args, value) => renderJson(value),
      },
      execute: async (args) => {
        const restored = await service.restoreSession(args.session_id, {
          pin: args.pin !== false,
        });
        return {
          sessionId: restored.sessionId,
          ...(restored.taskId === undefined ? {} : { taskId: restored.taskId }),
          taskRestored: restored.taskRestored,
          pinned: restored.pinned,
          ...(restored.warning === undefined ? {} : { warning: restored.warning }),
        };
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'workspace_note_set',
      description:
        'Create or replace a workspace note. Registered notes also authorize dispatching into that workspace.',
      parameters: {
        workspace_id: {
          type: 'string',
          required: true,
          description: 'Existing workspace id from the host workspace registry.',
        },
        summary: {
          type: 'string',
          required: true,
          description: 'Concise description of the project in this workspace.',
        },
        keywords: {
          type: 'array',
          required: true,
          items: { type: 'string' },
          description: 'Keywords used to match user tasks to this workspace.',
        },
        notes: {
          type: 'string',
          description: 'Optional additional guidance for workspace selection.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            workspaceId: { type: 'string', required: true },
            created: { type: 'boolean', required: true },
          },
        },
        render: (_args, value) => renderJson(value),
      },
      execute: (args) =>
        service.setWorkspaceNote({
          workspaceId: args.workspace_id,
          summary: args.summary,
          keywords: args.keywords,
          ...(args.notes === undefined ? {} : { notes: args.notes }),
        }),
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'workspace_note_remove',
      description: 'Remove a workspace note and revoke dispatch authorization for that workspace.',
      parameters: {
        workspace_id: {
          type: 'string',
          required: true,
          description: 'Workspace id whose note should be removed.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            workspaceId: { type: 'string', required: true },
            removed: { type: 'boolean', required: true },
          },
        },
        render: (_args, value) => renderJson(value),
      },
      execute: (args) => service.removeWorkspaceNote(args.workspace_id),
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'dispatch_note_list',
      description:
        'List active dispatch notes (pending tasks, task-scoped notes, and global notes). Optionally filter by kind or task_id.',
      parameters: {
        kind: {
          type: 'string',
          enum: [...DISPATCH_NOTE_KINDS],
          description: 'Optional note kind filter: pending_task, task_note, or global_note.',
        },
        task_id: {
          type: 'string',
          description: 'Optional task id filter for task_note entries.',
        },
      },
      output: {
        schema: { type: 'json' as const },
        render: (_args, value) => renderJson(value),
      },
      execute: async (args) => {
        const result = await service.listDispatchNotes({
          ...(args.kind === undefined ? {} : { kind: args.kind }),
          ...(args.task_id === undefined ? {} : { taskId: args.task_id }),
        });
        if (result.invalid === true) {
          return {
            notes: [],
            invalid: true,
            warning:
              'dispatch-notes.json failed validation; its notes are unreadable until overwritten by dispatch_note_add or fixed',
          };
        }
        return {
          notes: result.notes.map((note) => ({
            id: note.id,
            kind: note.kind,
            title: note.title,
            content: note.content,
            ...(note.taskId === undefined ? {} : { taskId: note.taskId }),
            ...(note.workspaceId === undefined ? {} : { workspaceId: note.workspaceId }),
            ...(note.trigger === undefined ? {} : { trigger: note.trigger }),
            ...(note.messageId === undefined ? {} : { messageId: note.messageId }),
            createdAt: note.createdAt,
            updatedAt: note.updatedAt,
          })),
          invalid: false,
        };
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'dispatch_note_add',
      description:
        'Add a dispatch note to dispatch-notes.json: a pending task that cannot be created yet, a task-scoped requirement/deferred instruction/memo, or a global operational rule (such as 429 handling).',
      parameters: {
        kind: {
          type: 'string',
          required: true,
          enum: [...DISPATCH_NOTE_KINDS],
          description:
            'pending_task for tasks held before creation, task_note for a specific unfinished task, global_note for cross-task rules or memos.',
        },
        title: {
          type: 'string',
          required: true,
          description: 'Concise single-line title for the note.',
        },
        content: {
          type: 'string',
          required: true,
          description: 'Full note text (multi-line allowed).',
        },
        task_id: {
          type: 'string',
          description: 'Required for task_note (must be an unfinished task id); omit otherwise.',
        },
        workspace_id: {
          type: 'string',
          description: 'Optional target workspace id for pending_task; omit otherwise.',
        },
        trigger: {
          type: 'string',
          description: 'Optional condition or timing that activates this note or pending task.',
        },
        message_id: {
          type: 'string',
          description: 'Optional remote Lark message id associated with this note.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            noteId: { type: 'string', required: true },
            kind: { type: 'string', required: true, enum: [...DISPATCH_NOTE_KINDS] },
          },
        },
        render: (_args, value) => renderJson(value),
      },
      execute: (args) => {
        if (args.kind === 'task_note') {
          if (args.task_id === undefined || args.task_id.trim() === '') {
            throw new ToolArgsError(['task_note requires task_id']);
          }
          if (args.workspace_id !== undefined) {
            throw new ToolArgsError(['task_note must not set workspace_id']);
          }
        } else {
          if (args.task_id !== undefined) {
            throw new ToolArgsError([`${args.kind} must not set task_id`]);
          }
          if (args.kind === 'global_note' && args.workspace_id !== undefined) {
            throw new ToolArgsError(['global_note must not set workspace_id']);
          }
        }
        return service.addDispatchNote({
          kind: args.kind,
          title: args.title,
          content: args.content,
          ...(args.task_id === undefined ? {} : { taskId: args.task_id }),
          ...(args.workspace_id === undefined ? {} : { workspaceId: args.workspace_id }),
          ...(args.trigger === undefined ? {} : { trigger: args.trigger }),
          ...(args.message_id === undefined ? {} : { messageId: args.message_id }),
        });
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'dispatch_note_update',
      description:
        'Update an active dispatch note: its title, content, workspace_id, trigger, or message_id. Pass an empty string for workspace_id, trigger, or message_id to clear it.',
      parameters: {
        note_id: { type: 'string', required: true, description: 'Existing dispatch note id.' },
        title: { type: 'string', description: 'Replacement single-line title.' },
        content: { type: 'string', description: 'Replacement note text.' },
        workspace_id: {
          type: 'string',
          description: 'Replacement workspace id for pending_task, or empty string to clear.',
        },
        trigger: {
          type: 'string',
          description: 'Replacement trigger condition, or empty string to clear.',
        },
        message_id: {
          type: 'string',
          description: 'Replacement remote Lark message id, or empty string to clear.',
        },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            noteId: { type: 'string', required: true },
            updatedAt: { type: 'string', required: true },
          },
        },
        render: (_args, value) => renderJson(value),
      },
      execute: (args) => {
        if (
          args.title === undefined &&
          args.content === undefined &&
          args.workspace_id === undefined &&
          args.trigger === undefined &&
          args.message_id === undefined
        ) {
          throw new ToolArgsError([
            'dispatch_note_update needs at least one of title, content, workspace_id, trigger, or message_id',
          ]);
        }
        return service.updateDispatchNote({
          noteId: args.note_id,
          ...(args.title === undefined ? {} : { title: args.title }),
          ...(args.content === undefined ? {} : { content: args.content }),
          ...(args.workspace_id === undefined ? {} : { workspaceId: args.workspace_id }),
          ...(args.trigger === undefined ? {} : { trigger: args.trigger }),
          ...(args.message_id === undefined ? {} : { messageId: args.message_id }),
        });
      },
    }),
  );

  ctx.tools.register(
    defineTool({
      name: 'dispatch_note_remove',
      description:
        'Remove a resolved, completed, or cancelled dispatch note from dispatch-notes.json.',
      parameters: {
        note_id: { type: 'string', required: true, description: 'Dispatch note id to remove.' },
      },
      output: {
        schema: {
          type: 'object',
          additionalProperties: false,
          properties: {
            noteId: { type: 'string', required: true },
            removed: { type: 'boolean', required: true },
          },
        },
        render: (_args, value) => renderJson(value),
      },
      execute: (args) => service.removeDispatchNote(args.note_id),
    }),
  );
}
