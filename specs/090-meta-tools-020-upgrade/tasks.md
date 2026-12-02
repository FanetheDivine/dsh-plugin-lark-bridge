---

description: "Task list for 090-meta-tools-020-upgrade"
---

# Tasks: 采用 meta-tools 0.2.0 并发布新版本

**Input**: Design documents from `specs/090-meta-tools-020-upgrade/`

**Prerequisites**: plan.md、spec.md、research.md、data-model.md、contracts/session-list.md、quickstart.md

**Organization**: 按用户故事分组。US1 升级后调度预设照常加载，US2 发版走仓库既有流程。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行（不同文件、无依赖）
- **[Story]**: 所属用户故事（US1、US2）
- 描述含确切文件路径

## Phase 1: Setup（依赖升级）

**Purpose**: 把运行依赖升到 0.2.0 并刷新锁文件。本阶段同时提交 spec/plan/tasks 设计产物。

- [ ] T001 更新 `package.json`：`dependencies["dsh-plugin-meta-tools"]` 改为 `0.2.0`
- [ ] T002 [P] 更新 `pnpm-workspace.yaml`：`minimumReleaseAgeExclude` 中 `dsh-plugin-meta-tools@0.1.8` 改为 `dsh-plugin-meta-tools@0.2.0`
- [ ] T003 运行 `pnpm install` 刷新 `pnpm-lock.yaml`，确认 `node_modules/dsh-plugin-meta-tools/package.json` 的 version 为 `0.2.0`
- [ ] T004 提交 Phase 1：spec/plan/tasks 设计产物与依赖升级（`package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml`、`specs/090-meta-tools-020-upgrade/`）

**Checkpoint**: 依赖解析到 0.2.0，锁文件一致。

---

## Phase 2: User Story 1 - 升级后调度预设照常加载 (Priority: P1) 🎯 MVP

**Goal**: 测试与文档同步到 0.2.0，门禁通过，真实宿主确认装载与 `session_list` 筛选。

**Independent Test**: `pnpm check && pnpm build` 通过；实机工具表无重复，`session_list` 接受 `session_id` 与 `title`。

### Implementation for User Story 1

- [ ] T005 [P] [US1] 更新 `tests/package-pack.test.ts`：`dsh-plugin-meta-tools` 依赖版本断言 `0.1.8` 改为 `0.2.0`
- [ ] T006 [P] [US1] 更新 `docs/known-risks.md` 第 181 行：覆写对照的 meta-tools 版本 `0.1.8` 改为 `0.2.0`
- [ ] T007 [US1] 更新 `CHANGELOG.md` 的 `Unreleased`：记录随包安装的 `dsh-plugin-meta-tools` 升级到 `0.2.0`，`session_list` 支持 `session_id`/`title` 片段筛选、`title` 取代 `query`
- [ ] T008 [US1] 运行 `pnpm format && pnpm check && pnpm build`，确认门禁通过（`presets-patch` 配置断言不变）
- [ ] T009 [US1] 用 `real-device-test` skill 在真实宿主验证：A1 插件与 `sa-dispatch` 预设装载、B1 调度会话工具表无重复、`session_list` 参数含 `session_id`/`title` 且筛选生效；结论写入 `specs/090-meta-tools-020-upgrade/real-device-report.md`
- [ ] T010 [US1] 提交 Phase 2：测试断言、文档版本引用、CHANGELOG 与实机报告

**Checkpoint**: US1 完成，升级在门禁与真实宿主下验证通过。

---

## Phase 3: User Story 2 - 发版走仓库既有流程 (Priority: P1)

**Goal**: 合并到 `main` 后在主工作区发版 `0.4.16`，CI 发布到 npm。

**Independent Test**: npm registry 版本、tag、`package.json`、`changelogs/CHANGE.0.4.16.md` 一致。

### Implementation for User Story 2

- [ ] T011 [US2] 用 `speckit-worktree-finish` 推送分支、开 PR、等 CI 与合并到 `main`，合并后清理 worktree
- [ ] T012 [US2] 主工作区 `git pull` 同步到含本变更的 `main`，执行 `pnpm run release`：检查、格式化、`npm version patch`（`0.4.16`）、归档 CHANGELOG、推送 commit 与 tag
- [ ] T013 [US2] 核对 CI `publish` job 成功，npm registry 出现 `dsh-plugin-lark-bridge@0.4.16`，与 tag、`package.json`、`changelogs/CHANGE.0.4.16.md` 一致

**Checkpoint**: US2 完成，新版本已发布。

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1（Setup）**: 无依赖，立即开始。
- **Phase 2（US1）**: 依赖 Phase 1 的依赖升级与锁文件。
- **Phase 3（US2）**: 依赖 Phase 2 门禁与实机验证通过，且 PR 合并到 `main`。

### Within Each User Story

- T005、T006 可并行（不同文件）。
- T007 在 T005、T006 后（CHANGELOG 汇总）。
- T008 门禁在 T005 ~ T007 后。
- T009 实机验证在 T008 构建产物新鲜后。
- T011 合并 → T012 发版 → T013 核对，严格顺序。

### Parallel Opportunities

- Phase 1：T001 与 T002 不同文件可并行，T003 依赖两者。
- Phase 2：T005 与 T006 不同文件可并行。

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 升级依赖。
2. Phase 2 同步测试与文档，跑门禁与实机验证。
3. US1 独立可验证：调度预设在 0.2.0 下正常装载。

### Incremental Delivery

1. US1 完成 → PR 合并。
2. US2 发版 `0.4.16` → npm 交付。

## Notes

- 不改 `cordis.patch.yml`、`tests/presets-patch.test.ts`、`src/`、`docs/how-it-works.md`：0.2.0 工具集与配置键不变，本插件不调用 `session_list`。
- 发版在主工作区执行，是 AGENTS 主工作区约束的用户要求例外（D-001）。
- 实机驱动为一次性脚本，不入库。
- 每个 Phase 对应一个 commit。