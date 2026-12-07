# Changelog

## Unreleased

- 收紧 `SA-调度会话` 系统提示词防止扩大化用户任务：限定 `session_create` / `session_send` / `task_update` 写入内容只含用户原话与任务运行必需事实（路径、环境、链接），缺失子范围时按原话直派不猜测补全，收紧重写尺度并补充动作升级、范围外扩、擅自加验收项、过度扩写结构四类正反例。
- `SA-调度会话` 的 `compaction-basic` 压缩阈值改为 `0.2`，保留比例设为 `0.05`。
