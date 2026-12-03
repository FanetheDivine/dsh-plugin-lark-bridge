/**
 * `lark_notify` 的任务解析与活跃任务只读快照：读取调度工作区台账，取任务名与任务会话。
 * 不依赖 lark-super-agent 行，直接读状态文件与台账。导出 ResolvedTask、ActiveTasksSnapshot、resolveTask 与 readActiveTasks。
 */
import { BridgeError } from './errors.ts';
import { readBridgeState } from './lark-super-agent/bridge.ts';
import { readTaskState } from './lark-super-agent/notes.ts';
import { toHostWorkspacePath } from './workspace-path.ts';

/** 解析出的任务。 */
export interface ResolvedTask {
  readonly id: string;
  readonly title: string;
  readonly sessionId: string;
}

/** 调度工作区的活跃任务只读快照。 */
export interface ActiveTasksSnapshot {
  /** 调度工作区已配置且台账校验通过时为 true；为 false 时不判定任何任务已结束。 */
  readonly available: boolean;
  readonly tasks: readonly ResolvedTask[];
}

/**
 * 读取调度工作区的活跃任务列表。
 * @param home - 状态目录根，缺省取 `DSH_HOME`。
 * @returns 活跃任务快照；工作区未配置或台账校验失败时返回 `available: false`。
 */
export async function readActiveTasks(home?: string): Promise<ActiveTasksSnapshot> {
  const state = await readBridgeState(home);
  if (state.workspaceRoot === null) {
    return { available: false, tasks: [] };
  }
  const ledger = await readTaskState(toHostWorkspacePath(state.workspaceRoot));
  if (ledger.invalid === true) {
    return { available: false, tasks: [] };
  }
  return {
    available: true,
    tasks: ledger.tasks.map((task) => ({
      id: task.id,
      title: task.title,
      sessionId: task.sessionId,
    })),
  };
}

/**
 * 按 task_id 查找未结束任务。
 * @param taskId - 任务标识。
 * @param home - 状态目录根，缺省取 `DSH_HOME`。
 * @returns 任务标识、标题与任务会话标识。
 * @throws BridgeError `task-ledger-unavailable`（工作区或台账不可读）或 `task-not-found`。
 */
export async function resolveTask(taskId: string, home?: string): Promise<ResolvedTask> {
  const state = await readBridgeState(home);
  if (state.workspaceRoot === null) {
    throw new BridgeError('task-ledger-unavailable', '尚未配置调度工作区，无法查找任务');
  }
  const ledger = await readTaskState(toHostWorkspacePath(state.workspaceRoot));
  if (ledger.invalid === true) {
    throw new BridgeError('task-ledger-unavailable', '任务台账校验失败，无法查找任务');
  }
  const task = ledger.tasks.find((item) => item.id === taskId);
  if (task === undefined) {
    throw new BridgeError('task-not-found', `任务不存在或已结束：${taskId}`);
  }
  return { id: task.id, title: task.title, sessionId: task.sessionId };
}
