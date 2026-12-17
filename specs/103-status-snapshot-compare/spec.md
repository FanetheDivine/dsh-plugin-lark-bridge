# Feature Specification: StatusController 快照浅比较

**Feature Branch**: `fix/103-status-snapshot-compare`

**Created**: 2026-12-18

**Status**: Waived

**Change Category**: 缺陷修复

**Input**: User description: "对 dsh-plugin-lark-bridge 的 `StatusController.refresh()` 增加快照浅比较，避免每 3 秒无变化时触发重渲染。"

## Open Decisions

无。

## Clarifications

### Session 2026-12-18

- (探索发现) `src/client/status-controller.ts` 中 `StatusController.refresh()` 每 3 秒调用 `fetchStatus()` 获取新 JSON 对象，直接调用 `this.publish({ ...this.snapshot, status: result.data })`，每次生成新 `StatusSnapshot` 引用并通知全部订阅者。
- (探索发现) `src/routes.ts` 的 `GET /lark-bridge/status` 投影 `deps.auth.current` 的 `cli`、`bot`、`user`、`ready`、`checkedAt` 五个标量字段，未执行新检测时 `checkedAt` 保持不变。
- (探索发现) `src/client/auth-panel.tsx` 与 `src/client/auth-overlay.tsx` 通过 `useStatusSnapshot`（基于 `useSyncExternalStore`）订阅 `StatusController`，界面展示仅读取 `cli`、`bot`、`user`、`ready`。
- (探索发现) `src/client/task-status-controller.ts` 已通过内容比较跳过无变化轮询发布与订阅者通知。
- [D-001] Q: `StatusController.refresh()` 的浅比较范围是否包含 `BridgeStatus.checkedAt` 字段？ -> A: 比较 `BridgeStatus` 全部五个字段（`cli`、`bot`、`user`、`ready`、`checkedAt`）。

## Review Record

- 2026-12-18 | Decision: Waived | Scope: current full document | Open items: none | Risks: 仅当服务端 `checkedAt` 变更而四项状态字段不变时仍触发一次状态更新；用户已确认接受此规则 | Reason: 用户回复「D-001 按推荐（A：比较全部五个字段）；后续自行实现，合并 PR 并发版」，授权豁免审查并直接完成规划、实现、合并 PR 与发版

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 轮询状态无变化时跳过重渲染 (Priority: P1)

浏览器端连接状态轮询每 3 秒执行一次 `StatusController.refresh()`。当接口返回的 `BridgeStatus` 五个字段与当前快照完全一致时，控制器保留现有快照对象引用并跳过订阅者通知，使用 `useStatusSnapshot` 的界面组件保持静止。

**Why this priority**: 消除每 3 秒一次的无效状态发布与 React 重渲染，直接解决本缺陷。

**Independent Test**: 使用假定时器与模拟 `fetchStatus` 驱动 `StatusController` 多次定时轮询返回等价 `BridgeStatus` 对象，验证 `getSnapshot()` 返回同一引用且订阅监听调用次数为 0。

**Acceptance Scenarios**:

1. **Given** `StatusController` 已完成初始检测且存在活跃订阅者，**When** 定时轮询 `refresh()` 拉取到与当前 `status` 的 `cli`、`bot`、`user`、`ready`、`checkedAt` 完全一致的新 `BridgeStatus` 对象，**Then** `getSnapshot()` 保持原有 `StatusSnapshot` 引用，订阅监听调用次数为 0。
2. **Given** `StatusController` 存在 `useStatusSnapshot` 订阅组件，**When** 连续多次定时轮询返回一致状态，**Then** 订阅组件保持原渲染结果静止。

---

### User Story 2 - 轮询状态变化时正常更新与通知 (Priority: P1)

当后台连接状态或检测时间戳发生变化时，`StatusController.refresh()` 识别到字段差异，更新当前快照并通知全部订阅者刷新界面。

**Why this priority**: 状态变更感知是 `StatusController` 的核心职责，浅比较必须放行真实变化。

