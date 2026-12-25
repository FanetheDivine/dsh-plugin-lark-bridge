/**
 * SA-调度会话的 `session_fork`：从源会话最末端创建分支会话，不自动加入任务台账。
 */
import { defineTool, ToolArgsError, type ToolDefinition } from '@deepseek-ai/dsh-tools';

/** 宿主会话控制服务的分叉最小接口。 */
export interface SessionForkController {
  forkSession(
    sessionId: never,
    plan: () => { readonly cut: { readonly kind: 'latest-started' } },
  ): Promise<{ readonly sessionId: string }>;
}

/** `session_fork` 工具的依赖。 */
export interface SessionForkDeps {
  readonly sessionController: SessionForkController;
}

const OUTPUT_SCHEMA = {
  type: 'object' as const,
  additionalProperties: false,
  properties: {
    sessionId: { type: 'string' as const, required: true as const },
  },
};

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** 构建 `session_fork` 工具定义。 */
export function buildSessionForkTool(deps: SessionForkDeps): ToolDefinition {
  const { sessionController } = deps;

  return defineTool({
    name: 'session_fork',
    description:
      'Fork an existing DSH session from its very end (latest started state) into a new independent session without interrupting the source session or adding the new session to the task ledger. Returns the new session id.',
    parameters: {
      session_id: {
        type: 'string',
        required: true,
        description: 'Existing source session id to fork from.',
      },
    },
    output: {
      schema: OUTPUT_SCHEMA,
      render: (args, value) => {
        const view = value as { readonly sessionId: string };
        const sourceId = typeof args.session_id === 'string' ? args.session_id.trim() : '';
        return [
          {
            type: 'text' as const,
            text: `forked session ${view.sessionId} from ${sourceId}`,
          },
        ];
      },
    },
    async execute(args, exec) {
      const sessionId = typeof args.session_id === 'string' ? args.session_id.trim() : '';
      if (sessionId === '') {
        throw new ToolArgsError(['session_id must not be empty']);
      }
      exec?.signal?.throwIfAborted();
      try {
        const forked = await sessionController.forkSession(sessionId as never, () => ({
          cut: { kind: 'latest-started' },
        }));
        return { sessionId: forked.sessionId };
      } catch (error) {
        exec?.signal?.throwIfAborted();
        throw new Error(`Could not fork session '${sessionId}': ${messageOf(error)}`);
      }
    },
  });
}
