# Research: 调度会话 Fork 会话工具

## Repository Findings

- [cordis.patch.yml](../../cordis.patch.yml)：`preset-sa-dispatch` 声明 `SA-调度会话` 预设，包含 `meta-tools`（关闭 `session_create`）与 `sa-dispatch` 子行。
- [src/sa-dispatch/index.ts](../../src/sa-dispatch/index.ts)：`sa-dispatch` 子行注入 `larkSuperAgent`、`systemPrompt` 与 `tools`，并在 `sessionController` 可用时注册 `session_create`。
- [src/sa-dispatch/tools.ts](../../src/sa-dispatch/tools.ts)：定义 `SA-调度会话` 的任务、会话管理、工作区笔记与调度笔记工具。
- [src/sa-dispatch/session-create.ts](../../src/sa-dispatch/session-create.ts)：展示 `sa-dispatch` 通过 `scoped.get('sessionController')` 访问宿主 `sessionController` 的模式。
- [src/sa-dispatch/prompt.ts](../../src/sa-dispatch/prompt.ts)：定义 `SA-调度会话` 提示词，包含回答 DSH 元信息问题、写入任务会话消息边界与工具调用后通知用户的规则。
- [src/lark-super-agent/managed/index.ts](../../src/lark-super-agent/managed/index.ts)：全局 `lark-super-agent` 仅对 `managedTask(sessionId)` 命中的会话启用提问拦截、轮次自动上报、任务日志与失败通知；未创建任务的会话不会被接管。
- [package.json](../../package.json) 与 [pnpm-workspace.yaml](../../pnpm-workspace.yaml)：`@deepseek-ai/dsh-api-session-controller`、`@deepseek-ai/dsh-session`、`@deepseek-ai/dsh-tools` 均已锁定为 `0.4.0-alpha.1` 并列入 `minimumReleaseAgeExclude`。
- 宿主 DSH `0.4.0-alpha.1` Fork 能力调研结果：
  - `@deepseek-ai/dsh-api-session-controller` 暴露 `forkSession(sessionId, plan)` 方法，接受 `ForkPlanner` 返回 `{ cut: ForkCut }`。
  - `ForkCut` 联合类型中的 `{ kind: 'latest-started' }` 在 `resolveForkBoundary` 中解析为 `stored.some(e => e.type === 'turn/start') ? stored.at(-1)?.seq : undefined`：只要源会话已开始至少一轮，切点即为源会话存储事件的最后一条（`stored.at(-1)?.seq`），包括运行中或末轮失败/中断的场景；空白或未开始任何轮次的会话返回 `undefined` 并抛出 `session/fork-unavailable`。
  - `forkSession` 通过 `sessionQuery.observeSession` 只读观察源会话，不唤醒或打断源会话，随后调用 `source.data.fork`（内部调用 `buildForkSeed` 与 `openTurnClosers(..., { kind: 'forked' })` 自动闭合未结束工具调用、步骤与轮次），发布新 `Agent` 并挂载到源会话所属工作区，最终返回 `{ sessionId }`。
  - `forkSession` 不会调用 `larkSuperAgent.createTask` 或 `manageSession`，因此新会话默认不加入任务台账，也不触发被管理会话的提问拦截、轮次上报、任务日志与失败通知。

## Technical Decisions

### Decision 1: Fork 切点与宿主 API 选择

- **Decision**: 调用 `sessionController.forkSession(sessionId, () => ({ cut: { kind: 'latest-started' } }))`。
- **Rationale**: `latest-started` 直接在源会话最后一条已存储事件处分叉，覆盖已完成、末轮失败、中断与运行中等全部已启动会话；宿主 `buildForkSeed` 自动为开放轮次追加 `forked` 合成闭合事件，无需插件手写事件读取与闭合逻辑，也不触碰原会话状态。
- **Alternatives considered**:
  - `sessionController.fork({ sessionId })`：默认切点为 `latest-completed-turn`，在源会话处于首轮运行中或无 `turn/end` 时会失败，在末尾存在运行中轮次时会丢弃进行中的事件，不符合「直接从最末端 Fork」要求。
  - 先读取事件再传 `atSeq`：多一次外部读取且引入竞态，`forkSession` 已在单次观察快照内原子解析 `latest-started`。

### Decision 2: 模块拆分与依赖范围

- **Decision**: 在 `src/sa-dispatch/session-fork.ts` 实现 `buildSessionForkTool`，在 `src/sa-dispatch/index.ts` 的 `dispatchCtx.inject(['sessionController'], ...)` 内与 `session_create` 一并注册。
- **Rationale**: 与 `src/sa-dispatch/session-create.ts` 保持同等职责边界与可单测性，复用现有 `sessionController` 依赖注入，不新增任何 `@deepseek-ai/dsh-*` 运行时或开发依赖。
- **Alternatives considered**:
  - 放入 `src/sa-dispatch/tools.ts`：`tools.ts` 的工具仅依赖 `larkSuperAgent` 服务而无需 `sessionController`；分置在 `session-fork.ts` 保持依赖注入分离与单元测试简洁。

### Decision 3: 工具契约与错误处理

- **Decision**: 工具命名为 `session_fork`，仅接收必填非空字符串参数 `session_id`，校验失败抛出 `ToolArgsError`，成功返回 `{ sessionId }`，宿主调用异常透传清晰错误消息。
- **Rationale**: 与 `session_create`、`session_send`、`session_manage` 等 `session_*` 工具命名及参数风格一致；省略 `title` 与额外提醒字段完全匹配用户最终要求。
- **Alternatives considered**:
  - 附加可选 `title` 或状态提醒字段：已被用户明确排除。
