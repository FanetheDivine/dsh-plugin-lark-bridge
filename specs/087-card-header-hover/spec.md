# Feature Specification: GUI 卡片 header 区域 hover 与收起热区调整

**Feature Branch**: `fix/087-card-header-hover`

**Created**: 2026-12-01

**Status**: Waived

**Input**: User description: "GUI 卡片交互调整——卡片的 hover 效果只局限在 header 区域（也就是说，只有 header 是可点击收起的热区）。"

## Exploration Findings

代码探索已确认以下事实：

- 本插件在 DSH Web GUI 中共有两类对话卡片，均注册于 `conversation.chat.node` 槽位：
  1. `ReportCard`（`lark-report`，`src/client/report-card.tsx` / `src/client/report-card.css`）：`send_report` 成功上报卡片。
  2. `NotifyCard`（`lark-notify`，`src/client/notify-card.tsx` / `src/client/notify-card.css`）：`lark_notify` 成功通知卡片。
- 两类卡片当前的点击切换行为仅绑定在 header 按钮（`.dsh-lark-report-head`、`.dsh-lark-notify-head`）上，点击正文（body）、附件列表或底部任务/会话元信息区（meta）不会切换折叠状态。
- 两类卡片当前的 CSS 将 hover 变色写在卡片整容器上（`.dsh-lark-report:hover`、`.dsh-lark-notify:hover`），悬停正文、附件或底部元信息区时整张卡片背景都会变色。
- 两类卡片当前共用设计令牌 `var(--dsw-alias-turn-trigger-bg-hover, var(--dsw-alias-interactive-bg-hover))` 作为 hover 背景色，并配有 `0.1s` 背景过渡（在 `prefers-reduced-motion: reduce` 下关闭过渡）。
- `ReportCard` 展开态下，「任务简介（`desc`）」位于 `.dsh-lark-report-head` 按钮内部，即分隔线上方整块。

## Open Decisions

_无未决项。_

## Clarifications

### Session 2026-12-01

- [D-001] Q: 上报卡片（`ReportCard`）展开态下的「任务简介（`desc`）」是否继续留在 header 热区内（分隔线上方整块为 header），还是移出 header 仅保留最顶部标题行？ -> A: 留在 header 热区内（分隔线上方整块为 header，含标题行与展开态任务简介）。
- [D-002] Q: header hover 变色时，是否沿用现有 hover 背景色令牌（`--dsw-alias-turn-trigger-bg-hover`，回退 `--dsw-alias-interactive-bg-hover`）并按卡片圆角裁切？ -> A: 沿用现有 hover 背景色令牌，并按卡片圆角裁切（折叠态无下方区块时贴合四角圆角，下方有正文、附件或常显元信息区时贴合顶部两角圆角）。

## Review Record

- 2026-12-01 | Decision: Waived | Scope: current full document | Open items: none | Risks: 容器圆角裁切（overflow: hidden）需确认不截断内部焦点环与长内容横向滚动，已纳入实现验证。

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 仅在 header 区域提供 hover 反馈与折叠点击热区 (Priority: P1)

用户在 DSH Web GUI 中查看上报卡片（`ReportCard`）与通知卡片（`NotifyCard`）时，将指针悬停在卡片分隔线上方的 header 区域会看到明确的 hover 背景反馈与可点击光标提示，点击 header 可切换卡片的展开或收起状态。

**Why this priority**: 明确区分可交互热区与非热区，是本次交互调整的核心目标。

**Independent Test**: 在 GUI 中分别展示上报卡片与通知卡片，将指针悬停并点击在 header 区域，验证仅 header 区域显示 hover 背景反馈且正常切换展开/收起状态。

**Acceptance Scenarios**:

1. **Given** GUI 中存在上报卡片或通知卡片，**When** 用户将指针悬停在分隔线上方的 header 区域（`ReportCard` 展开态包含标题行与任务简介），**Then** 仅 header 区域背景切换为 hover 高亮色并呈现可点击光标，分隔线下方的正文、附件及底部元信息区背景保持不变。
2. **Given** GUI 中存在已展开的上报卡片或通知卡片，**When** 用户点击卡片 header 区域，**Then** 卡片收起为折叠状态。
3. **Given** GUI 中存在已收起的上报卡片或通知卡片，**When** 用户点击卡片 header 区域，**Then** 卡片展开并显示正文内容。

---

### User Story 2 - 悬停或点击非 header 区域保持静止且不误触收起 (Priority: P1)

用户在卡片分隔线下方的正文区、上报卡片的附件列表区或通知卡片底部的任务/会话元信息区移动鼠标、选择复制文本或点击空白处时，卡片整体与 header 均保持静态背景，且卡片维持当前折叠状态。

**Why this priority**: 让 hover 视觉反馈与实际可点击收起的热区严格重合，避免阅读正文或操作底部链接/附件时产生整卡可点的误导。

**Independent Test**: 展开上报卡片与通知卡片，分别将指针悬停与点击在正文区、附件区与底部任务/会话区，确认卡片与 header 无 hover 变色、保持展开状态，且附件按钮和会话链接自身的独立交互正常。

