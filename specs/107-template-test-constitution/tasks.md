# Tasks: 迁移模板测试、隔离实机、轮询脚本与宪章 v3.0.0

**Input**: Design documents from `/specs/107-template-test-constitution/`
**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `data-model.md`, `quickstart.md`

## Phase 1: Setup & Build Configuration (Shared Infrastructure)

**Purpose**: 更新构建事实源导出、Vitest 配置与包依赖/发布脚本。

- [X] T001 Export `HOST_ENTRIES` and `CLIENT_BUNDLE_FILES` as single source of truth in `tsdown.config.ts`
- [X] T002 [P] Update `DIST_TESTS` and enable `clearMocks: true` and `restoreMocks: true` in `vitest.config.ts`
- [X] T003 [P] Remove `jsdom` devDependency and reorder `release` script to run `pnpm format && pnpm run full-check` before `npm version patch` in `package.json` and `pnpm-lock.yaml`

---

## Phase 2: User Story 1 - 测试体系迁移与纯 Node 确定性优化 (Priority: P1) 🎯 MVP

**Goal**: 清除非插件/静态/CSS/`jsdom`/假前端 `ctx` 测试，迁移单一事实源产物防线，将前端纯状态逻辑迁至纯 Node 单测，并消除现有后端测试的真实延时与临时目录泄漏。

**Independent Test**: `pnpm format && pnpm run full-check` 全绿通过。

- [X] T004 [P] [US1] Delete non-plugin script, static asset, CSS, jsdom, and fake-client tests (`tests/gui-up.test.ts`, `tests/sync-main.test.ts`, `tests/worktree-extension.test.ts`, `tests/release-archive.test.mjs`, `tests/publish-guard.test.mjs`, `tests/metadata.test.ts`, `tests/icon.test.ts`, `tests/package-metadata.test.ts`, `tests/card-styles.test.ts`, `tests/client-bundle.test.ts`, `tests/client.test.ts`, `tests/notify-card.test.ts`) and `scripts/pack-report.mjs`
- [X] T005 [P] [US1] Strip `makeClientCtx`, `makeMessage`, `textBlock`, `makeUseWorkspaces`, and `WorkspaceViewInput`, and add `mutateResult` to `makeConfigFormScope` in `tests/helpers.ts`; simplify `tests/support/primitives.ts` for pure Node model/form tests
- [X] T006 [P] [US1] Add `tests/support/pack-report.ts` and `tests/pack-report.test.ts` (replacing `tests/pack-report.test.mjs`)
- [X] T007 [P] [US1] Refactor `tests/support/dist-freshness.ts` and `tests/dist-freshness.test.ts` to derive all host entries, declarations, exports targets, and client bundles from `tsdown.config.ts` and `package.json`
- [X] T008 [P] [US1] Refactor `tests/package-pack.test.ts` to validate full derived products, multi-row assets, tarball include/exclude boundaries, zero `lark-cli`, and no `dist/client.css` (without `dist/client.js` string assertions)
- [X] T009 [P] [US1] Update `tests/dependency-versions.test.ts` to support optional `peerDependencies` lower-bound checks and stale `@deepseek-ai/*` exclude detection
- [X] T010 [US1] Create `tests/client-logic.test.ts` covering pure Node logic extracted from `client.test.ts` (`workspaceOptions`, `AuthOverlay` reducer & signature, `StatusController`, `TaskStatusController`, `PresetSelect` `currentText` & `menuItems`) and strengthen `tests/config-form.test.ts` with `mutateResult: false` and `TaskConfigForm` / `defaultTaskTypeField` boundary tests
- [X] T011 [P] [US1] Remove `makeClientCtx` from `tests/notify-node.test.ts` and inline `textBlock` in `tests/managed-turn-report.test.ts`
- [X] T012 [P] [US1] Replace `setTimeout` delays with deterministic async barriers/fake timers and add `afterEach` temp-dir & `DSH_HOME` cleanup in `tests/managed-task-log.test.ts`, `tests/plugin.test.ts`, `tests/bridge.test.ts`, `tests/sessions.test.ts`, and `tests/state.test.ts`

