# Implementation Plan: 调度会话 Fork 会话工具

**Branch**: `feat/114-dispatch-session-ask` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

## Summary

在 `sa-dispatch` 预设子行新增 `session_fork` 工具：仅接收必填 `session_id` 参数，校验非空后调用宿主 `sessionController.forkSession(sessionId, () => ({ cut: { kind: 'latest-started' } }))`，直接从源会话最末端创建独立分支会话并返回 `{ sessionId }`，不自动创建任务或调用 `session_manage`；同步更新 `SA_DISPATCH_PROMPT`、`docs/how-it-works.md`、`CHANGELOG.md`、纯 Node 单元测试与隔离实机测试用例。

## Technical Context

**Language/Version**: TypeScript（ES2024，Node.js >= 24.9.0）

**Primary Dependencies**: `@deepseek-ai/dsh-tools`、`@deepseek-ai/dsh-api-session-controller`（通过宿主 `scoped.get('sessionController')` 运行时注入，无新增依赖）

**Storage**: 无新增持久化存储；由宿主 `sessionController.forkSession` 写入宿主会话持久化目录

**Testing**: `vitest`（`pnpm test:code` 纯 Node 单元测试 + `pnpm test:dist` 产物测试）与隔离实机测试（`.dsh/skills/real-device-test/`）

**Target Platform**: DSH（DeepSeek Harness）宿主环境（Windows / macOS / Linux）

**Project Type**: DSH 插件（`dsh-plugin-lark-bridge`，`sa-dispatch` 预设子行）

**Performance Goals**: 单次异步宿主调用完成分叉，不阻塞源会话正在执行的轮次

**Constraints**: 不修改或中断源会话；不自动写入任务台账；不新增 `@deepseek-ai/dsh-*` 运行依赖

**Scale/Scope**: 新增 1 个工具模块（`src/sa-dispatch/session-fork.ts`），更新 `src/sa-dispatch/index.ts`、`src/sa-dispatch/prompt.ts`、对应测试、`docs/how-it-works.md`、`CHANGELOG.md` 与 `.dsh/skills/real-device-test/scripts/run-test.mjs`

## Constitution Check

*GATE: Passed before Phase 0 and re-checked after Phase 1 design.*

| 原则 | 核对结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 不新增 `@deepseek-ai/*` 依赖，复用已锁定的 `0.4.0-alpha.1` 包与 `pnpm-workspace.yaml` 配置 |
| II.1 测试范围 | 通过 | 仅测试 `session_fork` 函数边界、子行注册、`package-pack` 与 `dependency-versions`；不测试静态文案、提示词原文或脚本字面值 |
| II.2 单元测试 | 通过 | 在 `tests/session-fork.test.ts` 与 `tests/sa-dispatch.test.ts` 用纯 Node 校验正常输出、空白输入、中止信号与宿主异常分支 |
| II.3 确定性 | 通过 | 通过显式依赖注入驱动 `sessionController.forkSession`，无真实延时、无本机探测、用例间无共享可变状态 |
| II.4 实机验证 | 通过 | 扩展 `.dsh/skills/real-device-test/scripts/run-test.mjs` 在四重隔离真实 DSH 宿主中验证 `session_fork` 工具暴露、已完成与运行中会话分叉、工作区挂载与不入任务台账 |
| II.5 发布回归 | 通过 | `pnpm run full-check` 执行 `tests/package-pack.test.ts` 与 `tests/dist-freshness.test.ts` 验证全量构建产物 |
| III. 文档结构 | 通过 | 同步更新 [docs/how-it-works.md](../../docs/how-it-works.md) 的 `sa-dispatch` 章节与 [CHANGELOG.md](../../CHANGELOG.md) 的 `## Unreleased` |
| IV. 质量门禁 | 通过 | 交付前通过 `pnpm format && pnpm run full-check` |
| V. 公开引用 | 通过 | 所有跟踪文件仅使用仓库相对路径与公开规范引用 |
| VI. 前端 UI 风格 | 不适用 | 本次变更不涉及前端 UI 组件 |
| VII. 脚本输出克制 | 通过 | `run-test.mjs` 沿用每条用例单行 `PASS`/`FAIL` 摘要输出 |

