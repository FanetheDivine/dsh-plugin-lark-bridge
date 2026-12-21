# Feature Specification: 迁移模板 Spec 流程与 Skills

**Feature Branch**: `chore/108-migrate-template-spec`

**Created**: 2026-12-21

**Status**: Approved

**变更类别**: 插件变更

**Input**: User description: "将插件模板 `dsh-plugin-template`（https://github.com/FanetheDivine/dsh-plugin-template）的 spec 流程完整迁移到本项目，并把模板 `.dsh/skills` 下的全部 skill 完整复制过来（以模板版本为准，与项目现有 skill 的差异按模板对齐）。自行推进到合并 PR（实现、验证、提 PR 并合并）。"

## Open Decisions

无待确认决策（用户已明确以模板为准并授权自行推进至合并 PR）。

## Clarifications

### Session 2026-12-21

- [D-001] Q: 模板 `034-align-official-speckit`、`036-adjust-spec-workflow` 与 `037-skill-guardrails` 对 Spec Kit 流程有哪些变更需要迁移？ -> A: 全部 11 个 `speckit-*` skill 完整对齐模板最新版本（`be1267f`）；移除已废弃的 `.dsh/skills/speckit-checklist/` 与 `.specify/templates/checklist-template.md`；同步 `.specify/templates/spec-template.md`、`plan-template.md` 与新增的 `research-template.md`；同步 `AGENTS.md`（7 步主流程、轻量 `speckit-intake`、产生文件变更的步骤结束后提交及分阶段提交规则）、`docs/development.md`（Spec Kit 流程表、维护说明、脚本清单与文件地图）与 `docs/change-categories.md`（确认类别阶段改为 `speckit-specify`）。
- [D-002] Q: `.dsh/skills/real-device-test/` 与 `.dsh/skills/release/` 在 PR #94（`107-template-test-constitution`）已从模板 `3658e9f` 迁移并适配本插件，如何处理与模板的差异？ -> A: 模板在 `3658e9f` 之后未再改动 `real-device-test` 与 `release`；本仓库保留两项 skill 中针对 `dsh-plugin-lark-bridge` 的包名与三行/工具/路由实机用例绑定（`lark_notify`、`lark-super-agent`、`preset-sa-dispatch`、`npm view dsh-plugin-lark-bridge version`），避免回退成模板 `demo_echo` 占位实现导致实机与发版流程失效，同时确认其结构、隔离约束与脚本与模板完全一致。
- [D-003] Q: `.specify/constitution.md` 与 `.specify/scripts/` 是否需要调整？ -> A: `.specify/scripts/` 已与模板完全一致；`.specify/constitution.md` 已在 `107-template-test-constitution` 升至 v3.0.0 并保留本插件专有的原则 I 传递依赖、`rows` 进包及原则 III README 规则，本次保持不变（仅移去顶部遗留的临时 `Sync Impact Report` 注释或保持现状；经核查，保持 `.specify/constitution.md` 内容稳定不额外改写核心条款）。

## Review Record

- 2026-12-21 | Decision: Approved | Scope: current full document | Open items: none | Risks: 保留 `real-device-test` 与 `release` 对 `dsh-plugin-lark-bridge` 的插件专有绑定，不回退为模板 `demo_echo` 与 `dsh-plugin-template` 占位内容

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 同步模板全部 `speckit-*` Skills 并清理废弃 Skill (Priority: P1)

维护者与 Agent 在 DSH 中调用任意 `speckit-*` skill 时，读取到与 `dsh-plugin-template` 完全一致的精简 7 步 Spec Kit 流程、分支与前置产物护栏、阶段提交与敏感凭证排除规则，以及通用提问规则 `speckit-clarify` 和轻量分流 `speckit-intake`；废弃的 `speckit-checklist` 不再存在。

**Why this priority**: `.dsh/skills/speckit-*` 直接决定每个新会话中 Agent 的执行规范与安全护栏。

**Independent Test**: 逐一比对 `.dsh/skills/speckit-*` 与 `dsh-plugin-template`（`be1267f`）对应文件，确认 11 个 `speckit-*` skill 完全一致且 `.dsh/skills/speckit-checklist` 已删除。 `[Unit: Function I/O]`（不新增提示词静态文案测试，以仓库校验与内容比对验证，遵循宪章原则 II）

**Acceptance Scenarios**:

