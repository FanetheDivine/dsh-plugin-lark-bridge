# Implementation Plan: 调度会话笔记系统

**Branch**: `feat/106-dispatch-notes` | **Date**: 2026-12-19 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/106-dispatch-notes/spec.md`

**Status**: Waived

## Open Decisions

无。

## Clarifications

### Session 2026-12-19

- [D-001] Q: 调度笔记系统采用哪种组织方式与维护边界？ -> A: 结构化笔记台账 + 专用工具（`dispatch-notes.json` + 4 个 `dispatch_note_*` 工具，`AGENTS.md` 保留给长期通用偏好）。
- [D-002] Q: 调度会话在上下文压缩或新建会话后应如何获取生效中的笔记？ -> A: 仅在新建会话与压缩后自动注入一次当前活跃笔记快照，其余轮次由调度会话按需调用 `dispatch_note_list` 读取。
- [D-003] Q: 对 429 等任务失败通知的处理规则应如何与笔记配合？ -> A: 无笔记沿用默认，笔记规则优先覆盖（单任务优先于全局），仍不向任务会话泄露失败背景。
- [D-004] Q: 延迟指令、给调度会话的说明以及任务关联笔记的生命周期如何处理？ -> A: 统一改记到新调度笔记系统，`task_update(add_message)` 只保留发往任务会话的用户消息；任务归档时自动归档关联 `task_note`，`session_restore` 时同步恢复。
- [D-005] Q: 本次变更是否需要在真实 DSH 宿主上执行端到端实机验证？ -> A: 执行真实宿主实机验证。

## Review Record

- 2026-12-19 | Decision: Waived | Scope: current full document | Open items: none | Risks: 模型在未发生压缩的常规轮次需遵循提示词调用 `dispatch_note_list`；实机验证依赖真实 DSH 宿主环境 | Reason: 用户批准规格并指示后续自行实现

## Summary

在调度工作区引入结构化调度笔记台账 `dispatch-notes.json`（与 `message-task-status.json`、`workspaces.json` 共用 `NotesStore` 的串行队列、zod 校验、原子写入与限定路径 git 提交），支持 `pending_task`（待建任务）、`task_note`（任务级特殊要求/延迟指令/调度说明）与 `global_note`（全局策略如 429 处理）三类条目。在 `SA-调度会话` 注册 `dispatch_note_list`、`dispatch_note_add`、`dispatch_note_update`、`dispatch_note_remove` 四个专用工具，在 `lark-super-agent` 全局行的 `agent/pre-step` 中实现新建会话与压缩后自动注入一次 `<dispatch_notes_snapshot>`，在 `endTask`/`restoreTask` 中实现任务级笔记随任务自动归档与恢复，并全面更新 `SA_DISPATCH_PROMPT`、`BRIDGE_REMINDER`、自动化测试、归属文档与实机验证。

## Technical Context

**Language/Version**: TypeScript 6，Node.js 24.9+

**Primary Dependencies**: 现有 `@deepseek-ai/dsh-*`、`zod`、`vitest`、`tsdown`、`biome`（不新增或升级任何外部依赖）

**Storage**: 调度工作区根目录 JSON 文件 `dispatch-notes.json` 及任务归档目录 `archive/<taskId>/notes.json`，经 `NotesStore` 串行原子写入并限定路径 git 提交

**Testing**: `vitest`（单元与集成测试）、`pnpm format`、`pnpm check`、`pnpm build`、`pnpm test:dist` 与真实 DSH 宿主实机验证（`real-device-test`）

**Target Platform**: DSH 宿主，覆盖 Windows、macOS 与 Linux

**Project Type**: DSH 插件

**Performance Goals**: 常规未压缩轮次不重复注入快照（零额外 token 开销）；读写与现有任务台账同级（毫秒级本地 JSON）

**Constraints**: 严格保持调度侧与任务会话隔离边界；`sa-dispatch` 子行不直接注册 `agent/pre-step`；不破坏现有任务台账、工作区笔记与历史归档兼容性

**Scale/Scope**: 核心改动集中在 `src/lark-super-agent/`、`src/sa-dispatch/`、`src/reminder.ts`、对应 `tests/` 及 `docs/how-it-works.md`、`README.md`、`CHANGELOG.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | PASS | 不新增或修改任何 `@deepseek-ai/*` 或第三方依赖 |
| II. 测试同步 | PASS | 同步新增与更新台账、服务、注入器、提示词、工具与桥接提醒测试，并按要求执行真实 DSH 宿主实机验证 |
| III. 文档结构 | PASS | 技术机制统一更新至归属文档 `docs/how-it-works.md`，`README.md` 仅增补简洁用户说明（不含工具表/配置表），同步维护 `CHANGELOG.md`，文件与函数均带一句话注释 |
| IV. 质量门禁 | PASS | 实施后执行 `pnpm format && pnpm check && pnpm build && pnpm test:dist` |
| V. 公开引用 | PASS | 所有跟踪文件仅使用仓库内相对路径或公网 URL，无本机绝对路径 |
| VI. 前端 UI 风格 | PASS | 本次不涉及前端 UI 变更 |

