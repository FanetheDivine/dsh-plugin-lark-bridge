# Research: 统一 release skill 脚本调用路径

## Repository Findings

- `.dsh/skills/release/SKILL.md` 第 28 行与第 34 行当前使用 `./scripts/wait-ci-run.sh <run-id>` 与 `./scripts/wait-npm-version.sh`，直接以仓库根目录为工作目录执行时无法定位 `.dsh/skills/release/scripts/` 下的脚本，且与仓库根目录 `scripts/` 存在命名歧义。
- `.dsh/skills/release/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/scripts/wait-npm-version.sh` 已存在于本仓库（由 `109-sync-template-updates` 同步引入），与 `dsh-plugin-template` 提交 `e3f9322a619f9cd2e876412ae75e9d659ce5f9a0` 所引用路径一致。
- `.dsh/skills/speckit-worktree-create/SKILL.md`、`.dsh/skills/speckit-worktree-finish/SKILL.md` 与 `.dsh/skills/real-device-test/SKILL.md` 的命令块均使用仓库根目录相对路径（如 `.specify/scripts/...`、`.dsh/skills/real-device-test/scripts/...`）。
- 本仓库 `CHANGELOG.md` 已在 `v0.4.27` 归档至 `changelogs/CHANGE.0.4.27.md`，当前仅包含 `# Changelog` 标题，需按 `.specify/constitution.md` 原则 III 在 `## Unreleased` 新增本次同步条目。
- 依据 `.specify/constitution.md` 原则 V，跟踪文件不写入本地磁盘路径，仅记录模板仓库名与提交哈希 `e3f9322a619f9cd2e876412ae75e9d659ce5f9a0`。
