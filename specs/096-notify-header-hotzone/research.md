# Phase 0 Research: lark_notify 卡片头部整区热区与链接悬停下划线

**Feature**: `specs/096-notify-header-hotzone/spec.md` | **Date**: 2026-12-07

## Decision: 折叠事件挂在 header 容器上

- **Decision**: 折叠 `onClick` 从标题行按钮 `.dsh-lark-notify-head` 上移到 `.dsh-lark-notify-header`，标题行仍是原生 `button`，只保留 `aria-expanded`、`aria-label` 与焦点。
- **Rationale**: header 内任意子元素的点击都会冒泡到容器，一处处理器即可覆盖标题行、标签、状态标签、只读文本与空白。原生按钮的 Enter/Space 派发 click 并冒泡，键盘路径不变（FR-007）。按钮上重复挂处理器会导致一次点击切换两次。
- **Alternatives Considered**:
  - 保留按钮处理器并在 header 按 `event.target` 判定：需要维护交互元素白名单，容易漏判。
  - 把 header 改成 `role="button"` 并移除内部按钮：任务/会话链接会嵌在 button 语义内，违反可交互元素嵌套约束，也丢失原生键盘行为。

## Decision: 链接以 `stopPropagation` 阻断折叠

- **Decision**: 任务链接与会话链接的 `onClick` 先调用 `event.stopPropagation()`，再调用 `openSession`。
- **Rationale**: 阻断点与「此点击属于跳转」的语义在同一处，header 处理器无需感知链接。
- **Alternatives Considered**: header 处理器检查 `closest('button')`；判定分散在容器上，且状态标签这类非交互元素仍需放行，规则更绕。

## Decision: 悬停高亮由 `.dsh-lark-notify-header` 承载

- **Decision**: hover 背景与 `cursor: pointer` 从 `.dsh-lark-notify-head` 移到 `.dsh-lark-notify-header`，规则置于 `@media (hover: hover)`；背景过渡 `0.1s` 同步移到 header，`prefers-reduced-motion: reduce` 下关闭。
- **Rationale**: 反馈范围与点击热区一致（FR-002）；header 无横向内边距，背景自然铺满整块；卡片容器 `overflow: hidden` 裁切顶部圆角。标题行保留自身内边距，去掉重复的 hover 规则避免两层背景叠加。
- **Alternatives Considered**: 用 `::before` 覆盖层绘制背景；层级与裁切更复杂，不带来收益。

## Decision: 会话链接与附件链接样式拆分

- **Decision**: 断开 `.dsh-lark-notify-session-link` 与 `.dsh-lark-notify-attachment-link` 的常显下划线共用声明。附件链接保持常显下划线（行为不变），会话链接默认无下划线，悬停下划线写在 `@media (hover: hover)` 内，键盘焦点加 `:focus-visible` 焦点环。
- **Rationale**: 需求只改任务/会话链接（FR-004、FR-010）；附件在 footer，不属于 header 热区，改动会波及未要求的交互。触屏无悬停时无下划线，符合 D-004。
- **Alternatives Considered**: 两个链接都改为悬停下划线；会削弱附件行的可点击识别，超出需求。

## Decision: 焦点环沿用卡片既有令牌

- **Decision**: 会话链接 `:focus-visible` 使用 `--dsw-focus-ring-width` / `--dsw-focus-ring-color` / `--dsw-state-business-primary`，`outline-offset: 1px`。
- **Rationale**: 与 `.dsh-lark-report-file:focus-visible` 同款，标题行沿用 `-2px` 内缩；不新增视觉体系。
- **Alternatives Considered**: 焦点时也加下划线；与 D-003 选择不符。

## Decision: 测试覆盖行为与样式两层

- **Decision**: `tests/notify-card.test.ts` 用 jsdom 挂载验证点击位置与折叠状态、链接阻断；`tests/card-styles.test.ts` 读取 CSS 文本断言 hover 承载元素、媒体查询包裹、下划线归属与焦点环。
- **Rationale**: 单元测试无法求值 CSS 媒体查询，仓库已有 CSS 文本断言先例（`cssOf` / `ruleOf` / `rulesWithAll`）。
- **Alternatives Considered**: 只测行为；无法回归「触屏不下划线」与「标题行不再自带 hover」。

## Decision: 文档同步

- **Decision**: 更新 `README.md` 一行卡片交互描述、`docs/how-it-works.md` 的卡片段落（悬停范围、链接样式）、`CHANGELOG.md` 的 `[Unreleased]` 一条。
- **Rationale**: 用户可见行为变化更新 README，机制描述归 `how-it-works.md`，宪章 III 的单一归属规则。
- **Alternatives Considered**: 只在 CHANGELOG 记录；违反宪章 III 的同步要求。

## 未决研究项

无。全部实现选择可由仓库现状与已批准的规格推出。