Phase 1 设计完成后复核：全部 6 项原则均 PASS，无偏离项。

## Project Structure

### Documentation (this feature)

```text
specs/106-dispatch-notes/
├── spec.md                              # 需求规格（Approved）
├── checklists/requirements.md           # 规格质量检查清单（9/9）
├── plan.md                              # 本实施计划（Waived）
├── research.md                          # Phase 0 技术研究
├── data-model.md                        # Phase 1 数据模型与状态转换
├── contracts/dispatch-notes-tools.md    # Phase 1 工具与服务接口契约
├── quickstart.md                        # Phase 1 验证指南
└── tasks.md                             # Phase 2 任务清单（由 speckit-tasks 生成）
```

### Source Code (repository root)

```text
src/
├── reminder.ts                                           # 更新 BRIDGE_REMINDER 与 pre-step 插入点
├── lark-super-agent/
│   ├── api.ts                                            # 新增 DispatchNote 类型与服务接口方法
│   ├── ids.ts                                            # 新增 createNoteId
│   ├── blocks.ts                                         # 新增 dispatchNotesSnapshot 渲染函数
│   ├── notes.ts                                          # 扩展 NotesStore：dispatch-notes.json CRUD 与 endTask/restoreTask 联动
│   ├── service.ts                                        # 实现 SuperAgentService 调度笔记方法
│   └── managed/
│       ├── dispatch-notes-injector.ts                    # 新增：新建/压缩后自动注入一次笔记快照
│       └── index.ts                                      # 注册 dispatch-notes-injector 的 agent/pre-step 钩子
└── sa-dispatch/
    ├── tools.ts                                          # 注册 dispatch_note_list/add/update/remove 工具
    └── prompt.ts                                         # 更新 SA_DISPATCH_PROMPT（待建任务、任务级笔记、429 规则、隔离与分工）

tests/
├── lark-super-agent-notes.test.ts                        # 新增调度笔记台账读写、校验与任务归档/恢复联动测试
├── lark-super-agent-blocks.test.ts                       # 新增 dispatchNotesSnapshot 块渲染与转义测试
├── lark-super-agent-service.test.ts                      # 新增服务层调度笔记与恢复联动测试
├── managed-dispatch-notes.test.ts                        # 新增：新建会话、压缩后重注、空台账、非调度会话与插入顺序测试
├── sa-dispatch.test.ts                                   # 更新并补充 4 个笔记工具与提示词规则测试
└── reminder.test.ts                                      # 更新提醒文案与 lark-dispatch-notes 插入顺序测试

docs/how-it-works.md                                      # 同步工具表、调度规则与工作区存储表
README.md                                                 # 同步简洁用户说明
CHANGELOG.md                                              # 记录本次变更
```

**Structure Decision**: 严格沿用本仓库既有分层：`lark-super-agent` 全局行负责持久化、服务接口与 `agent/pre-step` 注入，`sa-dispatch` 预设子行仅负责调度提示词与工具契约转换，保持单向依赖与零循环引用。

## Complexity Tracking

无偏离项。
