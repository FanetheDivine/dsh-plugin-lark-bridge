# Quickstart: 统一 release skill 脚本调用路径

## Prerequisites

- 位于 `fix/111-release-skill-paths` worktree 根目录。
- 已安装依赖（`pnpm i`）。

## Validation Steps

1. 核对 `.dsh/skills/release/SKILL.md` 路径与文件存在性：
   - 检查步骤 4 与步骤 5 分别使用 `.dsh/skills/release/scripts/wait-ci-run.sh <run-id>` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`。
   - 确认仓库根目录执行 `test -x .dsh/skills/release/scripts/wait-ci-run.sh && test -x .dsh/skills/release/scripts/wait-npm-version.sh` 返回 0，且 `.dsh/skills/` 下所有 `SKILL.md` 不存在 `./scripts/` 路径引用。
   - 确认 `.dsh/skills/release/SKILL.md` 与模板对应文件逐字节一致。

2. 核对 `CHANGELOG.md`：
   - 确认 `## Unreleased` 包含本次路径统一的变更说明。

3. 运行全仓质量门禁：

   ```sh
   pnpm format && pnpm run full-check
   ```

   - 期望退出码为 0。
