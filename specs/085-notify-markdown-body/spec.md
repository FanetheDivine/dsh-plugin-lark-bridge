# Feature Specification: 通知正文渲染 Markdown

**Feature Branch**: `feat/085-notify-markdown-body`

**Created**: 2026-12-01

**Status**: Approved

**Change Category**: 插件变更

**Input**: User description: "我希望 lark-notify-body 和 report 一样，并且可以正确渲染 markdown。另外，通知用户的时候，普通 text 也要渲染为 markdown。"

## Open Decisions

无。

## Clarifications

### Session 2026-12-01

- [D-001] Q: 「普通 text 也要渲染为 markdown」覆盖哪些展示面？ -> A: 飞书私聊消息与 DSH GUI 通知卡片都渲染。
- [D-002] Q: 飞书文本模式用哪种消息形态承载 Markdown？ -> A: 用 `--markdown` 发送，lark-cli 自动包成 post 富文本。
- [D-003] Q: 正文超过单条消息上限时怎么发？ -> A: 改用飞书卡片发送。
- [D-004] Q: 文本模式首行补写的「<title> (<task id>)」在 Markdown 渲染下用什么写法？ -> A: 保持原样，插件不加 Markdown 标记。
- [D-005] Q: 历史会话里已发出的通知在 GUI 是否也按 Markdown 渲染？ -> A: 一起渲染。
- [D-006] Q: 卡片模式的 `summary` 与 GUI 头部摘要是否继续按单行纯文本显示？ -> A: 继续单行纯文本。
- [D-007] Q: 超长通知改发卡片后，卡片标题栏那行字用什么？ -> A: 自动取正文第一行，压成一行并截到 200 字符。
- [D-008] Q: 超长通知改发的卡片，正文默认展开还是收起？ -> A: 默认展开。
- [D-009] Q: 飞书侧渲染是否做真实实机验证？ -> A: 本轮只做单元测试，实机验证留给用户自行确认。

## Review Record

- 2026-12-01 | Decision: Approved | Scope: current full document | Open items: none | Risks: 飞书 post 富文本能力弱于完整 Markdown，标题被 lark-cli 改写为 `####`、表格可能不渲染；超长通知呈卡片外观；需用户环境 lark-cli 支持 `--markdown`，否则返回 `send-failed`
- 2026-12-01 | Decision: Approved | Scope: current full document after D-009 | Open items: none | Risks: 飞书实际渲染效果不由本轮验证，由用户自行确认

## User Scenarios & Testing *(mandatory)*

### User Story 1 - GUI 通知卡片正文按 Markdown 渲染 (Priority: P1)

用户在 DSH GUI 展开一条通知卡片，正文里的标题、列表、加粗、行内代码、代码块与链接显示为对应样式，外观与上报卡片的正文一致。

**Why this priority**: 用户首先在 GUI 看到通知；正文按纯文本显示时，模型写出的 Markdown 结构全部丢失。

**Independent Test**: 渲染一条正文含标题、列表、加粗、行内代码与围栏代码块的通知卡片，断言正文区出现对应 Markdown 元素，且正文区内边距、顶部分隔线与前景色与上报正文一致。

**Acceptance Scenarios**:

1. **Given** 一条文本模式通知，**When** 用户展开卡片，**Then** 正文按 Markdown 渲染，标题、列表、加粗、行内代码、代码块、链接各自成为对应元素。
2. **Given** 一条卡片模式通知，**When** 用户展开卡片，**Then** 正文按 Markdown 渲染。
3. **Given** 任意一条通知卡片，**When** 检查正文区样式，**Then** 内边距为 `8px 14px 12px`、顶部有 `0.5px` 分隔线、文字为正文主前景色，与上报正文一致。
4. **Given** 一条历史会话里的通知，**When** 用户查看该卡片，**Then** 正文同样按 Markdown 渲染。

---

### User Story 2 - 飞书文本通知按 Markdown 显示 (Priority: P2)

用户在飞书私聊收到一条文本通知，消息里显示渲染后的 Markdown：粗体、列表、代码块与链接成为对应样式。

**Why this priority**: 飞书是用户实际阅读通知的界面；正文按纯文本发出时，Markdown 标记原样露出。

**Independent Test**: 调用 `lark_notify` 以文本模式发送含列表与代码块的内容，在飞书私聊中确认消息显示渲染后的结构。

**Acceptance Scenarios**:

1. **Given** 用户要求带格式的回复，**When** 调度会话以文本模式发送含列表与代码块的通知，**Then** 飞书消息显示渲染后的列表与代码块。
2. **Given** 一条文本模式通知带 `task_id`，**When** 飞书收到该消息，**Then** 首行的「<title> (<task id>)」与正文都在同一条消息内，且都按 Markdown 显示。
3. **Given** 用户用 `reply_to` 指定了某条消息，**When** 插件发送文本模式通知，**Then** 渲染后的内容作为对该消息的回复出现。

---

### User Story 3 - 超长通知改发卡片 (Priority: P3)

用户收到一条超过单条消息上限的通知，飞书以卡片形式呈现：标题栏显示正文首行，正文默认展开，内容完整渲染。

**Why this priority**: 超长正文无法装进一条普通消息；硬切会把代码块与列表截断。

**Independent Test**: 发送一条超过 15 000 字符且含围栏代码块的通知，确认飞书收到卡片、标题栏为正文首行的截断、正文默认展开且代码块闭合。

