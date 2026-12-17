---
description: "Task list for adding shallow snapshot comparison to StatusController.refresh()"
---

# Tasks: StatusController 快照浅比较

**Input**: Design documents from `specs/103-status-snapshot-compare/`

**Prerequisites**: `plan.md` (Waived), `spec.md` (Waived), `research.md`, `data-model.md`, `quickstart.md`

**Organization**: 按用户故事与交付阶段分组；`AGENTS.md` 规定每个实施阶段对应一个 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行任务（不同文件、无未完成依赖）
- **[Story]**: 所属用户故事（`US1`、`US2`、`US3`）

---

## Phase 1: User Story 1, 2 & 3 - 实现 `StatusController.refresh()` 浅比较与测试覆盖 (Priority: P1) 🎯 MVP

**Goal**: 在 `StatusController.refresh()` 中对 `BridgeStatus` 五个字段（`cli`、`bot`、`user`、`ready`、`checkedAt`）执行浅比较，无变化时保留快照引用并跳过通知，任一字段变化时更新并通知订阅者，并在 `tests/client.test.ts` 验证控制器与 `useStatusSnapshot` 重渲染行为。

**Independent Test**: 运行 `pnpm exec vitest run --project code tests/client.test.ts`，验证 `StatusController` 全部用例通过。

### Implementation & Tests

- [X] T001 [US1] [US2] 在 `src/client/status-controller.ts` 新增 `sameStatus(a: BridgeStatus, b: BridgeStatus): boolean` 辅助函数（比较 `cli`、`bot`、`user`、`ready`、`checkedAt` 五个字段并附一句话注释），并在 `StatusController.refresh()` 收到 `result.ok` 后对 `this.snapshot.status` 与 `result.data` 执行浅比较短路
- [X] T002 [US1] [US2] [US3] 在 `tests/client.test.ts` 的 `StatusController` 测试组新增用例：覆盖连续多次无变化轮询保持 `getSnapshot()` 对象引用且订阅监听零调用、任一比较字段变化（含 `checkedAt`）时更新快照并触发通知、`ok: false` 忽略，以及基于 `react-dom/client` `createRoot` 与 `useStatusSnapshot` 的组件重渲染次数断言
- [X] T003 [US3] 运行 `pnpm exec vitest run --project code tests/client.test.ts` 验证控制器与组件测试全部通过

**Checkpoint**: 浅比较实现与单元测试完整闭环，形成 Phase 1 commit。

---

## Phase 2: Polish - 变更记录与全量质量门禁

**Goal**: 同步 `CHANGELOG.md`，并完成全量格式化、类型检查、lint、源码测试、构建与产物测试。

**Independent Test**: 运行 `pnpm format && pnpm full-check` 退出码为 0。

### Verification & Changelog

- [ ] T004 更新 `CHANGELOG.md`：在 `## Unreleased` 下补充本次 `StatusController.refresh()` 快照浅比较修复条目
- [ ] T005 运行 `pnpm format && pnpm full-check`（涵盖 `typecheck`、`lint`、`test:code`、`build` 与 `test:dist`），验证全部检查零错误通过

**Checkpoint**: 变更记录与全量质量门禁通过，形成 Phase 2 commit。

---

## Dependencies & Execution Order

- Phase 1（T001 → T002 → T003）顺序完成源码修改、测试编写与局部测试，完成后形成第 1 个实施 commit。
- Phase 2（T004 → T005）依赖 Phase 1 完成，完成后形成第 2 个实施 commit。

## Notes

- 不修改 `src/routes.ts`、`src/auth.ts` 或 `StatusController` 公开类型定义。
- 严格遵循 `BridgeStatus` 五字段浅比较规范（`cli`、`bot`、`user`、`ready`、`checkedAt`）。
