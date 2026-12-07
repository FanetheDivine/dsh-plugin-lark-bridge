# Research: 防止调度会话扩大化用户任务

## Decision 1: 提示词修改落点与结构兼容

- **Decision**: 仅修改 `src/sa-dispatch/prompt.ts` 的 `## Start a task` 与 `## Add messages to a task` 两个小节，保持全部 15 个 `##` 小节标题顺序与其他条款不变。
- **Rationale**:
  - 任务扩大化发生在调度会话构造首条 `prompt`（`session_create`）与转发消息（`session_send` / `task_update add_message`）两个环节。
  - `## Start a task` 当前仅要求「leave out conclusions and content from other tasks」，缺少「只写用户原话 + 运行必需事实」「缺失子范围不猜测补全」的直接约束。
  - `## Add messages to a task` 第 66 行 `You may rewrite a user message for clarity when forwarding it` 过于宽泛，需要收紧并补充四类扩大化形态的脱敏英文正反例。
- **Alternatives Considered**:
  - 新增第 16 个独立小节：会打破 `tests/sa-dispatch.test.ts` 的 15 小节顺序约定且将消息写作约束分散到两处，已放弃。

## Decision 2: 既有断言兼容与新测试覆盖策略

- **Decision**: 保留 `tests/sa-dispatch.test.ts` 除第 473-478 行以外的全部既有断言；将第 473-478 行的重写断言更新为「默认原样保留用户原话 + 必需事实（路径、环境、链接），仅允许最小化清晰整理，禁止扩大范围」，并新增用例断言 `## Start a task` 的首条 prompt 约束、不补全子范围规则与四类正反例。
- **Rationale**:
  - 宪章原则 II 要求测试验证真实行为并同步覆盖代码变更。
  - 保留 `"The prompt holds only this task's request"`、`"leave out conclusions and content from other tasks"`、`"user's own words pass through as they are"`、`"never add anything the user did not describe"`、`"never widen the scope of the user's question or request"` 等已有核心句，最小化对历史断言的破坏。
- **Alternatives Considered**:
  - 保留旧版 `You may rewrite a user message for clarity when forwarding it` 原句不变：与用户确认的 D-003 方案 A 冲突，且会削弱反扩大化效果，已放弃。

## Decision 3: 四类正反例的脱敏通用化写法

- **Decision**: 在 `## Add messages to a task` 使用紧凑的 `Good:` / `Bad:` 对照形式，用脱敏通用英文覆盖全部四类形态：
  1. 动作升级：只要求先分析 bug，不得追加代码入口、影响范围或修复思路。
  2. 范围外扩：只要求查云端版本是否上线，不得枚举多个未提及的服务名或夹带其他任务的改动。
  3. 擅自加验收/核对项：只要求查前端是否发版，不得追加各环境版本/发布时间/构建标识/与其他分支或前序改动的比对。
  4. 过度扩写输出结构：只要求调研插件进度、可配置项与交互形式，不得追加来源链接或额外平台维度等未要求的结构约束。
- **Rationale**:
  - 满足宪章原则 V（公开引用，不泄露私有项目或内部服务名）。
  - 与 `SA_DISPATCH_PROMPT` 既有英文祈使句风格一致，正反例直接映射真实失效模式。
- **Alternatives Considered**:
  - 仅写抽象规则不写例子：082 与 094 迭代实践已证明抽象禁令难以阻止模型借清晰之名扩写，已放弃。

## Decision 4: 归属文档与变更记录同步范围

- **Decision**: 同步更新 `docs/how-it-works.md`（第 258 行调度写入约束说明）、`docs/known-risks.md`（第 173 行与第 196 行提示词边界风险说明）与 `CHANGELOG.md`（新增 `## Unreleased` 条目）。不修改 `README.md`（用户配置与使用入口未变化）。
- **Rationale**: 严格遵守宪章原则 III 的文档归属与单一来源规则。
- **Alternatives Considered**: 在 `README.md` 重复写提示词细节：违反原则 III「`README.md` 省略实现细节」且造成复述，已放弃。
