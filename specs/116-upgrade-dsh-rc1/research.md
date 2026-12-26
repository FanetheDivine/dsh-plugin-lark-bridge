# Research: 升级插件至 DSH 0.4.0-rc.1

## External References

| Source | Public URL | Cached Path |
| --- | --- | --- |
| DSH `dsh-v0.4.0-rc.1` 发布标签 | https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-rc.1 | — |
| `@deepseek-ai/dsh@0.4.0-rc.1` npm 包清单 | https://www.npmjs.com/package/@deepseek-ai/dsh/v/0.4.0-rc.1 | — |
| DSH PR #11237 (`MessageSourceMap` 迁移至 `@deepseek-ai/dsh-llm/types`) | https://github.com/deepseek-ai/deepseek-harness/pull/11237 | — |
| DSH PR #11230 (跨端 `Cordis Context` 类型隔离) | https://github.com/deepseek-ai/deepseek-harness/pull/11230 | — |

## Repository Findings

- [package.json](package.json) 当前锁定 `@deepseek-ai/dsh-*` 为 `0.4.0-alpha.2`、`dsh-plugin-meta-tools` 为 `0.2.2`、`@deepseek-ai/cordis` 为 `~4.2.2-alpha.4`、`@deepseek-ai/cordis-plugin-{group,include,loader}` 为 `~1.2.2-alpha.4`、`@deepseek-ai/schemastery` 为 `~3.20.2-alpha.4`。
- `@deepseek-ai/dsh@0.4.0-rc.1` 在 npm 上声明共享核心依赖为 `@deepseek-ai/cordis@~4.3.0`、`@deepseek-ai/cordis-plugin-loader@~1.3.0`、`@deepseek-ai/cordis-plugin-include@~1.3.0`、`@deepseek-ai/schemastery@~3.21.0`；`@deepseek-ai/cordis@4.3.0` 依赖 `@deepseek-ai/cosmokit@~1.11.0`，`@deepseek-ai/cordis-plugin-group@1.3.0` 与 `~1.3.0` 对齐；`dsh-plugin-meta-tools` 最新版仍为 `0.2.2`。
- [pnpm-workspace.yaml](pnpm-workspace.yaml) 的 `minimumReleaseAgeExclude` 记录全部直接与传递 `@deepseek-ai/*` 依赖及 `dsh-plugin-meta-tools@0.2.2`；[tests/dependency-versions.test.ts](tests/dependency-versions.test.ts) 校验全部 `@deepseek-ai/dsh-*` 锁定单一确切版本、`cordis`/`cosmokit`/`schemastery` 在 `pnpm-lock.yaml` 单一解析，且全部新发布条目列入 `minimumReleaseAgeExclude`。
- 上游 PR #11237 将 `MessageSourceMap` 声明合并目标从 `@deepseek-ai/dsh-llm` 移至 `@deepseek-ai/dsh-llm/types`，使客户端程序免于加载仅限宿主的 `ctx.llm` 与 `ctx.attachments` 声明。本插件中共有 6 处 `declare module '@deepseek-ai/dsh-llm'` 扩展 `MessageSourceMap`：
  - [src/message.ts](src/message.ts#L7)
  - [src/lark-super-agent/service.ts](src/lark-super-agent/service.ts#L56)
  - [src/lark-super-agent/managed/dispatch-notes-injector.ts](src/lark-super-agent/managed/dispatch-notes-injector.ts#L10)
  - [src/lark-super-agent/managed/dispatch-message.ts](src/lark-super-agent/managed/dispatch-message.ts#L6)
  - [src/lark-super-agent/managed/task-log-injector.ts](src/lark-super-agent/managed/task-log-injector.ts#L16)
  - [src/lark-super-agent/managed/task-rules.ts](src/lark-super-agent/managed/task-rules.ts#L21)
- 上游 PR #11230 与跨端类型隔离要求客户端代码仅从 `/client` 或 `/types` 子路径导入宿主包。当前 `src/client/*` 已通过 `/client` 与 `/types`（及 `@deepseek-ai/dsh-client-ui-slots`、`@deepseek-ai/dsh-client-ui-model-selection/src/client/*`）导入，将在 `tsc --noEmit` 中逐项复核。
- 更佳宿主 API 排查结论：
  - `@deepseek-ai/dsh-client-ui-model-selection/client` 仍未导出 `ModelSelect` 与 `ModelCatalogDirectory`，继续通过 `/src/client/*` 复用官方组件。
  - `@deepseek-ai/dsh-api-gateway` (`TypertGateway`) 仍仅暴露 `getPendingRemoteEvents()`，未提供公开远程请求取消 API，`AskGuard` 继续保留当前 `pendingRemoteEvents` / `cancelRemoteEvent` 机制。
  - `@deepseek-ai/dsh-workspace`、`@deepseek-ai/dsh-agent`、`@deepseek-ai/dsh-api-session-controller` 在 `0.4.0-alpha.2` 至 `0.4.0-rc.1` 之间无新增公开服务 API；`NotifyCard` 保持最小结构化 `useSessions` / `openFile` 可选签名以兼容独立测试与未声明 `dsh-client-ui-session` 的 `dsh.client.inject`。
  - `cordis` `std:timer` 服务、宿主 CSS 样式重排优化（`ui-conversation`、`ui-chat`、`ui-theme`、`ui-sidebar`、`ui-workspace`）及 `standard.patch.yml` 均未破坏本插件现有行为。
- [docs/known-risks.md](docs/known-risks.md) 与 [docs/development.md](docs/development.md) 仍标注宿主快照版本 `0.4.0-alpha.2`。
- [tests/support/standard-preset.yml](tests/support/standard-preset.yml) 与 [tests/presets-patch.test.ts](tests/presets-patch.test.ts) 校验 `cordis.patch.yml` 的 `SA-调度会话` 预设结构；需在 `0.4.0-rc.1` 安装后复核标准预设是否与快照一致。

## Technical Decisions

### Decision 1: 宿主与 vendor 依赖版本对齐方式

- **Decision**: 将 [package.json](package.json) 全部 `@deepseek-ai/dsh-*` 锁定为 `0.4.0-rc.1`，`@deepseek-ai/cordis` 更新为 `~4.3.0`，`@deepseek-ai/cordis-plugin-{group,include,loader}` 更新为 `~1.3.0`，`@deepseek-ai/schemastery` 更新为 `~3.21.0`；执行 `pnpm install` 后读取 `pnpm-lock.yaml` 全部 `@deepseek-ai/*` 解析版本（含 `@deepseek-ai/cosmokit@1.11.x` 与全部 `0.4.0-rc.1` 传递子包），精确更新 [pnpm-workspace.yaml](pnpm-workspace.yaml) 的 `minimumReleaseAgeExclude` 并删除已不存在的旧条目。
- **Rationale**: 与 `@deepseek-ai/dsh@0.4.0-rc.1` 的 npm 依赖树完全对齐，满足 `.specify/constitution.md` 原则 I 与 `tests/dependency-versions.test.ts` 的单一版本解析约束。
- **Alternatives considered**: 保留旧的 `~4.2.2-alpha.4` / `~3.20.2-alpha.4` 范围会导致 `pnpm-lock.yaml` 出现双版本分裂或与宿主 `0.4.0-rc.1` peer 依赖冲突。

### Decision 2: `MessageSourceMap` 声明合并迁移

- **Decision**: 将 [src/message.ts](src/message.ts)、[src/lark-super-agent/service.ts](src/lark-super-agent/service.ts)、[src/lark-super-agent/managed/dispatch-notes-injector.ts](src/lark-super-agent/managed/dispatch-notes-injector.ts)、[src/lark-super-agent/managed/dispatch-message.ts](src/lark-super-agent/managed/dispatch-message.ts)、[src/lark-super-agent/managed/task-log-injector.ts](src/lark-super-agent/managed/task-log-injector.ts) 与 [src/lark-super-agent/managed/task-rules.ts](src/lark-super-agent/managed/task-rules.ts) 中的 `declare module '@deepseek-ai/dsh-llm'` 统一改为 `declare module '@deepseek-ai/dsh-llm/types'`；纯类型导入同步复核并在仅需类型时切至 `/types`，保留运行时值导入（`createUserMessage`、`ReasoningEffortId`、`freezeMessage`）继续来自 `@deepseek-ai/dsh-llm`。
- **Rationale**: 上游 PR #11237 将 `MessageSourceMap` 移入 `@deepseek-ai/dsh-llm/types`，且混用模块路径会导致部分扩展被忽略。统一迁移即可恢复全部消息 `source` 键的类型合并与宿主隔离。
- **Alternatives considered**: 通过类型断言绕过 `source` 字段校验会削弱编译期契约检查并掩盖字段漂移。

### Decision 3: 宿主新 API 评估结论

- **Decision**: 维持既有 `ModelSelect` (`/src/client/*`)、`AskGuard` (`pendingRemoteEvents` / `cancelRemoteEvent`)、`WorkspaceSelection`、`NotifyCard` (`useSessions` / `openFile` 结构化可选 props) 与 `SA-调度会话` 压缩配置，不引入无公开收益的包装替换。
- **Rationale**: 逐包审计 `dsh-v0.4.0-rc.1` 变更后确认，`ui-model-selection/client` 仍未导出组件、`TypertGateway` 仍无公开取消 API、`workspace`/`agent`/`session-controller` 无新替代接口，保留现有成熟实现可将改动集中在真实兼容性修复上。
- **Alternatives considered**: 将 `NotifyCard` 改为强耦合 `dsh-client-ui-session` 会迫使 `dsh.client.inject` 扩容并打破纯组件测试解耦。

### Decision 4: 跨端类型与预设基线验证

- **Decision**: 安装 `0.4.0-rc.1` 后立即执行 `pnpm typecheck` 与 `pnpm test:code`（含 `tests/presets-patch.test.ts` 与 `tests/dependency-versions.test.ts`），确认无残留跨端 `Context` 合并错误及标准预设字段偏移，随后在隔离 `@deepseek-ai/dsh@0.4.0-rc.1` 宿主上完成实机验证。
- **Rationale**: 同时覆盖编译期类型隔离与运行时三行激活及交互行为。
- **Alternatives considered**: 仅运行源码测试而不做隔离实机测试无法验证宿主真实装载与浏览器前端表现。
