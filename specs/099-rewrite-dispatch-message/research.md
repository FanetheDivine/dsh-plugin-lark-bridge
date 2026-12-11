# Research: 调度会话派发消息剥离元信息与重写口语化请求

## 1. 现行提示词导致原样转发的根因

- **Decision**: 清除 `SA_DISPATCH_PROMPT` 中五处强调「保留用户原话 / 原样透传」的措辞，统一替换为「先剥离调度元信息，再将口语化表达重写为清晰、书面化、直接面向任务会话的任务指令，同时严格守住原始范围」。
- **Rationale**: `src/sa-dispatch/prompt.ts` 第 35-36 行与第 66-68、74 行连续使用 `the user's own words`、`pass the user's own words straight to the task session as they are`、`Keep the user's own words by default`、`Limit edits to minimal cleanup` 与 `pass through as they are`，模型为避免违背原话约束而直接照搬整条飞书消息（包括「复杂任务」「某工作区新开任务」等调度元信息与口语表达）。
- **Alternatives Considered**: 仅增加一条「剥离元信息」子句而保留「默认原样透传」基调。该方案仍会在提示词内部产生冲突，模型在面对口语化句子时仍倾向照搬原文。

## 2. 兼顾「口语重写」与「防止扩大化任务」的写法

- **Decision**: 明确区分「表达形式重写（清晰、书面、去口语、去调度元信息）」与「语义范围守恒（不升级动作、不外扩范围、不枚举未指定子服务、不加验收清单、不强加输出结构、缺失子范围交由任务会话确认）」，保留 097 的四类反扩大化正反例，并新增一条带「原样照搬反例」和「扩写反例」的双反例对照示例。
- **Rationale**: 单一反例只能挡住一边（只放反扩写例子会让模型不敢重写；只放重写例子会让模型过度发散）。同一示例同时给出 Good、Bad (raw verbatim with metadata) 与 Bad (scope expanded)，能把模型准确锚定在「清晰重写且不扩界」的中间区间。
- **Alternatives Considered**: 仅用文字规则说明而不增加双反例对照。历史经验（094、097）表明具体正反例对提示词遵循率提升最明显。

## 3. 转发多条飞书消息保留原始 `message_id`

- **Decision**: 在 `## Start a task` 与 `## Add messages to a task` 的必需事实清单中纳入转发消息记录的原始飞书 `message_id`，并在 `## Add messages to a task` 单列转发对话与引用背景的处理条目：提炼简洁客观背景事实、保留链接/路径/实体标识、去除无关寒暄、不编造事实，且对 `<forwarded_messages>` 保留原始飞书 `message_id`（含可能带图片或附件的消息 id），便于任务会话按需查阅原消息。
- **Rationale**: `src/bridge.ts`（第 102 行）与 `src/reminder.ts`（第 28 行）以 `<forwarded_messages message_id="<id>"/>` 表达合并转发记录，调度会话读出文字后若丢弃 `message_id`，任务会话就无法追溯其中的图片或附件。
- **Alternatives Considered**: 在插件运行期自动把 `<forwarded_messages>` 拼接进任务消息。这超出本次纯提示词缺陷修复范围，且需要改动消息投递契约。

## 4. 测试与文档同步范围

- **Decision**: 同步更新 `tests/sa-dispatch.test.ts`（更新第 473-520 行受影响的旧断言并补充新规则与负向断言，保证无残留 `Keep the user's own words by default` 等旧表述）、`docs/how-it-works.md`（第 258 行）、`docs/known-risks.md`（第 173、196 行）与 `CHANGELOG.md`（新增 `## Unreleased` 节与条目）。
- **Rationale**: 遵守宪章 II、III、IV，且 `CHANGELOG.md` 在 v0.4.21 发布归档后当前仅含 `# Changelog` 标题，需新建 `## Unreleased` 小节记录本次修复。
- **Alternatives Considered**: 跳过 `known-risks.md` 更新。但 `known-risks.md` 第 173 与 196 行仍写着「只传用户原话」「按原话直派」，不更新会与 `how-it-works.md` 及提示词矛盾。
