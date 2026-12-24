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
