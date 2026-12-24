# Research: 统一 release skill 脚本调用路径

## Repository Findings

- `.dsh/skills/release/SKILL.md` 第 28 行与第 34 行当前使用 `./scripts/wait-ci-run.sh <run-id>` 与 `./scripts/wait-npm-version.sh`，直接以仓库根目录为工作目录执行时无法定位 `.dsh/skills/release/scripts/` 下的脚本，且与仓库根目录 `scripts/` 存在命名歧义。
- `.dsh/skills/release/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/scripts/wait-npm-version.sh` 已存在于本仓库（由 `109-sync-template-updates` 同步引入），与 `dsh-plugin-template` 提交 `e3f9322a619f9cd2e876412ae75e9d659ce5f9a0` 所引用路径一致。
- `.dsh/skills/speckit-worktree-create/SKILL.md`、`.dsh/skills/speckit-worktree-finish/SKILL.md` 与 `.dsh/skills/real-device-test/SKILL.md` 的命令块均使用仓库根目录相对路径（如 `.specify/scripts/...`、`.dsh/skills/real-device-test/scripts/...`）。
- 本仓库 `CHANGELOG.md` 已在 `v0.4.27` 归档至 `changelogs/CHANGE.0.4.27.md`，当前仅包含 `# Changelog` 标题，需按 `.specify/constitution.md` 原则 III 在 `## Unreleased` 新增本次同步条目。
- 依据 `.specify/constitution.md` 原则 V，跟踪文件不写入本地磁盘路径，仅记录模板仓库名与提交哈希 `e3f9322a619f9cd2e876412ae75e9d659ce5f9a0`。

## Technical Decisions

### Decision 1: `CHANGELOG.md` 同步写法

- **Decision**: 保持已归档的 `changelogs/CHANGE.0.4.27.md` 不变，在仓库根目录 `CHANGELOG.md` 新增 `## Unreleased` 章节并记录本次同步 `.dsh/skills/release/SKILL.md` 仓库根相对路径的条目。
- **Rationale**: `dsh-plugin-template` 的提交 `e3f9322a619f9cd2e876412ae75e9d659ce5f9a0` 修改了模板中尚未归档的 `CHANGELOG.md` `## Unreleased` 条目；本仓库 `0.4.27` 已发版归档，且 `changelogs/CHANGE.0.4.27.md` 原文并未包含过时的 `./scripts/` 描述，按发版流程应在当前 `CHANGELOG.md` 的 `## Unreleased` 记录新变更。
- **Alternatives considered**: 直接修改 `changelogs/CHANGE.0.4.27.md` 会改写已发布历史归档并导致 `CHANGELOG.md` `## Unreleased` 缺失，不符合发版规则。

### Decision 2: 路径与脚本范围

- **Decision**: 仅将 `.dsh/skills/release/SKILL.md` 的 `./scripts/wait-ci-run.sh <run-id>` 与 `./scripts/wait-npm-version.sh` 替换为 `.dsh/skills/release/scripts/wait-ci-run.sh <run-id>` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`，不修改两个 `.sh` 脚本实现。
- **Rationale**: 本仓库已通过 `109-sync-template-updates` 完整引入 `.dsh/skills/release/scripts/` 下的两个脚本，与模板内容一致，仅 `SKILL.md` 命令块中的路径前缀待对齐。
- **Alternatives considered**: 改动脚本位置或添加根目录包装脚本会破坏 `release` skill 的自包含目录结构。
