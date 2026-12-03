# Feature Specification: 通知与上报正文支持「引用文本」

**Feature Branch**: `feat/092-notify-body-quote`

**Created**: 2026-12-03

**Status**: Waived

**Change Category**: 插件变更

**Input**: User description: "「通知」的正文也要有 dsh「引用文本」的能力。"

## Exploration Findings

- DSH 的「引用文本」由 `@deepseek-ai/dsh-message-quotes` 提供：用户在对话里选中文本后出现「引用文本」操作，点击把选中文本以 Markdown blockquote 插入输入框，每行带 `> ` 前缀。
- Chat 视图只在带 `data-text-interaction-source` 的业务节点上识别选区，选区两端必须落在同一个来源容器内。该约定记在 `@deepseek-ai/dsh-client-ui-chat` 的 README。
- 通知卡片正文由 `src/client/notify-card.tsx` 的 `.dsh-lark-notify-body` 包裹，里面是宿主的 `MarkdownText`。容器当前没有该标记，用户选中正文时没有「引用文本」。
- Assistant 文本同样用 `MarkdownText` 渲染，其容器带标记，所以已完成的 Assistant 文本可以引用。
- 上报卡片正文 `.dsh-lark-report-body` 结构相同，同样没有标记。
- 两张卡片的正文都只在展开时渲染，卡片模式的总结与标题行在收起时可见。

## Open Decisions

_无未决项。_

## Clarifications

### Session 2026-12-03

- [D-001] Q: 可引用范围是正文，还是整张通知卡片？ -> A: 仅正文。
- [D-002] Q: 上报卡片正文是否同步获得该能力？ -> A: 通知卡片与上报卡片的正文一起获得。
- [D-003] Q: 卡片模式下正文默认收起，收起期间如何处理引用入口？ -> A: 用户展开正文后才能引用，卡片不加新入口，也不自动展开。
- [D-004] Q: 验收方式采用单元测试加用户实机确认，还是只做单元测试？ -> A: 只做单元测试。

## Review Record

- 2026-12-03 | Decision: Waived | Scope: current full document | Open items: none | Risks: `data-text-interaction-source` 是宿主 DOM 契约，宿主升级可能改变约定；本轮只做单元测试，按钮在真实 GUI 的出现由用户确认；宿主未挂载引用插件时正文只保留浏览器原生选区 | Reason: 用户指示后续自行实现与收尾

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 引用通知正文 (Priority: P1)

用户在 DSH GUI 展开一条通知卡片，选正文里的一段文字，出现「引用文本」按钮，点击后该段文字以引用形式进入输入框，可以带着引用继续提问。

**Why this priority**: 通知正文常含结论与数据，用户引用这些内容才能追问；当前只能手工抄写。

**Independent Test**: 渲染一条正文含段落与列表的通知卡片，断言正文容器是宿主认可的引用来源。

**Acceptance Scenarios**:

1. **Given** 一条展开的文本模式通知，**When** 用户选中正文的一段文字，**Then** 出现「引用文本」按钮，点击后输入框出现该段文字，每行带 `> ` 前缀。
2. **Given** 一条展开的卡片模式通知，**When** 用户选中正文的一段文字，**Then** 同样可以引用。
3. **Given** 用户选中正文里的代码块或多行列表，**When** 点击「引用文本」，**Then** 引用内容保留原来的行结构与代码文本。
4. **Given** 历史会话里已渲染的通知卡片，**When** 用户选中正文，**Then** 同样可以引用。

---

### User Story 2 - 引用上报正文 (Priority: P2)

用户在 DSH GUI 展开一条上报卡片，选正文里的一段文字，用同一套「引用文本」把它带进输入框。

**Why this priority**: 上报正文与通知正文同源同构，用户在两处都有追问需求。

**Independent Test**: 渲染一条上报卡片，断言正文容器是宿主认可的引用来源。

**Acceptance Scenarios**:

1. **Given** 一条展开的上报卡片，**When** 用户选中正文，**Then** 出现「引用文本」按钮并能插入。
2. **Given** 上报卡片里的任务简介与文件行，**When** 用户选中它们，**Then** 不出现「引用文本」。

---

### User Story 3 - 卡片元数据不进入引用 (Priority: P3)

用户选中通知卡片的标题、总结、任务、会话或附件文字，或上报卡片的标题、任务简介、编号与文件，输入框不出现引用内容。

**Why this priority**: 卡片元数据是界面标签，引用它们会污染输入内容。

**Independent Test**: 分别选中总结、任务行、附件名与正文，断言只有正文进入引用来源。

**Acceptance Scenarios**:

1. **Given** 一条卡片模式通知，**When** 用户选中共热区里的总结，**Then** 不出现「引用文本」。
2. **Given** 一条带任务与附件的通知，**When** 用户选中任务行或附件名，**Then** 不出现「引用文本」。
3. **Given** 一条上报卡片，**When** 用户选中标题行或文件，**Then** 不出现「引用文本」。

---

### Edge Cases

- 纯附件通知没有正文区，卡片上不出现引用来源。
- 卡片收起时不渲染正文区，用户展开后才能引用。
- 宿主未挂载引用插件时，选正文只保留浏览器原生选区行为，由宿主负责。
- 选区跨越正文与卡片其他部分时，宿主只接受落在同一来源容器内的选区，操作不出现。
- 正文很长且滚出可视区时，操作按钮的显示与隐藏由宿主处理。
- 正文里的代码复制按钮与脚注控件由宿主的可见文本投影排除。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 通知卡片正文容器 MUST 带 `data-text-interaction-source` 标记，使宿主 Chat 视图把正文识别为可引用来源。
- **FR-002**: 上报卡片正文容器 MUST 带同一标记。
- **FR-003**: 引用操作 MUST 复用宿主「引用文本」的实现，插件不新增按钮、不改插入格式。
- **FR-004**: 标记 MUST 同时覆盖文本模式与卡片模式的正文，历史会话里的卡片同样生效。
- **FR-005**: 两张卡片的标题、总结、任务、会话、附件、任务简介、编号与文件行 MUST 保持在引用来源之外。
- **FR-006**: 卡片收起时 MUST 不渲染正文区，引用入口随正文一起缺席。
- **FR-007**: 标记 MUST 与宿主 README 记录的选区契约一致，包含属性名与空值写法。
- **FR-008**: 测试 MUST 断言两张卡片的正文容器带标记，且卡片其他部分不带标记。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 在任意一条通知正文或上报正文里选中文字，出现「引用文本」，点击后输入框内容与选中文字逐行一致且带 `> ` 前缀。
- **SC-002**: 选中两张卡片的其他部分时不出现「引用文本」。
- **SC-003**: 卡片的折叠、打开会话与打开附件行为保持当前表现。

## Assumptions

- 宿主 `@deepseek-ai/dsh-message-quotes` 已随 Web bundle 挂载，用户环境具备「引用文本」能力。
- 引用来源标记是宿主对业务节点的公开约定，插件按 README 记录的写法使用。
- 引用插入后的编辑与发送由宿主与输入框负责，插件不参与。
- 本轮用单元测试验收标记与结构；按钮在真实 GUI 的出现留给用户自行确认。