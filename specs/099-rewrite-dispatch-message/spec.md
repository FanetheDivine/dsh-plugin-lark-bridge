# Feature Specification: 调度会话派发消息剥离元信息与重写口语化请求

**Feature Branch**: `fix/099-rewrite-dispatch-message`

**Created**: 2026-12-11

**Status**: Waived

**Change Category**: 缺陷修复

**Input**: User description: "调度会话会完全转发用户的原始要求，导致「复杂任务」「某工作区新开任务」等面向调度的元信息进入任务会话，且口语化表达未经重写直接发给任务会话。要求去除这类调度元信息，并将口语化内容重写为适合任务会话执行的清晰表达；转发多条消息记录时保留原始飞书消息 id，便于任务会话按需查看原始消息（例如其中的图片）。"

## Open Decisions

无。

## Clarifications

### Session 2026-12-11

- (探索发现) 根因位于 `src/sa-dispatch/prompt.ts` 的 `SA_DISPATCH_PROMPT`：`## Start a task`（第 35-36 行）与 `## Add messages to a task`（第 66-68、74 行）共五处强调保留用户原话与原样透传，导致模型既未剥离「复杂任务」「某工作区新开任务」等调度元信息，也未重写口语化表达。
- (探索发现) `src/sa-dispatch/session-create.ts`（第 298-319 行）使用同一个 `prompt` 字段同时写入任务台账首条消息并投递给新会话；`SA_DISPATCH_PROMPT` 第 66 行与 `docs/how-it-works.md` 第 258 行已规定 `session_create` 的 `prompt`、`session_send` 的 `text` 与 `task_update` 的 `add_message` 采用同一口径。
- (探索发现) `src/bridge.ts` 与 `src/reminder.ts` 将合并转发的飞书聊天记录表示为 `<forwarded_messages message_id="<id>"/>`，可通过 `lark-cli` 按原始 `message_id` 读取消息内容及其中附带的图片或附件。
- (探索发现) `tests/sa-dispatch.test.ts`（第 359-686 行）严格断言 `SA_DISPATCH_PROMPT` 的 15 个 `##` 小节标题顺序及各小节核心句子；归属文档为 `docs/how-it-works.md`（第 258 行）与 `docs/known-risks.md`（第 173、196 行），`README.md` 不涉及该细节。
- [D-001] Q: 剥离调度元信息的完整范围是什么？ -> A: 将全部面向调度的路由与控制信息列为必删项（任务类型如普通/复杂任务、工作区名与建单词如「某工作区新开任务」、模型/预设/推理等级指定、目标任务名/id、纯给调度看的转述词如「帮我转给它」），同时完整保留任务必需事实（路径、环境、链接、模块名等）。
- [D-002] Q: 口语化内容的重写尺度应如何设定，并与既有反扩大化规则平衡？ -> A: 替换五处「原样透传用户原话」的措辞，改为默认先剥离调度元信息、再将口语化/碎片化/人称错位表达重写为清晰、书面化、直接面向任务会话的指令；同时严格守住原始意图、动作级别与范围不变（继续禁止动作升级、范围外扩、擅自加清单、强加输出结构），保留既有四类反扩大化正反例并新增「元信息剥离 + 口语重写」正反例。
- [D-003] Q: 用户消息附带的转发对话或引用背景应如何处理？ -> A: 整理为简洁客观的任务背景事实，保留关键问题现象、事实细节以及全部链接、路径与实体标识，去除无关寒暄与冗余格式，不编造事实；当背景来自转发的多条消息记录（`<forwarded_messages>`）时，保留原始飞书 `message_id`，让任务会话按需查看原始消息及其中的图片或附件。

## Review Record

- 2026-12-11 | Decision: Waived | Scope: current full document | Open items: none | Risks: 元信息剥离、口语重写与原始飞书 message_id 保留依赖调度会话模型遵守系统提示词，插件不做运行期自然语言审查或过滤 | Reason: 用户回复「自行推进吧，自行收尾 合并PR」，授权豁免审查并直接完成计划、任务拆分、实现、PR 与合并

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 派发与转发消息时剥离全部调度元信息 (Priority: P1)

