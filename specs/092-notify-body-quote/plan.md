# Implementation Plan: 通知与上报正文支持「引用文本」

**Branch**: `feat/092-notify-body-quote` | **Date**: 2026-12-03 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/092-notify-body-quote/spec.md`

**Status**: Waived

## Open Decisions

无。四项规格决策已在规格中确认，实现决策由仓库事实与用户「后续自行实现与收尾」的指示确定，依据见 [research.md](./research.md)。

## Clarifications

### Session 2026-12-03

以下由宿主源码、仓库事实与用户指示自决，依据见 [research.md](./research.md)。

- [P-001] Q: 选区来源标记加在哪个元素上？ -> A: 正文包裹 `div` 本身，取值为空字符串，与宿主 `ReasoningRow`、`UserContent` 的写法一致（R1）。
- [P-002] Q: 卡片的其他区域怎么处理？ -> A: 不加标记；卡片根元素也不加，保证整卡不成为选区来源（R1）。
- [P-003] Q: 插件要不要自己实现引用按钮？ -> A: 不实现。按钮、插入格式与输入框编码都由宿主的引用插件负责（R2）。
- [P-004] Q: 本轮测试范围？ -> A: 更新 `tests/notify-card.test.ts` 与 `tests/report-card.test.ts`，断言正文容器带标记、卡片其他部分不带（R3）。
- [P-005] Q: 文档同步范围？ -> A: `README.md` 通知段、`docs/how-it-works.md` 两张卡片段、`docs/known-risks.md` 两节；push 前补 `CHANGELOG.md`（R4）。
- [P-006] Q: 验收方式？ -> A: `pnpm format && pnpm check` 通过即交付；按钮在真实 GUI 的出现由用户确认（R5）。

## Review Record

- 2026-12-03 | Decision: Waived | Scope: current full document | Open items: none | Risks: 选区来源标记依赖宿主 DOM 契约，宿主升级可能改变约定；本轮不做实机验证；宿主未挂载引用插件时正文只保留浏览器原生选区 | Reason: 用户指示后续自行实现与收尾

## Summary

通知卡片 `.dsh-lark-notify-body` 与上报卡片 `.dsh-lark-report-body` 的包裹元素加上宿主的选区来源标记 `data-text-interaction-source`。宿主的「引用文本」选区操作因此对两张卡片的正文生效：选中文字后出现按钮，点击把文字以 `> ` 前缀插入输入框。卡片标题、总结、任务、会话、附件与文件行保持在来源容器之外。

## Technical Context

**Language/Version**: TypeScript 5、React 18

**Primary Dependencies**: `@deepseek-ai/dsh-*` 0.2.2-rc.5；不新增依赖

**Storage**: N/A

**Testing**: vitest + jsdom，SSR 渲染断言；更新 `tests/notify-card.test.ts`、`tests/report-card.test.ts`

**Target Platform**: DSH 宿主的 Web GUI，宿主已挂载 `@deepseek-ai/dsh-message-quotes`

**Project Type**: 宿主插件

**Performance Goals**: 每张卡片新增一个属性，无运行时开销

**Constraints**: 只依赖宿主 README 记录的选区契约；插件不注册选区交互，也不改输入框行为

**Scale/Scope**: `src/client/notify-card.tsx` 1 行、`src/client/report-card.tsx` 1 行，测试两个文件，文档三处

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 不新增或升级 `@deepseek-ai/*` 依赖 |
| II. 测试同步 | 通过 | 更新两个卡片测试文件，断言标记位置与卡片其他部分不带标记 |
| III. 文档结构 | 通过 | README 记用户可见行为，`docs/how-it-works.md` 记卡片机制，`docs/known-risks.md` 记宿主契约风险，CHANGELOG 在 push 前补条目 |
| IV. 质量门禁 | 通过 | 改动后执行 `pnpm format && pnpm check` |
| V. 公开引用 | 通过 | 全部产物只引用仓库内相对路径与 `<repo>` 占位 |

Phase 1 设计后复评：五项原则仍全部通过。

## Project Structure

### Documentation (this feature)

```text
specs/092-notify-body-quote/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── quote-source.md
├── checklists/requirements.md
├── spec.md
└── tasks.md
```

### Source Code (repository root)

```text
src/client/
├── notify-card.tsx    # 正文容器加选区来源标记
└── report-card.tsx    # 正文容器加选区来源标记
tests/
├── notify-card.test.ts   # 断言正文容器带标记、元数据不带
└── report-card.test.ts   # 断言正文容器带标记、标题与文件行不带
docs/
├── how-it-works.md    # 两张卡片的选区契约
└── known-risks.md     # 宿主契约风险
```

**Structure Decision**: 沿用单包布局，改动落在两个卡片组件与对应测试，文档按宪章 III 的归属同步。

## Complexity Tracking

无宪章偏离。