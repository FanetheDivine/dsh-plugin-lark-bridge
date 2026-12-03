# Feature Specification: lark_notify 通知卡片 UI 改造

**Feature Branch**: `feat/095-lark-notify-ui`

**Created**: 2026-12-03

**Status**: Approved

**Input**: User description: "改一下lark-notify的ui 改为类似send_report的样子 header+正文 不要footer了。另外任务名称也要出现ui上"

## Open Decisions

<!--
Status values:
- Draft: the current full document is not approved or waived.
- Approved: the user approved the current full document.
- Waived: the user waived the review and accepted the recorded risks.
Record each undecided question with a stable id and its dependencies.
-->

（无未决项；全部澄清决策已关闭，待完整规格审查确认。）

## Clarifications

### Exploration Findings (2026-12-03)

- `ReportCard`（`send_report`）与 `NotifyCard`（`lark_notify`）均为成功结果产出轮次层级 Chat 节点；进行中、失败与中断沿用宿主默认工具行。
- `lark_notify` 每次调用至多关联一个任务（参数 `task_id` 为单个可选字符串）。
- `sendNotification` 在发送前通过 `resolveTask(taskId)` 已取得 `{ id, title, sessionId }`；目前 `tool/result.meta` 仅持久化 `taskSessionId`，需补充持久化 `taskTitle` 供前端卡片读取，历史结果缺失 `taskTitle` 时回退仅显示 `task_id`。
- DSH 客户端可通过会话列表读取会话标题（`title` / `displayTitle`），并通过 `useWorkspaces` 读取实时工作区成员关系与 `archivedSessionIds`。
- 任务是否已结束需依据调度工作区活跃任务台账（`message-task-status.json`）实时判定，因为任务可能在通知发出之后结束。

### Session 2026-12-03

- [D-001] Q: 移除底部常显 footer 后，原 footer 中的「附件列表」与「任务会话链接」如何安置？ -> A: 底部 footer 保留且只放附件，折叠时不收起；「任务」行与「会话」行移到 header 区域（标题行下方）。
- [D-002] Q: Header 区域的元素排布与视觉风格如何对齐 `send_report`？ -> A: 不采用 `send_report` 的绿点回执与两层回执样式；保留现有标题行，在其下方放置「任务」行与「会话」行。
- [D-003] Q: 任务名称与 `task_id` 在卡片 UI 上如何展示？ -> A: 标题行下方增加「任务」行与「会话」行：
  - 「任务」行：`任务`（文本标签）+ `任务名称` + 空格 + `任务 id`（链接样式，点击跳转对应会话）；任务已结束时取消链接样式并在行尾显示「已结束」Tag；历史记录无任务名称时仅显示 `任务 id`。
  - 「会话」行：`会话`（文本标签）+ `会话 title` + 空格 + `会话 id`（链接样式，点击跳转对应会话）；会话已归档时取消链接样式并在行尾显示「已归档」Tag；无独立会话标题时仅显示 `会话 id`。
- [D-004] Q: 卡片的默认展开/折叠行为如何设定？ -> A: 文本模式与卡片模式一律默认展开。
- [D-005] Q: 卡片折叠时，标题行下方的「任务」行与「会话」行是随正文一起收起，还是保持常显？ -> A: 沿用原底部元信息常显语义，将任务行与会话行移至 header 区域并保持常显，折叠只收起正文。
- [D-006] Q: 点击哪个区域触发折叠/展开？ -> A: 顶部标题行作为折叠热区；标题行下方的「任务」行与「会话」行位于 header 区域内但独立于折叠按钮，点击链接直接跳转会话，不误触折叠。
- [D-007] Q: 若任务未结束但关联会话已归档或不存在（无法跳转），「任务」行如何展示？ -> A: 取消链接样式改为只读文本，不显示「已结束」Tag（会话归档状态由「会话」行展示「已归档」Tag）。

## Review Record

- 2026-12-03 | Decision: Approved | Scope: current full document | Open items: none | Risks: 调度工作区未配置或台账不可读时不误标已结束；历史记录缺 taskTitle 回退显示 taskId。用户同时明确授权后续计划、实现与 PR 合并全权自主完成。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 在卡片头部查看任务行与会话行并一键跳转 (Priority: P1)

用户在 DSH 会话界面查看成功的 `lark_notify` 卡片时，在卡片顶部标题行下方看到常显的「任务」行（`任务名称 任务id`）和「会话」行（`会话title 会话id`），均以链接样式展示，点击任意一个均可跳转到对应会话。

**Why this priority**: 这是本次改造的核心可用性提升：用户能直观辨认任务名与会话标题，并在阅读通知前先看到归属信息并一键跳转。

**Independent Test**: 渲染关联了活跃任务与活跃会话的 `lark_notify` 卡片，验证头部标题行下方显示「任务」行（`任务名称 任务id` 链接）与「会话」行（`会话title 会话id` 链接），点击任一链接都调用打开会话且不改变卡片展开状态。

