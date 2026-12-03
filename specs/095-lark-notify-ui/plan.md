# Implementation Plan: lark_notify 通知卡片 UI 改造

**Branch**: `feat/095-lark-notify-ui` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/095-lark-notify-ui/spec.md`

**Status**: Approved

## Open Decisions

（无未决项。所有实现细节已在代码库探索中明确，且用户已授权全权自主完成计划、实现与合并 PR。）

## Clarifications

### Session 2026-12-03

- 用户在批准完整规格时明确授权：后续计划、实现与 PR 合并自行自主完成，无需再次停顿审批。

## Review Record

- 2026-12-03 | Decision: Approved | Scope: current full document | Open items: none | Risks: 任务状态轮询失败或台账未就绪时不误标已结束；`useSessions` 作为可选 prop 兼容测试与不同宿主版本。依据用户「批准；后续自行实现、自行合并pr」授权自主推进。

## Summary

改造 `lark_notify` 成功通知卡片 UI 及相关数据通道：

1. 后端在 `lark_notify` 成功结果与 `presentationMeta` 中补充持久化 `taskTitle`，并提供同源只读路由 `GET /lark-bridge/tasks` 查询活跃任务列表以实时识别任务是否已结束。
2. 客户端新增按需轮询的活跃任务状态订阅控制器，供 `NotifyCard` 实时读取任务活跃状态与最新标题；同时读取宿主全局 `useSessions` 获取实时会话标题，读取 `useWorkspaces` 获取会话活跃/归档状态。
3. `NotifyCard` 默认全部展开（文本模式与卡片模式），在顶部标题折叠行下方、正文分隔线上方常显「任务」行（`任务名称 任务id`，链接跳会话，已结束取消链接并显示「已结束」Tag）与「会话」行（`会话title 会话id`，链接跳会话，已归档取消链接并显示「已归档」Tag）；底部 footer 仅保留附件列表且折叠时不收起。
4. 同步更新中英文字典、测试与归属文档（`README.md`、`docs/how-it-works.md`）。

## Technical Context

**Language/Version**: TypeScript 6.0 / Node.js >= 24.9.0 / React 18.3
**Primary Dependencies**: `@deepseek-ai/cordis`、`@deepseek-ai/dsh-client-ui-primitives`、`@deepseek-ai/dsh-client-ui-slots`、`@deepseek-ai/dsh-client-ui-chat`、`@deepseek-ai/dsh-client-ui-conversation`、`@deepseek-ai/dsh-client-ui-workspace`、`zod`
**Storage**: 读取既有调度工作区 `message-task-status.json`（只读），结果展示元数据持久化到宿主 `tool/result.meta`
**Testing**: Vitest（`pnpm test:code`、`pnpm test:dist`）、jsdom、Biome lint/format、`tsc --noEmit`
**Target Platform**: DSH Node 宿主 + Web 浏览器客户端
**Project Type**: DSH 插件（服务端主入口 + 浏览器客户端入口）
**Performance Goals**: 活跃任务查询接口响应 < 50ms，无卡片挂载时不轮询
**Constraints**: 不新增 `@deepseek-ai/*` 外部依赖；不破坏 `/lark-bridge/status` 既有字段契约；不泄露敏感字段；严格遵守项目国际化与公共引用规则
**Scale/Scope**: 涉及 `src/` 与 `src/client/` 约 10 个文件、对应 `tests/` 6 个测试文件及 2 份文档

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 检查结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | PASS | 不新增或变更任何 `@deepseek-ai/*` 依赖版本 |
| II. 测试同步（不可协商） | PASS | 同步更新 `tests/notify-tasks.test.ts`、`tests/tools.test.ts`、`tests/routes.test.ts`、`tests/notify-node.test.ts`、`tests/notify-card.test.ts`、`tests/client.test.ts` 及 `pnpm full-check`（含 package-pack 回归） |
| III. 文档结构 | PASS | 用户可见变化更新 `README.md`；机制与路由变化更新 `docs/how-it-works.md`；文件顶与函数/常量补充简洁注释；合并前按分支规则处理 CHANGELOG |
| IV. 质量门禁 | PASS | 每次变更及提交前运行 `pnpm format && pnpm check`，最终运行 `pnpm full-check` |
| V. 公开引用 | PASS | 全部跟踪文件仅使用仓库内相对路径或公开 URL，无本机绝对路径 |

Phase 1 设计完成后复核：全部 5 条均 PASS，无偏离。

## Project Structure

### Documentation (this feature)

```text
specs/095-lark-notify-ui/
├── spec.md              # 已批准的功能规格
├── plan.md              # 本实现计划
├── research.md          # Phase 0 调研结论
├── data-model.md        # Phase 1 数据模型
├── quickstart.md        # Phase 1 验证指南
├── contracts/
│   └── tasks-route.md   # GET /lark-bridge/tasks 路由契约
├── checklists/
│   └── requirements.md  # 规格质量检查清单
└── tasks.md             # 下一步 /speckit-tasks 生成
```

### Source Code (repository root)

```text
src/
├── notify-tasks.ts               # 新增 readActiveTasks() 返回 ActiveTasksSnapshot
├── tools.ts                      # NotifyResult 与 presentationMeta 补充 taskTitle
├── routes.ts                     # 新增 GET /lark-bridge/tasks 只读路由
├── index.ts                      # 向 registerRoutes 传入 readActiveTasks
└── client/
    ├── api.ts                    # 新增 ActiveTasksSnapshot 与 fetchActiveTasks()
    ├── task-status-controller.ts # 新增按需轮询的活跃任务状态订阅控制器
    ├── locales.ts                # 新增 notify.ended（已结束 / Ended）
    ├── notify-node.ts            # NotifyCardData 解析 meta.taskTitle
    ├── notify-card.tsx           # 头部标题下任务/会话行、默认展开、附件留 footer
    ├── notify-card.css           # 头部元信息区样式与分隔线样式
    └── index.ts                  # 初始化并向 NotifyCard 注入 taskStatus 控制器

tests/
├── notify-tasks.test.ts          # 覆盖 readActiveTasks
├── tools.test.ts                 # 覆盖 taskTitle 返回与 presentationMeta
├── routes.test.ts                # 覆盖 GET /lark-bridge/tasks 与安全校验
├── notify-node.test.ts           # 覆盖 meta.taskTitle 解析与历史兼容
├── notify-card.test.ts           # 覆盖新布局、默认展开、链接/已结束/已归档/附件 footer
└── client.test.ts                # 覆盖客户端接线、控制器与字典校验

docs/
└── how-it-works.md               # 更新路由表与通知卡片机制说明
README.md                         # 更新通知卡片用户可见行为说明
```

**Structure Decision**: 复用现有单仓库插件结构，在 `src/client/` 仅新增一个职责单一的 `task-status-controller.ts`（与 `status-controller.ts` 同构且按订阅按需轮询），保持模块边界清晰。

## Complexity Tracking

无宪章偏离。
