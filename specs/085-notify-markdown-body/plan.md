# Implementation Plan: 通知正文渲染 Markdown

**Branch**: `feat/085-notify-markdown-body` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/085-notify-markdown-body/spec.md`

**Status**: Approved

## Open Decisions

无。D-001 至 D-009 与 P-001 至 P-006 全部已答复。

## Clarifications

### Session 2026-12-01

以下为用户答复。

- [P-001] Q: 超长通知改发的卡片，正文怎么摆？ -> A: 直接铺开正文，无折叠条。
- [P-002] Q: 是否新增设置项（阈值、回退开关）？ -> A: 不新增设置项，阈值与卡片方式写死在代码中。
- [P-003] Q: 飞书消息里任务名首行与正文之间隔多少？ -> A: 空一行。
- [P-006] Q: 飞书侧渲染是否做实机验证？ -> A: 本轮只做单元测试，实机验证留给用户自行确认；规格的 SC-003/SC-004 已改为单测可验证（D-009）。

以下由仓库事实自决，依据见 [research.md](./research.md)。

- [P-004] Q: GUI 正文用什么组件渲染？ -> A: 宿主 `MarkdownText`，`variant="compact"`，与上报正文同一用法（R1）。
- [P-005] Q: Markdown 代码块复制与脚注文案从哪取？ -> A: 新增 `notify.copy`、`notify.copied`、`notify.footnotes` 三个字典键，`zh`/`en` 同步（R2）。
- [P-007] Q: 正文区样式如何与上报正文对齐？ -> A: 统一 `min-width: 0`、`padding: 8px 14px 12px`、顶部 0.5px 分隔线、主前景色；删除 `white-space: pre-wrap`；新增 compact 变体颜色覆盖（R3）。
- [P-008] Q: 文本模式改用什么 CLI 参数？ -> A: `--markdown -`，正文经 stdin 传入（R4）。
- [P-009] Q: 超长判定与卡片结构？ -> A: 字符数超过 15 000 时改发无折叠面板的正文卡片，标题取第一个非空行截到 200 字符，超过 28 000 字节在段落边界拆多张（R5、R6）。
- [P-010] Q: 测试与实机验证范围？ -> A: 更新四个测试文件，覆盖调用参数、卡片 JSON、DOM 结构与 CSS 规则；不做实机验证（R7）。
- [P-011] Q: 文档同步范围？ -> A: 更新 `docs/how-it-works.md` 的 `lark_notify` 段落，push 前补 `CHANGELOG` 条目（R8）。

## Review Record

- 2026-12-01 | Decision: Approved | Scope: current full document | Open items: none | Risks: 飞书 post 富文本渲染能力由 lark-cli 决定，本轮不做实机验证，观感需用户自行确认

## Summary

通知正文从纯文本改为 Markdown 渲染。GUI 侧 `.dsh-lark-notify-body` 改用宿主 `MarkdownText` 的 compact 变体，样式与 `.dsh-lark-report-body` 对齐；飞书侧文本模式改用 `--markdown` 发送 post 富文本；正文超过 15 000 字符时改发无折叠面板的正文卡片。数据来源、任务与会话行、错误处理不变。

## Technical Context

**Language/Version**: TypeScript 5，React 19，CSS

**Primary Dependencies**: `@deepseek-ai/dsh-client-ui-primitives`（`MarkdownText`、`IconPaperPlaneOutlineRegular`、`IconChevronDownOutlineRegular`、`Tag`），外部命令 `lark-cli` 1.0.98；不新增依赖

**Storage**: N/A（无新配置字段、无本地状态变化）

**Testing**: vitest + jsdom；`tests/tools.test.ts`、`tests/notify-card-builder.test.ts`、`tests/notify-card.test.ts`、`tests/card-styles.test.ts`

**Target Platform**: DSH Web GUI 的 Chat 节点与飞书私聊消息

**Project Type**: DSH 插件

**Performance Goals**: 单次渲染多一层 Markdown 解析，与上报正文同量级

**Constraints**: `dist/client.js` 只引用 `PLATFORM_MODULES`；CSS 只用 `--dsw-*` 设计令牌；飞书 post 富文本的能力由 lark-cli 决定

**Scale/Scope**: 三个源码文件（`src/tools.ts`、`src/notify-card.ts`、`src/client/notify-card.tsx`）、两个样式或字典文件、四个测试文件、两处文档

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结论 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 不新增 `@deepseek-ai/*` 依赖，`MarkdownText` 由 `PLATFORM_MODULES` 提供 |
| II. 测试同步 | 通过 | 四个测试文件随代码更新；单元测试用 `tests/helpers.ts` 的模拟 `ctx`；实机验证经用户豁免（D-009），风险记入规格 Review Record |
| III. 文档结构 | 通过 | 机制变化写入 `docs/how-it-works.md`；用户可见行为写入 README 与 CHANGELOG；注释按文件职责更新 |
| IV. 质量门禁 | 通过 | 收尾运行 `pnpm format && pnpm check`，合并前通过 `pnpm check` |
| V. 公开引用 | 通过 | 文档与 spec 只引用仓库内路径与 CLI 命令，不含本机绝对路径 |

Phase 1 设计后重新核对：结论不变。

## Project Structure

### Documentation (this feature)

```text
specs/085-notify-markdown-body/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── lark-cli-notify-call.md
├── checklists/
│   └── requirements.md
├── spec.md
└── tasks.md            # /speckit-tasks 产出
```

### Source Code (repository root)

```text
src/
├── tools.ts                     # 文本模式改用 --markdown；超长改发卡片
├── notify-card.ts               # 新增无折叠面板的正文卡片构建
├── constants.ts                 # 沿用 MAX_MESSAGE_CHARS
└── client/
    ├── notify-card.tsx          # 正文改用 MarkdownText
    ├── notify-card.css          # 正文区样式与上报正文对齐
    └── locales.ts               # 新增 notify.copy / notify.copied / notify.footnotes

tests/
├── tools.test.ts                # 调用参数、超长改卡片
├── notify-card-builder.test.ts  # 无面板卡片构建与拆分
├── notify-card.test.ts          # 正文 Markdown 结构与点击行为
└── card-styles.test.ts          # 正文区样式与上报正文一致

docs/
├── how-it-works.md              # lark_notify 发送与卡片段落
README.md                        # 工具能力描述（若有）
CHANGELOG                        # push 前补条目
```

**Structure Decision**: 沿用现有单包结构：服务端工具与卡片构建在 `src/`，浏览器卡片在 `src/client/`，测试集中在 `tests/`。

## Complexity Tracking

无偏离宪章的项。
