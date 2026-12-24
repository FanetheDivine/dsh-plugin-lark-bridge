# Research: 升级插件至 DSH 0.4.0-alpha.1

## External References

| Source | Public URL | Cached Path |
| --- | --- | --- |
| DSH v0.4.0-alpha.1 Release | https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-alpha.1 | — |
| workspace-environment 升级指南 | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/docs/upgrade-guide/v0.4.0-alpha.1/workspace-environment/guide.zh.md | — |
| cordis-associate-colon 升级指南 | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/docs/upgrade-guide/v0.4.0-alpha.1/cordis-associate-colon/guide.zh.md | — |
| compaction-basic-retain-keys 升级指南 | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.3.0-rc.4/docs/upgrade-guide/v0.3.0-rc.4/compaction-basic-retain-keys/guide.zh.md | — |
| pi-ai-1-11-model-catalog 升级指南 | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/docs/upgrade-guide/v0.4.0-alpha.1/pi-ai-1-11-model-catalog/guide.zh.md | — |
| Workspace 与 WorkspaceRegistry 类型及实现 | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/workspace/workspace/src/types.ts | — |
| ModelSelect 组件源码 | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/client/ui-model-selection/src/client/ModelSelect.tsx | — |
| standard 预设定义 | https://github.com/deepseek-ai/deepseek-harness/blob/dsh-v0.4.0-alpha.1/packages/bundle/web-app/presets/standard.patch.yml | — |

## Repository Findings

- **当前依赖版本与门禁**：`package.json` 依赖 `dsh-plugin-meta-tools@0.2.1` 与 `@deepseek-ai/dsh-*@0.3.0-rc.1`。`tests/dependency-versions.test.ts` 强制校验全部 `@deepseek-ai/dsh-*` 直接与传递依赖锁定为同一确切版本，共享 `cordis`、`cosmokit`、`schemastery` 各只有一个解析版本，且全部相关条目列入 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`。
- **目标版本对齐基准**：npm 上 `dsh-plugin-meta-tools@0.2.2` 已发布，其 `devDependencies` 锁定 `@deepseek-ai/dsh-*@0.4.0-alpha.1`（新增 `@deepseek-ai/dsh-agent-team`、`@deepseek-ai/dsh-client-ui-session`）、`@deepseek-ai/cordis@~4.2.2-alpha.3`、`@deepseek-ai/cordis-plugin-loader@~1.2.2-alpha.3`、`@deepseek-ai/schemastery@~3.20.2-alpha.3`。`@deepseek-ai/dsh@0.4.0-alpha.1` 的 `dependencies` 还包含 `@deepseek-ai/cordis-plugin-include@~1.2.2-alpha.3` 与 `@deepseek-ai/cordis-plugin-timer@~1.3.2-alpha.3`。
- **工作区主目录接口变化**：`dsh-v0.4.0-alpha.1` 移除 `Workspace.path` 与 `Workspace.status()`，改用 `workspace.defaultEnvironmentId` 与 `ctx.workspaceRegistry.environments.mainDirectory(id)` 读取主目录；支持同主目录多工作区并提供 `resolveBySession(sessionId)`。
  - `src/lark-super-agent/service.ts` 的 `registeredWorkspace()` 与 `workspaceOf()` 读取 `workspace.path`，在目标宿主下必然失败。
  - `src/lark-super-agent/api.ts` 的 `WorkspaceRegistryLike` 仍把工作区项定义为 `{ id: unknown; path: string }`。
  - `src/workspace.ts` 的 `WorkspaceSelection.invalidate()` 仅监听 `workspaces` 表的 `deleted` 事件；宿主修改默认环境资源时触发 `environments` 表变更。
  - Client 侧 `WorkspaceView` 仍保留 `path` 字段，表示主目录。
- **前端 `ModelSelect` 参数与类型依赖**：`ModelSelect.tsx` 在 `v0.4.0-alpha.1` 新增必填标准属性 `useProjection` 并在内部直接调用 `useProjection('agentTeam', ...)`，同时引入 `import type {} from '@deepseek-ai/dsh-agent-team/client'`。
  - `src/client/config-page.tsx` 与 `src/client/task-model-field.tsx` 渲染 `<ModelSelect />` 处于 `plugins.row.config` 槽位，缺少 `useProjection` 传入。
  - `ModelCatalogDirectory`、`ModelDirectoryState`、`ModelLabelOwner` 与 `ModelKey` 仍保持兼容。
- **Cordis 关联服务键名**：`src/client/index.ts` 使用 `'remote.models'` 与 `'remote.agentPresets'`；`v0.4.0-alpha.1` 将标准分隔符改为 `:`（`'remote:models'`、`'remote:agentPresets'`）。仓库中全部 `ctx.on` 调用均只传两个参数。
- **压缩配置与预设快照**：`cordis.patch.yml` 的 `compaction-basic` 配置为 `thresholdRatio: 0.2` 与 `retainRatio: 0.05`；`v0.4.0-alpha.1` 新增 `retainTail` 开关且默认 `false`，`retainRatio` 仅在 `retainTail: true` 时生效。`tests/support/standard-preset.yml` 与 `tests/presets-patch.test.ts` 用于校验预设补丁结构与标准预设对齐关系。
- **`session_create` 覆写对照**：`src/sa-dispatch/session-create.ts` 覆写 `dsh-plugin-meta-tools` 的 `session_create`，需与 `dsh-plugin-meta-tools@0.2.2` 的参数与工作区创建流程核对。
- **已验证兼容范围**：`AgentRegistry.create` / `resume`、`sessionController.create` / `resolveAgent` / `rename`、`AgentToolRegistry`、`typertGateway.pendingRemoteEvents` / `cancelRemoteEvent`、`pluginNavigation.openBundle`、`conversation.chat.node`、`useWorkspaces`、`useSessions` 与 `SettingsForm` 均保持兼容。

## Technical Decisions

### Decision 1: 依赖版本与传输层对齐

- **Decision**: 将 `package.json` 中全部 `@deepseek-ai/dsh-*` devDependencies 锁定为 `0.4.0-alpha.1` 并新增 `@deepseek-ai/dsh-agent-team` 与 `@deepseek-ai/dsh-client-ui-session`；`dsh-plugin-meta-tools` 升级为 `0.2.2`；`cordis` 设为 `~4.2.2-alpha.3`、`cordis-plugin-loader` 设为 `~1.2.2-alpha.3`、`schemastery` 设为 `~3.20.2-alpha.3`；执行 `pnpm install` 后将锁文件中全部 `@deepseek-ai/dsh-*` 与共享传递包确切版本同步到 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`。
- **Rationale**: 与 `dsh-plugin-meta-tools@0.2.2` 及 `@deepseek-ai/dsh@0.4.0-alpha.1` 完全对齐，满足宪章原则 I 与 `tests/dependency-versions.test.ts` 单一解析版本校验；`ModelSelect.tsx` 类型导入依赖 `@deepseek-ai/dsh-agent-team/client`。
- **Alternatives considered**: 仅升级部分报红的 `dsh-*` 包被拒绝，因为 `dependency-versions.test.ts` 要求全部 `dsh-*` 直接与传递依赖锁定在同一确切版本。

