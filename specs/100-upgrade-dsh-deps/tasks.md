---

description: "Task list for 100-upgrade-dsh-deps"
---

# Tasks: 升级 DSH 依赖并规范传递 peer 依赖

**Input**: Design documents from `specs/100-upgrade-dsh-deps/`

**Prerequisites**: `plan.md` (Approved), `spec.md` (Approved), `research.md`, `data-model.md`, `contracts/dependencies.md`, `quickstart.md`

**Organization**: 按用户故事分阶段执行。每个阶段对应一个 git commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行执行（不同文件、无未完成依赖）
- **[Story]**: 所属用户故事（`US1`、`US2`、`US3`）
- 描述含确切文件路径

## Phase 1: Setup（依赖对齐与锁文件更新）

**Purpose**: 将直接依赖、开发依赖与工作区发布年龄排除清单对齐至 `0.3.0-rc.1`、`dsh-plugin-meta-tools@0.2.1`、React 19 与配套传递 peer 依赖，并提交设计产物。

- [X] T001 更新 `package.json`：`dependencies["dsh-plugin-meta-tools"]` 改为 `0.2.1`；全部 25 个 `@deepseek-ai/dsh-*` devDependencies 锁定 `0.3.0-rc.1`；`@deepseek-ai/cordis` 改为 `~4.2.0`、`@deepseek-ai/cordis-plugin-loader` 改为 `~1.2.0`、`@deepseek-ai/schemastery` 改为 `~3.20.0`；`react` 与 `react-dom` 改为 `^19.3.1`、`@types/react` 与 `@types/react-dom` 改为 `~19.3.0`
- [X] T002 [P] 更新 `pnpm-workspace.yaml`：`minimumReleaseAgeExclude` 中的 `@deepseek-ai/dsh-*` 更新为 `0.3.0-rc.1`、`dsh-plugin-meta-tools@0.2.1`，并列入同步升级且新发布的 `@deepseek-ai/cordis@4.2.0`、`@deepseek-ai/cordis-plugin-loader@1.2.0`、`@deepseek-ai/cordis-plugin-include@1.2.0`、`@deepseek-ai/cordis-plugin-group@1.2.0`、`@deepseek-ai/cordis-plugin-timer@1.3.0`、`@deepseek-ai/cosmokit@1.10.0`、`@deepseek-ai/schemastery@3.20.0`
- [X] T003 运行 `pnpm install` 刷新 `pnpm-lock.yaml`，核对锁文件中 `@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader`、`@deepseek-ai/cordis-plugin-include`、`@deepseek-ai/cordis-plugin-group`、`@deepseek-ai/cosmokit`、`@deepseek-ai/schemastery` 与 `@deepseek-ai/dsh-*` 仅解析出单一对齐版本，无旧版残留
- [X] T004 提交 Phase 1 commit：`package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml` 与 `specs/100-upgrade-dsh-deps/`

**Checkpoint**: 依赖清单、工作区排除清单与锁文件均已对齐至 `0.3.0-rc.1` 与传递 peer 目标版本。

---

## Phase 2: User Story 1 - 对齐 0.3.0-rc.1 与传递 peer 依赖 (Priority: P1) 🎯 MVP

**Goal**: 同步测试断言与标准预设快照，并在不修改插件 `src/` 的前提下通过全部静态检查、单元测试与打包产物测试。

**Independent Test**: `pnpm format && pnpm check && pnpm build` 退出码为 0，且 `tests/dependency-versions.test.ts` 与 `tests/package-pack.test.ts` 通过。

### Implementation for User Story 1

