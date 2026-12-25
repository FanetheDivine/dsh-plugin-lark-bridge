# Quickstart: 同步模板 v0.0.5 工作流与实机脚本更新

## 前置条件

- 位于特性 worktree 根目录（`worktrees/112-sync-template-v005`）。
- 已安装 `node`（v24+）、`pnpm`（v11）与 `git`。

## 验证步骤

1. **脚本语法与可执行位检查**

   ```sh
   for f in .specify/scripts/*.sh .dsh/skills/release/scripts/*.sh .dsh/skills/real-device-test/scripts/*.sh; do
     bash -n "$f"
   done
   node --check .dsh/skills/real-device-test/scripts/browser-test.mjs
   git ls-files --stage .dsh/ .specify/ | grep '\.sh$'
   ```

   预期：全部 `.sh` 与 `.mjs` 语法检查通过；除库文件 `.specify/scripts/spec-number-lib.sh`（同样为 `100755`）外，全部可独立执行脚本均为 `100755`。

2. **直接调用残留检查**

   核对 `.dsh/`、`.specify/` 与 `docs/` 中不存在 `bash <script>.sh` 调用形式：

   ```sh
   grep -rnE 'bash[[:space:]]+[^ ]*\.sh' .dsh .specify docs || true
   ```

   预期：无匹配输出。

3. **实机脚本 CLI 与 `--clean` 隔离守卫验证**

   ```sh
   .dsh/skills/real-device-test/scripts/setup-env.sh --help
   .dsh/skills/real-device-test/scripts/gui-up.sh --help
   .dsh/skills/real-device-test/scripts/gui-down.sh --help
   ```

   在未设置 `RDT_RUN_ROOT` 或将其指向仓库根目录时执行 `.dsh/skills/real-device-test/scripts/gui-down.sh --clean rdt-guard-test`（临时隔离 `DSH_HOME`），确认退出非零且拒绝删除。

4. **worktree 与轮询脚本功能验证**

   - 在隔离临时 git 仓库与裸仓库下验证 `create-worktree.sh` 对已存在 `worktrees/<NNN>-<slug>` 目录报错且不在远程留下占号分支。
   - 在隔离临时 git 仓库下验证 `finish-worktree.sh` 拒绝未注册目录，并正常清理已注册已合并的关联 worktree。
   - 使用临时 `WORKTREE_GH` 桩脚本验证 `wait-pr-merge.sh`（初始 `CHANGES_REQUESTED`、bot 评论过滤、人工评论触发 `FEEDBACK`）、`wait-pr-checks.sh` 与 `wait-ci-run.sh`（终态与单行输出）。

5. **全仓质量门禁**

   ```sh
   pnpm format && pnpm run full-check
   ```

   预期：退出码为 0，`git diff origin/main -- src/ tests/` 为空。
