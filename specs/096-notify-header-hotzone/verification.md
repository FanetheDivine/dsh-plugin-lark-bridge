# 实机核对记录

**日期**: 2026-12-07 | **宿主**: dsh 0.2.2-rc.5（隔离 profile `rdt-096`） | **环境**: Chrome headless, 1440×1000

驱动方式：profile 内注册 mock 版 `lark_notify` 工具返回成功文案与 `taskSessionId`/`taskTitle` 元数据，mock provider 按 `NOTIFY_CASE` 标记发起调用；在 GUI 新建会话发送 `NOTIFY_CASE` 后核对卡片。12/12 项通过。

| 编号 | 核对项 | 结果 |
| --- | --- | --- |
| V1 | 通知卡片渲染，任务行与会话行都是链接按钮 | 通过 |
| V2 | 未悬停时会话链接 `text-decoration-line: none` | 通过 |
| V3 | 未悬停时头部背景透明 | 通过 |
| V4 | 悬停头部任意位置，整块背景变为 `rgba(38, 49, 72, 0.06)` | 通过 |
| V5 | 悬停会话链接出现下划线 | 通过 |
| V6 | 悬停会话链接时头部背景保持高亮 | 通过 |
| V7 | 悬停任务链接出现下划线，文字为主前景色 | 通过 |
| V8 | 点击「任务」标签切换展开态 | 通过 |
| V9 | 点击头部行间空白切换展开态 | 通过 |
| V10 | 点击会话链接不改变展开态 | 通过 |

截图：`n4-card.png`（卡片）、`n5-hover-header.png`（整块高亮）、`n6-hover-link.png`（链接下划线 + 头部高亮）、`n7-label-toggle.png`（标签折叠），存于测试 profile 目录，核对后随 profile 删除。