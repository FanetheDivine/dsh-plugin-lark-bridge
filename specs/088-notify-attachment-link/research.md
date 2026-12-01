# Phase 0 研究：通知卡片附件链接

**Feature**: `specs/088-notify-attachment-link/spec.md`
**Date**: 2026-12-01

## R1 卡片数据保存原始路径

**Decision**: `NotifyCardData.attachments` 保存调用参数里的原始附件路径；界面用 `fileNameOf` 取文件名。

**Rationale**: 打开文件需要路径，显示需要文件名。`report-node.ts` 已按同一分工处理上报文件：节点数据保存完整路径，`ReportCard` 用 `baseName` 显示。卡片数据由 `tool/call` 参数实时解析生成，不写入会话日志，字段语义变化不影响历史会话。

**Alternatives Considered**:
- 新增 `attachmentPaths` 字段、保留 `attachments` 文件名：同一份数据存两遍，两个字段可能不一致。
- 解析时存绝对路径：宿主 `openFile` 已经按会话工作目录解析相对路径，提前解析会改变宿主的解析基准。

## R2 打开能力来自宿主 Chat 节点属性

**Decision**: `NotifyCard` 声明可选属性 `openFile?: (path: string) => void`，由宿主传入。

**Rationale**: 宿主装配 `conversation.chat.node` 组件时传入 `ChatNodeOwnerProps`，其中包含 `cwd` 与 `openFile`。`ReportCard` 已用同一属性打开上报文件，证明链路可用。宿主 `openFile` 会构造会话文件地址并交右侧栏打开，右栏自行展开并对同一文件去重聚焦。

**Alternatives Considered**:
- 插件注入 `ctx.sidebarRight` 自行拼地址：需要重复宿主的路径解析与地址构造规则，多一份与宿主实现耦合的代码。
- 打开系统默认程序：与需求「在右侧打开」不符。

## R3 附件用按钮承载

**Decision**: 每项附件渲染为 `<button type="button">`，`openFile` 缺席时 `disabled`。

**Rationale**: 按钮自带键盘激活与可访问语义，与上报卡片文件行同构。会话链接同为按钮，两者外观与行为一致。

**Alternatives Considered**:
- `<a>` 链接：没有可用的 `href`，需要自行拦截点击。

## R4 样式复用会话链接规则

**Decision**: 把 `.dsh-lark-notify-attachment-link` 并入 `.dsh-lark-notify-session-link` 已有的规则与悬停规则，删除 `.dsh-lark-notify-attachment` 文本规则。

**Rationale**: 同一选择器组保证两处链接的颜色、下划线、悬停与换行行为始终一致，样式测试可直接断言共享规则。

**Alternatives Considered**:
- 新增一套与链接相同的声明：两处声明会各自漂移。

## R5 字典键

**Decision**: 新增 `notify.openAttachment`（`打开附件` / `Open attachment`），并加入组件的英文回退表。

**Rationale**: 与会话链接的 `notify.openSession` 对称，供 `aria-label` 使用。

**Alternatives Considered**: 复用 `notify.attachments` 作为 `aria-label`：不说明动作。

## R6 测试范围

**Decision**: 更新 `tests/notify-node.test.ts`、`tests/notify-card.test.ts`、`tests/card-styles.test.ts`。

**Rationale**: 三个文件分别覆盖数据解析、组件行为与样式规则，其余测试不涉及附件行。

**Alternatives Considered**: 新增独立测试文件：附件行的行为属于现有卡片的测试范围。

## R7 文档与 CHANGELOG

**Decision**: 更新 `README.md` 通知段、`docs/how-it-works.md` 的通知卡片段与 `docs/known-risks.md` 的通知附件段；push 前补 `CHANGELOG.md` 条目。

**Rationale**: 宪章 III 要求用户可见行为变化更新 README，机制变化更新归属文档；CHANGELOG 在非 `main` 分支于 push 时补条目。

**Alternatives Considered**: 只改 README：卡片机制说明会与实现不一致。

## R8 实机验证

**Decision**: `pnpm build` 后用真实宿主打开的 GUI 点击附件，确认右侧栏打开且样式与会话链接一致。

**Rationale**: 宿主装配、右栏展开与文件预览都在宿主内部，单元测试只能断言插件发出的调用。

**Alternatives Considered**: 只跑单元测试：无法确认宿主链路。

## 结论

无遗留研究项。全部实现选择由仓库事实与用户「按原生 DSH 最朴素方法」的指示确定。