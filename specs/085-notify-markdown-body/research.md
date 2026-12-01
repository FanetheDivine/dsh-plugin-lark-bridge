# Research: 通知正文渲染 Markdown

## R1 GUI 正文渲染组件

**Decision**: 在 `src/client/notify-card.tsx` 用宿主 `@deepseek-ai/dsh-client-ui-primitives` 的 `MarkdownText`，`variant="compact"`，与 `report-card.tsx` 同一用法；`labels` 用 `useMemo` 按当前翻译座构造。

**Rationale**: 上报卡片已用该组件与变体，两处正文观感自然一致；插件不引入新依赖，`MarkdownText` 已由宿主 `PLATFORM_MODULES` 提供。

**Alternatives considered**:

- 自写 Markdown 渲染：需引入解析器，违反「`dist/client.js` 只引用 `PLATFORM_MODULES`」约束。
- 用 `variant="body"`：正文排版比上报正文更大，与卡片 13px 字号不匹配。

## R2 字典键

**Decision**: 新增 `notify.copy`（复制）、`notify.copied`（已复制）、`notify.footnotes`（脚注）三个键，`zh`/`en` 两份同步。

**Rationale**: `MarkdownText` 的 `labels` 必填代码块复制文案与脚注文案。上报卡片按卡片前缀独立命名（`report.copy` 等），通知卡片沿用同一约定，避免两处文案互相牵连。

**Alternatives considered**:

- 复用 `report.copy` 等键：键名与卡片不对应，后续调整上报文案会连带改动通知。

## R3 正文区样式

**Decision**: `.dsh-lark-notify-body` 与 `.dsh-lark-report-body` 规则对齐：`min-width: 0`、`padding: 8px 14px 12px`、`border-top: 0.5px solid var(--dsw-alias-border-l2)`、`color: var(--dsw-alias-label-primary)`、`overflow-wrap: anywhere`；删掉 `white-space: pre-wrap`；新增 `.dsh-lark-notify-body > [data-markdown-variant="compact"]` 覆盖规则。

**Rationale**: `pre-wrap` 与 Markdown 结构冲突，空行会被额外撑开；宿主在 compact 变体根节点写三级色，卡片内需显式取回主前景色，与上报正文同一条理由。

**Alternatives considered**:

- 保留 `pre-wrap`：段落间距被空白撑大，列表缩进异常。

## R4 飞书文本模式的发送参数

**Decision**: 文本模式改用 `lark-cli im +messages-send|+messages-reply ... --markdown -`，正文仍经 stdin 传入；卡片模式保持 `--msg-type interactive --content -`。

**Rationale**: lark-cli 1.0.98 的 `+messages-send` 与 `+messages-reply` 都提供 `--markdown`，内部转 `msg_type=post` 并在 `content` 里放单个 `md` 标签，飞书据此渲染粗体、列表、代码块与链接。一个调用只允许一个内容参数，因此同一调用不同时给 `--text`。

**Alternatives considered**:

- 手工构造 `post` JSON 走 `--content`：需要自己拼 `zh_cn` 结构与转义，lark-cli 已提供等价转换。
- 改用卡片承载：文本模式会变成卡片外观，与 `mode: "card"` 的差异消失。

## R5 超长正文的判定与卡片形态

**Decision**: 文本模式正文（含首行任务名）字符数超过 `MAX_MESSAGE_CHARS`（15 000）时改发卡片：`body.elements` 直接放一个 `markdown` 元素，不带 `collapsible_panel`；标题取正文第一个非空行，压成单行并截到 200 字符；体积超过 `CARD_BYTE_LIMIT`（28 000 字节）时沿用 `pack` 在段落边界拆成多张，标题带「（i/n）」。

**Rationale**: 用户要看到全文，折叠条只是多一层点击；去掉面板后卡片结构与现有 `buildCards` 只差 `body.elements` 一层，拆分与字节预算逻辑全部复用。字符数阈值与现有文本模式保持一致，不新增常量。

**Alternatives considered**:

- 保留 `collapsible_panel` 且 `expanded: true`：面板头文案「展开完整内容」与展开态矛盾，需要额外改文案与结构。
- 按字节判定阈值：文本模式现状按字符数，飞书 post 长度限制未在 CLI 文档中给出确定值，改用字节会让判定标准两套并存。

## R6 卡片构建函数

**Decision**: `src/notify-card.ts` 增加一个开关型选项，让同一套拆分逻辑产出「无折叠面板」的正文卡片；现有 `buildCards` 的默认行为（折叠面板、`expanded: false`）不变。

**Rationale**: 两种卡片只在 `body.elements` 与默认展开态上不同，拆分、字节预算、标题序号应当只有一份实现。

**Alternatives considered**:

- 新建第二个构建函数：拆分逻辑重复，超长边界行为容易分叉。

## R7 测试策略

**Decision**:

- `tests/tools.test.ts`：断言文本模式调用参数为 `--markdown`（不再是 `--text`）；断言含 `task_id` 时正文为「任务名 + 空行 + 正文」；断言超过 15 000 字符时改为 `--msg-type interactive`，卡片 JSON 无 `collapsible_panel`、标题为首行截断。
- `tests/notify-card-builder.test.ts`：覆盖无面板卡片的标题截断与拆分。
- `tests/notify-card.test.ts`：正文改为断言 Markdown 元素结构（标题、列表、代码块、加粗），断言正文区点击不改变展开态。
- `tests/card-styles.test.ts`：断言通知正文区与上报正文区的内边距、分隔线、前景色规则一致，且存在 compact 变体覆盖规则，`white-space: pre-wrap` 已移除。
- 不做实机验证（D-009）。

**Rationale**: 飞书渲染在 lark-cli 内完成，插件侧可断言的是调用参数与卡片 JSON；`MarkdownText` 由宿主提供，组件测试只需确认正确的 props 与结构进入 DOM。

**Alternatives considered**:

- 实机发送验证：需要真实凭据，用户已选择本轮不做。

## R8 文档同步

**Decision**: 更新 `docs/how-it-works.md` 的 `lark_notify` 发送与卡片段落；`README.md` 若有工具能力描述同步一句；`CHANGELOG` 在 push 前补条目。

**Rationale**: 宪章要求用户可见行为变化更新 README，机制变化更新归属文档，非 main 分支在 push 或 merge 时补 CHANGELOG。

**Alternatives considered**: 无。
