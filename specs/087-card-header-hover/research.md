# Research: GUI 卡片 header 区域 hover 与收起热区调整

**Feature**: [spec.md](./spec.md)  
**Date**: 2026-12-01

## Decision 1: 将 hover 背景切换与过渡从卡片容器下移到 header 按钮

- **Decision**: 移除 `.dsh-lark-report:hover` 与 `.dsh-lark-notify:hover` 及容器上的 `transition: background-color 0.1s`；在 `.dsh-lark-report-head` 与 `.dsh-lark-notify-head` 上声明 `transition: background-color 0.1s`，并在 `@media (hover: hover)` 中添加 `.dsh-lark-report-head:hover` 与 `.dsh-lark-notify-head:hover`，背景色沿用 `var(--dsw-alias-turn-trigger-bg-hover, var(--dsw-alias-interactive-bg-hover))`。同时将 `@media (prefers-reduced-motion: reduce)` 中的过渡关闭目标从整卡容器改为 header 按钮。
- **Rationale**: 两类卡片的折叠点击事件（`onClick`）与 `cursor: pointer` 已仅绑定在 `-head` 按钮上。将 `:hover` 与背景过渡同步迁移到 `-head` 按钮，即可使视觉反馈与可点击收起的热区完全重合，悬停正文、附件或底部任务/会话区时整卡与 header 均保持静止。
- **Alternatives Considered**:
  - 使用 `:has(.dsh-lark-report-head:hover)` 给整卡变色：会依然导致悬停 header 时把正文/底部也一起变色，不符合「hover 效果只局限在 header 区域」。
  - 仅用 JS 监听 `onMouseEnter`/`onMouseLeave` 控制类名：引入多余状态和渲染，且无法原生享受 `@media (hover: hover)` 与纯 CSS 性能优势。

## Decision 2: 使用容器 `overflow: hidden` 实现 header hover 背景与卡片圆角裁切

- **Decision**: 在 `.dsh-lark-report` 与 `.dsh-lark-notify` 容器上增加 `overflow: hidden`（容器已有 `border-radius: var(--dsw-radius-lg)`）。
- **Rationale**:
  - 折叠态下方无任何常显区块时，header 填满卡片四个角落，`overflow: hidden` 自动裁切四角与卡片圆角贴合。
  - 展开态或下方存在 `.dsh-lark-notify-meta` / `.dsh-lark-report-body` / `.dsh-lark-report-files` 时，header 位于分隔线上方，顶部两角被容器圆角裁切，底边直接齐平分隔线（无底部圆角缝隙）。
  - 相比按状态用多个 `:last-child` / `border-radius` 组合覆盖，单条 `overflow: hidden` 无状态分支、不会因 `0.5px` 边框产生内外圆角误差。
- **Risk Check**:
  - 焦点环检查：`.dsh-lark-report-head:focus-visible` 与 `.dsh-lark-notify-head:focus-visible` 使用 `outline-offset: -2px`，焦点环绘制在按钮内侧，不会被容器 `overflow: hidden` 截断。
  - 附件按钮焦点环：`.dsh-lark-report-file:focus-visible` 使用 `outline-offset: 1px`，外层 `.dsh-lark-report-files` 拥有 `padding: 8px 14px 12px`，距离容器边缘远大于 3px，不会被截断。
  - 长内容滚动检查：卡片内 `MarkdownText` 的代码块自身负责横向滚动，普通文本使用 `overflow-wrap: anywhere` 自动换行，不受容器 `overflow: hidden` 负面影响。
- **Alternatives Considered**:
  - 在 `-head` 上显式写 `border-radius: var(--dsw-radius-lg) var(--dsw-radius-lg) 0 0` 并在 `:only-child` 写四角圆角：需要维护条件选择器且内圆角半径与外层 `0.5px` 边框之间容易出现细微反锯齿缝隙。

## Decision 3: 保持 TSX DOM 结构不变，更新顶部注释与机制文档

- **Decision**: `src/client/report-card.tsx` 与 `src/client/notify-card.tsx` 的 JSX 结构无需改动（`ReportCard` 展开态任务简介已在 `.dsh-lark-report-head` 内，且点击事件已仅绑定在 `-head` 按钮上），只更新文件顶部注释中“悬停整卡变色”的过时表述，以及 `docs/how-it-works.md` 中两处对应说明。
- **Rationale**: 遵守最小改动原则与宪章「文档结构」同步要求，避免无关重构。
