# Research: 调度会话列举任务始终使用有序列表

## Repository Findings

- 调度会话系统提示词定义在 `src/sa-dispatch/prompt.ts` 的 `SA_DISPATCH_PROMPT`，由 `src/sa-dispatch/index.ts` 通过 `dispatchCtx.systemPrompt.section` 注册为 `sa-dispatch:instructions` 段（`order: 700`）。
- `SA_DISPATCH_PROMPT` 的 `## Reply style` 小节（第 4–9 行）规定向用户回复的格式规则，包括只给结论、保持简短、仅在无法行动时询问，以及以 `"<title> (<task id>)"` 形式提及任务；当前该小节及 `## Answer questions about DSH yourself`、`## Choose tasks` 等小节均未规定列举任务时的列表形式。
- `src/reminder.ts` 的 `BRIDGE_REMINDER` 是面向所有桥接会话的通用提醒，而本次需求明确指向「调度会话的系统提示词」，对应 `src/sa-dispatch/prompt.ts`。
- 归属文档：`docs/how-it-works.md` 第 244–246 行描述 `SA-调度会话` 系统提示词的回复与任务展示规则，`README.md` 不涉及提示词的列表排版细节。
- `.specify/constitution.md` 约束：
  - 原则 II：禁止测试静态文案与提示词原文；保持 `tests/sa-dispatch.test.ts` 既有小节标题与注册验证继续通过，并由 `pnpm format && pnpm run full-check` 覆盖构建与全量产物校验；本变更仅调整提示词文本，不涉及前端 UI、DOM、宿主装载或前后端通信，不触发隔离实机测试。
  - 原则 III：`docs/how-it-works.md` 同步记录该提示词规则。
  - 原则 IV：交付门禁为 `pnpm format && pnpm run full-check`。
  - 原则 V：全部跟踪文件仅使用仓库内相对路径或公网 URL。

## Technical Decisions

### Decision 1: 规则归属小节与范围边界

- **Decision**: 在 `src/sa-dispatch/prompt.ts` 的 `## Reply style` 小节末尾新增一条要求：向用户列举任务时始终使用有序列表（`1., 2., 3., ...`），保持 `src/reminder.ts` 不变。
- **Rationale**: `## Reply style` 统领调度会话对用户的全部输出格式（含任务提及格式 `<title> (<task id>)`），覆盖回答任务列表/状态查询、列出待建任务与请求澄清模糊任务等所有列举场景；需求限定修改调度会话系统提示词，不扩散到通用桥接提醒。
- **Alternatives considered**: 仅写入 `## Answer questions about DSH yourself` 会遗漏多任务澄清或待建任务汇总场景；同步修改 `src/reminder.ts` 会影响非调度桥接会话，超出需求范围，均不采用。

### Decision 2: 测试与文档同步策略

- **Decision**: 遵循宪章原则 II，不在 `tests/sa-dispatch.test.ts` 新增提示词原文字符串断言；同步更新 `docs/how-it-works.md` 与 `CHANGELOG.md`，并通过 `pnpm format && pnpm run full-check` 完成全量校验。
- **Rationale**: 宪章原则 II 明确禁止测试提示词原文；既有的提示词小节顺序与 `sa-dispatch:instructions` 注册测试、`dist-freshness` 与 `package-pack` 回归测试已覆盖构建产物与注册链路。
- **Alternatives considered**: 在 `tests/sa-dispatch.test.ts` 中新增 `expect(reply).toContain(...)` 断言提示词新增句，但违反宪章 v3.0.0 原则 II，因此不采用。
