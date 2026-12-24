# Feature Specification: 统一 release skill 脚本调用路径

**Feature Branch**: `fix/111-release-skill-paths`

**Created**: 2026-12-24

**Status**: Draft

**变更类别**: 缺陷修复

**Input**: User description: "同步 dsh-plugin-template 提交 e3f9322a619f9cd2e876412ae75e9d659ce5f9a0，将 `.dsh/skills/release/SKILL.md` 中的 `./scripts/wait-ci-run.sh` 和 `./scripts/wait-npm-version.sh` 改为仓库根目录相对路径。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 统一 release skill 命令块中的脚本路径 (Priority: P1)

维护者在仓库主工作区执行 `/release` 流程时，`.dsh/skills/release/SKILL.md` 中 `sh` 代码块的脚本调用路径直接以仓库根目录为基准，在根目录直接执行命令即可正确调用 `.dsh/skills/release/scripts/` 下的轮询脚本，不与 `.specify/scripts/` 或仓库根目录 `scripts/` 混淆。

**Why this priority**: 仓库根目录存在 `scripts/` 目录，其余 skill 的命令块全部以仓库根目录为基准；修正 `release` skill 的脚本路径可直接消除执行时的路径查找错误与约定冲突。

**Independent Test**: 核对 `.dsh/skills/release/SKILL.md` 中两个脚本调用命令均指向仓库根目录相对路径 `.dsh/skills/release/scripts/` 下实际存在的脚本文件，核对 `CHANGELOG.md` 的 `## Unreleased` 条目准确反映本次同步，且 `pnpm format && pnpm run full-check` 退出码为 0。 `[Unit: N/A — 文档与 skill 路径契约；通过全仓检查与路径核对验证]`

**Acceptance Scenarios**:

1. **Given** 维护者位于仓库主工作区根目录并加载 `release` skill，**When** 按 `.dsh/skills/release/SKILL.md` 步骤 4 与步骤 5 执行 CI 等待与 npm 版本轮询命令，**Then** 命令块使用 `.dsh/skills/release/scripts/wait-ci-run.sh <run-id>` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`，且两个相对路径均解析到仓库内存在的可执行脚本文件。 `[Unit: N/A — 文档路径契约；通过路径核对验证]`
2. **Given** `CHANGELOG.md` 当前为空待发布状态，**When** 完成 `release` skill 路径同步，**Then** `CHANGELOG.md` 在 `## Unreleased` 下记录本次从 `dsh-plugin-template` 同步 `.dsh/skills/release/SKILL.md` 仓库根相对路径的变更。 `[Unit: N/A — 文档一致性核对]`

---

### Edge Cases

- 在主工作区根目录直接复制执行命令块时，路径不依赖先切换到 `.dsh/skills/release/` 目录，也不会误匹配仓库根目录 `scripts/` 下的发布辅助脚本。
- 本次仅更新 `.dsh/skills/release/SKILL.md` 与 `CHANGELOG.md`，不改动 `.dsh/skills/release/scripts/` 下的脚本逻辑、参数接口与输出契约，也不改动已归档的 `changelogs/CHANGE.0.4.27.md`。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `.dsh/skills/release/SKILL.md` 步骤 4 与步骤 5 的 `sh` 代码块 MUST 使用仓库根目录相对路径 `.dsh/skills/release/scripts/wait-ci-run.sh <run-id>` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`。
- **FR-002**: `.dsh/skills/release/SKILL.md` 引用的全部仓库内路径 MUST 指向实际存在的文件，并遵守 `.specify/constitution.md` 原则 V。
- **FR-003**: `CHANGELOG.md` MUST 新增 `## Unreleased` 条目记录本次模板提交同步。
- **FR-004**: 仓库交付门禁 `pnpm format && pnpm run full-check` MUST 退出码为 0。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `.dsh/skills/` 下全部 `SKILL.md` 的 `sh` 命令块均统一使用仓库根目录相对路径，不存在 `./scripts/` 相对路径残留。
- **SC-002**: `.dsh/skills/release/SKILL.md` 引用的两个脚本路径在仓库根目录可直接定位到对应文件，`CHANGELOG.md` 已在 `## Unreleased` 记录本次变更。
- **SC-003**: `pnpm format && pnpm run full-check` 执行退出码为 0。

## Assumptions

- 本次仅同步 `dsh-plugin-template` 提交 `e3f9322a619f9cd2e876412ae75e9d659ce5f9a0` 对 `release` skill 脚本路径的修正及 `CHANGELOG.md` 更新，不调整 `wait-ci-run.sh` 与 `wait-npm-version.sh` 的脚本实现。
- `.dsh/skills/real-device-test/SKILL.md` 中 Markdown 文档链接（`references/cases.md`、`references/pitfalls.md`）遵循 `<skill_resources>` 约定，不在本次修改范围内。