**Acceptance Scenarios**:

1. **Given** 文本模式正文连同任务名首行超过 15 000 字符，**When** 插件发送该通知，**Then** 飞书收到卡片，标题栏显示正文第一个非空行的单行截断（最多 200 字符）。
2. **Given** 上述卡片，**When** 用户打开它，**Then** 正文默认展开，内容完整。
3. **Given** 一条体积超过单张卡片上限的通知，**When** 插件发送，**Then** 内容在段落边界拆成多张卡片，标题带「（i/n）」，每张的代码块闭合。
4. **Given** 文本模式正文不超过上限，**When** 插件发送，**Then** 飞书收到普通消息，不产生卡片。

---

### Edge Cases

- 正文为空或只有空白时，`lark_notify` 按现有校验返回 `invalid-text`，不发送。
- 正文包含 Markdown 未闭合标记时，GUI 与飞书都渲染为可读文本，卡片不崩溃。
- 正文包含 HTML 或脚本片段时，GUI 把原始 HTML 当文本呈现，飞书不执行。
- 历史会话缺少 `tool/call` 参数时，卡片按现有规则不产生正文。
- 正文首行为空时，摘要取第一个非空行。
- 任务名中含 `*`、`_`、`#` 等字符时，首行作为正文的一部分参与 Markdown 渲染，内容保持原样。
- 用户环境的 lark-cli 不支持 `--markdown` 时返回 `send-failed` 及 CLI 错误信息。
- 卡片模式与文本模式在正文渲染一致的前提下，头部差异保留。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: GUI 通知卡片正文 MUST 按 Markdown 渲染，标题、列表、加粗、行内代码、代码块、表格与链接成为对应元素。
- **FR-002**: 通知卡片正文区 MUST 与上报正文区样式一致：内边距 `8px 14px 12px`、顶部 `0.5px solid var(--dsw-alias-border-l2)` 分隔线、前景色 `var(--dsw-alias-label-primary)`。
- **FR-003**: 通知卡片正文区 MUST 覆盖宿主 compact Markdown 变体写的三级色，正文使用主前景色。
- **FR-004**: 文本模式与卡片模式的通知正文 MUST 走同一渲染路径，两种模式的差别只留在头部。
- **FR-005**: 历史会话中的通知卡片 MUST 按同一规则渲染 Markdown。
- **FR-006**: 文本模式通知 MUST 通过 `--markdown` 发送，由 lark-cli 转成 post 富文本，使飞书渲染 Markdown。
- **FR-007**: 文本模式首行的「<title> (<task id>)」MUST 由插件原样拼在正文前，不额外加 Markdown 标记。
- **FR-008**: 文本模式正文连同首行超过 15 000 字符时 MUST 改为发送飞书卡片。
- **FR-009**: 改发的卡片 MUST 用正文第一个非空行压成单行、截到 200 字符作标题栏文案，正文默认展开。
- **FR-010**: 改发卡片的正文体积超过单张卡片上限时 MUST 在段落边界拆成多张，标题带「（i/n）」。
- **FR-011**: 卡片模式的 `summary` 与 GUI 头部摘要 MUST 保持单行纯文本。
- **FR-012**: 通知卡片正文区的点击 MUST 保持卡片展开状态，折叠切换只由头部热区触发。
- **FR-013**: `reply_to` 在文本模式与卡片模式下 MUST 都回复指定的用户消息。
- **FR-014**: 发送失败时 MUST 沿用现有错误码与已发送条数说明，不撤回已发出的内容。

### Key Entities

- **通知正文**：`lark_notify` 的 `text` 参数，文本模式与卡片模式共用，按 Markdown 解释。
- **通知卡片**：GUI 里的 `lark-notify` 节点，含头部热区、Markdown 正文区、任务与会话行。
- **飞书消息**：文本模式发出的 post 富文本消息，或超长时发出的一张或多张卡片。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: GUI 渲染一条含标题、列表、加粗、行内代码与代码块的通知正文，六类元素全部成为对应 Markdown 元素，断言通过。
- **SC-002**: 通知正文区与上报正文区的内边距、分隔线、前景色规则逐项一致，样式测试通过。
- **SC-003**: 文本模式通知的 CLI 调用参数断言为 `--markdown`，由测试覆盖；飞书实际渲染效果由用户自行确认。
- **SC-004**: 超过 15 000 字符的文本模式通知生成卡片 JSON，标题栏为正文首行截断、正文无折叠条，由测试覆盖。
- **SC-005**: 超过单张卡片上限的通知拆分后，每张卡片代码块闭合，测试通过。
- **SC-006**: `pnpm full-check` 通过，现有通知与上报卡片测试无回归。

## Assumptions

- GUI 用宿主 `MarkdownText` 的 compact 变体渲染正文，与上报正文同一组件。
- 用户环境的 lark-cli 支持 `--markdown`（本机 1.0.98 已支持），插件不额外做版本探测。
- `--markdown` 的 post 富文本支持粗体、列表、代码块与链接；标题层级由 lark-cli 归一化。
- 单条消息上限沿用 `MAX_MESSAGE_CHARS`（15 000 字符），卡片上限沿用 `CARD_BYTE_LIMIT`（28 000 字节）。
- 卡片模式自身的折叠语义不变：调用方提供 `summary` 时正文默认收起。
- 通知正文的数据来源不变，仍取 `lark_notify` 的 `text` 参数。