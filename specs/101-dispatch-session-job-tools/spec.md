# Feature Specification: 调度会话加入后台任务工具

**Feature Branch**: `feat/101-dispatch-session-job-tools`

**Created**: 2026-12-15

**Status**: Approved

**Input**: User description: "把job-*系列tool加入调度会话中"

**变更类别**: 插件变更

## Open Decisions

无。

## Clarifications

### Session 2026-12-15

- (探索发现) 宿主标准预设包含 `tool-jobs` 子行，加载 `@deepseek-ai/dsh-tool-jobs`，提供 `job_output`、`job_list`、`job_kill` 与后台任务系统提示词段；shell 工具在 jobs 服务可用时开放 `run_in_background`，前台命令超时后转入后台。
- (探索发现) `cordis.patch.yml` 的 `SA-调度会话` 预设当前不含 `tool-jobs`，`docs/how-it-works.md` 与 `docs/known-risks.md` 也记录该预设缺少后台任务能力，shell 命令超时后会被终止。
- (探索发现) `tests/presets-patch.test.ts` 逐项断言 `SA-调度会话` 的子行列表与 `meta-tools` 配置；新增子行需要同步更新这些断言。
- (探索发现) 调度会话属于桥接会话，后台任务完成通知按宿主默认可以唤醒空闲的调度会话。
- [D-001] Q: 加入 `tool-jobs` 后，是否同时启用 shell 工具的 `run_in_background` 参数与后台任务完成通知？ -> A: 完整启用，采用宿主标准预设的 `tool-jobs` 行为。
- [D-002] Q: `tool-jobs` 的完成通知与等待参数是否沿用宿主默认？ -> A: 沿用宿主默认，不写配置覆盖。
- [D-003] Q: 是否修改调度提示词补充后台任务规则？ -> A: 不修改。
- [D-004] Q: 是否在真实 DSH 宿主上做端到端验证？ -> A: 做。

## Review Record

- 2026-12-15 | Decision: Approved | Scope: current full document | Open items: none | Risks: 后台任务完成通知按宿主默认会唤醒空闲的调度会话；实机验证依赖宿主提供 jobs 服务 | Reason: 用户选择批准并授权自动推进后续流程

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 调度会话使用后台任务工具 (Priority: P1)

调度会话使用 `SA-调度会话` 预设运行。用户或调度工作流需要执行长时间命令时，调度会话的 shell 工具支持把命令放入后台，随后用 `job_output` 读取输出、用 `job_list` 查看后台任务、用 `job_kill` 终止不再需要的任务。

**Why this priority**: 用户要求把 `job-*` 系列工具加入调度会话，这是本次变更的核心能力。

**Independent Test**: 在宿主加载预设补丁后检查 `SA-调度会话` 的工具表与 shell 工具声明，再启动一条超时命令，确认其转入后台并可被列出、读取和终止。

**Acceptance Scenarios**:

1. **Given** `SA-调度会话` 预设加载完成，**When** 查看调度会话工具表，**Then** `job_output`、`job_list`、`job_kill` 各出现一次。
2. **Given** 调度会话运行在提供 jobs 服务的宿主中，**When** 查看 shell 工具声明，**Then** 声明包含 `run_in_background` 参数。
3. **Given** 调度会话启动一条超出超时的命令，**When** 超时发生，**Then** 命令转入后台并返回 job id，可用 `job_list` 列出、用 `job_output` 继续读取输出、用 `job_kill` 终止。

---

### User Story 2 - 后台任务完成结果回到调度会话 (Priority: P2)

调度会话启动后台任务后继续处理其他工作。后台任务完成时，调度会话按宿主配置收到完成通知并读取结果，再按调度提示词决定是否通知用户。

**Why this priority**: 后台任务能力需要结果能够回到调度会话，否则调度会话无法使用任务输出。

**Independent Test**: 在调度会话启动后台任务，任务完成后观察完成通知与 `job_output` 读取结果。

**Acceptance Scenarios**:

1. **Given** 调度会话有一个运行中的后台任务，**When** 任务完成，**Then** 调度会话按宿主默认收到完成通知，并可通过 `job_output` 读取增量输出与最终结果。
2. **Given** 后台任务完成通知到达调度会话，**When** 调度会话决定回复用户，**Then** 用户通知仍按调度提示词的 `lark_notify` 规则发送。

---

### User Story 3 - 其他预设与现有调度能力保持不变 (Priority: P3)

未启用 `SA-调度会话` 的会话、宿主标准预设与其他预设保持原样。调度会话原有的派发、任务管理、上报与通知能力继续工作。

**Why this priority**: 本次变更只扩展调度会话的工具集，不能改变其他会话形态与既有调度流程。

