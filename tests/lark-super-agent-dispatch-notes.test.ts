// 调度笔记持久化与服务层测试：三类条目校验、空串清空、损坏容错、任务归档/恢复联动与服务代理。
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { runGit } from '../src/lark-super-agent/git.ts';
import {
  ARCHIVED_TASK_NOTES,
  DISPATCH_NOTES_FILE,
  NotesStore,
  readDispatchNotesState,
} from '../src/lark-super-agent/notes.ts';
import { type ContextLike, SuperAgentService } from '../src/lark-super-agent/service.ts';

const directories: string[] = [];

async function temporaryDirectory(): Promise<string> {
  const directory = await mkdtemp(join(tmpdir(), 'lark-dispatch-notes-'));
  directories.push(directory);
  return directory;
}

async function exists(path: string): Promise<boolean> {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function newTask(store: NotesStore, sessionId: string, title = sessionId): Promise<string> {
  const { taskId } = await store.createTask({
    title,
    sessionId,
    workspaceId: 'workspace-a',
    cwd: `/work/${sessionId}`,
    message: { text: '开始' },
  });
  return taskId;
}

async function bridgeHome(workspaceRoot: string, sessionId = 'dispatch'): Promise<string> {
  const home = await temporaryDirectory();
  await mkdir(join(home, 'lark-bridge'), { recursive: true });
  await writeFile(
    join(home, 'lark-bridge', 'state.json'),
    JSON.stringify({ workspaceRoot, sessionId }),
    'utf8',
  );
  return home;
}

function makeContext(services: Record<string, unknown>): ContextLike {
  return {
    get: ((name: string) => services[name]) as ContextLike['get'],
    logger: { warn: () => undefined },
  };
}

beforeAll(async () => {
  await runGit(['--version']);
  process.env.GIT_CONFIG_COUNT = '2';
  process.env.GIT_CONFIG_KEY_0 = 'user.name';
  process.env.GIT_CONFIG_VALUE_0 = 'Lark Super Agent Test';
  process.env.GIT_CONFIG_KEY_1 = 'user.email';
  process.env.GIT_CONFIG_VALUE_1 = 'lark-super-agent@example.invalid';
});

afterEach(async () => {
  await Promise.all(
    directories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })),
  );
});

