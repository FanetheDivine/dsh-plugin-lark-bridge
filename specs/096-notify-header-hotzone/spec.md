# Feature Specification: lark_notify 卡片头部整区热区与链接悬停下划线

**Feature Branch**: `feat/096-notify-header-hotzone`

**Created**: 2026-12-07

**Status**: Approved

**Input**: User description: "改ui。lark-notify卡片 1. 整个 .dsh-lark-notify-header都作为点击热区 2. header的「任务」/「会话」后的可点击区域 改为hover后出现下划线样式 且点击不触发折叠/展开"

## Exploration Findings

- `NotifyCard`（`src/client/notify-card.tsx`）为成功通知卡片，`src/client/notify-card.css` 提供样式。
- 头部 `.dsh-lark-notify-header`（第 176 行）是容器 `div`，内含标题行按钮 `.dsh-lark-notify-head`（折叠开关，`data-dsh-lark-notify-toggle`）与常显任务/会话行容器 `.dsh-lark-notify-header-meta`。
- 折叠状态由 `expanded` 状态驱动，当前只由标题行按钮的 `onClick` 切换。
- 任务链接 `.dsh-lark-notify-session-link[data-dsh-lark-notify-task-link]` 与会话链接 `.dsh-lark-notify-session-link[data-dsh-lark-notify-session-link]` 是 `button`，点击调用 `openSession`；不可跳转时改为只读 `span`。
- 链接当前常显下划线：`notify-card.css` 第 148 行 `text-decoration: underline`，第 142–155 行为链接与悬停规则。
- 标题行 hover 背景只作用于 `.dsh-lark-notify-head`（第 39–43 行），任务/会话行区域没有 hover 背景与指针。
- `ReportCard` 附件行已采用本项目的悬停约定：`@media (hover: hover)` 内出现下划线与背景反馈，键盘焦点用 `:focus-visible` 焦点环（`src/client/report-card.css`）。
- 标题行是原生 `button`，其 Enter/Space 会派发 click 并冒泡到 header；折叠逻辑上移到 header 后键盘路径保持可用（D-007）。
- 现有测试 `tests/notify-card.test.ts` 已覆盖链接点击不改折叠态、热区折叠与展开、引用来源边界；与本需求相关的断言需按新行为更新。

## Open Decisions

（无未决项；全部澄清已完成，待完整规格审查确认。）

## Clarifications

### Session 2026-12-07

- [D-001] Q: header 内哪些位置点击后切换折叠（链接始终只跳转、不折叠）？ -> A: 除任务/会话链接外的全部区域可点，含标题行、「任务」「会话」文本标签、状态标签、只读 id 与行间空白。
- [D-002] Q: 整块 header 作为热区后，悬停反馈如何呈现？ -> A: 整块 header 背景高亮并显示指针，覆盖范围与点击热区一致，标题行与元信息行使用同一背景色。
- [D-003] Q: 「任务」「会话」链接的下划线何时出现？ -> A: 仅在悬停时出现下划线；键盘焦点使用焦点环，沿用 `report-card` 附件行的 `@media (hover: hover)` 与 `:focus-visible` 约定。
- [D-004] Q: 不支持悬停的触屏设备上，任务/会话链接永远没有下划线，是否接受？ -> A: 接受。下划线规则置于 `@media (hover: hover)` 内，触屏依靠主色文字区分可点击文本。
- [D-005] Q: 正文收起后，任务/会话行所在的 header 区域是否仍是折叠热区？ -> A: 保持整 header 热区，收起后仍可点击展开。
- [D-006] Q: 指针悬停在任务/会话链接上时，header 背景是否仍保持高亮？ -> A: 保持高亮，链接文字同时出现下划线，用下划线区分「跳转」与「折叠」。

### Exploration Decisions

- [D-007] Q: 键盘如何折叠与跳转？ -> A: 标题行保持原生按钮焦点，Enter/Space 派发的 click 冒泡到 header 完成折叠；链接按钮保持独立焦点，Enter 只跳转会话。

## Review Record

- 2026-12-07 | Decision: Approved | Scope: current full document | Open items: none | Risks: 触屏设备无悬停提示，链接仅靠文字颜色区分（D-004 已接受）。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 点击卡片头部任意位置折叠或展开正文 (Priority: P1)

用户在 DSH Web GUI 中查看 `lark_notify` 通知卡片时，把指针移到卡片头部任意位置（标题行、任务行、会话行、行间空白）都能看到整块高亮与可点击反馈，点击任意位置都能切换正文的展开与收起。

**Why this priority**: 头部整区可点是本次改造的主目标，决定用户能否在最省瞄准成本的情况下控制卡片内容可见性。

**Independent Test**: 渲染带任务行与会话行的通知卡片，分别点击标题行、`任务`/`会话`标签、状态标签与任务行空白处，验证每次点击都切换展开状态，且悬停整块 header 出现统一背景高亮。

**Acceptance Scenarios**:

