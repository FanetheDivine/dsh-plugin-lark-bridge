# Host Compatibility Contracts: DSH 0.4.0-alpha.1

## 1. Host Workspace Registry (`@deepseek-ai/dsh-workspace@0.4.0-alpha.1`)

- 工作区主目录读取：`registry.environments.mainDirectory(workspace.defaultEnvironmentId)`。
- 会话归属查询：`registry.resolveBySession(sessionId)`。
- 存储变更事件（`domain/changed`）：
  - 工作区删除：`{ domain: 'workspace', table: 'workspaces', operation: 'deleted', key: workspaceId }`
  - 环境更新/删除：`{ domain: 'workspace', table: 'environments', operation: 'updated' | 'deleted', key: environmentId }`

## 2. Client Model Selection (`@deepseek-ai/dsh-client-ui-model-selection@0.4.0-alpha.1`)

- `ModelSelect` 新增必填参数 `useProjection`，配置页无会话投影时传入返回 `undefined` 的只读桩函数。
- 客户端编译源码需在 `devDependencies` 具备同版本 `@deepseek-ai/dsh-agent-team` 与 `@deepseek-ai/dsh-client-ui-session`。

## 3. Cordis Associated Services (`@deepseek-ai/cordis@~4.2.2-alpha.3`)

- 客户端服务注入使用冒号分隔键名：
  - `'remote:models'`（替换 `'remote.models'`）
  - `'remote:agentPresets'`（替换 `'remote.agentPresets'`）

## 4. Context Compaction (`@deepseek-ai/dsh-compaction-basic@0.4.0-alpha.1`)

- `cordis.patch.yml` 中 `preset-sa-dispatch` 的 `compaction-basic` 配置保持：
  ```yaml
  thresholdRatio: 0.2
  retainTail: true
  retainRatio: 0.05
  ```