**Acceptance Scenarios**:

1. **Given** GUI 中存在已展开的上报卡片或通知卡片，**When** 用户将指针悬停在正文区、附件区空白或底部任务/会话区空白，**Then** 卡片容器与 header 均保持默认背景，无 hover 变色。
2. **Given** GUI 中存在已展开的上报卡片或通知卡片，**When** 用户点击正文区或拖选正文文本，**Then** 卡片保持展开状态。
3. **Given** GUI 中存在已收起且带任务/会话行的通知卡片，**When** 用户将指针悬停在底部的任务/会话区，**Then** header 与底部区域均无折叠热区 hover 反馈；点击会话链接仍正常跳转且保持折叠状态。

---

### Edge Cases

- 当卡片处于收起态且下方无任何常显区块（如无任务/会话行的通知卡片，或收起态的上报卡片）时，header 铺满整张卡片，hover 背景完整贴合卡片四个圆角且无溢出。
- 当卡片下方存在正文区、附件区或常显任务/会话区时，header hover 背景仅铺满分隔线上方区域，贴合顶部两个圆角，底部边缘齐平分隔线且无圆角留白或溢出。
- 上报卡片中附件按钮（`.dsh-lark-report-file`）自身的 hover 背景与下划线交互、通知卡片中会话链接（`.dsh-lark-notify-session-link`）自身的交互保持正常。
- 仅在支持悬停的设备（`@media (hover: hover)`）触发 header hover 背景；在 `prefers-reduced-motion: reduce` 下移除 header 背景色过渡动画。
- 键盘聚焦与可访问性焦点环继续作用于 header 按钮（`:focus-visible`），焦点环沿 header 边界完整呈现。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 本次调整 MUST 同时覆盖插件在 GUI 中的全部两类对话卡片：上报卡片（`ReportCard`）与通知卡片（`NotifyCard`）。
- **FR-002**: 两类卡片的 hover 背景反馈 MUST 仅作用于 header 按钮（`.dsh-lark-report-head` 与 `.dsh-lark-notify-head`），移除卡片整容器上的 `:hover` 背景切换。
- **FR-003**: 指针悬停在两类卡片分隔线下方的正文区、附件区或底部任务/会话区时，卡片容器与 header 区域 MUST 保持默认背景。
- **FR-004**: 两类卡片的展开/收起点击热区 MUST 与 header hover 区域严格重合，即分隔线上方整块区域；其中 `ReportCard` 展开态下的任务简介（`desc`）继续留在 header 热区内。
- **FR-005**: 两类卡片 header 的 hover 背景 MUST 沿用设计令牌 `var(--dsw-alias-turn-trigger-bg-hover, var(--dsw-alias-interactive-bg-hover))`，配 `0.1s` 背景色过渡，仅在 `@media (hover: hover)` 下生效，并在 `@media (prefers-reduced-motion: reduce)` 下关闭过渡。
- **FR-006**: 卡片外框 MUST 裁切 header 的 hover 背景使其贴合卡片圆角（`--dsw-radius-lg`）：下方无区块时贴合四角圆角，下方有正文、附件或常显元信息区时贴合顶部两角圆角且与分隔线齐平。
- **FR-007**: 卡片内已有的独立交互元素（上报卡片的附件打开按钮、通知卡片的会话跳转链接）的 hover 与点击行为 MUST 保持不变。

### Key Entities

- **上报卡片（`ReportCard`）**: 展示 `send_report` 上报结果的 GUI 卡片，由分隔线上方的 header（标题行与展开态任务简介）及分隔线下方的 Markdown 正文与附件列表组成。
- **通知卡片（`NotifyCard`）**: 展示 `lark_notify` 通知结果的 GUI 卡片，由分隔线上方的 header（标题或卡片模式总结）、可折叠 Markdown 正文及常显底部任务/会话元信息区组成。
- **卡片头部热区（Header）**: 卡片分隔线上方承担展开/收起点击切换与专属 hover 背景反馈的唯一热区。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 悬停在 `ReportCard` 与 `NotifyCard` 的 header 区域时，100% 仅 header 区域呈现 hover 背景变化；悬停在正文、附件或底部元信息区时，0% 触发卡片整容器或 header 的 hover 背景变化。
- **SC-002**: 两类卡片在展开态与折叠态（含带/不带底部元信息区）下，header hover 背景均贴合卡片圆角且与分隔线齐平，无尖角溢出或内部渗色。
- **SC-003**: 自动化样式与交互测试（`tests/card-styles.test.ts`、`tests/report-card.test.ts`、`tests/notify-card.test.ts`）与 `pnpm check` 100% 通过。

## Assumptions

- 卡片折叠/展开的默认状态规则保持不变（上报卡片默认展开；通知卡片文本模式默认展开、卡片模式默认折叠）。
- `docs/how-it-works.md` 中关于上报卡片与通知卡片悬停效果的机制说明需随本次调整同步更新，保持文档与实际实现一致。
