# Feature Specification: 防止调度会话扩大化用户任务

**Feature Branch**: `fix/097-dispatch-scope-guard`

**Created**: 2026-12-07

**Status**: Waived

**Input**: User description: "改一下调度会话的系统提示词。现在调度会话很容易扩大化用户的任务"

## Open Decisions

无。

## Clarifications

### Session 2026-12-07

- (探索发现) 调度会话系统提示词定义在 `src/sa-dispatch/prompt.ts` 的 `SA_DISPATCH_PROMPT`，由 `src/sa-dispatch/index.ts` 通过 `systemPrompt.section` 注册（order 700）。
- (探索发现) 082 与 094 两次迭代已在 `## Add messages to a task`（第 65-68 行）加入过一条泛化规则：`You may rewrite a user message for clarity when forwarding it, but never add anything the user did not describe and never widen the scope of the user's question or request.`；但 `## Start a task`（第 35 行）仅写了 `The prompt holds only this task's request; leave out conclusions and content from other tasks.`，未对首条 `prompt` 的防扩大化做专门约束。
- (探索发现) `tests/sa-dispatch.test.ts`（第 359-662 行）严格断言 `SA_DISPATCH_PROMPT` 的 15 个 `##` 小节标题顺序以及各小节既有核心英文句，包括第 473-478 行对转发重写规则的断言；修改时需协调既有断言与新增断言。
- (探索发现) 归属文档 `docs/how-it-works.md`（第 258 行）与 `docs/known-risks.md`（第 173 行、第 196 行）记录了调度提示词转发重写与任务范围约束，变更需按宪章同步更新这些文档及 `CHANGELOG.md`。
- [D-001] Q: 你实际遇到的「调度会话扩大化用户任务」主要表现在哪些场景？ -> A: 覆盖全部四类形态（A 动作升级：只要求分析问题却追加修复思路/代码修改；B 范围外扩：只查前端或查版本是否上线却擅自枚举多个服务、跨任务拼凑其他任务的改动细节；C 擅自加验收或核对清单：自行附加版本/构建时间/分支落差等未要求项；D 过度扩写输出结构：给调研提问强加来源链接、额外覆盖维度等未要求的结构要求）。明确要求：写入任务会话的 prompt 只能包含「用户原话 + 任务运行必需的事实（路径、环境、链接）」，并在提示词中为上述四类形态各提供一条正反例。
- [D-002] Q: 当用户原话缺少具体子范围时，调度会话应如何处理？ -> A: 按用户原话直接派发给任务会话（绝不自行猜测、枚举子服务或补清单），由任务会话自行确认或回报提问；调度会话仅在工作区或任务归属不明时先问用户。
- [D-003] Q: 针对 `SA_DISPATCH_PROMPT` 第 66 行既有的 `You may rewrite a user message for clarity when forwarding it` 许可，如何调整尺度？ -> A: 收紧为默认原样保留用户原话 + 任务运行必需事实（路径、环境、链接），仅允许最小化清晰整理（如去掉只给调度看的话或补齐引用指代），严禁借清晰之名扩写、枚举清单、追加核对/输出要求或升级动作，并同步更新 `tests/sa-dispatch.test.ts` 对应断言。
- [D-004] Q: 本次提示词改动的落点范围是否聚焦在 `## Start a task` 与 `## Add messages to a task`（保持 15 个小节标题顺序不变）？ -> A: 聚焦 `## Start a task` 与 `## Add messages to a task`（统一约束 `session_create`、`session_send` 与 `task_update add_message`），保持既有 15 个 `##` 小节标题顺序与无关条款不变。
- [D-005] Q: 写入 `SA_DISPATCH_PROMPT` 的四类正反例应使用脱敏通用英文案例还是保留内部项目名？ -> A: 使用脱敏后的通用英文案例，完整对应四类真实案例形态，符合全英文提示词风格与公开仓库定位。

## Review Record

- 2026-12-07 | Decision: Waived | Scope: current full document | Open items: none | Risks: 范围约束与反扩大化依赖调度会话模型遵守系统提示词，插件不做运行期自然语言审查或拦截 | Reason: 用户确认 D-001 ~ D-005 全部按推荐方案落地，并授权直接实现、建 PR 与合并

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 新建任务时忠实保持用户原始范围 (Priority: P1)