1. **Given** 已展开的通知卡片，**When** 用户点击 header 内标题行以外的区域（`任务`标签、`会话`标签、状态标签、行间空白），**Then** 正文收起。
2. **Given** 已收起的通知卡片，**When** 用户点击 header 内上述任一区域，**Then** 正文展开。
3. **Given** 指针悬停在 header 任意位置，**Then** 整块 header 显示同一背景高亮与可点击光标。
4. **Given** 用户点击卡片正文或底部附件行，**Then** 折叠状态不变。

---

### User Story 2 - 点击任务与会话链接跳转且悬停才显示下划线 (Priority: P1)

用户在通知卡片头部的任务行或会话行中，把指针移到可点击的任务/会话文本上时看到下划线，点击该文本跳转到对应会话，卡片的展开状态不变。

**Why this priority**: 链接与热区共处 header 内，必须让两者交互互不干扰，否则跳转会话会误折叠卡片。

**Independent Test**: 点击任务链接与会话链接，验证 `openSession` 被调用且 `data-expanded` 保持原值；检查链接默认无下划线、悬停出现下划线。

**Acceptance Scenarios**:

1. **Given** 未悬停的任务或会话链接，**Then** 该链接文本不显示下划线。
2. **Given** 指针悬停在任务或会话链接上，**Then** 该链接文本显示下划线，header 背景高亮保持。
3. **Given** 已展开的卡片，**When** 用户点击任务链接或会话链接，**Then** 打开对应会话且正文保持展开。
4. **Given** 已收起的卡片，**When** 用户点击任务链接或会话链接，**Then** 打开对应会话且正文保持收起。

---

### User Story 3 - 不可跳转的任务与会话文本不误导点击 (Priority: P2)

当任务已结束、会话已归档或会话不存在时，任务/会话文本是只读文本；点击它与其他 header 区域一样切换折叠，不呈现链接下划线。

**Why this priority**: 保证只读文本与可点击链接的视觉区分，避免用户误以为能跳转。

**Independent Test**: 渲染任务已结束与会话已归档的卡片，验证文本无下划线，点击后切换折叠态。

**Acceptance Scenarios**:

1. **Given** 任务已结束或会话已归档，**Then** 对应文本不显示下划线。
2. **Given** 任务已结束或会话已归档，**When** 用户点击该文本，**Then** 卡片折叠状态切换。

---

### Edge Cases

- 卡片头部只有标题行、没有任务行与会话行时，header 仍是完整热区。
- 卡片没有正文（纯附件通知）时，点击 header 不产生可见变化但状态切换不报错。
- 快速连点在链接上时，只跳转会话，不切换折叠。
- 触屏设备无悬停反馈，链接无下划线但仍是可点击按钮。
- 键盘 Tab 焦点停在标题行按钮时按 Enter 或 Space 切换折叠；焦点停在链接按钮时按 Enter 打开会话且不切换折叠。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: header 区域（`.dsh-lark-notify-header`）内除任务与会话链接以外的任意位置点击都切换正文展开状态，包含文本标签、状态标签、只读 id 与行间空白。
- **FR-002**: header 区域在悬停时显示统一的背景高亮与可点击光标，反馈范围与点击热区一致；指针位于任务/会话链接上时背景高亮保持。
- **FR-003**: 任务链接与会话链接点击只打开对应会话，卡片展开状态保持不变。
- **FR-004**: 任务链接与会话链接默认不显示下划线，悬停时显示下划线。
- **FR-005**: 只读的任务/会话文本不显示链接下划线，点击按 FR-001 切换折叠。
- **FR-006**: 卡片正文与底部附件行不触发折叠，附件行点击只打开附件。
- **FR-007**: 标题行继续保持折叠按钮语义，提供 `aria-expanded` 与展开/收起文案，并可用键盘 Enter/Space 切换折叠。
- **FR-008**: 收起状态下任务行与会话行仍常显，header 仍是完整折叠热区。
- **FR-009**: 引用文本来源仅限正文，header 内侧边不得成为引用来源。
- **FR-010**: 链接下划线规则只在支持悬停的设备生效；不支持悬停的设备不显示下划线，链接保留主色文字与可点击语义。
- **FR-011**: 链接获得键盘焦点时显示焦点环，焦点样式与附件行一致。

### Key Entities

- **折叠热区**：卡片 header 区域的点击与悬停范围，排除任务/会话链接。
- **会话链接**：任务行与会话行中可点击跳转的文本，具备默认样式、悬停样式与键盘焦点样式。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 点击 header 内除链接外的任意位置，100% 切换展开状态。
- **SC-002**: 点击任务链接或会话链接，100% 打开对应会话且展开状态不变。
- **SC-003**: 任务与会话链接在未悬停时无下划线、悬停时有下划线，人工验收通过。
- **SC-004**: 既有卡片行为（默认展开、任务/会话常显、状态标签、附件 footer、引用来源）全部回归通过。

## Assumptions

- 宿主对话界面以鼠标与键盘为主要输入方式，触屏按 FR-010 处理。
- header 的悬停背景沿用现有设计令牌与过渡时长，并沿用 `prefers-reduced-motion: reduce` 下的关闭过渡约定。
- 正文与附件 footer 的交互语义保持现状。