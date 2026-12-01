# Implementation Plan: 通知卡片附件以会话样式在右侧打开

**Branch**: `feat/088-notify-attachment-link` | **Date**: 2026-12-01 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/088-notify-attachment-link/spec.md`

**Status**: Waived

## Open Decisions

无。七项规格决策已在规格中确认，八项实现决策由仓库事实与用户「按原生 DSH 最朴素方法」的指示确定，依据见 [research.md](./research.md)。

## Clarifications

### Session 2026-12-01

以下由仓库事实与用户指示自决，依据见 [research.md](./research.md)。

- [P-001] Q: 打开所需的附件路径存在哪里？ -> A: 卡片数据 `attachments` 改为保存调用参数里的原始路径，界面用已有的 `fileNameOf` 取文件名；沿用 `report-node.ts` 保存完整路径、组件取 basename 的先例（R1）。
- [P-002] Q: 组件怎么拿到打开能力？ -> A: 卡片声明可选属性 `openFile?: (path: string) => void`，由宿主经 `conversation.chat.node` 传入；沿用 `ReportCard` 的写法，`index.ts` 不额外注入（R2）。
- [P-003] Q: 附件用什么元素承载？ -> A: `<button type="button">`，与上报卡片文件行同构；`openFile` 缺席时 `disabled`（R3）。
- [P-004] Q: 样式怎么与会话链接一致？ -> A: 把 `.dsh-lark-notify-attachment-link` 并入会话链接已有的选择器组，删除原 `.dsh-lark-notify-attachment` 文本规则（R4）。
- [P-005] Q: 可访问名称用什么文案？ -> A: 新增字典键 `notify.openAttachment`（`打开附件` / `Open attachment`），并加入组件英文回退表（R5）。
- [P-006] Q: 测试改哪些？ -> A: 更新 `notify-node`、`notify-card`、`card-styles` 三个测试文件，覆盖路径保留、链接渲染、点击打开、能力缺席与共享样式（R6）。
- [P-007] Q: 文档同步范围？ -> A: `README.md` 通知段、`docs/how-it-works.md` 卡片段、`docs/known-risks.md` 打开限制；push 前补 `CHANGELOG.md` 条目（R7）。
- [P-008] Q: 怎么验证 GUI 效果？ -> A: `pnpm build` 后在真实宿主点击附件，确认右侧栏打开且样式与会话行一致（R8）。

## Review Record

- 2026-12-01 | Decision: Waived | Scope: current full document | Open items: none | Risks: 未知扩展名按宿主纯文本预览；文件被移动后只能从预览看到失败；需重建 `dist` 才能在本机 GUI 可见 | Reason: 用户指令直接放行并推进到合并

## Summary

通知卡片附件行由纯文本文件名改为链接按钮，样式复用同一卡片内会话链接的规则；点击调用宿主 `openFile`，由宿主解析路径并在会话右侧栏打开该文件，右栏随打开展开并对同一文件去重聚焦。卡片数据从「只存文件名」改为保存原始路径。

## Technical Context

**Language/Version**: TypeScript 5、React 18、CSS

**Primary Dependencies**: `@deepseek-ai/dsh-*` 0.2.2-rc.5；不新增依赖

**Storage**: N/A

**Testing**: vitest + jsdom；更新 `tests/notify-node.test.ts`、`tests/notify-card.test.ts`、`tests/card-styles.test.ts`

**Target Platform**: DSH 宿主的 Web GUI（原生安装，无额外插件为前提）

**Project Type**: 宿主插件

**Performance Goals**: 单卡片附件最多 10 项；点击只发一次打开请求

**Constraints**: 只使用宿主 `conversation.chat.node` 提供的 `openFile`；右侧栏渲染由宿主负责

**Scale/Scope**: `src/client/notify-node.ts` 约 10 行、`notify-card.tsx` 约 15 行、`notify-card.css` 约 8 行、`locales.ts` 2 行

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | 结果 | 说明 |
| --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 不新增或升级 `@deepseek-ai/*` 依赖 |
| II. 测试同步 | 通过 | 更新三个测试文件，覆盖路径保留、链接渲染、点击打开、能力缺席与共享样式 |
| III. 文档结构 | 通过 | README 记用户可见行为，`docs/how-it-works.md` 记卡片机制，`docs/known-risks.md` 记打开限制，CHANGELOG 在 push 前补条目 |
| IV. 质量门禁 | 通过 | 改动后执行 `pnpm format && pnpm check`，合并前 `pnpm check` |
| V. 公开引用 | 通过 | plan、research、data-model、contracts、quickstart 只引用仓库内相对路径与 `<repo>` 占位 |

Phase 1 设计后复评：五项原则仍全部通过。

## Project Structure

### Documentation (this feature)

```text
specs/088-notify-attachment-link/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── notify-attachment-link.md
├── checklists/requirements.md
├── spec.md
└── tasks.md
```

### Source Code (repository root)

```text
src/client/
├── notify-node.ts    # attachments 保留原始路径
├── notify-card.tsx    # 附件链接按钮、openFile 属性、打开附件文案
├── notify-card.css    # 附件链接与会话链接共用同一组规则
└── locales.ts         # notify.openAttachment（zh/en）
tests/
├── notify-node.test.ts   # 路径保留、空项过滤
├── notify-card.test.ts   # 链接渲染、点击打开、禁用、tooltip
└── card-styles.test.ts   # 附件链接与会话链接共享样式
```

**Structure Decision**: 沿用单包布局，改动集中在 `src/client` 的通知卡片三文件与字典，测试与三份文档同步。

## Complexity Tracking

无宪章偏离。