用户通过飞书发来一条任务请求，调度会话识别目标工作区并创建任务会话。调度会话写入新任务会话首条提示（`prompt`）的内容只包含用户原话与任务运行必需的事实（路径、环境、链接），严格忠实于用户实际要求的范围与动作类型。当用户原话缺少具体子范围时，调度会话直接按原话派发，由任务会话自行确认或回报提问，绝不自行猜测枚举或扩写。

**Why this priority**: 新建任务时的首条 `prompt` 直接决定任务会话的执行方向，是调度会话最容易扩大化任务的高发入口。

**Independent Test**: 检查 `SA_DISPATCH_PROMPT` 的 `## Start a task` 小节与单元测试断言，确认首条 `prompt` 明确限定只能包含用户原话与必需事实（路径、环境、链接），且缺失子范围时不自行猜测补全。

**Acceptance Scenarios**:

1. **Given** 用户发送「看前端是否已发版」或「看云端版本是否上线」等简短指令，**When** 调度会话准备调用 `session_create` 撰写 `prompt`，**Then** 提示词要求只传用户原话与必需事实，禁止擅自枚举多个子服务、跨任务拼凑其他任务的改动、或追加版本对比/构建标识等未要求核对项。
2. **Given** 用户只要求「先分析这个 bug」或提出调研问题，**When** 调度会话撰写 `prompt`，**Then** 提示词禁止将分析升级为修复思路/修改代码，也禁止给调研问题追加来源链接或额外维度等未要求的结构要求。

---

### User Story 2 - 转发与追加消息时收紧改写尺度并给出四类正反例 (Priority: P1)

调度会话在 `session_create` 的 `prompt`、`session_send` 的 `text` 与 `task_update` 的 `add_message` 中写入用户任务内容时，默认原样保留用户原话与任务运行必需事实（路径、环境、链接），仅允许最小化清晰整理（如去掉只面向调度的指示词或补齐引用指代），严禁借清晰之名扩写任务、升级动作、外扩范围、附加核对清单或强加输出格式。提示词针对动作升级、范围外扩、擅自加验收清单与过度扩写结构四类典型形态各提供一条脱敏通用英文正反例。

**Why this priority**: 既有 `rewrite a user message for clarity` 许可过宽且缺少具体反例，导致模型在多轮转述和首次派发时反复把简短指令扩写成重型任务书。

**Independent Test**: 检查 `SA_DISPATCH_PROMPT` 的 `## Add messages to a task` 小节与 `tests/sa-dispatch.test.ts` 断言，确认重写尺度已收紧，且包含四类扩大化形态的完整正反例。

**Acceptance Scenarios**:

1. **Given** 调度会话需要将用户消息写入 `session_create`、`session_send` 或 `task_update add_message`，**When** 模型阅读 `## Add messages to a task`，**Then** 提示词明确要求内容只能包含用户原话与任务运行必需事实（路径、环境、链接），仅允许最小化整理，严禁扩写或追加未要求项。
2. **Given** 模型面对查发版、查服务上线、分析 bug 或调研问题四类常见任务，**When** 模型对照提示词中的正反例，**Then** 提示词清楚展示四类「正确写法 vs 错误扩写」的脱敏通用英文对比，阻止模型擅自加戏。

---

### User Story 3 - 测试与归属文档同步更新 (Priority: P2)

维护者在修改调度会话系统提示词后运行测试套件并查阅文档，测试明确覆盖反扩大化规则与四类正反例，`docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md` 同步反映最新约束。

**Why this priority**: 遵守项目宪章对测试同步、文档归属与质量门禁的要求，防止后续改动无意回退规则。

**Independent Test**: 运行 `pnpm format && pnpm full-check`，验证 `tests/sa-dispatch.test.ts` 与打包产物测试全部通过，归属文档内容与源码一致。

**Acceptance Scenarios**:

1. **Given** `src/sa-dispatch/prompt.ts` 完成更新，**When** 运行 `pnpm full-check`，**Then** `tests/sa-dispatch.test.ts` 保留全部 15 个小节顺序与核心既有断言，新增断言覆盖硬约束、不补全子范围规则及四类正反例，且构建与产物测试通过。
2. **Given** 规则完成落地，**When** 查阅 `docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md`，**Then** 文档与变更记录均准确反映本次防扩大化提示词规则。

---

### Edge Cases

