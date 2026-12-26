# Changelog

## [0.4.29] - 2026-12-26

## Unreleased

- 升级全部 `@deepseek-ai/dsh-*` 依赖至 `0.4.0-alpha.2`，并同步对齐 `cordis` 子包、`schemastery`、`cosmokit` 与 `pnpm-workspace.yaml` 排除清单
- 监听宿主 `workspace/session-deleted` 事件：永久删除被管理会话时立即以 `session_missing` 归档任务并向调度会话注入 `reason="session_missing"` 的通知，防止任务残留且提示不可使用 `session_restore` 恢复
- 更新 `NotifyCard` 正文区改向 `<MarkdownText>` 直接传递 `textInteractionSource`，复用宿主 `0.4.0-alpha.2` 链接防拖拽与文件链接元数据选区能力