- [ ] T005 [P] [US1] 更新 `tests/package-pack.test.ts`：`dsh-plugin-meta-tools` 依赖版本断言从 `0.2.0` 改为 `0.2.1`
- [ ] T006 [P] [US1] 更新 `tests/support/standard-preset.yml`：同步为 `@deepseek-ai/dsh-web-app@0.3.0-rc.1` 的 `presets/standard.patch.yml`
- [ ] T007 [US1] 扩展 `tests/dependency-versions.test.ts`：新增对 `pnpm-lock.yaml` 的校验，断言 `@deepseek-ai/cordis`、`@deepseek-ai/cordis-plugin-loader`、`@deepseek-ai/cordis-plugin-include`、`@deepseek-ai/cordis-plugin-group`、`@deepseek-ai/cosmokit`、`@deepseek-ai/schemastery` 与 `@deepseek-ai/dsh-*` 各自只解析出单一版本且与目标宿主对齐，并核对 `minimumReleaseAgeExclude` 覆盖
- [ ] T008 [US1] 运行 `pnpm format && pnpm check && pnpm build`，确认源码未改动且无任何破坏性接口/类型报错；若发生破坏性接口变化则按 D-004 立即中止并向用户汇报
- [ ] T009 [US1] 提交 Phase 2 commit：`tests/package-pack.test.ts`、`tests/support/standard-preset.yml`、`tests/dependency-versions.test.ts`

**Checkpoint**: US1 独立完成，门禁与打包回归全部通过。

---

## Phase 3: User Story 2 - 沉淀传递 peer 依赖对齐规则 (Priority: P1)

**Goal**: 修订宪章原则 I 固化传递 peer 依赖对齐与排除要求，更新文档版本引用与 `CHANGELOG.md`，遵守单一归属规则。

**Independent Test**: `.specify/memory/constitution.md` 版本升至 `2.2.0` 且原则 I 含传递 peer 依赖规则；`docs/` 通过链接引用宪章原则 I；质量门禁通过。

### Implementation for User Story 2

- [ ] T010 [US2] 修订 `.specify/memory/constitution.md`：按 `speckit-constitution` 规范将版本从 `2.1.0` 升至 `2.2.0`（MINOR），在原则 I「宿主依赖版本」补充核对目标 `@deepseek-ai/dsh` 的传递依赖与传递 `peerDependencies`（含 `cordis-plugin-include`、`cordis-plugin-group`、`cosmokit` 等）的要求，要求锁文件单一对齐并将同期新发布包列入 `minimumReleaseAgeExclude`
- [ ] T011 [P] [US2] 更新 `docs/known-risks.md`：第 6 行宿主锁定版本从 `0.2.2-rc.5` 改为 `0.3.0-rc.1`，第 181 行覆写对照的 meta-tools 版本从 `0.2.0` 改为 `0.2.1`，「安装 rc 依赖」与「共享宿主实例」保持通过链接引用宪章原则 I
- [ ] T012 [P] [US2] 更新 `docs/development.md`：第 156 行 `tests/support/standard-preset.yml` 宿主版本注记从 `0.2.2-rc.5` 改为 `0.3.0-rc.1`，并补充一句链接指向 `../.specify/memory/constitution.md` 原则 I
- [ ] T013 [US2] 更新 `CHANGELOG.md`：新增 `Unreleased` 条目记录 DSH `0.3.0-rc.1` 与 `dsh-plugin-meta-tools@0.2.1` 及 React 19 依赖升级、传递 peer 依赖校验与宪章原则 I 修订
- [ ] T014 [US2] 运行 `pnpm format && pnpm check && pnpm build`，确认文档与宪章更新后门禁继续通过
- [ ] T015 [US2] 提交 Phase 3 commit：`.specify/memory/constitution.md`、`docs/known-risks.md`、`docs/development.md`、`CHANGELOG.md`

**Checkpoint**: US2 独立完成，宪章与文档遵守单一归属原则且门禁通过。

---

## Phase 4: User Story 3 - 实机测试、合并 PR 与发布 0.4.23 (Priority: P1)

**Goal**: 在 `0.3.0-rc.1` 隔离真实宿主完成前后端实机测试并记录报告，随后完成合并 PR、清理 worktree 与主工作区发版 `0.4.23`。

**Independent Test**: `real-device-report.md` 记录 `0.3.0-rc.1` 真实宿主前后端验证全部通过；PR 合并至 `main` 且 worktree 已清理；`v0.4.23` 与 npm registry 一致。

### Implementation for User Story 3

