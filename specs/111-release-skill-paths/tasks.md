---

description: "Task list for 111 release skill script path alignment"
---

# Tasks: 统一 release skill 脚本调用路径

**Input**: Design documents from `/specs/111-release-skill-paths/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, quickstart.md

**Organization**: Tasks are grouped by phase and user story to enable independent implementation and verification.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1)
- Include exact file paths in descriptions

## Phase 1: User Story 1 - 统一 release skill 命令块中的脚本路径 (Priority: P1) 🎯 MVP

**Goal**: 将 `.dsh/skills/release/SKILL.md` 中两个发版轮询脚本调用统一为仓库根目录相对路径，并在 `CHANGELOG.md` 的 `## Unreleased` 记录本次同步。

**Independent Test**: 核对 `.dsh/skills/release/SKILL.md` 中的两个脚本调用路径指向仓库内存在的可执行文件，且 `CHANGELOG.md` 准确记录本次变更。

### Implementation for User Story 1

- [ ] T001 [P] [US1] 更新 `.dsh/skills/release/SKILL.md` 步骤 4 与步骤 5，将 `./scripts/wait-ci-run.sh <run-id>` 与 `./scripts/wait-npm-version.sh` 改为 `.dsh/skills/release/scripts/wait-ci-run.sh <run-id>` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`
- [ ] T002 [P] [US1] 更新 `CHANGELOG.md`，新增 `## Unreleased` 章节并记录从 `dsh-plugin-template` 同步 `release` skill 仓库根相对路径的变更

**Checkpoint**: `.dsh/skills/release/SKILL.md` 与 `CHANGELOG.md` 更新完成，可独立核对路径与变更记录。

---

## Phase 2: Polish & Cross-Cutting Concerns

**Purpose**: 路径一致性复核、宪章合规审查与全仓质量门禁验证

- [ ] T003 核对 `.dsh/skills/` 下全部 `SKILL.md` 不存在 `./scripts/` 残留且 `.dsh/skills/release/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/scripts/wait-npm-version.sh` 存在，按 `specs/111-release-skill-paths/quickstart.md` 完成校验
- [ ] T004 审查测试与脚本合规性（确认遵守 `.specify/constitution.md` 原则 II、V、VII，未引入禁止的静态文案/脚本测试且未写入本地绝对路径），执行 `pnpm format && pnpm run full-check` 并确认退出码为 0

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (User Story 1)**: 无前置依赖，可立即执行
- **Phase 2 (Polish)**: 依赖 Phase 1 全部完成

### Parallel Opportunities

- `T001` 与 `T002` 分别修改 `.dsh/skills/release/SKILL.md` 与 `CHANGELOG.md`，可并行执行

## Implementation Strategy

### MVP First (User Story 1)

1. 完成 Phase 1（`T001`、`T002`）并提交对应 commit
2. 完成 Phase 2（`T003`、`T004`）全仓验证并提交收口 commit