### 函数边界清单

| 模块 / 函数 | 正常输出与边界场景 |
| --- | --- |
| `buildSessionForkTool` (`src/sa-dispatch/session-fork.ts`) | 有效 `session_id`（含首尾空白修剪）调用 `forkSession(id, plan)`，传回 `{ kind: 'latest-started' }` 切点并返回 `{ sessionId }` |
| `buildSessionForkTool` 参数校验 | 缺失、`undefined`、非字符串或纯空白 `session_id` 抛出 `ToolArgsError`，不调用 `forkSession` |
| `buildSessionForkTool` 执行边界 | `exec.signal` 已中止时立即拒绝；`forkSession` 抛出 `session/not-found`、`session/fork-unavailable` 或一般错误时封装返回清晰错误消息 |
| `buildSessionForkTool` 服务兼容性 | `sessionController.forkSession` 可用时注册 `session_fork`；未挂载 `sessionController` 时不注册且不阻塞其他调度工具 |
| `apply` (`src/sa-dispatch/index.ts`) | `sessionController` 注入后同时注册 `session_create` 与 `session_fork`，两者任一注册失败记录 warn 日志而不影响其余工具 |

### 隔离实机测试场景

| 用例 | 操作 | 预期结果 |
| --- | --- | --- |
| `B3` 预设工具检查 | 创建 `sa-dispatch` 会话并触发首轮模型请求 | 工具列表同时包含 `session_create` 与 `session_fork`，不含 `ask_user` |
| `B5` 实机 `session_fork` 链路 | 1. 在隔离工作区创建源会话完成一轮对话并执行 `session_fork`；2. 创建并保持一个运行中源会话（挂起工具调用或进行中轮次），在其结束前调用 `session_fork`；3. 校验空白会话报错 | 1. 两个已启动源会话均返回新 `sessionId`，新会话可 `resolveAgent` 且归属隔离工作区；2. 运行中源会话不被中断并正常完成；3. 两个新会话 `managedTask` 均为 `undefined`；4. 空白会话调用抛出 `session/fork-unavailable` |

## Project Structure

### Documentation (this feature)

```text
specs/114-dispatch-session-ask/
├── issues.md
├── research.md
├── spec.md
├── plan.md
├── quickstart.md
├── contracts/
│   └── session-fork-tool.md
└── tasks.md
```

### Source Code (repository root)

```text
src/sa-dispatch/
├── index.ts              # 注入 sessionController 时注册 session_fork
├── session-fork.ts       # 新增：buildSessionForkTool 与 SessionForkController 接口
├── session-create.ts     # 已有：参考同类注入与工具构建结构
└── prompt.ts             # 更新：补充 session_fork 用法、不入任务与通知规则

tests/
├── sa-dispatch.test.ts   # 更新：验证 sessionController 注入时注册 session_fork
└── session-fork.test.ts  # 新增：session_fork 纯 Node 函数边界单测

docs/
└── how-it-works.md       # 更新：SA-调度会话工具表与 session_fork 说明

CHANGELOG.md              # 更新：## Unreleased 条目

.dsh/skills/real-device-test/scripts/
└── run-test.mjs          # 更新：B3 校验 session_fork，新增 B5 实机 Fork 验证
```

**Structure Decision**: 沿用 `src/sa-dispatch/session-create.ts` 的单文件工具模块结构，在 `src/sa-dispatch/session-fork.ts` 独立定义 `buildSessionForkTool`，由 `src/sa-dispatch/index.ts` 在 `sessionController` 作用域内注册。

## Complexity Tracking

> 无宪章偏离，本表留空。
