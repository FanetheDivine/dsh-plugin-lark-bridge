# Research: 调度会话转发用户消息的重写边界

## R-001 规则落点与作用范围

- Decision: 将重写边界规则放在 `src/sa-dispatch/prompt.ts` 的 `## Add messages to a task` 小节，紧跟现有写入内容约束，同口径作用于 `session_create` 的 `prompt`、`session_send` 的 `text` 与 `task_update` 的 `add_message`。
- Rationale: `## Add messages to a task` 第 63-64 行已经是调度会话向任务会话写入与记录消息内容的集中约束处（明确写明 `This applies to session_create's prompt, session_send's text, and task_update add_message alike.`）。
- Alternatives Considered: 单独新建小节或仅写在 `Start a task`。拒绝：会破坏现有 15 个小节的顺序断言（`tests/sa-dispatch.test.ts` 第 356 行），或遗漏 `session_send` / `task_update`。

## R-002 英文提示词措辞与既有断言兼容

- Decision: 在 `## Add messages to a task` 新增一条祈使句规则：`You may rewrite a user message for clarity when forwarding it, but never add anything the user did not describe and never widen the scope of the user's question or request.` 同时保留现有第 63-64 行原文。
- Rationale:
  1. 与 `SA_DISPATCH_PROMPT` 短句、祈使、直接陈述边界的英文风格一致。
  2. 精准表达三项核心要求：允许为清晰而适当重写（`rewrite a user message for clarity`）、不得添加用户没描述的东西（`never add anything the user did not describe`）、不得扩充用户提问或请求的范围（`never widen the scope of the user's question or request`）。
  3. 保留第 64 行的 `"The user's own words pass through as they are"`，使 `tests/sa-dispatch.test.ts` 既有断言全部保持通过。
- Alternatives Considered: 删改第 64 行原句。拒绝：D-002 已确认保留原句与既有测试断言。

## R-003 测试与文档同步范围

- Decision:
  1. `tests/sa-dispatch.test.ts`：新增测试断言，验证 `section('Add messages to a task')` 包含允许重写、不添加未描述内容、不扩充提问范围的表述。
  2. `docs/how-it-works.md`：在「调度服务与预设叠加」小节的转发消息说明处同步补充重写边界。
  3. `docs/known-risks.md`：在「任务归类与结束」或「被管理会话与调度消息」处补充重写边界同样依赖调度模型遵守提示词。
  4. `CHANGELOG.md`：在 `## Unreleased` 下补充条目。
- Rationale: 符合宪章原则 II（测试同步）与原则 III（文档结构）。
- Alternatives Considered: 修改 `README.md`。拒绝：`README.md` 面向插件用户介绍安装与基础功能，不描述调度提示词细则。
