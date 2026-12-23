---
description: "Task list for syncing template skill scripts and quiet build/dev scripts"
---

# Tasks: 同步模板最新 Skill 脚本与构建输出收紧

**Input**: Design documents from `specs/109-sync-template-updates/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `quickstart.md`

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2)

---

## Phase 1: User Story 1 - 发版 Skill 内置 CI 与 npm 版本轮询脚本 (Priority: P1)

**Goal**: 将 `wait-ci-run.sh` 迁入 `.dsh/skills/release/scripts/`，新增 `wait-npm-version.sh`，并同步更新 `.dsh/skills/release/SKILL.md` 与 `docs/development.md`。

**Independent Test**: 验证 `.dsh/skills/release/scripts/wait-ci-run.sh` 与 `wait-npm-version.sh` 的 `--help` 与桩 `NPM_BIN` 单行轮询行为，且 `.specify/scripts/wait-ci-run.sh` 已移除。

- [ ] T001 [US1] 将 `.specify/scripts/wait-ci-run.sh` 迁入 `.dsh/skills/release/scripts/wait-ci-run.sh` 并移除原文件
- [ ] T002 [P] [US1] 新增 `.dsh/skills/release/scripts/wait-npm-version.sh`（同步模板版本并保持克制单行输出）
- [ ] T003 [P] [US1] 更新 `.dsh/skills/release/SKILL.md` 对齐模板的 `./scripts/wait-ci-run.sh`、`./scripts/wait-npm-version.sh` 与超时失败处理
- [ ] T004 [P] [US1] 更新 `docs/development.md` 从 `## 维护 worktree 与轮询脚本` 移除 `wait-ci-run.sh` 条目

**Checkpoint**: `release` skill 及其 `scripts/` 目录与模板对齐，`.specify/scripts/` 仅保留 6 个 worktree/PR 脚本。

---

## Phase 2: User Story 2 - 收紧 `build` 与 `dev` 脚本打包日志噪音 (Priority: P1)

**Goal**: 在 `package.json` 的 `dev` 与 `build` 脚本为 `tsdown` 添加 `--logLevel warn`。

**Independent Test**: 运行 `pnpm build` 与 `pnpm run full-check` 确认无例行 `info` 日志输出且产物完整、退出码为 0。

- [ ] T005 [US2] 更新 `package.json` 的 `scripts.dev` 为 `tsdown --watch --logLevel warn` 与 `scripts.build` 为 `tsdown --logLevel warn && tsc -p tsconfig.build.json && pnpm run test:dist --reporter=minimal --silent=passed-only`

**Checkpoint**: `build` 与 `dev` 脚本已收紧打包日志级别。

---

## Phase 3: Polish & Verification

**Purpose**: 补充 `CHANGELOG.md`、执行脚本验证与全量质量门禁，并核对公开引用与保留边界。

- [ ] T006 在 `CHANGELOG.md` 的 `## Unreleased` 记录本次模板同步变更
- [ ] T007 [P] 执行 `wait-ci-run.sh --help`、`wait-npm-version.sh --help` 及临时 `NPM_BIN` 桩脚本验证单行输出与匹配退出码
- [ ] T008 运行 `pnpm format && pnpm run full-check`，核对 `git diff origin/main -- src/ tests/` 为空且新增与修改文件无本机盘符路径

---

## Dependencies & Execution Order

- **Phase 1 (US1)**: 独立可执行，完成后提交本阶段 commit。
- **Phase 2 (US2)**: 独立可执行，完成后提交本阶段 commit。
- **Phase 3 (Polish)**: 依赖 Phase 1 与 Phase 2 全部完成，完成后提交最终收尾 commit。
