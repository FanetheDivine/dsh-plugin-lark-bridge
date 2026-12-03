# Phase 0 研究：通知与上报正文支持「引用文本」

**Feature**: `specs/092-notify-body-quote/spec.md`
**Date**: 2026-12-03

## R1 选区来源标记的承载元素

**Decision**: 在两张卡片的正文包裹元素上写 `data-text-interaction-source=""`，卡片其他元素与卡片根元素都不写。

**Rationale**: 宿主 `@deepseek-ai/dsh-client-ui-chat` 用 `closest('[data-text-interaction-source]')` 定位来源容器，选区两端必须落在同一个来源容器内。把标记放在正文包裹层，正文整体成为一个来源，标题与元数据自然落在来源之外。宿主自己的写法同样是空字符串，例如 `ReasoningRow` 的 `data-text-interaction-source={... ? '' : undefined}` 与 `UserContent` 的 `data-text-interaction-source=""`。

**Alternatives Considered**:
- 标记加在卡片根 `section`：整卡（含标题、任务、附件行）都成为来源，引用会把界面标签带进输入框。
- 标记加在 `MarkdownText` 根节点：标记需要宿主组件透传属性，链路不可控。

## R2 引用操作由宿主提供

**Decision**: 插件只提供来源标记，不注册选区交互，也不新增按钮或插入格式。

**Rationale**: 「引用文本」由 `@deepseek-ai/dsh-message-quotes` 注册到 `ctx.uiConversation.interactions`，它读取选区文本并调用输入框的 `insertQuote`，把每行加上 `> ` 前缀。该插件对任意业务来源一视同仁，来源只决定手势能否触发。

**Alternatives Considered**:
- 插件自建选区按钮：重复宿主的定位、可见区裁剪与输入框编码，且同一手势会出现两个入口。

## R3 测试范围与断言方式

**Decision**: 更新 `tests/notify-card.test.ts` 与 `tests/report-card.test.ts`，用现有 SSR 渲染断言 `data-text-interaction-source` 出现且仅出现在正文容器上。

**Rationale**: 两个测试文件已用 `renderToStaticMarkup` 渲染卡片并断言 DOM 属性，新增断言与现有风格一致。宿主侧的选区识别与按钮渲染在宿主包里，插件测试不覆盖。

**Alternatives Considered**:
- 新增独立的标记测试文件：标记属于两个卡片组件的渲染行为，放在各自测试里更贴近。

## R4 文档与 CHANGELOG

**Decision**: `README.md` 通知段补一句正文可引用；`docs/how-it-works.md` 两张卡片段各补选区来源说明；`docs/known-risks.md` 两节补宿主契约风险；push 前补 `CHANGELOG.md` 条目。

**Rationale**: 宪章 III 要求用户可见行为变化更新 README，机制变化更新归属文档；CHANGELOG 按分支规则在 push 时补。

**Alternatives Considered**: 只改 README：卡片机制与风险说明会和实现脱节。

## R5 验证方式

**Decision**: 用 `pnpm format && pnpm check` 验收；不安排实机验证。

**Rationale**: 用户在规格决策 D-004 选择只做单元测试。宿主侧的选区按钮只能在真实 GUI 出现，本轮交付标记与结构，按钮出现由用户自行确认。

**Alternatives Considered**: 实机点选验收：需要用户操作 GUI，与 D-004 的选择不符。

## 结论

无遗留研究项。