# Quickstart: 调度会话列举任务始终使用有序列表

## Prerequisites

- 位于当前特性 worktree 根目录（`feat/113-dispatch-ordered-task-list`）。
- 已安装依赖（`node_modules` 就绪）。

## Validation Steps

1. 检查提示词与文档内容：
   - 确认 `src/sa-dispatch/prompt.ts` 的 `SA_DISPATCH_PROMPT` 在 `## Reply style` 中包含要求列举任务时始终使用有序列表的规则，且 15 个 `##` 小节标题与顺序保持完整。
   - 确认 `docs/how-it-works.md` 中 `SA-调度会话` 提示词说明同步记录该规则。
   - 确认 `CHANGELOG.md` `## Unreleased` 包含对应条目。
2. 运行完整质量门禁：

```sh
pnpm format && pnpm run full-check
```

## Expected Outcomes

- `pnpm format && pnpm run full-check` 退出码为 `0`。
- `tests/sa-dispatch.test.ts` 与全部源码测试、构建产物及打包测试通过。
- `git status --porcelain` 在最终提交后为空，无未提交残留。
