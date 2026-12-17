# Data Model: StatusController 快照浅比较

**Feature**: [spec.md](./spec.md) | **Date**: 2026-12-18

## Entities

### `BridgeStatus`（来自 `src/client/api.ts`）

| 字段 | 类型 | 说明 | 参与浅比较 |
| --- | --- | --- | --- |
| `cli` | `ConnectionState` | CLI 可执行状态 | 是 |
| `bot` | `ConnectionState` | Bot 身份就绪状态 | 是 |
| `user` | `ConnectionState` | 用户身份授权状态 | 是 |
| `ready` | `boolean` | 整体就绪标志 | 是 |
| `checkedAt` | `number` | 最近一次检测时间戳 | 是 |

### `StatusSnapshot`（来自 `src/client/status-controller.ts`）

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `status` | `BridgeStatus` | 当前连接状态 |
| `busy` | `boolean` | 完整检测进行中标志 |

## Comparison & Transition Rules

1. **等价判定 (`sameStatus(a, b)`)**: 当且仅当 `a.cli === b.cli && a.bot === b.bot && a.user === b.user && a.ready === b.ready && a.checkedAt === b.checkedAt` 时返回 `true`。
2. **轮询发布条件 (`refresh()`)**:
   - 前置校验：`!this.disposed && generation === this.generation && result.ok`。
   - 短路分支：若 `sameStatus(this.snapshot.status, result.data)` 为 `true`，保持 `this.snapshot` 原引用并直接返回，订阅列表不触发。
   - 更新分支：若 `sameStatus(this.snapshot.status, result.data)` 为 `false`，调用 `this.publish({ ...this.snapshot, status: result.data })` 更新快照引用并通知全部订阅者。