**Independent Test**: 模拟 `fetchStatus` 返回与当前快照任一字段不同的 `BridgeStatus`，验证 `getSnapshot()` 更新为新快照且订阅监听收到通知。

**Acceptance Scenarios**:

1. **Given** `StatusController` 当前处于某种连接状态，**When** `refresh()` 拉取到的 `BridgeStatus` 在 `cli`、`bot`、`user`、`ready` 或 `checkedAt` 任一字段上与当前状态存在差异，**Then** `getSnapshot()` 返回包含新 `status` 的新快照，订阅回调被调用 1 次。
2. **Given** `StatusController` 通过 `check()` 执行完整检测，**When** 检测开始与结束，**Then** `busy` 状态切换与结果发布按既有契约执行。

---

### User Story 3 - 同步测试覆盖 (Priority: P2)

维护者运行测试与质量门禁时，`tests/client.test.ts` 明确验证 `StatusController.refresh()` 在状态一致时跳过通知、在状态变化时触发通知的行为。

**Why this priority**: 满足项目宪章对测试同步与质量门禁的强制要求，防止后续回退。

**Independent Test**: 运行 `pnpm format && pnpm check`，确认新增与既有测试全部通过。

**Acceptance Scenarios**:

1. **Given** 测试用例覆盖无变化轮询与有变化轮询，**When** 运行 `pnpm check`，**Then** 类型检查、lint 与全部源码测试通过。

---

### Edge Cases

- `fetchStatus()` 返回失败结果（`ok: false`）时，保持当前快照引用不变且跳过通知。
- `refresh()` 请求进行中发生 `check()` 或 `dispose()` 使代际递增或控制器销毁时，丢弃过期结果。
- 两次轮询返回的 `BridgeStatus` 为不同对象引用但五个字段值均相同时，视为无变化。
- 多次连续轮询依次经历「无变化 → 有变化 → 无变化」时，仅在变化轮次更新快照引用并通知订阅者。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `StatusController.refresh()` 在收到成功的 `fetchStatus()` 结果后，MUST 将新 `BridgeStatus` 与当前快照的 `status` 按 `cli`、`bot`、`user`、`ready`、`checkedAt` 五个字段执行浅比较。
- **FR-002**: 当新 `BridgeStatus` 与当前 `status` 的五个字段均严格相等时，`StatusController.refresh()` MUST 保留当前 `StatusSnapshot` 对象引用，并跳过订阅者通知。
- **FR-003**: 当新 `BridgeStatus` 与当前 `status` 在五个字段中任一字段存在差异时，`StatusController.refresh()` MUST 更新快照并通知全部订阅者。
- **FR-004**: `StatusController.check()`、`dispose()` 以及失败响应与过期代际处理 MUST 保持既有行为。
- **FR-005**: `tests/client.test.ts` MUST 新增断言覆盖轮询无变化时快照引用保持与订阅者零通知、状态变化时正常更新通知的真实行为。

### Key Entities

- **StatusSnapshot**: `StatusController` 暴露给订阅者的只读状态快照，包含 `status` 与 `busy`。
- **BridgeStatus**: 浏览器侧连接状态对象，包含 `cli`、`bot`、`user`、`ready` 与 `checkedAt`。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 连续 N 次（N ≥ 2）五个字段完全一致的 `refresh()` 轮询后，`StatusController.getSnapshot()` 引用保持不变，订阅监听调用次数为 0。
- **SC-002**: 五个字段中任一字段发生变化的 `refresh()` 轮询后，`StatusController.getSnapshot()` 更新为新快照，订阅监听恰好被调用 1 次。
- **SC-003**: `pnpm format && pnpm check`（含 `tests/client.test.ts` 新增与既有测试）全部零错误通过。

## Assumptions

- `BridgeStatus` 的五个字段均为基本类型（字符串、布尔值、数字），浅比较按字段严格相等判定。
- 本次缺陷修复仅涉及前端控制器与单元测试。