**Independent Test**: 运行预设补丁结构与调度测试，确认标准预设快照未变化，既有调度工具与提示词断言继续通过。

**Acceptance Scenarios**:

1. **Given** 本插件已安装，**When** 查看宿主标准预设快照，**Then** 内容保持不变。
2. **Given** `SA-调度会话` 预设加载完成，**When** 检查原有子行与工具，**Then** `SA-调度会话` 的现有子行、`meta-tools` 开关、压缩配置、`session_create` 覆写与调度工具保持原样。

### Edge Cases

- 宿主未提供 jobs 服务时，`tool-jobs` 子行无法激活，调度会话其余工具与飞书桥接功能照常工作。
- 后台任务完成通知在调度会话空闲时到达，调度会话开启新轮次处理通知；该通知不视为用户消息。
- 调度会话被归档或停用时，后台任务的生命周期由宿主任务运行时处理，本插件不新增清理逻辑。
- profile 中其他作用域已注册同名 `job-*` 工具时，按宿主工具注册规则处理重名，行为与其他预设工具一致。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `SA-调度会话` 预设 MUST 声明 id 为 `tool-jobs`、name 为 `@deepseek-ai/dsh-tool-jobs` 的子行，声明方式与宿主标准预设一致。
- **FR-002**: 调度会话 MUST 可见 `job_output`、`job_list`、`job_kill` 三项工具，每个工具名在预设内只注册一次。
- **FR-003**: 调度会话的 shell 工具 MUST 开放 `run_in_background` 参数，前台命令超时后 MUST 沿用宿主的后台转交行为。
- **FR-004**: `tool-jobs` 子行 MUST 不写配置覆盖，完成通知、等待超时与输出内联配置沿用宿主默认。
- **FR-005**: 调度提示词 MUST 保持不变，后台任务规则由 `tool-jobs` 自带的系统提示词提供。
- **FR-006**: 本次变更 MUST NOT 修改宿主标准预设、任务会话预设选择、桥接会话创建、`lark_notify` 与调度数据存储行为。
- **FR-007**: `SA-调度会话` 现有的子行、顺序约束、`meta-tools` 开关、压缩配置、`session_create` 覆写与调度专属工具 MUST 保持不变。
- **FR-008**: `tests/presets-patch.test.ts` MUST 同步断言新增的 `tool-jobs` 子行，其他预设结构断言继续通过。
- **FR-009**: `docs/how-it-works.md` 与 `docs/known-risks.md` MUST 删除 `SA-调度会话` 不含 `tool-jobs` 的说明，记录调度会话的后台任务工具与 shell 后台执行行为；`CHANGELOG.md` MUST 记录本次变更。
- **FR-010**: 实机验证 MUST 覆盖调度会话工具表、shell 工具参数、后台任务转交、读取与终止。

### Key Entities

- **`SA-调度会话` 预设**：`cordis.patch.yml` 中 id 为 `preset-sa-dispatch` 的预设声明，包含调度提示词、调度工具、meta-tools 与本次加入的后台任务工具。
- **`tool-jobs` 子行**：宿主 `@deepseek-ai/dsh-tool-jobs` 插件行，注册 `job_output`、`job_list`、`job_kill` 并管理后台任务完成通知。
- **后台任务**：由 shell 工具或 job 运行时创建的异步任务，具有 job id、运行状态、输出与最终结果。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 宿主加载 `SA-调度会话` 预设后，工具表中 `job_output`、`job_list`、`job_kill` 各出现 1 次。
- **SC-002**: 宿主提供 jobs 服务时，调度会话的 shell 工具声明含 `run_in_background`，一条超出超时的命令转入后台并返回 1 个 job id。
- **SC-003**: 通过 `job_list` 能列出该后台任务，通过 `job_output` 能读取其输出，通过 `job_kill` 能终止仍在运行的后台任务。
- **SC-004**: 预设补丁结构测试与标准预设快照比对通过，`pnpm format && pnpm check && pnpm build` 通过。
- **SC-005**: 归属文档与 `CHANGELOG.md` 同步更新，不再出现 `SA-调度会话` 不含 `tool-jobs` 的陈述。

## Assumptions

- 宿主全局提供 jobs 服务；宿主标准预设已包含 `tool-jobs`，表明该能力随宿主版本可用。
- `@deepseek-ai/dsh-tool-jobs` 与标准预设中的其他工具包一样由宿主按包名加载，不加入 `package.json` 依赖。
- 本次变更只影响 `SA-调度会话` 预设，任务会话继续使用各自配置的预设。
- 本次不需要修改插件运行时代码。
