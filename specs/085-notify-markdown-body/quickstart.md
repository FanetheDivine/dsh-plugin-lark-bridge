# Quickstart: 通知正文渲染 Markdown

## 前置

- 在 worktree `worktrees/085-notify-markdown-body` 内工作。
- 已执行 `pnpm install`。

## 验证命令

```sh
pnpm format
pnpm check
pnpm test:code
pnpm build
```

## 场景

1. **GUI 正文渲染**：运行 `pnpm test:code`，确认 `tests/notify-card.test.ts` 中断言正文区出现 Markdown 元素（标题、列表、代码块、加粗），且正文区点击不改变 `data-expanded`。
2. **样式对齐**：确认 `tests/card-styles.test.ts` 断言通知正文区与上报正文区的内边距、分隔线、前景色一致，`.dsh-lark-notify-body > [data-markdown-variant="compact"]` 覆盖规则存在，`white-space: pre-wrap` 已移除。
3. **文本模式参数**：确认 `tests/tools.test.ts` 断言文本模式调用参数为 `--markdown`，含 `task_id` 时 stdin 内容为「任务名 + 空行 + 正文」。
4. **超长改卡片**：确认同一测试断言超过 15 000 字符时调用参数为 `--msg-type interactive`，卡片 `body.elements` 无 `collapsible_panel`，`header.title.content` 为正文首行截断。
5. **卡片拆分**：确认 `tests/notify-card-builder.test.ts` 覆盖超过单张上限时的拆分与「（i/n）」标题。
6. **真实飞书观感**：本轮不做实机验证（D-009）。需要时用绑定的 bot 发一条含列表与代码块的 `lark_notify`，在私聊确认渲染结果。
