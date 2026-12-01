# Quickstart: 调度会话只把任务日志用于更新任务状态

## 前置条件

- 工作目录位于 `worktrees/089-dispatch-task-log-rule`（分支 `fix/089-dispatch-task-log-rule`）。
- 主工作区位于 `main` 分支且保持干净。
- worktree 内已运行 `pnpm install`。

## 验证命令

```bash
pnpm build
pnpm format
pnpm check
```

## 验证项与预期结果

1. **提示词规则**：`src/sa-dispatch/prompt.ts` 的 `## Read the task log` 小节第一条 bullet 为日志条目只更新任务状态的边界规则，既有四条 bullet 保留。
2. **单元测试**：`tests/sa-dispatch.test.ts` 新增断言通过，既有断言（含小节顺序、不通知用户、状态更新规则）全部通过。
3. **文档与质量门禁**：`docs/how-it-works.md`、`docs/known-risks.md`、`CHANGELOG.md` 同步更新，`pnpm format && pnpm check` 零错误通过，`pnpm build` 的 `test:dist` 通过。