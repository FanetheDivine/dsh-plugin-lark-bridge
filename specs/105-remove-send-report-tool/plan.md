# Implementation Plan: 移除 send_report 工具注入并更新提问拦截指引

**Branch**: `feat/105-remove-send-report-tool` | **Date**: 2026-12-19 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/105-remove-send-report-tool/spec.md`

**Status**: Approved

## Open Decisions

无。全部设计与契约选择已在规格澄清与研究阶段明确，提示词与工具描述最终文本见 [contracts/prompts.md](./contracts/prompts.md) 供随本计划一并评审。

## Clarifications

沿用规格澄清记录（D-001 取消 `kind` 分类统一算作 `progress`；D-002 彻底删除前端上报卡片及相关代码；D-003 拦截指令使用英文表达全部要点）。

## Review Record

- 2026-12-19 | Decision: Approved | Scope: current full document | Open items: none | Risks: 问题送达依赖模型遵循英文指引输出最后一段文本并结束轮次；waiting_user 状态由调度会话阅读正文判断（用户同时授权自行推进并合并 PR）

## Summary

停止向任何会话注册和注入 `send_report` 工具，删除 `report-tool.ts` 及浏览器前端的 `send_report` 上报卡片（`report-card.tsx`、`report-card.css`、`report-node.ts` 与 `report.*` 文案键）。更新被管理会话拦截 `ask_user_question` 时返回的英文指引 `TASK_RULES_TEXT` 与取消等待错误 `ASK_BLOCKED_ERROR`，明确告知本轮最后一段输出文本将反馈给用户、需提供充足背景与详细问题并结束当前 turn。上报模型取消 `question` 分类，轮次自动上报统一按 `progress` 存档与投递，同时更新 `SA-调度会话` 提示词与工具描述，由调度会话阅读报告正文判断 `waiting_user` 或 `in_progress`，并同步更新技术文档与测试。

## Technical Context

**Language/Version**: TypeScript（Node.js >= 24.9.0，ESM）

**Primary Dependencies**: `@deepseek-ai/cordis`、`@deepseek-ai/dsh-tools`、`@deepseek-ai/dsh-llm`、`@deepseek-ai/dsh-session`、`@deepseek-ai/dsh-client-ui-*`（与 `package.json` 既有对齐版本一致，本次不新增或变更任何依赖）

**Storage**: 调度工作区本地文件（`message-task-status.json`、`reports/<taskId>/<reportId>.md`、`archive/<taskId>/`）与 git 提交

**Testing**: Vitest（`pnpm check` 运行 `tsc --noEmit`、`biome check .`、`vitest run --project code`；`pnpm build` 构建并运行 `vitest run --project dist`）

**Target Platform**: DSH 宿主后端（Node.js）与 DSH Web 前端（React 19 浏览器包）

**Project Type**: DSH 插件单仓（后端入口 + `lark-super-agent` 全局行 + `sa-dispatch` 预设子行 + 浏览器前端入口）

**Performance Goals**: 保持现有同步/异步拦截低延迟，移除无用的按会话工具可见性同步监听后减少 `agent/created` 与 `agent/pre-step` 开销

**Constraints**: 遵循 `AGENTS.md` 写作规范与项目宪章 I–VI；保留历史报告存档读取兼容性

**Scale/Scope**: 涉及 3 个模块目录（`src/lark-super-agent/`、`src/sa-dispatch/`、`src/client/`）、3 份开发者文档与对应测试文件

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 检查项 | 结果 | 说明 |
| --- | --- | --- | --- |
| I. 宿主依赖版本 | 依赖版本对齐与 `minimumReleaseAgeExclude` | 通过 | 本次不增删或升级任何 `@deepseek-ai/*` 依赖 |
| II. 测试同步 | 同步增删更新 `tests/` 并验证真实行为与发布产物 | 通过 | 删除废弃卡片测试，更新 10 个行为与产物契约测试文件，执行 `pnpm full-check` |
| III. 文档结构 | 单一归属、禁止复述、同步更新归属文档与代码注释 | 通过 | 更新 `docs/how-it-works.md`、`docs/known-risks.md`、`docs/development.md`；`README.md` 未提及 `send_report` 或上报卡片，无需改动；更新改动文件顶部与符号注释 |
| IV. 质量门禁 | 变更后运行 `pnpm format && pnpm check` | 通过 | 在实施与最终验收阶段执行 `pnpm format && pnpm check && pnpm build` |
| V. 公开引用 | 跟踪文件不含本机绝对路径或仓库外路径 | 通过 | 全部规格、代码、测试与文档仅使用仓库内相对路径或公网 URL |
| VI. 前端 UI 风格 | 前端变更符合 DSH 原生风格 | 通过 | 仅移除废弃的 `ReportCard`，保留的 `NotifyCard` 与配置页继续沿用宿主组件与令牌 |

Phase 1 设计后复核：全部 6 项均通过，无偏离。

## Project Structure

### Documentation (this feature)

```text
specs/105-remove-send-report-tool/
├── spec.md              # 已批准的需求规格
├── checklists/
│   └── requirements.md  # 需求质量检查单
├── plan.md              # 本文件
├── research.md          # 技术研究结论
├── data-model.md        # 类型、状态与前端清理模型
├── contracts/
│   └── prompts.md       # 拦截指引、调度提示词与工具描述最终文本
├── quickstart.md        # 验证命令与核心测试矩阵
└── tasks.md             # 下一阶段由 /speckit-tasks 生成
```

### Source Code (repository root)

```text
src/
├── lark-super-agent/
│   ├── index.ts                 # 移除 tools 的 inject 声明与注释
│   ├── api.ts                   # REPORT_KINDS 收缩为 ['progress']；SendReportInput.kind 可选
│   ├── reports.ts               # 默认 kind='progress'；更新校验错误信息（去除 send_report 前缀）
│   ├── service.ts               # 默认 origin='turn_end'；保留 sendReport 供自动上报内部调用
│   └── managed/
│       ├── index.ts             # 移除 reportTool、reportRegistry、工具可见性同步与无用 inject
│       ├── report-tool.ts       # 删除
│       ├── task-rules.ts        # 更新 TASK_RULES_TEXT 为英文新指引（见 contracts/prompts.md）
│       ├── ask-guard.ts         # 更新 ASK_BLOCKED_ERROR 与注释（见 contracts/prompts.md）
│       └── turn-report.ts       # 移除 REPORT_TOOL 与 reported 跟踪
├── sa-dispatch/
│   ├── prompt.ts                # 更新 Handle reports：去除 send_report 与 kind 机械映射，按正文判断状态
│   └── tools.ts                 # 更新 task_update.status 与 session_manage 描述
└── client/
    ├── index.ts                 # 移除 ReportCard 与 registerReportDefinition 注册
    ├── locales.ts               # 移除 zh/en 中全部 12 个 report.* 键
    ├── report-card.tsx          # 删除
    ├── report-card.css          # 删除
    └── report-node.ts           # 删除

tests/
├── lark-super-agent-index.test.ts    # 验证不再注册 send_report、移除 tools 依赖，保留提问拦截与接管补发验证
├── managed-ask-guard.test.ts         # 验证新 TASK_RULES_TEXT 与 ASK_BLOCKED_ERROR
├── managed-task-rules.test.ts        # 验证英文新指引核心要点与无 send_report
├── managed-turn-report.test.ts       # 移除 send_report 抑制用例，验证统一 progress 上报与接管补发
├── lark-super-agent-reports.test.ts  # 更新 REPORT_KINDS=['progress'] 与校验错误断言
├── lark-super-agent-service.test.ts  # 更新默认 origin='turn_end'、kind='progress' 与校验错误断言
├── sa-dispatch.test.ts               # 更新 Handle reports 提示词与工具描述断言
├── card-styles.test.ts               # 移除 report-card.css 断言，独立校验 notify-card.css
├── client.test.ts                    # 移除 ReportCard / REPORT_* 注册断言，更新 NotifyCard 索引
├── client-bundle.test.ts             # 更新 dist/client.js 仅注册 lark-notify / lark-notify-result 与内联 CSS 断言
├── report-card.test.ts               # 删除
└── report-node.test.ts               # 删除

docs/
├── how-it-works.md              # 移除 send_report 工具与上报卡片说明，更新提问拦截、自动上报与调度状态判断
├── known-risks.md               # 移除上报卡片风险与 send_report 引用，更新提问与重发风险描述
└── development.md               # 更新文件地图（移除 report-card.tsx、report-node.ts 与 send_report 说明）
```

**Structure Decision**: 延续本插件既有的单仓分层结构（全局行 `lark-super-agent`、预设子行 `sa-dispatch`、Web 前端 `client`），直接删除废弃的 `report-tool.ts` 与前端上报卡片三件套，保持模块职责单一清晰。

## Complexity Tracking

无宪章偏离，无需豁免说明。