describe('dispatch notes store & service', { timeout: 30000 }, () => {
  it('支持待建任务、任务级笔记与全局笔记的增删改查、约束校验与空串清空', async () => {
    const root = await temporaryDirectory();
    const store = new NotesStore(root);
    const taskId = await newTask(store, 'session-n1', '排查 A');

    const pending = await store.createDispatchNote({
      kind: 'pending_task',
      title: '  稍后检查云端发布  ',
      content: '等任务 A 完成后检查发布状态\n不要遗漏日志',
      workspaceId: 'ws-cloud',
      trigger: '任务 A 完成后',
      messageId: 'om_pending',
    });
    expect(pending.noteId).toMatch(/^note-\d{14}-[0-9a-f]{4}$/);
    expect(pending.kind).toBe('pending_task');

    const taskNote = await store.createDispatchNote({
      kind: 'task_note',
      title: '特殊通知要求',
      content: '只汇报阻塞和最终结果',
      taskId,
      trigger: '收到进度报告时',
      messageId: 'om_task_note',
    });
    expect(taskNote.kind).toBe('task_note');

    const globalNote = await store.createDispatchNote({
      kind: 'global_note',
      title: '429 处理策略',
      content: '遇到 429 自动等待 3 分钟后重试，最多 3 次',
    });
    expect(globalNote.kind).toBe('global_note');

    const all = await store.listDispatchNotes();
    expect(all.invalid).toBeUndefined();
    expect(all.notes).toHaveLength(3);
    expect(
      (await store.listDispatchNotes({ kind: 'pending_task' })).notes.map((n) => n.id),
    ).toEqual([pending.noteId]);
    expect((await store.listDispatchNotes({ taskId })).notes.map((n) => n.id)).toEqual([
      taskNote.noteId,
    ]);
    expect((await runGit(['log', '-1', '--pretty=%s'], root)).stdout.trim()).toBe(
      `lark-super-agent: add dispatch note ${globalNote.noteId}`,
    );

    await expect(
      store.createDispatchNote({ kind: 'task_note', title: '缺少任务', content: 'x' }),
    ).rejects.toThrow(/task_note requires taskId/);
    await expect(
      store.createDispatchNote({
        kind: 'task_note',
        title: '不存在任务',
        content: 'x',
        taskId: 'task-20261219000000-0000',
      }),
    ).rejects.toThrow(/task not found/);
    await expect(
      store.createDispatchNote({ kind: 'pending_task', title: '非法绑定', content: 'x', taskId }),
    ).rejects.toThrow(/pending_task must not set taskId/);
    await expect(
      store.createDispatchNote({
        kind: 'global_note',
        title: '非法工作区',
        content: 'x',
        workspaceId: 'ws-1',
      }),
    ).rejects.toThrow(/global_note must not set workspaceId/);

    const updated = await store.updateDispatchNote({
      noteId: pending.noteId,
      title: '检查云端发布 V2',
      workspaceId: '',
      trigger: '',
      messageId: '',
    });
    expect(updated.noteId).toBe(pending.noteId);
    const reloaded = (await readDispatchNotesState(root)).notes.find(
      (n) => n.id === pending.noteId,
    );
    expect(reloaded).toMatchObject({ id: pending.noteId, title: '检查云端发布 V2' });
    expect(reloaded?.workspaceId).toBeUndefined();
    expect(reloaded?.trigger).toBeUndefined();
    expect(reloaded?.messageId).toBeUndefined();

    await expect(
      store.updateDispatchNote({ noteId: globalNote.noteId, workspaceId: 'ws-1' }),
    ).rejects.toThrow(/global_note must not set workspaceId/);
    await expect(store.updateDispatchNote({ noteId: globalNote.noteId })).rejects.toThrow(
      /needs at least one change/,
    );

    await expect(store.removeDispatchNote('note-20261219000000-0000')).resolves.toEqual({
      noteId: 'note-20261219000000-0000',
      removed: false,
    });
    await expect(store.removeDispatchNote(pending.noteId)).resolves.toEqual({
      noteId: pending.noteId,
      removed: true,
    });
    expect((await readDispatchNotesState(root)).notes.map((n) => n.id)).toEqual([
      taskNote.noteId,
      globalNote.noteId,
    ]);
  });

  it('endTask 自动归档关联 task_note，restoreTask 同步恢复并拒绝 id 冲突', async () => {
    const root = await temporaryDirectory();
    const store = new NotesStore(root);
    const taskA = await newTask(store, 'session-a');
    const taskB = await newTask(store, 'session-b');

    const noteA = await store.createDispatchNote({
      kind: 'task_note',
      title: 'A 延迟指令',
      content: '验证通过后发布',
      taskId: taskA,
      trigger: '验证通过',
    });
    const noteB = await store.createDispatchNote({
      kind: 'task_note',
      title: 'B 特殊要求',
      content: '遇到 429 直接换模型',
      taskId: taskB,
    });
    const pending = await store.createDispatchNote({
      kind: 'pending_task',
      title: '待建任务 C',
      content: '等 A 完成后建 C',
    });
    const globalNote = await store.createDispatchNote({
      kind: 'global_note',
      title: '全局 429',
      content: '等 2 分钟重试',
    });

    await store.endTask(taskA, 'session_archived');

    expect((await readDispatchNotesState(root)).notes.map((n) => n.id)).toEqual([
      noteB.noteId,
      pending.noteId,
      globalNote.noteId,
    ]);
    const archivedNotesPath = join(root, 'archive', taskA, ARCHIVED_TASK_NOTES);
    expect(await exists(archivedNotesPath)).toBe(true);
    const archivedJson = JSON.parse(await readFile(archivedNotesPath, 'utf8')) as {
      version: number;
      notes: { id: string }[];
    };
    expect(archivedJson.version).toBe(1);
    expect(archivedJson.notes.map((n) => n.id)).toEqual([noteA.noteId]);

    const archivedA = await store.latestArchivedTask('session-a');
    expect(archivedA?.id).toBe(taskA);
    if (archivedA === undefined) throw new Error('expected archivedA');
    await store.restoreTask(archivedA);
    expect(await exists(archivedNotesPath)).toBe(false);
    expect((await readDispatchNotesState(root)).notes.map((n) => n.id)).toContain(noteA.noteId);

    // 活跃台账已有同 id 笔记时拒绝覆盖
    await store.endTask(taskA, 'session_archived');
    const archivedAgain = await store.latestArchivedTask('session-a');
    if (archivedAgain === undefined) throw new Error('expected archivedAgain');
    const activeBefore = await readDispatchNotesState(root);
    const cloned = JSON.parse(await readFile(archivedNotesPath, 'utf8')) as {
      notes: typeof activeBefore.notes;
    };
    await writeFile(
      join(root, DISPATCH_NOTES_FILE),
      JSON.stringify({ version: 1, notes: [...activeBefore.notes, ...cloned.notes] }),
      'utf8',
    );
    await expect(store.restoreTask(archivedAgain)).rejects.toThrow(/colliding with an active note/);
    expect(await exists(archivedNotesPath)).toBe(true);

    // 历史无归档笔记的任务正常恢复
    const taskC = await newTask(store, 'session-c');
    await store.endTask(taskC, 'session_archived');
    expect(await exists(join(root, 'archive', taskC, ARCHIVED_TASK_NOTES))).toBe(false);
    const archivedC = await store.latestArchivedTask('session-c');
    if (archivedC === undefined) throw new Error('expected archivedC');
    await expect(store.restoreTask(archivedC)).resolves.toEqual({ taskId: taskC });
  });

  it('dispatch-notes.json 损坏时读返回 invalid、改删报错、新增覆盖且不阻断 endTask', async () => {
    const root = await temporaryDirectory();
    const store = new NotesStore(root);
    const taskId = await newTask(store, 'session-corrupt');
    const path = join(root, DISPATCH_NOTES_FILE);

    await writeFile(path, '{ broken json\n', 'utf8');
    expect(await readDispatchNotesState(root)).toEqual({ version: 1, notes: [], invalid: true });
    expect(await store.listDispatchNotes()).toEqual({ notes: [], invalid: true });
    await expect(
      store.updateDispatchNote({ noteId: 'note-20261219000000-0001', title: 'x' }),
    ).rejects.toThrow(/failed validation/);
    await expect(store.removeDispatchNote('note-20261219000000-0001')).rejects.toThrow(
      /failed validation/,
    );

    await expect(store.endTask(taskId, 'completed')).resolves.toEqual({ taskId });

    const created = await store.createDispatchNote({
      kind: 'global_note',
      title: '恢复后的规则',
      content: '正常写入',
    });
    const state = await readDispatchNotesState(root);
    expect(state.invalid).toBeUndefined();
    expect(state.notes.map((n) => n.id)).toEqual([created.noteId]);
  });

  it('SuperAgentService 代理调度笔记增删改查，并在 restoreSession 时同步恢复关联笔记', async () => {
    const root = await temporaryDirectory();
    const home = await bridgeHome(root, 'dispatch');
    const archived = new Set<string>();
    const pinned: string[] = [];
    const registry = {
      get archivedSessionIds() {
        return [...archived];
      },
      unarchiveSession: vi.fn(async (id: string) => {
        archived.delete(id);
      }),
      pinSession: vi.fn(async (id: string) => {
        pinned.push(id);
      }),
    };
    const service = new SuperAgentService(makeContext({ workspaceRegistry: registry }), { home });
    const { taskId } = await service.createTask({
      title: 'Worker',
      sessionId: 'worker-notes',
      workspaceId: 'workspace-a',
      cwd: '/project',
      message: { text: 'start' },
    });

    const taskNote = await service.addDispatchNote({
      kind: 'task_note',
      title: '延迟操作',
      content: '完成后提醒用户验收',
      taskId,
    });
    const globalNote = await service.addDispatchNote({
      kind: 'global_note',
      title: '429 规则',
      content: '等待 2 分钟后重试',
    });

    expect((await service.listDispatchNotes({ taskId })).notes.map((n) => n.id)).toEqual([
      taskNote.noteId,
    ]);
    await service.updateDispatchNote({ noteId: globalNote.noteId, content: '等待 5 分钟后重试' });
    expect((await service.listDispatchNotes({ kind: 'global_note' })).notes[0]?.content).toBe(
      '等待 5 分钟后重试',
    );

    archived.add('worker-notes');
    await service.endTask(taskId, 'session_archived');
    expect((await service.listDispatchNotes({ taskId })).notes).toEqual([]);

    const restored = await service.restoreSession('worker-notes', { pin: true });
    expect(restored).toEqual({
      sessionId: 'worker-notes',
      taskId,
      taskRestored: true,
      pinned: true,
    });
    expect((await service.listDispatchNotes({ taskId })).notes.map((n) => n.id)).toEqual([
      taskNote.noteId,
    ]);

    await expect(service.removeDispatchNote(globalNote.noteId)).resolves.toEqual({
      noteId: globalNote.noteId,
      removed: true,
    });
  });
});
