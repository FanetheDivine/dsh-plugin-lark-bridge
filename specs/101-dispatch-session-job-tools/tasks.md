# Tasks: 调度会话加入后台任务工具

**Input**: Design documents from `specs/101-dispatch-session-job-tools/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, contracts/preset-patch.md

**Tests**: 规格与计划要求同步更新 `tests/presets-patch.test.ts`，因此包含测试任务。

**Organization**: 任务按用户故事分组，每个阶段对应一个 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行，不同文件且无未完成依赖
- **[Story]**: 所属用户故事（US1、US2、US3）
- 描述中包含精确文件路径

## Phase 1: User Story 1 - 调度会话使用后台任务工具 (Priority: P1) 🎯 MVP

**Goal**: `SA-调度会话` 预设声明宿主 `tool-jobs` 子行，测试断言同步覆盖。

**Independent Test**: 运行 `tests/presets-patch.test.ts`，确认调度预设包含 `tool-jobs` 子行且与标准预设声明一致，其他预设断言通过。

- [x] T001 [US1] 在 `cordis.patch.yml` 的 `preset-sa-dispatch` 中，于 `tool-fs-search` 与 `tool-web` 之间加入 `id: tool-jobs`、`name: '@deepseek-ai/dsh-tool-jobs'` 子行，不写 `config` 或 `disabled`
- [x] T002 [US1] 更新 `tests/presets-patch.test.ts`：子行列表加入 `['tool-jobs', '@deepseek-ai/dsh-tool-jobs']`，并断言该子行与 `tests/support/standard-preset.yml` 的 `tool-jobs` 声明一致且无 `config`
- [x] T003 [US1] 运行 `pnpm exec vitest run --project code tests/presets-patch.test.ts` 与 `pnpm format`，确认测试通过并提交阶段 1

**Checkpoint**: `SA-调度会话` 预设包含完整后台任务能力，结构测试通过。

---

## Phase 2: User Story 2 - 后台任务完成结果回到调度会话 (Priority: P2)

**Goal**: 用户与开发者文档、变更记录同步说明调度会话的后台任务工具、完成通知与风险。

**Independent Test**: 检查 `README.md`、`docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md` 的描述与 `cordis.patch.yml` 一致，文档中不再出现 `SA-调度会话` 不含 `tool-jobs` 的陈述。

- [x] T004 [P] [US2] 在 `README.md` 的「关于调度会话」节补充调度会话支持 `job_output`、`job_list`、`job_kill` 与后台运行
- [x] T005 [P] [US2] 更新 `docs/how-it-works.md` 的预设组成表与说明：加入 `tool-jobs` 与三项 job 工具，记录 shell `run_in_background`、超时转后台与完成通知，删除「不含 `tool-jobs`」的旧说明
- [x] T006 [P] [US2] 更新 `docs/known-risks.md`：替换「shell 后台任务」节，记录默认唤醒空闲调度会话、后台任务没有前台超时需主动终止、jobs 服务缺失时子行不激活
- [x] T007 [P] [US2] 在 `CHANGELOG.md` 的 `## Unreleased` 下记录调度会话加入后台任务工具
- [x] T008 [US2] 运行 `pnpm format` 并提交阶段 2

**Checkpoint**: 归属文档与变更记录和实现一致。

---

## Phase 3: User Story 3 - 其他预设与现有调度能力保持不变 (Priority: P3)

**Goal**: 在真实 DSH 宿主验证工具表与后台任务流程，确认其他预设与既有测试不受影响，并通过完整质量门禁。

**Independent Test**: 真实宿主工具表含三项 job 工具各一次，shell 工具含 `run_in_background`，后台任务可启动、列出、读取、终止；`pnpm format && pnpm check && pnpm build` 通过。

- [x] T009 [US3] 按 `specs/101-dispatch-session-job-tools/quickstart.md` 在真实 DSH 宿主验证调度会话工具表、`run_in_background`、超时转后台、`job_list`、`job_output`、`job_kill`、完成通知与标准预设不变，并将结果写入 `specs/101-dispatch-session-job-tools/real-device-report.md`
- [x] T010 [US3] 运行 `pnpm format && pnpm check && pnpm build`，确认 `tests/presets-patch.test.ts`、`tests/support/standard-preset.yml` 与其他测试通过，检查 `git status` 并提交阶段 3
  - 注：`pnpm check` 中 53 个测试文件与 824 个用例通过，仅 `tests/managed-task-log.test.ts` 的既有 80ms 时序用例在本机失败，见 `docs/development.md`；`pnpm typecheck`、`pnpm lint --diagnostic-level=error`、`tests/presets-patch.test.ts` 9 个用例与 `pnpm build`（含 8 个产物测试）通过。

**Checkpoint**: 真实宿主验证与全部质量门禁通过。

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (US1)**: 无依赖，可立即开始。
- **Phase 2 (US2)**: 依赖 Phase 1，文档按最终预设内容编写。
- **Phase 3 (US3)**: 依赖 Phase 2，完成文档后执行真实宿主验证与完整质量门禁。

### Parallel Opportunities

- Phase 2 的 T004、T005、T006、T007 操作不同文件，可并行执行。
- Phase 1 与 Phase 2 不建议并行，Phase 2 文档依赖 Phase 1 的最终子行声明。

## Implementation Strategy

1. 完成 Phase 1 后运行预设结构测试，得到最小可交付增量。
2. 完成 Phase 2 文档与变更记录。
3. 完成 Phase 3 真实宿主验证与完整质量门禁，每阶段一个 commit。