用户在飞书中给 `SA-调度会话` 发送消息，消息中包含面向调度的控制信息，例如任务类型、目标工作区名、新建任务指令、模型或预设偏好、目标任务名或转述口吻。调度会话消费这些控制信息后，仅将属于任务本身的请求写入任务会话。任务会话收到的 `<dispatch_session_message>` 中仅含任务指令与任务背景事实。

**Why this priority**: 调度元信息属于派发侧控制指令，进入任务会话会干扰任务会话对真实目标的理解。

**Independent Test**: 检查 `SA_DISPATCH_PROMPT` 的 `## Start a task`、`## Add messages to a task` 与单元测试断言，确认规则明确列出全部调度元信息必删项并要求仅写入任务本身与必需事实。

**Acceptance Scenarios**:

1. **Given** 用户发送包含任务类型、工作区名与建单指令的消息，例如「复杂任务。在某工作区新开任务。排查生成模块产出质量低的问题」，**When** 调度会话调用 `session_create` 写入首条 `prompt`，**Then** 提示词要求剥离任务类型、工作区名与建单指令，仅写入排查生成模块质量问题的任务请求。
2. **Given** 用户在后续追问中夹带目标任务名、模型/预设指定或「帮我转给它」等控制词，**When** 调度会话调用 `session_send` 与 `task_update add_message`，**Then** 提示词要求剥离全部调度控制词，仅保留面向任务会话的指令或回答。

---

### User Story 2 - 将口语化请求重写为清晰书面任务指令并守住范围边界 (Priority: P1)

用户在飞书中以口语化、跳跃或面向对话者的口吻发出请求，例如「先给我一个从数据库取内容的 sql 我下载下来日志推进后续工作」。调度会话将其重写为清晰、书面化、直接面向任务会话的指令，明确要产出的内容和目的，同时保持用户原本的意图、动作级别、范围与全部实体事实不变。当用户未指明具体子范围时，调度会话保持该留白，由任务会话自行确认或回报提问。

**Why this priority**: 飞书输入天然偏口语化，重写能消除歧义和人称错位；严守范围边界能防止重新触发任务扩大化。

**Independent Test**: 检查 `SA_DISPATCH_PROMPT` 的重写规则、新增「元信息剥离 + 口语重写」正反例、保留的四类反扩大化正反例以及单元测试断言，验证规则同时覆盖「必须重写口语与剥离元信息」与「严禁扩大范围」。

**Acceptance Scenarios**:

1. **Given** 用户发送含调度元信息与口语化表达的任务请求，**When** 调度会话撰写 `prompt`、`text` 或 `add_message`，**Then** 提示词要求剥离元信息并将口语整理为清晰书面指令，且通过正反例展示合格重写与原样照搬的差别。
2. **Given** 用户发送简短请求（如只要求分析 bug、查服务上线或查发版状态），**When** 调度会话重写表达，**Then** 提示词通过四类反扩大化正反例约束重写结果保持原动作级别与原范围，禁止动作升级、范围外扩、擅自追加检查清单或强加输出结构。
3. **Given** 用户原话未指明具体子范围或检查项，**When** 调度会话重写请求，**Then** 提示词要求仅提升表达清晰度并保留子范围留白，由任务会话自行确认或回报提问。

---

### User Story 3 - 整理转发对话背景并保留原始飞书消息 ID (Priority: P1)

用户消息常附带转发的多条聊天记录（`<forwarded_messages>`）或引用背景。调度会话将其整理为简洁客观的任务背景，保留关键问题现象、事实细节与全部链接、路径和实体标识，去除无关寒暄与冗余格式，同时保留原始飞书消息 `message_id`，便于任务会话在需要查看原消息或其中图片、附件时自行读取。

