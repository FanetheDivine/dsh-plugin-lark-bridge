# Quickstart: 同步模板最新 Skill 脚本与构建输出收紧

## Prerequisites

- 位于 `worktrees/109-sync-template-updates`（分支 `chore/109-sync-template-updates`）
- 已安装依赖（`node_modules/` 就绪）

## Validation Steps

1. 验证 `release` skill 与 `.specify/` 文件结构：
   - 确认 `.dsh/skills/release/SKILL.md`、`.dsh/skills/release/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/scripts/wait-npm-version.sh` 存在。
   - 确认 `.specify/scripts/wait-ci-run.sh` 已删除，`.specify/scripts/` 仅余 6 个 worktree/PR 脚本。
2. 验证轮询脚本基础契约：
   - 运行 `bash .dsh/skills/release/scripts/wait-ci-run.sh --help`，确认退出码 0。
   - 运行 `bash .dsh/skills/release/scripts/wait-npm-version.sh --help`，确认退出码 0。
   - 使用临时 `NPM_BIN` 桩脚本运行 `bash .dsh/skills/release/scripts/wait-npm-version.sh --interval 1 --timeout 5`，验证自动读取 `package.json` 中的 `dsh-plugin-lark-bridge` 与当前版本、状态未变化周期零输出、版本匹配后输出 `[wait-npm-version] MATCH:` 并以退出码 0 结束。
3. 验证构建静默与全量质量门禁：
   - 运行 `pnpm build`，确认 `tsdown` 阶段不输出常规 `info` 横幅与体积表。
   - 运行 `pnpm format && pnpm run full-check`，确认退出码为 0，全部 `test:code` 与 `test:dist` 用例通过。
4. 验证公开引用与改动范围：
   - 检查 `git diff origin/main -- src/ tests/` 为空。
   - 检查新增与修改文件中不包含本机盘符路径。
