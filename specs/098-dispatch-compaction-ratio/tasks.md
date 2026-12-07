# Tasks: 调度会话压缩比例调整

**Input**: Design documents from `specs/098-dispatch-compaction-ratio/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Organization**: 单一用户故事，按测试先行、配置实现、文档同步、质量门禁顺序执行。

## Phase 1: 规格与基线

**Purpose**: 固定规格、计划与任务，建立实现基线。

- [x] T001 提交规格、计划、研究、数据模型、快速验证与任务清单到 `specs/098-dispatch-compaction-ratio/`。

---

## Phase 2: User Story 1 - 调度会话更早压缩并保留更短近期上下文 (Priority: P1) 🎯 MVP

**Goal**: `SA-调度会话` 的 `compaction-basic` 使用 `thresholdRatio: 0.2` 与 `retainRatio: 0.05`。

**Independent Test**: 运行 `pnpm exec vitest run --project code tests/presets-patch.test.ts`，结构测试通过且精确断言两个比例。

### Tests for User Story 1

- [x] T002 [US1] 更新 `tests/presets-patch.test.ts`：测试名称改为阈值与保留比例，断言 `{ thresholdRatio: 0.2, retainRatio: 0.05 }`；先运行聚焦测试确认因旧配置失败。

### Implementation for User Story 1

- [x] T003 [US1] 更新 `cordis.patch.yml`：`compaction-basic` 配置改为 `thresholdRatio: 0.2` 与 `retainRatio: 0.05`。
- [x] T004 [P] [US1] 更新 `README.md` 与 `docs/how-it-works.md`：写明 20% 触发压缩、保留最近 5% 对话预算。
- [x] T005 [P] [US1] 在 `CHANGELOG.md` 的 `Unreleased` 增加调度会话压缩比例条目。
- [x] T006 [US1] 运行 `pnpm exec vitest run --project code tests/presets-patch.test.ts`，确认测试通过。

**Checkpoint**: 配置、文档与结构测试一致，用户故事可独立验证。

---

## Phase 3: 质量门禁与交付

**Purpose**: 完成全量验证并准备合并。

- [x] T007 运行 `pnpm format`，确认无格式漂移。
- [x] T008 运行 `pnpm check`；本地出现主工作区同样复现的基线偶发失败，PR CI 通过。
- [x] T009 运行 `pnpm build`，确认构建与 dist 测试通过。
- [x] T010 按 `quickstart.md` 检查配置与文档值，提交实现变更。
- [x] T011 推送分支、创建 PR、等待 CI，并自行合并到 `main`。

---

## Dependencies & Execution Order

- T001 完成后进入 T002。
- T002 必须先失败，再执行 T003。
- T004 与 T005 可并行，且不阻塞 T006。
- T006 通过后进入 T007-T009。
- T010 依赖全部检查通过。
- T011 依赖 T010。

## Parallel Example: User Story 1

```sh
# 文档与变更日志可并行编辑，提交前再统一检查。
# Task: 更新 README.md 与 docs/how-it-works.md
# Task: 更新 CHANGELOG.md
```

## Implementation Strategy

先在结构测试中固定目标配置并确认失败，再修改预设配置使测试通过，随后同步用户文档与变更日志，最后执行全量质量门禁并合并 PR。