# Implementation Plan: GUI 卡片 header 区域 hover 与收起热区调整

**Branch**: `fix/087-card-header-hover` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/087-card-header-hover/spec.md`

**Status**: Waived

## Open Decisions

_无未决项。_

## Clarifications

### Session 2026-12-01

- 所有实现细节均已通过代码库探索与规格澄清（D-001 选 A、D-002 选 A）确定，无额外待确认实现决策。

## Review Record

- 2026-12-01 | Decision: Waived | Scope: current full document | Open items: none | Risks: 容器新增 `overflow: hidden` 后由样式测试与组件测试验证不截断内部焦点环与长内容布局。

## Summary

将插件在 DSH Web GUI 中的两类对话卡片（`ReportCard` 上报卡片与 `NotifyCard` 通知卡片）的 hover 背景反馈从卡片整容器收窄到分隔线上方的 header 按钮区域，并在卡片容器上增加 `overflow: hidden` 使 header hover 背景贴合外框圆角，同时同步更新样式测试、组件注释与 `docs/how-it-works.md`。

## Technical Context

**Language/Version**: TypeScript 6.0 / CSS / React 18  
**Primary Dependencies**: `@deepseek-ai/dsh-client-ui-primitives`、`@deepseek-ai/dsh-client-ui-slots`、`@deepseek-ai/dsh-client-ui-workspace`（无新增或变更依赖）  
**Storage**: N/A  
**Testing**: Vitest 4（jsdom / node）+ `pnpm check`（tsc + biome + `test:code`）+ `pnpm build`（tsdown + d.ts + `test:dist`）  
**Target Platform**: DSH Web GUI（现代桌面与触屏浏览器，支持 `@media (hover: hover)` 与 `@media (prefers-reduced-motion: reduce)`）  
**Project Type**: DSH 插件（Node 服务端 + Web 客户端 bundle）  
**Performance Goals**: 纯 CSS `:hover` 与 0.1s 背景色过渡，无额外 JS 事件或重渲染  
**Constraints**: 不破坏已有设计令牌（`--dsw-alias-turn-trigger-bg-hover` / `--dsw-alias-interactive-bg-hover` / `--dsw-radius-lg`）、键盘焦点环（`:focus-visible`）及内部独立交互（附件按钮、会话跳转链接）  
**Scale/Scope**: 2 套卡片 CSS + 2 处组件文件注释 + 样式/组件测试 + 1 份机制文档

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本**: PASS — 不增删或修改任何 `@deepseek-ai/*` 依赖。
- **II. 测试同步（不可协商）**: PASS — 同步更新 `tests/card-styles.test.ts`，并补齐/核验 `tests/report-card.test.ts` 与 `tests/notify-card.test.ts` 对点击非 header 区域的断言；打包测试通过 `pnpm build` 回归。
- **III. 文档结构**: PASS — 仅更新归属机制文档 `docs/how-it-works.md` 及对应源码顶部注释；不修改无关文档，不跨文档复述；本次调整为交互细节优化，无需修改 `README.md`；`CHANGELOG.md` 为当前仓库单行标题文件，后续按推送/合并规则维护。
- **IV. 质量门禁**: PASS — 变更后执行 `pnpm format`、`pnpm check` 与 `pnpm build`。
- **V. 公开引用**: PASS — 全部跟踪文件仅使用仓库内相对路径，无本机绝对路径或私有 URL。

*Post-Design Re-Check*: 全部 5 条宪章原则持续 PASS，无偏离项。

## Project Structure

### Documentation (this feature)

```text
specs/087-card-header-hover/
├── spec.md
├── checklists/
│   └── requirements.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
└── tasks.md
```

### Source Code (repository root)

```text
src/client/
├── report-card.css          # 移除整卡 :hover，移至 .dsh-lark-report-head:hover 并为容器加 overflow: hidden
├── report-card.tsx          # 更新文件顶部注释，与实际 header 悬停行为一致
├── notify-card.css          # 移除整卡 :hover，移至 .dsh-lark-notify-head:hover 并为容器加 overflow: hidden
└── notify-card.tsx          # 更新文件顶部注释，与实际 header 悬停行为一致

tests/
├── card-styles.test.ts      # 更新样式规则断言：整卡无 :hover、容器 overflow: hidden、header 带 :hover 与过渡
├── report-card.test.ts      # 核验并补充点击正文区不切换折叠状态的断言
└── notify-card.test.ts      # 已有点击正文与会话链接不折叠断言，确认覆盖完整

docs/
└── how-it-works.md          # 更新通知卡片与上报卡片的悬停机制说明
```

**Structure Decision**: 沿用现有 `src/client/`、`tests/`、`docs/` 目录结构，不新增模块或文件。

## Complexity Tracking

_无宪章偏离项。_