**Acceptance Scenarios**:

1. **Given** `lark_notify` 关联了活跃任务与未归档的活跃会话，**When** 界面渲染卡片，**Then** 顶部标题行下方依次显示「任务」行（`任务名称 任务id` 链接）与「会话」行（`会话title 会话id` 链接），两者位于正文分隔线上方；点击任一链接都调用打开会话且不切换折叠态。
2. **Given** `lark_notify` 仅有关联会话而无任务（例如历史来源会话记录），**When** 界面渲染卡片，**Then** 标题行下方仅显示「会话」行，不显示「任务」行。
3. **Given** `lark_notify` 既无任务也无会话，**When** 界面渲染卡片，**Then** 头部仅显示标题行，不渲染任务行与会话行。

---

### User Story 2 - 实时区分已结束任务与已归档会话状态 (Priority: P1)

当关联任务已结束或关联会话已归档时，通知卡片的「任务」行与「会话」行实时取消链接样式，并在行尾显示对应状态标签。

**Why this priority**: 准确反映任务与会话的实时生命周期，避免出现点击无效的链接。

**Independent Test**: 分别模拟任务已结束、会话已归档、任务活跃但会话已归档、以及历史缺失任务名/会话标题等场景，验证文本内容、可点击性与 Tag 渲染。

**Acceptance Scenarios**:

1. **Given** 关联任务已结束，**When** 界面渲染卡片，**Then** 「任务」行以普通文本展示 `任务名称 任务id`（无链接样式、不可点击），并在行尾显示「已结束」Tag。
2. **Given** 关联会话已归档，**When** 界面渲染卡片，**Then** 「会话」行以普通文本展示 `会话title 会话id`（无链接样式、不可点击），并在行尾显示「已归档」Tag。
3. **Given** 关联任务未结束，但对应会话已归档或不在工作区目录中，**When** 界面渲染卡片，**Then** 「任务」行以普通文本展示且不显示「已结束」Tag；「会话」行按自身状态展示「已归档」Tag 或只读文本。
4. **Given** 历史通知记录缺失 `taskTitle`，**When** 界面渲染卡片，**Then** 「任务」行仅显示 `taskId`，无多余空格。
5. **Given** 宿主会话列表无该会话标题，或会话标题与 `sessionId` 相同，**When** 界面渲染卡片，**Then** 「会话」行仅显示 `sessionId`，不重复显示两遍 `sessionId`。

---

### User Story 3 - 卡片一律默认展开、折叠保留头部元信息与附件底栏 (Priority: P2)

用户查看任意模式（文本模式或卡片模式）的 `lark_notify` 卡片时，正文默认展开；点击顶部标题行折叠正文后，头部的任务行/会话行与底部的附件 footer 保持常显；正文区保持支持宿主「引用文本」。

**Why this priority**: 统一阅读体验，保持附件常显可随时打开，同时确保文本引用与折叠交互稳定。

**Independent Test**: 分别渲染文本模式、卡片模式（含 `summary`）与带附件的通知卡片，验证默认均为展开态、折叠后仅正文收起、底部 footer 仅在有附件时渲染且常显、正文区为唯一 `data-text-interaction-source`。

**Acceptance Scenarios**:

1. **Given** 文本模式或卡片模式（含 `summary`）的 `lark_notify` 卡片，**When** 首次渲染，**Then** 卡片默认处于展开态（`data-expanded="true"`）并渲染正文。
2. **Given** 带任务、会话与附件的卡片被点击顶部标题行折叠，**When** 卡片进入折叠态，**Then** 正文收起，头部的任务行、会话行与底部的附件 footer 依然可见且链接可点击。
3. **Given** 无附件的 `lark_notify` 卡片，**When** 卡片渲染，**Then** 卡片底部不渲染 footer 区域。

---

### Edge Cases

- 任务名称或会话标题较长时，内容自动换行且不撑破卡片容器。
- 会话标题与会话 ID 相同时（例如宿主 `displayTitle` 回退为 `sessionId`），只显示一次 `sessionId`。
- 宿主尚未加载会话列表或任务状态查询接口不可用时，卡片不阻塞渲染：会话名回退为仅显示 `sessionId`，任务状态按未知处理（不误标「已结束」）。
- 历史通知记录缺少 `taskTitle` 时回退仅显示 `taskId`；任务结束状态仍依据当前活跃台账判定。
- 纯附件通知（正文为空字符串）不渲染空正文区，头部元信息与底部附件 footer 照常展示。
- 宿主未提供 `openFile` 时，附件按钮禁用但文件名仍可读。
- 中英文界面切换或翻译座缺席时，全部静态文案（含新增的「已结束」/ `Ended`）均正确显示。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `lark_notify` 成功通知卡片 MUST 对文本模式与卡片模式一律默认展开。
- **FR-002**: 带 `task_id` 的 `lark_notify` 调用在解析任务成功后，MUST 将 `taskTitle` 与 `taskSessionId` 持久化到 `tool/result` 展示元数据。
- **FR-003**: 卡片头部（正文分隔线上方）MUST 包含顶部标题折叠行，并在标题行下方常显元信息行：
  - 存在 `taskId` 时渲染「任务」行：标签 `"任务"` + 内容（有非空任务名称时为 `${taskTitle} ${taskId}`，否则为 `${taskId}`）。
  - 存在 `sessionId` 时渲染「会话」行：标签 `"会话"` + 内容（存在非空且不等于 `sessionId` 的会话标题时为 `${sessionTitle} ${sessionId}`，否则为 `${sessionId}`）。
