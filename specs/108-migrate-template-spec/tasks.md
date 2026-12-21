# Tasks: 迁移模板 Spec 流程与 Skills

**Input**: Design documents from `/specs/108-migrate-template-spec/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `quickstart.md`

**Organization**: 按用户故事分阶段组织，不修改 `src/` 与 `tests/` 运行时代码；不新增提示词与模板静态文案单测（遵循 `.specify/constitution.md` 原则 II）。

## Phase 1: Setup

**Purpose**: 确认当前 worktree 处于基线并准备模板对齐核对。

- [X] T001 确认模板仓库基线与差异清单（`.dsh/skills/speckit-*`、`.specify/templates/`、`AGENTS.md`、`docs/`）

---

## Phase 2: User Story 1 - 同步模板全部 `speckit-*` Skills 并清理废弃 Skill (Priority: P1) 🎯 MVP

**Goal**: 将 11 个 `speckit-*` skill 完整对齐 `dsh-plugin-template`，删除废弃的 `speckit-checklist/`，并保留 `real-device-test/` 与 `release/` 的 `dsh-plugin-lark-bridge` 适配逻辑。

**Independent Test**: 逐一比对 `.dsh/skills/speckit-*` 与模板仓库，差异为 0；`.dsh/skills/speckit-checklist` 不存在；`.dsh/skills/real-device-test/` 与 `.dsh/skills/release/` 保留 `dsh-plugin-lark-bridge` 适配。

- [X] T002 [P] [US1] 同步 `.dsh/skills/speckit-specify/SKILL.md`、`.dsh/skills/speckit-clarify/SKILL.md`、`.dsh/skills/speckit-plan/SKILL.md` 与 `.dsh/skills/speckit-tasks/SKILL.md` 至模板最新版本
- [X] T003 [P] [US1] 同步 `.dsh/skills/speckit-analyze/SKILL.md`、`.dsh/skills/speckit-constitution/SKILL.md`、`.dsh/skills/speckit-converge/SKILL.md`、`.dsh/skills/speckit-implement/SKILL.md` 与 `.dsh/skills/speckit-intake/SKILL.md` 至模板最新版本
- [X] T004 [P] [US1] 同步 `.dsh/skills/speckit-worktree-create/SKILL.md` 与 `.dsh/skills/speckit-worktree-finish/SKILL.md` 至模板最新版本
- [X] T005 [P] [US1] 删除废弃的 `.dsh/skills/speckit-checklist/SKILL.md` 及其目录，并核对 `.dsh/skills/real-device-test/` 与 `.dsh/skills/release/` 无失效引用

**Checkpoint**: 全部 `speckit-*` skill 与模板完全一致，废弃 skill 已清理。

---

## Phase 3: User Story 2 - 对齐 `.specify/templates/` 产物模板结构 (Priority: P1)

**Goal**: 对齐 `.specify/templates/` 下的产物模板至模板仓库，新增 `research-template.md` 并删除废弃的 `checklist-template.md`。

**Independent Test**: 逐一比对 `.specify/templates/` 与模板仓库，5 个文件完全一致且 `checklist-template.md` 不存在。

- [X] T006 [P] [US2] 对齐 `.specify/templates/spec-template.md` 与 `.specify/templates/plan-template.md` 至模板最新版本
- [X] T007 [P] [US2] 从模板新增 `.specify/templates/research-template.md` 并删除废弃的 `.specify/templates/checklist-template.md`

**Checkpoint**: `.specify/templates/` 与模板完全一致。

---

## Phase 4: User Story 3 - 同步 `AGENTS.md` 与 `docs/` 流程文档并保留本插件专有内容 (Priority: P2)

**Goal**: 更新 `AGENTS.md`、`docs/development.md` 与 `docs/change-categories.md` 反映 7 步 Spec Kit 主流程、新模板与脚本，并更新 `CHANGELOG.md`。

**Independent Test**: 审阅 `AGENTS.md`、`docs/development.md`、`docs/change-categories.md` 与 `CHANGELOG.md`，确认无 `speckit-checklist`、`checklist-template.md` 与旧独立 `clarify` 门禁引用，符合宪章原则 III 与原则 V。

- [ ] T008 [P] [US3] 更新 `AGENTS.md` 的 `# 开发流程`（7 步主流程、轻量 `speckit-intake`、产生文件变更步骤后的提交规则）并保留本插件 `# 项目说明` 与 `# 文档索引`
- [ ] T009 [P] [US3] 更新 `docs/development.md` 的 `## Spec Kit 流程`、`## 维护 Spec Kit 流程`、`## 维护 worktree 与轮询脚本` 与 `## 文件地图`（保留本插件 `## 发布`、测试列表与源码结构）
- [ ] T010 [P] [US3] 更新 `docs/change-categories.md` 的类别确认阶段为 `speckit-specify`，并在 `CHANGELOG.md` 的 `## Unreleased` 记录本次迁移

**Checkpoint**: 全部流程文档与变更日志对齐新流程并保持单一归属。

---

## Phase 5: Polish & Verification

**Purpose**: 执行宪章原则 II、原则 IV 与原则 V 收口核查。

- [ ] T011 核对 `.dsh/skills/speckit-*` 与 `.specify/templates/` 与模板逐字节一致、`git diff origin/main -- src/` 为空、全新增/修改文件不含盘符路径（原则 V）且无违规静态文案测试（原则 II）
- [ ] T012 运行 `pnpm format && pnpm run full-check` 并确认退出码为 0（原则 IV）

## Dependencies & Execution Order

- Phase 1（已完成）→ Phase 2、Phase 3、Phase 4 可独立并行或按顺序推进 → Phase 5 收口验证。
- MVP 范围：Phase 2（`speckit-*` skills 对齐与废弃清理）。