---

## Phase 3: User Story 2 - 迁移克制输出轮询脚本 (Priority: P1)

**Goal**: 新增非 TTY 安全的克制输出轮询脚本并验证其输出与退出码契约。

**Independent Test**: 使用临时 `WORKTREE_GH` 桩脚本在非 TTY 管道下验证三个脚本全部场景通过。

- [ ] T013 [P] [US2] Add `.specify/scripts/wait-pr-checks.sh`, `.specify/scripts/wait-pr-merge.sh`, and `.specify/scripts/wait-ci-run.sh` with executable permissions
- [ ] T014 [US2] Verify all three polling scripts under non-TTY pipe with stub `WORKTREE_GH` covering startup, unchanged silence, state change, fast-fail, no-checks initial window, and transient retry

---

## Phase 4: User Story 3 - 四重隔离实机测试重构与项目适配 (Priority: P1)

**Goal**: 重构 `.dsh/skills/real-device-test/` 落实四重隔离，并将测试驱动从模板 `demo_echo` 适配为 `dsh-plugin-lark-bridge` 的三行装载、工具、路由、配置与前端交互验证。

**Independent Test**: 执行 `setup-env.sh --export`、`run-test.mjs`、`gui-up.sh`、`browser-test.mjs`、`gui-down.sh`，前后端用例全通、控制台 0 报错且干净清理。

- [ ] T015 [P] [US3] Refactor `.dsh/skills/real-device-test/scripts/setup-env.sh` and `register-workspace.mjs` for four-layer isolation, `--export`, restrained install logs, worktree/primary-repo overlap guards, and multi-row `cordis.patch.yml` isolation overrides
- [ ] T016 [P] [US3] Refactor `.dsh/skills/real-device-test/scripts/gui-up.sh` and add `gui-down.sh` with cross-platform Node port probing, Node detached spawn & exact `gui.pid`, ANSI stripping, failure cleanup, and safe process-tree shutdown
- [ ] T017 [US3] Refactor `.dsh/skills/real-device-test/scripts/mock-provider.mjs`, `run-test.mjs`, and `browser-test.mjs` to enforce isolation invariants, fix `run-test.mjs` catch bug, and verify `dsh-plugin-lark-bridge` three-row activation, `lark_notify` visibility & routes, `workspaceRoot` hot reload, plugins page, main & `lark-super-agent` config pages, and zero console/page errors
- [ ] T018 [P] [US3] Update `.dsh/skills/real-device-test/SKILL.md`, `references/cases.md`, and `references/pitfalls.md` to match the isolated scripts and `dsh-plugin-lark-bridge` test cases

---

## Phase 5: User Story 4 - 宪章 v3.0.0 与技能、模板、文档同步 (Priority: P2)

**Goal**: 升级 `.specify/constitution.md` 至 v3.0.0，并同步模板、技能、文档与 `CHANGELOG.md`。

**Independent Test**: 逐文件核查无失效引用、无冲突规则、无模板残留包名，且 `pnpm format && pnpm run full-check` 通过。

- [ ] T019 [P] [US4] Upgrade `.specify/constitution.md` to v3.0.0 (Principles II, IV, VII and Governance Spec stage gates)
- [ ] T020 [P] [US4] Sync `.specify/templates/tasks-template.md`, `.dsh/skills/speckit-tasks/SKILL.md`, `.dsh/skills/speckit-worktree-finish/SKILL.md`, and `.dsh/skills/release/SKILL.md`
- [ ] T021 [P] [US4] Sync `docs/development.md`, `docs/i18n.md`, `docs/known-risks.md`, and `CHANGELOG.md`
- [ ] T022 [US4] Run final `pnpm format && pnpm run full-check` and isolated real-device end-to-end verification per `quickstart.md`