- [ ] T016 [US3] 使用 `real-device-test` skill 搭建隔离 `0.3.0-rc.1` 宿主测试 profile（`~/.dsh-local/dsh-0.3.0-rc.1`），执行后端实机测试（主行、`lark-super-agent`、`sa-dispatch` 装载、工具表无重复、`session_create`/`lark_notify`）与浏览器 GUI 实机测试（插件详情页、配置页、弹窗及 React 19 渲染无控制台错误）；若出现破坏性接口/运行失败则按 D-004 中止并汇报
- [ ] T017 [US3] 将实机验证结果写入 `specs/100-upgrade-dsh-deps/real-device-report.md`，清理测试 profile 目录并确认无一次性驱动脚本留在仓库中
- [ ] T018 [US3] 更新 `specs/100-upgrade-dsh-deps/tasks.md` 勾选状态，运行最终 `pnpm format && pnpm check && pnpm build`，并提交 Phase 4 commit：`specs/100-upgrade-dsh-deps/real-device-report.md`、`specs/100-upgrade-dsh-deps/tasks.md`

**Checkpoint**: 实机测试通过并留档，分支准备好交付与合并。

---

## Phase 5: Polish & 合并收尾发版

**Purpose**: 走 `speckit-worktree-finish` 合并 PR 并清理 worktree，随后在主工作区同步 `main` 并执行 `pnpm run release` 发布 `0.4.23`。

- [ ] T019 执行 `/speckit-worktree-finish`：同步 `origin/main`、校验 spec 编号、推送 `chore/100-upgrade-dsh-deps`、创建 PR、等待 CI `check` 通过、合并 PR 至 `main` 并清理 `worktrees/100-upgrade-dsh-deps`
- [ ] T020 在主工作区切回后运行 `git pull --ff-only`，执行 `pnpm run release`（依次运行检查、格式化、`npm version patch` 递增至 `0.4.23`、归档 `changelogs/CHANGE.0.4.23.md`、推送 commit 与 `v0.4.23` tag）
- [ ] T021 核对 GitHub Actions `publish` job 成功完成且 npm registry 可查询到 `dsh-plugin-lark-bridge@0.4.23`

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1（Setup）**: 无依赖，立即开始。
- **Phase 2（US1）**: 依赖 Phase 1 完成 `pnpm install` 与锁文件刷新。
- **Phase 3（US2）**: 依赖 Phase 2 确认 `0.3.0-rc.1` 与 React 19 无破坏性接口变化后，更新宪章与文档。
- **Phase 4（US3）**: 依赖 Phase 2 构建产物与 Phase 3 文档完成，在隔离 `0.3.0-rc.1` 宿主做实机测试。
- **Phase 5（合并收尾发版）**: 依赖 Phase 4 实机验证通过并完成全部阶段提交。

### Parallel Opportunities

- Phase 1：T001 与 T002 分属 `package.json` 与 `pnpm-workspace.yaml`，可并行。
- Phase 2：T005 与 T006 分属 `tests/package-pack.test.ts` 与 `tests/support/standard-preset.yml`，可并行。
- Phase 3：T011 与 T012 分属 `docs/known-risks.md` 与 `docs/development.md`，可并行。

## Implementation Strategy

### MVP First (User Story 1)

1. Phase 1 对齐所有依赖与排除清单并刷新锁文件。
2. Phase 2 更新测试与标准预设快照，通过 `pnpm check && pnpm build`。

### Incremental Delivery

1. Phase 3 修订宪章原则 I 并同步文档与 CHANGELOG。
2. Phase 4 在隔离 `0.3.0-rc.1` 宿主完成前后端实机测试。
3. Phase 5 合并 PR、清理 worktree、主工作区发布 `0.4.23`。

## Notes

- 不得修改 `src/` 与 `cordis.patch.yml`；如遇破坏性接口变化立即中止并向用户汇报（D-004）。
- 每个 Phase（1–4）各自对应一个 commit，Phase 5 由 `speckit-worktree-finish` 与 `pnpm run release` 完成。
