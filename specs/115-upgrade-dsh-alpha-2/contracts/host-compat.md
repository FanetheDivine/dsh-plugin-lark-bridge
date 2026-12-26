# Host Compatibility Contracts: DSH 0.4.0-alpha.2

## 1. Host Workspace Registry (`@deepseek-ai/dsh-workspace@0.4.0-alpha.2`)

- 永久删除会话事件：`workspace/session-deleted`，载荷为 `{ sessionIds: readonly string[] }`。
- `WorkspaceRegistry.deleteSession()` 派发 `workspace/session-stop` 与 `workspace/session-deleted`，不派发 `workspace/session-archived`。

## 2. Client MarkdownText (`@deepseek-ai/dsh-client-ui-primitives@0.4.0-alpha.2`)

- `MarkdownText` 支持 `textInteractionSource?: boolean` 属性（默认 `false`）。
- 启用 `textInteractionSource` 后，`MarkdownText` 自身根节点挂载 `data-text-interaction-source=""`，为外部链接关闭拖拽并保留本地文件链接元数据。
- 外层容器不再重复设置 `data-text-interaction-source=""`，避免嵌套标记导致宿主选区逻辑跳过内层节点。

## 3. Context Compaction (`@deepseek-ai/dsh-compaction-basic@0.4.0-alpha.2`)

- `cordis.patch.yml` 中 `preset-sa-dispatch` 的 `compaction-basic` 配置保持：
  ```yaml
  thresholdRatio: 0.2
  retainTail: true
  retainRatio: 0.05
  ```
- 压力触发公式不再扣除输出保留量，到达触发线时直接生成摘要而不先执行 `tool-result-pruner`。
