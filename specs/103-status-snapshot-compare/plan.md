# Implementation Plan: StatusController 快照浅比较

**Branch**: `fix/103-status-snapshot-compare` | **Date**: 2026-12-18 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/103-status-snapshot-compare/spec.md`

**Status**: Waived

## Open Decisions

无。

## Clarifications

### Session 2026-12-18

- 所有实现细节（`sameStatus` 辅助函数比较 `BridgeStatus` 五个字段、在 `StatusController.refresh()` 内短路、`tests/client.test.ts` 新增控制器与 `useStatusSnapshot` 组件重渲染测试）已结合代码库探索及用户 `[D-001]` 确认确定，无未决实现问题；用户已指示「后续自行实现，合并 PR 并发版」，豁免人工计划审查。

## Review Record

- 2026-12-18 | Decision: Waived | Scope: current full document | Open items: none | Risks: 仅当服务端 `checkedAt` 变化而四项状态不变时仍会触发一次重渲染，符合 `[D-001]` 决策 | Reason: 用户回复「D-001 按推荐（A：比较全部五个字段）；后续自行实现，合并 PR 并发版」，授权豁免审查并自行推进实现、合并 PR 与发版

## Summary

在 `src/client/status-controller.ts` 中新增 `sameStatus(a: BridgeStatus, b: BridgeStatus): boolean` 辅助函数，逐字段严格相等比较 `cli`、`bot`、`user`、`ready`、`checkedAt`；在 `StatusController.refresh()` 收到 `result.ok` 后先比对 `sameStatus(this.snapshot.status, result.data)`，内容一致时直接返回而不分配新快照对象或调用 `this.publish(...)`，从而避免每 3 秒无变化轮询触发 `useStatusSnapshot` 订阅组件重渲染。在 `tests/client.test.ts` 中补充单元测试覆盖无变化轮询（含快照引用不变与订阅零通知）、任一字段变化轮询、`ok: false` 失败响应以及 `useStatusSnapshot` React 组件渲染次数验证，并同步 `CHANGELOG.md`，通过 `pnpm format && pnpm full-check` 验证。

## Technical Context

**Language/Version**: TypeScript 6.x / Node.js >= 24.9（ESM）

**Primary Dependencies**: `react`（`useSyncExternalStore`），无新增依赖

**Storage**: N/A（仅内存态快照）

**Testing**: Vitest（`pnpm test:code`、`pnpm test:dist`），jsdom + `react-dom/client`

**Target Platform**: 浏览器客户端（DSH Web / Desktop 嵌入前端，tsdown 打包为 `dist/client.js`）

**Project Type**: DSH 插件单仓项目

**Performance Goals**: 每 3 秒状态无变化轮询零新快照分配、零订阅通知、零 React 重渲染

**Constraints**: 保持 `StatusController` 对外导出接口、`check()` 与 `dispose()` 语义不变

**Scale/Scope**: 1 个客户端源码文件、1 个客户端测试文件、1 个变更日志文件

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本**: PASS — 不修改任何依赖、`package.json`（除后续发版流程外）或 `pnpm-workspace.yaml`。
- **II. 测试同步（不可协商）**: PASS — 在 `tests/client.test.ts` 同步新增验证真实快照引用保持、订阅通知计数与 `useStatusSnapshot` 重渲染次数的用例，并运行 `pnpm full-check` 覆盖 `test:code` 与 `test:dist` 产物回归。本次仅优化客户端轮询短路，不改变宿主装载或服务端链路。
- **III. 文档结构**: PASS — `StatusController` 内部轮询优化不改变对外功能或 `docs/how-it-works.md` 已述机制，按分支规则在 `CHANGELOG.md` 补充 `Unreleased` 条目，且新增函数 `sameStatus` 附一句用途注释。
- **IV. 质量门禁**: PASS — 变更完成后执行 `pnpm format && pnpm check` 及 `pnpm full-check`，零错误通过后提交。
- **V. 公开引用**: PASS — 全部源码、测试与规格文档仅使用仓库内相对路径或脱敏表述，不含本机绝对路径或私有 URL。
- **VI. 前端 UI 风格**: PASS — 本次仅修改状态控制器逻辑，不涉及界面视觉样式或组件结构调整。

设计阶段后复核：六条原则全部 PASS，无偏离。

## Project Structure

### Documentation (this feature)

```text
specs/103-status-snapshot-compare/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
└── client/
    └── status-controller.ts   # 新增 sameStatus 浅比较并在 refresh() 中短路无变化发布

tests/
└── client.test.ts             # 补充 StatusController.refresh() 浅比较与 useStatusSnapshot 渲染次数测试

CHANGELOG.md                   # Unreleased 条目补充
```

**Structure Decision**: 复用现有单仓客户端结构，在 `src/client/status-controller.ts` 原位实现浅比较并在 `tests/client.test.ts` 原位补充测试，不新增文件或抽象层。

## Complexity Tracking

无宪章偏离。
