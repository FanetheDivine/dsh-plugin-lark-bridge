# Feature Specification: 调度会话压缩比例调整

**Feature Branch**: `chore/098-dispatch-compaction-ratio`

**Created**: 2026-12-07

**Status**: Draft

**Input**: User description: "调度会话的配置中 compaction-basic插件 压缩阈值改为0.2 retain改为0.05"

## Open Decisions

无待确认决策。

## Clarifications

### Session 2026-12-07

- [D-001] Q: 用户所称 `retain` 对应哪个配置字段？ -> A: 上游 `@deepseek-ai/dsh-compaction-basic` 的类型定义与 README 均使用 `retainRatio` 表示保留最近对话的比例，按该字段实现。

## Review Record

- 2026-12-07 | Decision: Approved | Scope: current full document | Open items: none | Risks: none

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 调度会话更早压缩并保留更短近期上下文 (Priority: P1)

调度会话的上下文压力达到模型窗口的 20% 时触发压缩，压缩后原样保留最近 5% 的对话内容。

**Why this priority**: 这是用户要求的全部行为变化，直接决定调度会话的压缩时机与保留量。

**Independent Test**: 读取 `SA-调度会话` 预设的 `compaction-basic` 配置，确认两个比例字段分别为 `0.2` 与 `0.05`，并运行预设结构测试。

**Acceptance Scenarios**:

1. **Given** `SA-调度会话` 预设装载，**When** 读取 `compaction-basic` 配置，**Then** `thresholdRatio` 为 `0.2`，`retainRatio` 为 `0.05`。
2. **Given** 调度会话上下文压力达到模型窗口的 20%，**When** 自动压缩判定运行，**Then** 压缩被触发，并原样保留最近 5% 的对话内容。
3. **Given** 标准预设装载，**When** 读取其 `compaction-basic` 配置，**Then** 标准预设继续使用宿主默认比例。

### Edge Cases

- `retainRatio` 必须小于 `thresholdRatio`。当前 `0.05` 小于 `0.2`，配置校验通过。
- 其他压缩子行继续与标准预设一致，只有 `compaction-basic` 的两个比例不同。
- 文档中的百分比与配置字段保持一致，避免用户按旧值理解压缩行为。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `SA-调度会话` 预设的 `compaction-basic` 配置 MUST 将 `thresholdRatio` 设为 `0.2`。
- **FR-002**: 同一配置 MUST 将 `retainRatio` 设为 `0.05`。
- **FR-003**: 压缩组的其他子行 MUST 与标准预设保持一致。
- **FR-004**: 标准预设 MUST 继续使用宿主默认压缩比例。
- **FR-005**: `docs/how-it-works.md` MUST 说明调度会话在模型窗口 20% 时触发压缩，并原样保留最近 5% 的对话内容。
- **FR-006**: 预设结构测试 MUST 精确断言 `{ thresholdRatio: 0.2, retainRatio: 0.05 }`。

### Key Entities

- **调度预设配置**: `SA-调度会话` 的 `compaction-basic` 子行，持有触发阈值与保留比例。
- **标准预设配置**: 对照基线，用于确认只有调度预设的比例发生变化。
- **压缩行为说明**: `docs/how-it-works.md` 中面向开发者的压缩机制描述。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 预设结构测试读取到的 `compaction-basic` 配置等于 `{ thresholdRatio: 0.2, retainRatio: 0.05 }`。
- **SC-002**: `pnpm test:code` 全部通过。
- **SC-003**: `docs/how-it-works.md` 同时出现 `thresholdRatio: 0.2` 与 `retainRatio: 0.05`，并写明触发比例 20% 与保留比例 5%。

## Assumptions

- 用户所称 `retain` 指上游 `@deepseek-ai/dsh-compaction-basic` 的 `retainRatio`。
- 两个比例沿用上游语义：`thresholdRatio` 按模型窗口计算触发压力，`retainRatio` 按可用消息预算计算原样保留的近期上下文。
- 调整范围限于 `SA-调度会话` 预设，不修改标准预设或宿主默认值。
- 本次不提升版本号，不新增发布说明。