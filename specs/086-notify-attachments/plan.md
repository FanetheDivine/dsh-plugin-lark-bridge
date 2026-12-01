# Implementation Plan: 通知发送附件

**Branch**: `feat/086-notify-attachments` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/086-notify-attachments/spec.md`

**Status**: Waived

## Open Decisions

无。十二项规格决策与五项实现决策全部已答复。

## Clarifications

### Session 2026-12-01

以下为用户答复。

- [D-003] Q: 本地路径的基准与范围？ -> A: 先按会话工作目录解析，失败再按完整路径解析，仍失败才报错；接受工作目录外的路径。
- [D-003a] Q: 路径写法覆盖哪些风格？ -> A: POSIX 与 Windows 风格都接受，`/c/...`、`C:\...`、`C:/...`、`/abs/path`、`~/...` 都可用。

以下由仓库事实自决，依据见 [research.md](./research.md)。

- [P-001] Q: 附件模块放在哪里？ -> A: 新增 `src/attachments.ts` 承载常量、路径解析与校验；`src/tools.ts` 只负责编排发送（R1）。
- [P-002] Q: 会话工作目录从哪里取？ -> A: `exec.agent.session.header.cwd`；缺失时退回 `process.cwd()`（R2）。
- [P-003] Q: 怎么让 lark-cli 接受任意位置的本地文件？ -> A: 给 `LarkCli` 的运行选项加 `cwd`，把 CLI 工作目录设为文件所在目录，只传文件名（R3）。
- [P-004] Q: Windows 下文件名含中文或空格怎么传参？ -> A: `createSpawnSpec` 对无注入字符的 token 加双引号；含 `"`、`%`、`!`、`&`、`|`、`<`、`>`、`^` 或换行的 token 仍报 `unsafe-arg`（R4）。
- [P-005] Q: 图片与文件怎么区分？ -> A: 按扩展名，`jpg/jpeg/png/webp/gif/bmp/ico/tiff/heic` 走 `--image`，其余走 `--file`（R5）。
- [P-006] Q: 附件在 GUI 卡片里怎么读取？ -> A: 从 `tool/call` 参数读 `attachments` 数组并取文件名，无正文但有附件时也产出卡片（R6）。
- [P-007] Q: 结果字段怎么扩？ -> A: 保留 `messageId`，新增 `attachmentCount` 与 `messageIds`（R7）。
- [P-008] Q: 文档同步范围？ -> A: `README.md` 工具说明、`docs/how-it-works.md` 的 `lark_notify` 段落、`docs/known-risks.md` 的附件限制，push 前补 `CHANGELOG.md` 条目（R8）。

## Review Record

- 2026-12-01 | Decision: Waived | Scope: current full document | Open items: none | Risks: 飞书侧附件形态由用户实机确认；Windows 下文件名含 shell 元字符时按不可用附件拒绝；接受工作目录外路径，模型可把本机任意可读文件发到飞书

## Summary

`lark_notify` 增加可选 `attachments` 参数。插件按会话工作目录再按完整路径解析每个路径，校验存在性、类型与体积，然后在正文或卡片之后按顺序逐个发送附件：图片走 `--image`，其余走 `--file`，两者都以文件所在目录为 CLI 工作目录、只传文件名。`text` 改为可选。GUI 通知卡片在任务行下方逐行列出附件文件名。

## Technical Context

**Language/Version**: TypeScript 5、React 19、CSS

**Primary Dependencies**: `@deepseek-ai/dsh-*` 0.2.2-rc.5、zod（宿主提供）、外部命令 `lark-cli` 1.0.98；不新增依赖

**Storage**: N/A（无新配置字段、无本地状态）

**Testing**: vitest + jsdom；新增 `tests/attachments.test.ts`，更新 `tests/tools.test.ts`、`tests/tool-schema.test.ts`、`tests/notify-node.test.ts`、`tests/notify-card.test.ts`、`tests/cli-process.test.ts`、`tests/reminder.test.ts`

**Target Platform**: DSH 宿主（Windows 与 POSIX）

**Project Type**: 宿主插件

**Performance Goals**: 单次通知最多 10 个附件，每个附件一次 CLI 调用；校验在发送前完成

**Constraints**: 图片 10 MB、文件 30 MB；lark-cli 拒绝绝对路径与 `..`；Windows 参数经 `cmd.exe` 拼接

**Scale/Scope**: `src/attachments.ts` 新增约 120 行，`src/tools.ts` 改动约 80 行，客户端两文件与字典各小幅改动

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 不新增或升级 `@deepseek-ai/*` 依赖 |
| II. 测试同步 | 通过 | 新增附件测试，更新受影响的六个测试文件 |
| III. 文档结构 | 通过 | README 记功能、`docs/how-it-works.md` 记机制、`docs/known-risks.md` 记限制、CHANGELOG 记条目 |
| IV. 质量门禁 | 通过 | 改动后执行 `pnpm format && pnpm check`，合并前 `pnpm check` |
| V. 公开引用 | 通过 | plan、research、data-model、contracts、quickstart 只引用仓库内相对路径与 `<repo>` 占位 |

Phase 1 设计后复评：五项原则仍全部通过。

## Project Structure

### Documentation (this feature)

```text
specs/086-notify-attachments/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── lark-cli-attachment-call.md
├── checklists/requirements.md
├── spec.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
├── attachments.ts        # 新增：附件常量、路径解析与校验
├── cli.ts                # 运行选项加 cwd；Windows token 引号化
├── tools.ts              # schema 与发送编排
├── reminder.ts           # 提醒补一条附件用法
├── client/
│   ├── notify-node.ts    # 解析附件、无正文也产出卡片
│   ├── notify-card.tsx   # 附件行
│   ├── notify-card.css   # 附件行样式
│   └── locales.ts        # 附件标签（zh/en）
tests/
├── attachments.test.ts   # 新增
└── （六个现有测试更新）
```

**Structure Decision**: 沿用单包布局。附件解析与校验独立成 `src/attachments.ts`，与 `workspace-path.ts` 的路径归一化一起被 `tools.ts` 调用。

## Complexity Tracking

无宪章偏离。