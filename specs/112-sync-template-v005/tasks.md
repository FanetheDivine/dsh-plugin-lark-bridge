---

description: "Task list for 112 sync template v0.0.5 updates"
---

# Tasks: 同步模板 v0.0.5 工作流与实机脚本更新

**Input**: Design documents from `/specs/112-sync-template-v005/`

**Prerequisites**: plan.md (required), spec.md (required for user stories), research.md, quickstart.md

**Organization**: Tasks are grouped by phase and user story to enable independent implementation and verification.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3)
- Include exact file paths in descriptions

## Phase 1: User Story 1 - 加固 worktree 与 PR 轮询脚本 (Priority: P1) 🎯 MVP

**Goal**: 同步 `.specify/scripts/` 与 `.dsh/skills/release/scripts/` 的加固与单次 Node 轮询解析实现。

**Independent Test**: 在隔离临时 git 仓库与 `WORKTREE_GH` 桩环境下验证 `create-worktree.sh`、`finish-worktree.sh`、`wait-pr-checks.sh`、`wait-pr-merge.sh` 与 `wait-ci-run.sh`。

### Implementation for User Story 1

- [X] T001 [P] [US1] 同步 `.specify/scripts/create-worktree.sh` 的目标路径预检与失败占号释放逻辑
- [X] T002 [P] [US1] 同步 `.specify/scripts/finish-worktree.sh` 的已注册关联 worktree 校验、longpaths、rmSync 重试与先本地后远程删除顺序
- [X] T003 [P] [US1] 同步 `.specify/scripts/wait-pr-checks.sh` 与 `.dsh/skills/release/scripts/wait-ci-run.sh` 的单次 Node 解析逻辑
- [X] T004 [P] [US1] 同步 `.specify/scripts/wait-pr-merge.sh` 的 `reviewDecision` 基线对比、bot 评论过滤与单次 Node 解析逻辑

**Checkpoint**: worktree 管理与轮询脚本同步完成并可独立验证。

---

## Phase 2: User Story 2 - 简化 real-device-test 脚本并保留本插件定制 (Priority: P1)

**Goal**: 同步 `real-device-test` 的简化参数、`#!/usr/bin/env bash`、`--help`、`--clean` 安全清理与直接调用提示，同时保留 `dsh-plugin-lark-bridge` 三行配置、路由与浏览器用例定制。

**Independent Test**: 验证 `setup-env.sh --help`、`gui-up.sh --help`、`gui-down.sh --help` 与 `gui-down.sh --clean` 隔离守卫，核对本插件定制完整保留。

### Implementation for User Story 2

- [ ] T005 [P] [US2] 同步 `.dsh/skills/real-device-test/scripts/gui-up.sh` 的 `#!/usr/bin/env bash`、`--help`、默认 `RDT_PROFILE` 与直接调用 `gui-down.sh`
- [ ] T006 [P] [US2] 同步 `.dsh/skills/real-device-test/scripts/gui-down.sh` 的 `#!/usr/bin/env bash`、`--help`、默认 `RDT_PROFILE` 与 `--clean` 隔离校验清理
- [ ] T007 [P] [US2] 合并 `.dsh/skills/real-device-test/scripts/setup-env.sh` 的 `#!/usr/bin/env bash`、`--help`、`--profile`、默认仓库目录与直接调用输出，保留 `toLinuxPath`、`workspaceRoot`、`# RDT_ISOLATION_BEGIN` 块与插件工作区 `README.md`
- [ ] T008 [P] [US2] 更新 `.dsh/skills/real-device-test/scripts/browser-test.mjs`、`SKILL.md` 与 `references/pitfalls.md` 为直接脚本调用并补充 `--clean` 说明，保留插件三行与 C1–C5 定制

**Checkpoint**: `real-device-test` 脚本与文档更新完成，简化参数与本插件定制均已就绪。

---

## Phase 3: User Story 3 - 统一脚本直接调用与可执行权限并记录变更 (Priority: P2)

**Goal**: 为 7 个缺失可执行位的 `.sh` 文件补齐 Git 索引 `100755` 权限位，并在 `CHANGELOG.md` 记录本次同步。

**Independent Test**: 核对 `.dsh/` 与 `.specify/` 下全部 `.sh` 文件权限均为 `100755`，`.dsh/`、`.specify/`、`docs/` 中无 `bash <script>.sh` 残留，且 `CHANGELOG.md` 准确记录。

### Implementation for User Story 3

- [ ] T009 [P] [US3] 为 `.specify/scripts/sync-baseline.sh`、`wait-pr-checks.sh`、`wait-pr-merge.sh`、`.dsh/skills/release/scripts/wait-ci-run.sh`、`wait-npm-version.sh`、`.dsh/skills/real-device-test/scripts/setup-env.sh` 与 `gui-down.sh` 设置 Git 索引可执行位 `100755`
- [ ] T010 [P] [US3] 更新 `CHANGELOG.md` 的 `## Unreleased` 记录从 `dsh-plugin-template` `0.0.4` → `0.0.5` 同步的变更并确保遵守原则 V

**Checkpoint**: 可执行位与变更记录均已就位。

---

## Phase 4: Polish & Cross-Cutting Concerns

**Purpose**: 命令行实测、宪章合规审查与全仓质量门禁验证

- [ ] T011 按 `specs/112-sync-template-v005/quickstart.md` 执行语法检查、直接调用残留检查、`--help`、`gui-down.sh --clean` 隔离守卫、临时 git 仓库与 `WORKTREE_GH` 桩脚本实测
- [ ] T012 审查宪章原则 II、IV、V、VII 合规性，执行 `pnpm format && pnpm run full-check` 并确认退出码为 0 且 `git diff origin/main -- src/ tests/` 为空

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (US1)**: 无前置依赖，可立即执行
- **Phase 2 (US2)**: 无前置依赖，可与 Phase 1 并行或顺序执行
- **Phase 3 (US3)**: 在 Phase 1 与 Phase 2 的 `.sh` 文件内容落盘后补齐 `100755` 与 `CHANGELOG.md`
- **Phase 4 (Polish)**: 依赖 Phase 1–3 全部完成

### Parallel Opportunities

- Phase 1 的 `T001`–`T004` 修改互不重叠的脚本文件，可并行执行。
- Phase 2 的 `T005`–`T008` 修改互不重叠的脚本与文档文件，可并行执行。
- Phase 3 的 `T009` 与 `T010` 可并行执行。

## Implementation Strategy

### MVP First (User Story 1)

1. 完成 Phase 1（`T001`–`T004`）并提交对应 commit
2. 完成 Phase 2（`T005`–`T008`）并提交对应 commit
3. 完成 Phase 3（`T009`–`T010`）并提交对应 commit
4. 完成 Phase 4（`T011`–`T012`）实测与全仓门禁并提交收口 commit