### Decision 2: 调度服务工作区与会话归属解析

- **Decision**: 在 `src/lark-super-agent/api.ts` 定义 `WorkspaceLike`（含 `id` 与可选 `defaultEnvironmentId`）并更新 `WorkspaceRegistryLike`（含 `get`、`list`/`workspaces`/`entries`、`environments.mainDirectory`、`resolveBySession`）。在 `src/lark-super-agent/service.ts` 通过 `environments.mainDirectory(workspace.defaultEnvironmentId)` 解析并校验主目录；`workspaceOf(sessionId, cwd)` 优先调用 `resolveBySession(sessionId)`，未命中时再遍历工作区匹配主目录。
- **Rationale**: 适配 `Workspace.path` 移除；优先 `resolveBySession` 解决多工作区共享同一主目录时的归属歧义。
- **Alternatives considered**: 保留 `workspace.path` 回退分支被拒绝，因为宿主已移除该字段且无旧版本兼容需求。

### Decision 3: `session_create` 覆写契约对齐

- **Decision**: 核对 `dsh-plugin-meta-tools@0.2.2` 打包产物中的 `buildSessionCreateTool`，其参数（`workspace_id`、`cwd`、`agent_preset`、`provider`、`model`、`effort`、`title`、`prompt`）与 `sessionController.create` 调用契约无变化，保留 `src/sa-dispatch/session-create.ts` 现有实现并更新 `docs/known-risks.md` 的版本标注。
- **Rationale**: 避免无意义的重写，同时保证与 `dsh-plugin-meta-tools@0.2.2` 行为一致。
- **Alternatives considered**: 无。

### Decision 4: 配置页 `ModelSelect` 与客户端远程键名

- **Decision**: 在 `src/client/config-page.tsx` 与 `src/client/task-model-field.tsx` 向 `ModelSelect` 传入 `useProjection={() => undefined}`（或具名纯函数 `emptyModelProjection` 以便复用与单测）；在 `src/client/index.ts` 将 `'remote.models'` 与 `'remote.agentPresets'` 替换为 `'remote:models'` 与 `'remote:agentPresets'`。
- **Rationale**: 配置页处于 `plugins.row.config` 根作用域，无会话级投影；返回 `undefined` 使 `teamEnabled` 安全为 `false` 且不修改宿主组件源码。使用冒号分隔符对齐 Cordis 最新规范，消除未来移除点号兼容层的风险。
- **Alternatives considered**: 自行重写独立模型选择器被拒绝，因为违反宪章原则 VI（优先复用 DSH 原生组件）。

### Decision 5: `compaction-basic` 配置、标准预设同步与工作区环境失效

- **Decision**: 在 `cordis.patch.yml` 的 `compaction-basic` 配置中显式添加 `retainTail: true` 以保持 5% 原始尾部保留策略；同步更新 `tests/support/standard-preset.yml` 为 `0.4.0-alpha.1` 标准预设并更新 `tests/presets-patch.test.ts`；在 `src/workspace.ts` 扩展 `WorkspaceSelection.invalidate()`，同时响应 `workspaces.deleted`（匹配 `currentId`）与 `environments` 的 `updated`/`deleted`（匹配 `selectedWorkspace.defaultEnvironmentId`）。
- **Rationale**: 避免 `retainTail` 默认 `false` 导致 `retainRatio: 0.05` 静默失效；扩展环境失效确保宿主编辑工作区默认目录后桥接监听及时重建。
- **Alternatives considered**: 切换为 `quoteRatio` 引用模式可作为后续独立优化，本次升级优先保留既有行为。
