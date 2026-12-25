// SA-调度会话 session_fork 工具单测：验证契约参数、latest-started 切点分叉、输入校验与异常分支。
import { ToolArgsError } from '@deepseek-ai/dsh-tools';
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

  it('缺失、非字符串或空白 session_id 抛出 ToolArgsError 且不调用 forkSession', async () => {
    const forkSession = vi.fn<SessionForkController['forkSession']>();
    const tool = buildSessionForkTool({ sessionController: makeController(forkSession) });

    for (const invalid of [
      {},
      { session_id: '' },
      { session_id: '   \t\n ' },
      { session_id: 123 as never },
      { session_id: null as never },
    ]) {
      await expect(tool.execute(invalid as never, {} as never)).rejects.toThrow(ToolArgsError);
    }
    expect(forkSession).not.toHaveBeenCalled();
  });

  it('执行前 AbortSignal 已中止时立即拒绝且不调用 forkSession', async () => {
    const forkSession = vi.fn<SessionForkController['forkSession']>();
    const tool = buildSessionForkTool({ sessionController: makeController(forkSession) });
    const controller = new AbortController();
    controller.abort(new Error('cancelled by caller'));

    await expect(
      tool.execute({ session_id: 'source-1' }, { signal: controller.signal } as never),
    ).rejects.toThrow('cancelled by caller');
    expect(forkSession).not.toHaveBeenCalled();
  });

  it('透传宿主分叉失败原因并保留源会话标识', async () => {
    const forkSession = vi
      .fn<SessionForkController['forkSession']>()
      .mockRejectedValueOnce(new Error('session "missing-1" not found'))
      .mockRejectedValueOnce('session "blank-1" has no started turn to fork from');
    const tool = buildSessionForkTool({ sessionController: makeController(forkSession) });

    await expect(tool.execute({ session_id: 'missing-1' }, {} as never)).rejects.toThrow(
      'Could not fork session \'missing-1\': session "missing-1" not found',
    );
    await expect(tool.execute({ session_id: 'blank-1' }, {} as never)).rejects.toThrow(
      'Could not fork session \'blank-1\': session "blank-1" has no started turn to fork from',
    );
  });
});
