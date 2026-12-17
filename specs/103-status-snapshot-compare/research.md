# Research: StatusController 快照浅比较

**Feature**: [spec.md](./spec.md) | **Date**: 2026-12-18

## Decision 1: 浅比较位置与触发时机

- **Decision**: 在 `StatusController.refresh()` 中对 `result.data` 与 `this.snapshot.status` 执行浅比较，相等时直接返回，跳过对象分配与 `this.publish(...)` 调用。
- **Rationale**:
  - `refresh()` 是每 3 秒定时轮询的唯一入口，无变化时跳过 `publish` 即可保持 `this.snapshot` 原有引用且避免触发全部订阅者回调。
  - 与 `src/client/task-status-controller.ts` 中 `TaskStatusController.refresh()` 的 `sameSnapshot` 短路模式一致，不改动 `check()` 的 `busy` 生命周期切换。
- **Alternatives Considered**:
  - 在 `publish(next)` 内比较 `StatusSnapshot`：仍会在 `refresh()` 中为无变化轮询分配 `{ ...this.snapshot, status: result.data }` 对象，不如在 `refresh()` 中直接短路简洁。

## Decision 2: `BridgeStatus` 浅比较字段集

- **Decision**: 新增文件内辅助函数 `sameStatus(a: BridgeStatus, b: BridgeStatus): boolean`，严格相等比较 `cli`、`bot`、`user`、`ready`、`checkedAt` 五个字段。
- **Rationale**:
  - 已在澄清 `[D-001]` 中确认。
  - `BridgeStatus` 五个字段均为基本类型，按字段严格相等判定即可做到 O(1) 零分配比较。
  - 服务端 `GET /lark-bridge/status` 直接投影 `deps.auth.current`，未发生新检测时 `checkedAt` 保持不变，比较全部五字段即可消除每 3 秒无效重渲染并保持时间戳同步。
- **Alternatives Considered**:
  - 仅比较 `cli`、`bot`、`user`、`ready` 四个字段：会导致 `getSnapshot().status.checkedAt` 滞后，已在 `[D-001]` 排除。

## Decision 3: 测试验证策略

- **Decision**: 在 `tests/client.test.ts` 的 `StatusController` 用例组补充两类测试：一是纯控制器引用稳定性与订阅计数测试（无变化轮询、任意字段变化轮询、失败响应）；二是基于 `react-dom/client` `createRoot` 与 `useStatusSnapshot` 的组件重渲染计数测试，确认无变化轮询期间组件不触发重渲染。
- **Rationale**: 遵守宪章原则 II，验证真实引用稳定性、订阅触发与 React `useSyncExternalStore` 重渲染行为。
- **Alternatives Considered**: 仅测 `listener` 调用次数而不测 `useStatusSnapshot` 组件渲染计数：无法直接端到端验证 React 组件渲染静止，已补充。
