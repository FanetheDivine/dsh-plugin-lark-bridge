# Changelog

## [0.4.25] - 2026-12-17

## Unreleased

- 修复 `StatusController.refresh()` 缺少快照浅比较的问题，对 `BridgeStatus` 五个字段执行浅比较，状态未变化时保留快照引用并跳过订阅通知，避免每 3 秒触发无意义重渲染。
- 同步模板 Spec Kit 工作流与规范：移除 `.specify/` 上游外壳并打薄目录布局，新增 `speckit-intake` 与阶段提交规则，同步 `sync-main.sh --prepare` 与 `finish-worktree.sh --abandon`，宪章新增原则 VI（前端 UI 风格）并升至 `2.3.0`。