**Why this priority**: 转发聊天记录往往包含截图或原始附件，仅做文字摘要而丢弃原始飞书消息 `message_id` 会导致任务会话无法追溯图片等非文本内容。

**Independent Test**: 检查 `SA_DISPATCH_PROMPT` 与单元测试断言，确认规则明确要求将转发对话整理为简洁客观背景、保留链接与关键事实，并在转发多条消息记录时保留原始飞书消息 `message_id`。

**Acceptance Scenarios**:

1. **Given** 用户消息附带转发的多条飞书聊天记录（可能包含图片或附件），**When** 调度会话读取并整理背景写入任务会话，**Then** 提示词要求提炼简洁客观的任务背景，完整保留链接、路径与关键现象，并保留原始飞书消息 `message_id` 供任务会话按需查看原消息与图片。
2. **Given** 转发对话中包含寒暄或与任务无关的口语，**When** 调度会话整理背景，**Then** 提示词要求去除无关寒暄与冗余格式，同时严禁编造对话中未出现的事实。

---

### User Story 4 - 同步测试与归属文档 (Priority: P2)

维护者运行测试与检查命令或查阅工作机制与已知风险文档时，能够看到与最新 `SA_DISPATCH_PROMPT` 一致的规则断言与文档说明。

**Why this priority**: 遵守项目宪章对测试同步、文档归属与质量门禁的要求，避免后续修改无意回退规则。

**Independent Test**: 运行 `pnpm format && pnpm full-check`，验证 `tests/sa-dispatch.test.ts` 与打包产物测试全部通过，且 `docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md` 准确反映最新规则。

**Acceptance Scenarios**:

1. **Given** `src/sa-dispatch/prompt.ts` 更新完成，**When** 运行 `pnpm full-check`，**Then** `tests/sa-dispatch.test.ts` 保留全部 15 个小节标题顺序与无关条款既有断言，同步更新重写规则断言并新增调度元信息剥离、口语重写正反例与转发消息 `message_id` 保留断言。
2. **Given** 规则完成落地，**When** 查阅 `docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md`，**Then** 归属文档与变更记录均准确反映本次提示词规则更新。

---

### Edge Cases

- 用户消息本身已书面清晰且无调度元信息时，保持原意直接写入，避免无意义改写。
- 用户原话中的具体实体标识（表名、字段名、路径、链接、错误日志、接口名、分支名、模型名）在重写时原样保留，避免同义替换导致信息失真。
- 调度元信息出现在句中或句尾（如「顺便用复杂模式」「在某工作区新开一个任务查一下」）时同样剥离。
- 用户消息同时包含多个明确要求时，重写结果完整保留全部要求。
- 转发多条消息记录中存在嵌套或子消息含图片/附件时，保留对应的原始飞书消息 `message_id`，使任务会话可通过 `lark-cli` 查看原文与图片。
- 用户明确要求大范围操作（例如排查多个指定服务或给出修复方案）时，重写如实保留用户明确提出的全部要求。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `SA_DISPATCH_PROMPT` 的 `## Start a task` 与 `## Add messages to a task` MUST 要求在写入任务会话前剥离全部面向调度会话的元信息与控制指令，明确列出必删项：任务类型（如普通/复杂任务）、目标工作区名与新建任务指令、模型/预设/推理等级指定、目标任务名或 id、以及纯给调度看的转述控制词。
- **FR-002**: `SA_DISPATCH_PROMPT` MUST 替换既有「保留用户原话 / 原样透传」措辞，改为默认将用户的口语化、碎片化或人称错位表达重写为清晰、简洁、书面化且直接面向任务会话的任务指令，同时完整保留任务必需事实（路径、环境、链接与实体标识）。
- **FR-003**: `SA_DISPATCH_PROMPT` MUST 在重写规则中继续严格守住既有范围边界：忠实维持用户原始意图、动作级别与范围；用户未指定具体子范围或清单时保持留白由任务会话自行确认或回报提问；严禁动作升级、范围外扩、枚举未指定子服务、擅自追加核对清单或强加未要求的输出结构，并保留既有四类反扩大化脱敏英文正反例。
- **FR-004**: `SA_DISPATCH_PROMPT` MUST 新增至少一条脱敏英文正反例，直接展示「含调度元信息（如任务类型、工作区新开任务）与口语化表达的原始用户消息」如何清洗并重写为「无元信息、表达清晰且不扩界的任务指令」。
- **FR-005**: `SA_DISPATCH_PROMPT` MUST 规定附带的转发对话或引用背景的处理方式：整理为简洁客观的任务背景事实，保留关键问题现象、事实细节与全部链接、路径和实体标识，去除无关寒暄与冗余格式，不编造事实；当背景来自转发的多条消息记录（`<forwarded_messages>`）时，保留原始飞书 `message_id`，便于任务会话按需查看原始消息及其中的图片或附件。
- **FR-006**: 上述规则 MUST 统一适用于 `session_create` 的 `prompt`、`session_send` 的 `text` 与 `task_update` 的 `add_message`，同时继续保持既有调度侧禁入清单（失败原因/429、用户停止、模型切换、工作区与会话 id 等）与延迟条件指令规则不变。
- **FR-007**: 修改 MUST 聚焦于 `src/sa-dispatch/prompt.ts` 的 `## Start a task` 与 `## Add messages to a task`，保持 15 个 `##` 小节标题顺序、全英文祈使句风格与不相关条款原样不变，不修改运行期代码逻辑。
- **FR-008**: `tests/sa-dispatch.test.ts` MUST 同步更新既有转发重写断言并新增覆盖元信息剥离清单、口语重写规则与正反例、转发消息 `message_id` 保留的断言；`docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md` MUST 同步更新。