- **FR-004**: 仅顶部标题行作为折叠/展开开关；点击标题行下方的任务行与会话行链接直接执行会话跳转，不切换折叠状态。
- **FR-005**: 「任务」行的链接与状态规则：
  - 任务已结束时：渲染为只读文本（无链接样式、不可点击），行尾显示「已结束」Tag。
  - 任务未结束且关联会话属于工作区且未归档时：渲染为链接按钮，点击打开该会话。
  - 任务未结束但关联会话缺失、不可打开或已归档时：渲染为只读文本，不显示「已结束」Tag。
- **FR-006**: 「会话」行的链接与状态规则：
  - 会话属于工作区且未归档时：渲染为链接按钮，点击打开该会话。
  - 会话已归档时：渲染为只读文本（无链接样式、不可点击），行尾显示「已归档」Tag。
  - 会话不在已知工作区目录时：渲染为只读文本（无链接样式、不可点击），不显示 Tag。
- **FR-007**: 卡片底部 footer MUST 仅保留附件列表（有附件时渲染，无附件时不渲染），且在折叠态保持常显不收起。
- **FR-008**: 插件 MUST 提供同源只读查询通道供浏览器实时获取活跃任务状态，以判定通知卡片上的任务是否已结束（同时在任务活跃时也可获取最新任务标题）。
- **FR-009**: 前端 MUST 从宿主会话列表实时读取会话标题用于「会话」行展示。
- **FR-010**: 卡片正文 MUST 保持使用宿主 compact Markdown 渲染，且正文容器是唯一的 `data-text-interaction-source`（标题行、任务行、会话行与附件 footer 均不参与选区来源）。
- **FR-011**: 卡片全部可见文案（含新增的 `notify.ended`：「已结束」/ `Ended`）MUST 同时维护中英文字典与英文回退文案。

### Key Entities *(include if feature involves data)*

- **Notify Card（通知卡片）**: DSH 会话中展示成功 `lark_notify` 调用的卡片单元，结构自上而下为：头部（标题折叠行 + 常显任务/会话元信息行）、可折叠正文区、底部常显附件 footer（仅存在附件时显示）。
- **Task Meta Row（任务行）**: 位于标题行下方，展示关联任务名称、任务 id、跳转链接及实时「已结束」Tag。
- **Session Meta Row（会话行）**: 位于标题行下方（任务行之后），展示关联会话实时标题、会话 id、跳转链接及实时「已归档」Tag。
- **Attachment Footer（附件底栏）**: 卡片底部的常显附件区，仅在存在附件时显示。
- **Active Task Status（活跃任务状态）**: 宿主根据调度工作区活跃任务台账提供的实时任务存在性状态，用于区分未结束与已结束任务。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 文本模式与卡片模式的 `lark_notify` 卡片首次渲染默认展开率为 100%。
- **SC-002**: 带 `task_id` 的新通知 100% 在结果展示元数据中保存 `taskTitle`，并在标题行下方渲染 `任务名称 任务id`。
- **SC-003**: 带关联会话的通知 100% 在标题行下方渲染「会话」行，并在宿主存在独立会话标题时渲染 `会话title 会话id`。
- **SC-004**: 已结束任务 100% 取消链接样式并渲染「已结束」Tag；已归档会话 100% 取消链接样式并渲染「已归档」Tag；活跃任务与活跃会话 100% 支持点击跳转。
- **SC-005**: 卡片底部 footer 仅承载附件且在折叠态保持常显；无附件时 footer 出现率为 0%。
- **SC-006**: 全部单元测试、国际化测试、构建与质量门禁（`pnpm format && pnpm check`）通过。

## Assumptions

- 飞书私聊侧的消息发送格式保持现状，本次仅调整 DSH 界面展示、结果展示元数据与前端任务状态查询接口。
- 进行中、失败与中断状态的 `lark_notify` 调用继续沿用宿主默认工具行，不额外渲染自定义卡片。
- 任务是否已结束以调度工作区活跃任务台账（`message-task-status.json`）为准：台账可读且任务不在活跃列表中时视为已结束；工作区未配置、台账校验失败或接口不可用时不误标为已结束。
- 用户可见行为与机制变化同步更新 `README.md` 与 `docs/how-it-works.md`。
