# Changelog

## Unreleased

- 移除 `send_report` 工具注入与前端上报卡片；被管理会话调用 `ask_user_question` 时返回英文新指引，明确告知当前 turn 输出的最后一段文本将反馈给用户、需提供充足背景与详细问题并结束本轮；上报取消 `kind` 分类区分并统一按 `progress` 自动上报，调度会话改为阅读报告正文判断任务状态。
- 实机测试 `gui-up.sh` 在期望端口被占用时不再终止占用进程，改为由系统分配空闲端口并从启动日志导出实际端口为 `RDT_GUI_PORT`；新增 `tests/gui-up.test.ts`，同步 `real-device-test` skill 与 `pitfalls.md` 的端口说明。
