// SA-调度会话 session_fork 工具单测：验证契约参数、latest-started 切点分叉与输出渲染。
import { describe, expect, it, vi } from 'vitest';

import {
  buildSessionForkTool,
  type SessionForkController,
} from '../src/sa-dispatch/session-fork.ts';

function makeController(
  forkSession = vi.fn<SessionForkController['forkSession']>(async () => ({
    sessionId: 'forked-1',
  })),
): SessionForkController {
  return { forkSession };
}

describe('SA-调度会话 session_fork', () => {
  it('只声明必填 session_id 参数，不声明 title 参数', () => {
    const tool = buildSessionForkTool({ sessionController: makeController() });

    expect(tool.name).toBe('session_fork');
    expect(tool.parameters).toMatchObject({
      type: 'object',
      required: ['session_id'],
      properties: {
        session_id: { type: 'string' },
      },
    });
    expect(Object.keys(tool.parameters.properties ?? {})).toEqual(['session_id']);
  });

  it('以 latest-started 切点从源会话最末端 Fork，仅返回 sessionId 并渲染摘要', async () => {
    const forkSession = vi.fn<SessionForkController['forkSession']>(async (_id, plan) => {
      const resolved = await plan({} as never);
      expect(resolved).toEqual({ cut: { kind: 'latest-started' } });
      return { sessionId: 'forked-session-1' };
    });
    const tool = buildSessionForkTool({ sessionController: makeController(forkSession) });

    const result = await tool.execute({ session_id: '  source-session-1  ' }, {} as never);

    expect(forkSession).toHaveBeenCalledTimes(1);
    expect(forkSession).toHaveBeenCalledWith('source-session-1', expect.any(Function));
    expect(result).toEqual({ sessionId: 'forked-session-1' });
    expect(tool.output?.render?.({ session_id: 'source-session-1' }, result, {} as never)).toEqual([
      { type: 'text', text: 'forked session forked-session-1 from source-session-1' },
    ]);
  });
});