1. **Given** 模板仓库 `dsh-plugin-template` 的 `.dsh/skills/speckit-*`，**When** 完整复制到本仓库 `.dsh/skills/`，**Then** `speckit-analyze`、`speckit-clarify`、`speckit-constitution`、`speckit-converge`、`speckit-implement`、`speckit-intake`、`speckit-plan`、`speckit-specify`、`speckit-tasks`、`speckit-worktree-create`、`speckit-worktree-finish` 共 11 个 `SKILL.md` 与模板逐字节一致，且 `.dsh/skills/speckit-checklist/` 已移除。
2. **Given** `.dsh/skills/real-device-test/` 与 `.dsh/skills/release/`，**When** 核对模板版本差异，**Then** 除 `dsh-plugin-lark-bridge` 专有包名与三行/工具/路由实机用例绑定外，脚本与流程逻辑与模板一致并保持可用。

---

### User Story 2 - 对齐 `.specify/templates/` 产物模板结构 (Priority: P1)

Agent 执行 `/speckit-specify` 与 `/speckit-plan` 时，直接读取与模板一致的 `spec-template.md`、`plan-template.md` 与新增的 `research-template.md`，不再生成冗余的 `Open Decisions`、`Review Record`、`Status: Draft` 区块与 `checklist-template.md`。

**Why this priority**: 模板结构是 `speckit-specify`、`speckit-plan` 与 `speckit-tasks` 的直接输入契约，必须与 skill 正文匹配。

**Independent Test**: 逐一比对 `.specify/templates/` 下全部文件与模板仓库，确认与模板完全一致且 `checklist-template.md` 已删除。

**Acceptance Scenarios**:

1. **Given** `.specify/templates/`，**When** 同步模板文件，**Then** 包含 `constitution-template.md`、`plan-template.md`、`research-template.md`、`spec-template.md`、`tasks-template.md` 共 5 个文件，与 `dsh-plugin-template` 逐字节一致，且 `checklist-template.md` 已删除。
2. **Given** `research-template.md` 与 `plan-template.md`，**When** 核对引用关系，**Then** `speckit-specify` 与 `speckit-plan` 对 `External References`、`Repository Findings`、`Technical Decisions` 与公开引用原则的引用一致。

---

### User Story 3 - 同步 `AGENTS.md` 与 `docs/` 流程文档并保留本插件专有内容 (Priority: P2)

开发者与 Agent 阅读 `AGENTS.md`、`docs/development.md` 与 `docs/change-categories.md` 时，看到统一对齐的 7 步 Spec Kit 主流程、两处人工检查点（`speckit-specify` 完成后与 `speckit-implement` 完成后）、产生文件变更步骤后的提交规则及最新文件地图，同时完整保留 `dsh-plugin-lark-bridge` 的项目说明、文档索引、发布说明、测试列表与源码文件地图。

**Why this priority**: 流程文档与文件地图确保跨会话行为一致且遵守宪章原则 III 单一归属。

**Independent Test**: 审阅 `AGENTS.md`、`docs/development.md` 与 `docs/change-categories.md`，运行 `pnpm format && pnpm run full-check` 通过，确认零失效路径与模板残余占位符。

**Acceptance Scenarios**:

1. **Given** `AGENTS.md`，**When** 对齐 `# 开发流程`，**Then** 展示 7 步主流程、`speckit-intake` 的 `issue` 处理说明以及「产生文件变更的每个步骤结束后 MUST commit」「每个实施阶段对应一个含 `[X]` 勾选的 commit」「禁止抹除已提交 commit」三条提交规则，保留本插件 `# 项目说明` 与 `# 文档索引`。
2. **Given** `docs/development.md` 与 `docs/change-categories.md`，**When** 更新 Spec Kit 流程、维护说明、脚本清单与文件地图，**Then** 移除对 `speckit-clarify` 独立步骤、审查状态记录与已删模板的过时描述，保留本插件 `## 发布`、测试列表与源码文件地图，且符合宪章原则 III 与原则 V。

---

### Edge Cases

