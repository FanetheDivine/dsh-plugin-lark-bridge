/**
 * 共享类型：再导出宿主类型。
 * 全部为 type-only 导入，编译后不留运行时依赖。
 */

import type { Context, Events, Volatile } from '@deepseek-ai/cordis';
// Type-only：拉取 loader/volatile-update 事件声明。
import type {} from '@deepseek-ai/cordis-plugin-loader';
// Type-only：拉取 ctx.agents 服务与 Agent 类型。
import type { Agent } from '@deepseek-ai/dsh-agent';
import type { ToolDefinition, ToolRunContext } from '@deepseek-ai/dsh-tools';

declare module '@deepseek-ai/cordis' {
  interface Events {
    /** 桥接/调度会话标识变化后通知宿主各行同步动态工具可见性。 */
    'lark-bridge/session-changed'(sessionId: string): undefined | Promise<undefined>;
  }
}

/** 一个连接环节的笼统状态。 */
export type ConnectionState = 'checking' | 'connected' | 'disconnected';

/** 插件配置类型。 */
export type { PluginConfig } from './config.ts';

/** 宿主类型。插件内统一从这里导入。 */
export type { Agent, Context, Events, ToolDefinition, ToolRunContext, Volatile };