- 用户明确要求做大范围操作（例如排查多个指定服务、给出修复方案、附来源链接、提交并建 PR）时，调度会话按用户原话如实转达，不得擅自缩减用户明确提出的要求。
- 用户口语化消息中包含只给调度看的话（如「新开任务」「继续」）或指代前文引用时，调度会话可做最小化清理或补齐明确指代，但不得新增任何未提及的动作、检查项或目标。
- 任务运行必需的具体事实（如本地文件路径、报告/附件路径、环境标识、具体链接）在需要时保留在 prompt 中，同时继续严格排除所有调度侧元信息与故障前情（429、用户停止、模型切换、工作区/会话 id 等）。
- 收到任务会话上报且内容不够清晰时，既有的重发状态请求机制保持不受影响。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `SA_DISPATCH_PROMPT` 的 `## Start a task` 与 `## Add messages to a task` MUST 明确规定：写入任务会话的文本（`session_create` 的 `prompt`、`session_send` 的 `text`、`task_update` 的 `add_message`）只能包含**用户原话**与**任务运行必需的事实（路径、环境、链接）**，禁止扩大化用户任务范围。
- **FR-002**: `SA_DISPATCH_PROMPT` MUST 明确规定当用户原话未指定具体子范围或细节时，直接按用户原话派发，绝不自行猜测、枚举子服务/检查清单或替用户补全范围，由任务会话自行确认或回报提问；调度会话仅在工作区或任务归属不明时先问用户。
- **FR-003**: `SA_DISPATCH_PROMPT` MUST 收紧既有重写许可：默认原样保留用户原话，仅允许最小化清晰整理（如剥离仅给调度看的指令词、补齐引用指代），严禁借清晰之名扩写、拆解子任务、补充验证/验收步骤、强加输出结构或升级动作级别。
- **FR-004**: `SA_DISPATCH_PROMPT` MUST 在 `## Add messages to a task` 中给出覆盖四类扩大化形态的脱敏通用英文正反例（每类一条 Good / Bad 对照）：
  1. 动作升级（用户只要求先分析 bug，不得追加影响范围或修复方案）；
  2. 范围外扩（用户只查云端版本是否上线，不得自行枚举多个具体服务名或夹带其他任务的改动）；
  3. 擅自加验收清单（用户只查前端是否发版，不得追加各环境版本号/构建时间/与其他分支或历史改动比对）；
  4. 过度扩写结构（用户询问功能现状与配置交互，不得追加来源链接或额外维度等未要求的输出结构约束）。
- **FR-005**: 修改 MUST 聚焦在 `## Start a task` 与 `## Add messages to a task`，保持 `SA_DISPATCH_PROMPT` 既有 15 个 `##` 小节标题顺序、全英文祈使句风格与不相关条款不变，不改动任何运行期代码逻辑。
- **FR-006**: `tests/sa-dispatch.test.ts` MUST 同步更新既有转发重写断言并新增覆盖硬约束、不补全子范围规则与四类正反例的断言；`docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md` MUST 同步更新。

### Key Entities

- **调度会话系统提示词 (`SA_DISPATCH_PROMPT`)**: 定义在 `src/sa-dispatch/prompt.ts` 中，指导 `SA-调度会话` 派发任务与转发消息的提示词文本。
- **派发与转发文本 (`prompt` / `text` / `add_message`)**: 调度会话写入 `session_create`、`session_send` 与 `task_update` 的任务正文。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `SA_DISPATCH_PROMPT` 在 `## Start a task` 与 `## Add messages to a task` 明确落地「只含用户原话 + 必需事实（路径、环境、链接）」、不补全缺失子范围、最小化清晰整理及四类扩大化形态的脱敏英文正反例，且保留既有 15 个小节标题顺序。
- **SC-002**: `tests/sa-dispatch.test.ts` 全部通过并明确断言新增与修订的防扩大化规则与正反例，无运行期逻辑代码改动。
- **SC-003**: `docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md` 同步更新，`pnpm format && pnpm full-check` 零错误通过。

## Assumptions

- 本次变更为纯系统提示词、单元测试与文档同步，不新增工具、不改变数据结构、不引入运行期自然语言审查逻辑。
- 提示词及四类正反例均采用脱敏通用英文编写，不含任何内部项目名或私有引用，满足公开仓库要求。
- 规则遵守依赖调度会话模型按系统提示词执行。
