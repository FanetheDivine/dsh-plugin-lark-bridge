# Quickstart: `session_fork` 验证步骤

## 前置条件

- 当前位于 `worktrees/114-dispatch-session-ask` 目录，已安装依赖（`pnpm install --frozen-lockfile`）。
- 实机测试需本机可用 Chrome（Playwright `channel: 'chrome'`）。

## 1. 静态检查、构建与单测

```sh
pnpm format && pnpm run full-check
```

预期结果：

- `tsc --noEmit`、`biome check`、`vitest --project code`（含 `tests/session-fork.test.ts` 与 `tests/sa-dispatch.test.ts`）、`tsdown`、`tsc -p tsconfig.build.json` 与 `vitest --project dist` 全部以退出码 `0` 通过。

## 2. 四重隔离实机验证

```sh
eval "$(.dsh/skills/real-device-test/scripts/setup-env.sh --export)"
(cd "$RDT_PROFILE_DIR" && node run-test.mjs)
eval "$(.dsh/skills/real-device-test/scripts/gui-up.sh)"
node .dsh/skills/real-device-test/scripts/browser-test.mjs
.dsh/skills/real-device-test/scripts/gui-down.sh --clean
```

预期结果：

- `A1`、`B1`、`B2`、`B3`、`B4`、`B5` 全部 `PASS`，退出码为 `0`：
  - `B3` 确认 `SA-调度会话` 模型请求工具表包含 `session_fork`。
  - `B5` 确认已完成会话与运行中会话均可通过 `session_fork` 从最末端分叉出新会话，运行中源会话不被中断，新会话均未自动加入任务台账，空白会话调用报错 `session/fork-unavailable`。
- 浏览器用例 `C1`–`C5` 全部 `PASS`，控制台零报错，`gui-down.sh --clean` 清理临时运行目录。
