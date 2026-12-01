# Feature Specification: 普通任务与复杂任务的模型及预设配置

**Feature Branch**: `feat/083-task-model-config`

**Created**: 2026-12-01

**Status**: Approved

**Change Category**: 插件变更

**Input**: User description: "普通任务/复杂任务模型 改为配置两种任务的模型+配置"

## Open Decisions

<!--
Status values:
- Draft: the current full document is not approved or waived.
- Approved: the user approved the current full document.
- Waived: the user waived the review and accepted the recorded risks.
Record each undecided question with a stable id and its dependencies.
-->

无。

## Clarifications

### Session 2026-12-01

- [D-001] Q: 这里的「配置」具体包含哪些配置项？ -> A: 选 A，「配置」仅指预设：普通任务与复杂任务各自独立配置「模型（含推理等级）+ 预设」，不含其他项。
- [D-002] Q: 当普通任务预设或复杂任务预设未设置或不可用时，如何回退？ -> A: 选 A，直接使用宿主默认预设，不在普通任务预设与复杂任务预设之间互相回退。
- [D-003] Q: 原有的单一「任务会话预设」（`taskPreset`）配置如何处理？ -> A: 选 A，移除旧字段 `taskPreset`，不迁移旧配置（沿用 spec 053/054 惯例）。
- [D-004] Q: 「调度会话」配置页的呈现结构与文案如何组织？ -> A: 选 A，按任务类型分为「普通任务」和「复杂任务」两个分组，每组标题旁保留「默认」/「设为默认」切换，组内包含「模型」与「预设」两项选择器。
- [D-005] Q: `session_create` 工具参数、描述与 `SA-调度会话` 提示词如何同步？ -> A: 选 B，为 `session_create` 新增可选预设覆盖参数 `agent_preset`，用户明确要求时可覆盖任务类型预设；更新工具描述与调度提示词，非用户明确要求时 `task_type`、`agent_preset`、`provider`、`model`、`effort` 均传空或省略。
- [D-006] Q: `session_create` 显式传入 `agent_preset` 不可用时如何处理，以及是否新增列举预设工具？ -> A: 选 A，显式传入的 `agent_preset` 直接透传给宿主 `sessionController.create` 校验，不存在或损坏时由宿主报错（不回退）；不新增列举预设工具。

## Review Record

- 2026-12-01 | Decision: Approved | Scope: current full document | Open items: none | Risks: 旧字段 `taskPreset` 不迁移，升级后需重新配置普通/复杂任务预设；不新增列举预设工具，用户显式指定 `agent_preset` 时需给出准确标识

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 按任务类型分组配置模型与预设并设置默认任务 (Priority: P1)

用户打开「调度会话」配置页，看到「普通任务」和「复杂任务」两个分组。每组标题旁提供「默认」/「设为默认」切换（初始默认为「普通任务」），组内分别提供独立的「模型」（含推理等级）选择器与「预设」选择器。用户分别为两种任务选定模型与预设并切换默认任务类型，保存后持久化并即时生效。

**Why this priority**: 配置页是用户为普通任务和复杂任务分别设定「模型 + 预设」及默认任务类型的唯一入口。

**Independent Test**: 打开「调度会话」配置页，验证存在「普通任务」与「复杂任务」两个分组、每组包含默认切换、模型选择器与预设选择器；分别为两组选择不同模型与预设并保存，刷新后配置保持不变。

**Acceptance Scenarios**:

1. **Given** 用户首次打开「调度会话」配置页，**When** 查看页面结构，**Then** 页面分为「普通任务」与「复杂任务」两个分组；「普通任务」标记为「默认」，「复杂任务」显示「设为默认」；每组内包含「模型」与「预设」两个选择器。
2. **Given** 用户在「调度会话」配置页，**When** 分别为普通任务与复杂任务选择不同的模型与预设，并将默认任务切换为复杂任务后保存，**Then** 两组配置分别持久化且互不覆盖，实时生效。
3. **Given** 宿主预设名册包含 `sa-dispatch` 及其他预设，**When** 分别展开普通任务预设与复杂任务预设的下拉菜单，**Then** 两个菜单的可选项均不含 `sa-dispatch`，其余可用预设照常列出。

---

### User Story 2 - 创建任务会话时按任务类型同时应用模型与预设，并支持显式覆盖 (Priority: P1)

用户向调度会话派发任务。调度会话调用 `session_create` 时：
- 未指定任务类型（省略或空串）时，按默认任务类型同时读取该类型的模型与预设；
- 指定 `task_type` 为 `common` 或 `complex` 时，同时读取对应任务类型的模型与预设；
- 用户明确要求特定预设时传入 `agent_preset` 覆盖任务类型预设；用户明确要求特定模型时传入 `provider`/`model`/`effort` 覆盖任务类型模型；未覆盖的另一项仍按任务类型配置生效。

**Why this priority**: 让普通任务与复杂任务在新建会话时自动套用各自的模型与预设，同时支持用户在单次任务中显式覆盖预设或模型。

**Independent Test**: 为普通任务与复杂任务配置不同的模型与预设；分别在不传 `task_type`、传入 `common`/`complex`、显式传 `agent_preset`、显式传 `provider`/`model` 以及同时显式覆盖等场景下调用 `session_create`，验证新会话使用的模型与预设符合优先级。

**Acceptance Scenarios**:

1. **Given** 普通任务与复杂任务分别配置了不同的模型与预设，**When** 以 `task_type = common` 或 `task_type = complex` 调用 `session_create`，**Then** 新建会话同时使用对应任务类型的模型与预设。
2. **Given** 默认任务类型为 `complex` 且复杂任务已配置模型与预设，**When** 省略或传空 `task_type` 调用 `session_create`，**Then** 新建会话使用复杂任务的模型与预设。
3. **Given** 普通任务与复杂任务均已配置模型与预设，**When** 调用 `session_create` 显式传入 `agent_preset`，**Then** 新建会话使用显式 `agent_preset` 覆盖任务类型预设，模型仍取任务类型模型（若未显式覆盖模型）。
4. **Given** 调度会话提示词与 `session_create` 工具描述已加载，**When** 查看说明，**Then** 明确说明 `task_type` 对应用户预配的普通/复杂任务模型与预设，`agent_preset` 覆盖预设、`provider`/`model`/`effort` 覆盖模型，除非用户明确要求否则均传空或省略。

---

### Edge Cases

- 所选任务类型（或默认任务类型）的预设未配置或不在宿主可用预设名册中时，新建会话直接使用宿主默认预设（不可用时记一条警告），不在普通任务预设与复杂任务预设之间互相回退。
- 所选任务类型（或默认任务类型）的模型未配置或校验失败时，新建会话直接使用宿主默认模型，不在普通任务模型与复杂任务模型之间互相回退。
- 显式传入的 `agent_preset` 直接交给宿主 `sessionController.create` 校验，不存在或不可用时由宿主返回错误且不创建会话，不静默回退。
- 两个任务预设字段中若已保存 `sa-dispatch`，配置页照常显示为禁用的不可用项，新建会话时该已存预设仍按宿主名册校验正常生效。
- 原单一 `taskPreset` 配置字段移除且不迁移；升级后忽略旧字段，不导致配置页或 `session_create` 报错。
- `session_create` 收到非法 `task_type`（非 `common`、`complex` 或空串）时，返回参数校验错误且不创建会话。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `lark-super-agent` 行配置 MUST 将单一 `taskPreset` 替换为普通任务预设与复杂任务预设两个独立配置项，与普通/复杂任务模型及 `defaultTaskType` 共同组成普通任务与复杂任务的两套配置；原 `taskPreset` 字段 MUST 移除且不做迁移。
- **FR-002**: 「调度会话」配置页 MUST 按任务类型组织为「普通任务」和「复杂任务」两个分组；每组标题旁提供「默认」/「设为默认」切换（初始默认任务类型为 `common`），组内分别提供独立的「模型」选择器与「预设」选择器。
- **FR-003**: 普通任务预设与复杂任务预设两个选择器的可选项 MUST 均排除 `sa-dispatch`；已保存不可用预设（含 `sa-dispatch`）时仍保留已存值并在菜单中显示为禁用的不可用项。
- **FR-004**: `session_create` 工具 MUST 新增可选 `agent_preset` 参数，用于在用户明确要求时覆盖任务类型预设。
- **FR-005**: `session_create` 解析预设的优先级 MUST 为：显式 `agent_preset` > `task_type`（为空时取 `defaultTaskType`）对应的任务类型预设 > 宿主默认预设；对应任务类型预设未配置或不可用时直接使用宿主默认预设（不可用时记录警告），不在两种任务预设之间互相回退；显式 `agent_preset` 直接交宿主创建流程校验，不存在或不可用时报错且不回退。
- **FR-006**: `session_create` 解析模型的优先级 MUST 保持不变：显式 `provider`/`model`/`effort` > `task_type`（为空时取 `defaultTaskType`）对应的任务类型模型 > 宿主默认模型；模型与预设的显式覆盖相互独立。本次变更 MUST NOT 新增列举预设的工具。
- **FR-007**: `session_create` 工具描述与 `SA-调度会话` 提示词 MUST 说明：`task_type` 对应用户预先设定的普通/复杂任务的模型与预设，`agent_preset` 覆盖预设、`provider`/`model`/`effort` 覆盖模型；除非用户明确要求，否则 `task_type`（传空或省略）、`agent_preset` 与 `provider`/`model`/`effort` 均不传。
- **FR-008**: 前后端中英文文案、相关文档（`docs/how-it-works.md`、`cordis.patch.yml` 等）与单元测试 MUST 与上述行为保持一致。

### Key Entities

- **任务类型 (`TaskType`)**: 区分任务复杂度的枚举，取值为 `common`（普通任务）或 `complex`（复杂任务）。
- **任务类型配置（普通任务 / 复杂任务）**: 每种任务类型各自包含一组新建会话配置：模型（`provider`、`model`、推理等级）与预设（Agent Preset）。
- **默认任务类型 (`defaultTaskType`)**: 未显式指定 `task_type` 时生效的任务类型，初始默认值为 `common`。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 「调度会话」配置页清晰呈现「普通任务」和「复杂任务」两个分组，每组均支持独立配置模型与预设及切换默认任务类型，保存后 100% 持久化并实时生效。
- **SC-002**: `session_create` 在 `common`、`complex`、省略/空值、显式 `agent_preset`、显式模型参数及缺失回退场景下，100% 按优先级解析并应用目标模型与预设。
- **SC-003**: 两个任务预设菜单均 100% 不包含 `sa-dispatch`；移除旧 `taskPreset` 后配置读取与会话创建无报错。
- **SC-004**: 全部现有与新增单元测试通过，`pnpm format && pnpm check` 零错误。

## Assumptions

- 任务类型仍仅包含 `common` 与 `complex` 两种。
- 调度会话自身的模型与预设配置仍在「用飞书和DSH对话」配置页维护，不受本次变更影响。
- 手动接管已有会话（`session_manage`）不改变已有会话的模型与预设。
- `task_type` 仍仅在 `session_create` 创建会话时用于解析模型与预设，不写入 `message-task-status.json` 的任务记录，也不改变 `session_create` 的返回结构。