- 本次迁移在旧 Spec Kit 流程下启动（`108-migrate-template-spec` 已由旧 `spec-template.md` 初始化），因此当前 `specs/108-migrate-template-spec/` 目录沿用本次创建时的结构，历史 `specs/` 与 `changelogs/` 目录均保持原样。
- 本次变更不涉及 `src/` 运行时代码、前端界面或宿主通信逻辑，按宪章原则 II 无需新增单元测试，也不需执行实机测试，交付前须通过 `pnpm format && pnpm run full-check`。
- 所有提交到 git 的文件（含 `specs/108-migrate-template-spec/`）严禁出现本机盘符路径，仅使用仓库内相对路径或公网 URL（宪章原则 V）。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `.dsh/skills/speckit-{analyze,clarify,constitution,converge,implement,intake,plan,specify,tasks,worktree-create,worktree-finish}/SKILL.md` MUST 与 `dsh-plugin-template` 对应文件完整对齐（逐字节一致）。
- **FR-002**: 已从模板移除的 `.dsh/skills/speckit-checklist/` 目录与 `.specify/templates/checklist-template.md` 文件 MUST 删除。
- **FR-003**: `.dsh/skills/real-device-test/` 与 `.dsh/skills/release/` MUST 保持针对 `dsh-plugin-lark-bridge` 的包名、三行装载、工具与路由实机断言不变，不回退为模板示例实现。
- **FR-004**: `.specify/templates/spec-template.md`、`plan-template.md` 与 `research-template.md` MUST 与 `dsh-plugin-template` 完整对齐（`tasks-template.md` 与 `constitution-template.md` 保持一致）。
- **FR-005**: `AGENTS.md` MUST 将 `# 开发流程`（`## 主流程` 7 步表、`## 关于 issue 的说明`、`## 提交规则`）与模板对齐，并保留 `# 项目说明` 与 `# 文档索引` 的本插件内容。
- **FR-006**: `docs/development.md` MUST 同步更新 `## Spec Kit 流程`、`## 维护 Spec Kit 流程`、`## 维护 worktree 与轮询脚本` 及 `## 文件地图` 的 `.dsh/skills/` 与 `.specify/` 部分，并保留 `## 发布`、测试文件列表与本插件源码结构；`docs/change-categories.md` MUST 将无法归类时的确认阶段从 `clarify` 更新为 `speckit-specify`。
- **FR-007**: `CHANGELOG.md` MUST 在 `## Unreleased` 记录本次迁移变更。
- **FR-008**: 全部跟踪文件 MUST 遵守 `.specify/constitution.md` 原则 V（公开引用，禁止本机绝对路径），`src/` 保持零改动，交付前 MUST 通过 `pnpm format && pnpm run full-check`。

### Key Entities

- **Spec Kit Skills（`.dsh/skills/speckit-*/SKILL.md`）**: 11 个维护于仓库本地的流程技能文件。
- **Spec Kit 产物模板（`.specify/templates/*.md`）**: 5 个定义规格、研究、计划、任务与宪章结构的模板文件。
- **流程文档（`AGENTS.md`、`docs/development.md`、`docs/change-categories.md`）**: 面向 Agent 与开发者的主流程与维护指南。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `.dsh/skills/speckit-*` 下 11 个 `SKILL.md` 与模板仓库 `diff` 差异为 0，且 `.dsh/skills/speckit-checklist` 不存在。
- **SC-002**: `.specify/templates/` 下 5 个模板文件与模板仓库 `diff` 差异为 0，且 `.specify/templates/checklist-template.md` 不存在。
- **SC-003**: `.dsh/skills/real-device-test/` 与 `.dsh/skills/release/` 保留 `dsh-plugin-lark-bridge` 适配逻辑，`src/` 与 `tests/` 无非预期变更（`git diff origin/main -- src/` 为空）。
- **SC-004**: `AGENTS.md`、`docs/development.md` 与 `docs/change-categories.md` 中不再存在对 `speckit-checklist`、`checklist-template.md` 或已移除独立 `clarify` 审查门的过时引用，且全仓库新增跟踪文件不含盘符路径。
- **SC-005**: `pnpm format && pnpm run full-check` 退出码为 0，PR 经 CI 通过并完成合并与 worktree 清理。

## Assumptions

- 模板仓库 `dsh-plugin-template` 当前最新 `HEAD`（含 `034`、`036`、`037`）为本次迁移基线；`.specify/scripts/` 与 `.specify/constitution.md` v3.0.0 已在前期变更中对齐，本次无需重复改写 `.specify/scripts/`。
- `.dsh/skills/real-device-test/` 与 `.dsh/skills/release/` 在 PR #94 已从模板 `3658e9f` 同步并适配 `dsh-plugin-lark-bridge`，模板之后未改动这两个目录，因此保留本插件适配版本。
- 用户已授权自行推进至 PR 创建、CI 验证与合并收尾。