### Key Entities

- **调度提示词 (`SA_DISPATCH_PROMPT`)**: 定义在 `src/sa-dispatch/prompt.ts` 中，指导 `SA-调度会话` 派发任务与转发消息的系统提示词常量。
- **调度元信息（Dispatch Metadata）**: 用户发给 `SA-调度会话` 的路由与控制信息，包括任务类型、工作区名与建单词、模型/预设/推理等级指定、目标任务名/id 及纯转述词。
- **任务指令（Task Instruction）**: 剥离调度元信息并将口语化表达重写为清晰书面语后，写入 `session_create` 的 `prompt`、`session_send` 的 `text` 与 `task_update` 的 `add_message` 的正文内容。
- **转发背景与原始消息 ID（Forwarded Context & Message ID）**: 从用户转发的多条飞书聊天记录中提炼出的客观背景事实，以及随背景一并保留的原始飞书 `message_id`（用于任务会话按需追溯图片或原文）。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `src/sa-dispatch/prompt.ts` 的 `## Start a task` 与 `## Add messages to a task` 明确落地完整调度元信息剥离清单、口语化重写规则、转发背景整理与原始飞书 `message_id` 保留规则，并无与「原样透传用户原话」冲突的残留措辞。
- **SC-002**: `src/sa-dispatch/prompt.ts` 完整保留四类反扩大化脱敏英文正反例，并新增覆盖「元信息剥离 + 口语重写 + 范围不扩」的脱敏英文正反例，保持 15 个 `##` 小节顺序与无关条款不变。
- **SC-003**: `tests/sa-dispatch.test.ts` 全部通过并明确断言新增与修订的全部规则，无运行期逻辑代码改动。
- **SC-004**: `docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md` 同步更新，`pnpm format && pnpm full-check` 零错误通过。

## Assumptions

- 本次缺陷修复仅涉及系统提示词、单元测试与归属文档同步，不新增工具，不改变数据结构，不引入运行期自然语言改写服务。
- 提示词与全部正反例使用脱敏通用英文编写，不含内部人名、私有项目名或受限链接，符合公开引用规范。
- 实际剥离、重写与保留 `message_id` 的执行效果依赖调度会话模型遵守系统提示词，插件不做运行期文本审查或过滤。
