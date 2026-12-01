# Quickstart: 调度会话转发用户消息的重写边界

## 前置条件

- 工作目录位于 `worktrees/082-dispatch-rewrite-rule`（分支 `feat/082-dispatch-rewrite-rule`）。
- 主工作区位于 `main` 分支且保持干净。

## 验证命令

```bash
pnpm test:code
pnpm format
pnpm check
```

## 验证项与预期结果

1. **提示词规则**：`src/sa-dispatch/prompt.ts` 的 `## Add messages to a task` 小节包含转发重写边界条目。
2. **单元测试**：`tests/sa-dispatch.test.ts` 新增断言通过，既有断言（含小节顺序与元信息规则）全部通过。
3. **文档与质量门禁**：`docs/how-it-works.md`、`docs/known-risks.md`、`CHANGELOG.md` 同步更新，`pnpm format && pnpm check` 零错误通过，且 `dist/` 构建产物已同步。
