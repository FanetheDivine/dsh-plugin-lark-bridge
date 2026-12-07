# Implementation Plan: lark_notify 卡片头部整区热区与链接悬停下划线

**Branch**: `feat/096-notify-header-hotzone` | **Date**: 2026-12-07 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/096-notify-header-hotzone/spec.md`

**Status**: Approved

## Open Decisions

（无未决项。实现选择见 [research.md](./research.md)，逐项记录 Decision、Rationale 与 Alternatives。）

## Clarifications

### Session 2026-12-07

实现决策均由仓库现状与已批准的规格推出，未向用户追加提问：

- [D-101] 折叠事件挂在 `.dsh-lark-notify-header`，标题行按钮去掉 `onClick`，只保留焦点与 `aria-expanded`。来源：`notify-card.tsx` 现有结构 + 原生按钮 click 冒泡。
- [D-102] 链接以 `event.stopPropagation()` 阻断折叠。来源：规格 FR-003。
- [D-103] header 承载 hover 背景与指针，规则置于 `@media (hover: hover)`，过渡时长沿用 `0.1s`。来源：`report-card.css` 附件行约定。
- [D-104] 会话链接与附件链接的共用声明拆开，附件链接保持常显下划线。来源：规格 FR-004、FR-006。
- [D-105] 会话链接 `:focus-visible` 焦点环沿用 `--dsw-focus-ring-*`，`outline-offset: 1px`。来源：`report-card.css` `.dsh-lark-report-file:focus-visible`。
- [D-106] 行为测试与 CSS 文本测试双轨。来源：`tests/card-styles.test.ts` 既有断言方式。
- [D-107] 文档同步 README 一行、`docs/how-it-works.md` 卡片段落与 `CHANGELOG.md`。来源：宪章 III。

## Review Record

- 2026-12-07 | Decision: Approved | Scope: current full document | Open items: none | Risks: 触屏无悬停下划线（规格 D-004 已接受）；header 容器承载点击后标题行按钮不再是唯一触发点。

## Summary

把 `lark_notify` 通知卡片的折叠热区从标题行按钮扩展到整个 `.dsh-lark-notify-header`，头部统一悬停高亮；任务/会话链接改为仅悬停出现下划线，点击只跳转不折叠。既有默认展开、常显元信息行、状态标签、附件 footer 与引用来源边界保持不变。

## Technical Context

**Language/Version**: TypeScript 5.x + React 19（宿主 UI 槽位）

**Primary Dependencies**: `@deepseek-ai/dsh-client-ui-primitives`、`@deepseek-ai/dsh-client-ui-slots`、`@deepseek-ai/dsh-client-ui-workspace`

**Storage**: 无新增持久化

**Testing**: vitest（jsdom 环境挂载行为测试）+ CSS 文本断言

**Target Platform**: DSH Web GUI `conversation.chat.node` 槽位

**Project Type**: DSH 插件的客户端卡片组件

**Performance Goals**: 无新增轮询或渲染开销；折叠状态仍是组件本地 `useState`

**Constraints**: 只用既有设计令牌；触屏无 hover 时不下划线；`prefers-reduced-motion: reduce` 下无过渡

**Scale/Scope**: 2 个源文件（`notify-card.tsx`、`notify-card.css`）、2 个测试文件、3 处文档

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本**: 通过。不新增 `@deepseek-ai/*` 依赖，`pnpm-workspace.yaml` 无需变更。
- **II. 测试同步**: 通过。`tests/notify-card.test.ts` 更新交互断言并新增点击归属用例；`tests/card-styles.test.ts` 更新 hover 与下划线断言。发布内容回归由 `test:dist` 覆盖。
- **III. 文档结构**: 通过。README 更新用户可见交互，`docs/how-it-works.md` 更新卡片机制，CHANGELOG 记录一条；信息单一归属，不互相复述。
- **IV. 质量门禁**: 通过。计划在每阶段收尾运行 `pnpm format && pnpm check`，合并前通过 `pnpm check`。
- **V. 公开引用**: 通过。文档只引用仓库内相对路径。

## Project Structure

### Documentation (this feature)

```text
specs/096-notify-header-hotzone/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/requirements.md
├── spec.md
└── tasks.md            # 由 /speckit-tasks 生成
```

`contracts/` 不适用：本特性只改客户端组件内部交互，无新增对外接口。

### Source Code (repository root)

```text
src/client/notify-card.tsx     # header 承载折叠点击，链接阻断冒泡
src/client/notify-card.css     # header hover、链接悬停下划线、焦点环
tests/notify-card.test.ts      # 点击归属与折叠状态断言
tests/card-styles.test.ts      # hover 承载元素、媒体查询、下划线断言
README.md                      # 卡片交互描述
docs/how-it-works.md           # 卡片机制段落
CHANGELOG.md                   # [Unreleased] 条目
```

**Structure Decision**: 沿用仓库现有单包结构，改动集中在 `src/client` 的通知卡片与其测试，不新增目录。

## Complexity Tracking

无宪章偏离项。实现期记录一条质量门禁处理：

| 处理 | 原因 | 拒绝的更简方案 |
| --- | --- | --- |
| `notify-card.tsx` 的 header 容器上保留一条 biome 抑制注释，屏蔽 `a11y/noStaticElementInteractions` 与 `a11y/useKeyWithClickEvents` | header 是鼠标扩大的折叠热区，键盘入口由内部原生标题行按钮承担 | 覆盖式透明按钮需 `pointer-events: none` 让点击穿透，会丢掉只读文本的 `title` 提示，且 jsdom 无法验证「点标签折叠」 |