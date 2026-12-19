# Quickstart Verification: 迁移模板测试、隔离实机、轮询脚本与宪章 v3.0.0

## 1. 全量质量门禁

```sh
pnpm format && pnpm run full-check
```

预期：退出码 0，`typecheck`、`lint`、`test:code`、`build` 与 `test:dist` 全部通过。

## 2. 轮询脚本非 TTY 输出验证

使用临时 `WORKTREE_GH` 桩脚本在非 TTY 管道下验证：
1. `.specify/scripts/wait-pr-checks.sh --interval 1 42`：分别测试初始空窗 → pending 变化 → passed（退出 0）与 fast-fail（退出 1），确认无 `Refreshing` 刷屏且重复状态 0 行输出。
2. `.specify/scripts/wait-pr-merge.sh --initial-interval 1 42`：测试 pending → `MERGED`（stdout 为 `MERGED`，stderr 仅状态变化行）。
3. `.specify/scripts/wait-ci-run.sh --interval 1 999`：测试 `queued` → `in_progress` → `completed/success`（退出 0）与 `completed/failure`（退出 1）。

## 3. 四重隔离实机端到端验证

```sh
eval "$(bash .dsh/skills/real-device-test/scripts/setup-env.sh --export "$(pwd)" "rdt-verify-$(date +%H%M%S)")"
(cd "$RDT_PROFILE_DIR" && node run-test.mjs)
eval "$(bash .dsh/skills/real-device-test/scripts/gui-up.sh "$RDT_PROFILE")"
node .dsh/skills/real-device-test/scripts/browser-test.mjs
bash .dsh/skills/real-device-test/scripts/gui-down.sh "$RDT_PROFILE"
rm -rf "$RDT_RUN_ROOT"
```

预期：`results.json` 与 `browser-results.json` 全部 `PASS`，`consoleErrors` 与 `pageErrors` 为 0，`~/.dsh` 与仓库目录无任何测试脏文件，`gui-down.sh` 后测试 GUI 进程已退出。
