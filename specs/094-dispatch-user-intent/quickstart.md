# Quickstart: 调度会话识别用户意图与带前置条件的延迟指令

## 前置条件

- 当前位于 feature worktree：`worktrees/094-dispatch-user-intent`
- 已安装依赖（`pnpm install`）

## 验证步骤

1. 核对 `src/sa-dispatch/prompt.ts` 的 `SA_DISPATCH_PROMPT`：
   - `## Add messages to a task` 明确区分立即指令、带前置条件的延迟指令与备注；禁止提前 `session_send`；要求用 `task_update add_message` 记下前置条件 X 与待发正文 Y，并覆盖混合消息与取消/修改。
   - `## Handle reports` 要求每次上报核对 `message-task-status.json` 的 `messages`，写明 X 明确达成（仅发送 Y 并记录已发送）、中间进度/不明（继续等待）、失败/阻塞/需确认/未达成即停止（不发 Y，通知用户并询问）的判断依据。
   - `## Other messages from the service` 的 `task_session_failure` 补充核对 pending 条件指令（不发、通知未发、询问发送或取消）。
   - 15 个 `##` 小节顺序与无关条款不变。
2. 运行质量门禁与构建：

```sh
pnpm format && pnpm check
pnpm build
```

3. 预期结果：
   - `tests/sa-dispatch.test.ts` 全部通过（含新增断言与全部既有断言）。
   - `pnpm format && pnpm check`、`pnpm build`（含 `test:dist`）退出码均为 0。
   - `git diff --stat` 显示无运行期代码逻辑改动。
