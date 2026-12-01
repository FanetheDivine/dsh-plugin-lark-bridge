# Feature Specification: 采用 meta-tools 0.1.8 的模型与预设工具

**Feature Branch**: `feat/084-meta-tools-upgrade`

**Created**: 2026-12-01

**Status**: Approved

**Input**: User description: "把 lark-bridge 里的 meta-tools 升级到最新版本（刚发布的 dsh-plugin-meta-tools@0.1.8）。这个最新版本其实就是从 lark-bridge 迁移过来的——理论上只有一个 `session_create` 用 lark-bridge 自己的实现，其余全都采用 meta-tools。"

**变更类别**: 插件变更

## Open Decisions

无。

## Clarifications

### Session 2026-12-01

- [D-001] Q: 本插件自带的 `list_models` 与 `session_model` 是否删除，改用 meta-tools 0.1.8 的同名工具？ -> A: 删除。只有 `session_create` 保留本插件实现，其余能力采用 meta-tools。
- [D-002] Q: 调度提示词是否为 `list_presets` 增加使用指引？ -> A: 只在「Start a task」段增加一句：用户按名称指定预设时先读 `list_presets` 取 id。
- [D-003] Q: 预设补丁的 `meta-tools` 行是否显式写出全部十四个开关？ -> A: 显式写全。
- [D-004] Q: `docs/` 中模型工具与预设工具的说明归属如何划分？ -> A: 行为细节交给 meta-tools 文档，本仓只保留工具名与调度侧约束。
- [D-005] Q: `CHANGELOG.md` 条目与包版本号如何处理？ -> A: 只增加 `Unreleased` 条目，不改 `package.json` 版本号。
- [D-006] Q: 实机验证范围？ -> A: 在真实宿主做一次端到端验证。

## Clarifications

## Review Record

- 2026-12-01 | Decision: Approved | Scope: current full document | Open items: none | Risks: 上游 0.1.8 的三个工具与依赖行为随 meta-tools 发布变化；真实宿主验证用例为一次性脚本

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 升级后调度预设照常加载 (Priority: P1)

维护者把随包安装的 meta-tools 升级到 0.1.8。`SA-调度会话` 仍能启动，工具表中每个工具名只出现一次，调度会话照常派发任务、切换模型与查看预设。

**Why priority**: 0.1.8 新增的三个工具与本插件自带的两个同名。同名工具在同一作用域注册两次会让后注册者失败，调度预设可能缺少工具。

**Independent Test**: 在真实宿主加载本插件的预设补丁，读取 `SA-调度会话` 的工具表，检查每个工具名只出现一次，且模型与预设能力齐全。

**Acceptance Scenarios**:

1. **Given** meta-tools 升级到 0.1.8，**When** 宿主加载 `SA-调度会话`，**Then** 工具表包含 `list_models`、`session_model`、`list_presets` 各一项。
2. **Given** 一个已注册工作区，**When** 调度会话调用 `session_create`，**Then** 仍按普通或复杂任务配置套用模型与预设，并建立任务。
3. **Given** 用户要求切换任务会话的模型，**When** 调度会话调用 `session_model`，**Then** 该会话从下一步起使用新路由。
4. **Given** 用户按名称指定任务会话的预设，**When** 调度会话需要预设 id，**Then** 它先读 `list_presets` 取得 id，再把 id 传给 `session_create`。

### User Story 2 - 本插件只保留调度专属能力 (Priority: P2)

维护者查看仓库时，模型目录与模型切换的实现只有 meta-tools 一份，本插件只保留调度专属的能力：覆写的 `session_create`、任务工具、被管理会话能力与工作区笔记工具。

**Why priority**: 两份实现会随上游升级各自漂移，行为与文档难以保持一致。

**Independent Test**: 检索本仓库，`list_models` 与 `session_model` 的工具定义与测试只存在于依赖包。

**Acceptance Scenarios**:

1. **Given** 本仓库源码，**When** 检索工具定义，**Then** `session_create` 由 `sa-dispatch` 子行注册，`list_models` 与 `session_model` 不出现。
2. **Given** 预设补丁，**When** 校验 `meta-tools` 行配置，**Then** `session_create` 关闭，其余能力开启。

### Edge Cases

- 宿主未挂载 `llm` 或 `agentPresets` 服务时，meta-tools 的对应工具在执行时报错，调度预设照常加载。
- 用户停用本插件的 `meta-tools` 子行时，调度会话缺少模型与预设工具，`session_create` 仍可用。
- 用户独立安装 `dsh-plugin-meta-tools` 并与预设子行同时启用时，同名工具重复注册，行为与升级前一致。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 本插件的运行时依赖 MUST 指向 `dsh-plugin-meta-tools@0.1.8`，并在 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 列出同一版本。
- **FR-002**: `SA-调度会话` 的 `meta-tools` 子行 MUST 关闭 `session_create`，并 MUST 开启 `list_models`、`session_model` 与 `list_presets`。
- **FR-003**: `sa-dispatch` 子行 MUST 只注册调度专属工具：覆写的 `session_create`、`task_update`、`task_end`、`session_manage`、`session_unmanage`、`session_restore`、`workspace_note_set`、`workspace_note_remove`。
- **FR-004**: 本插件 MUST NOT 注册 `list_models` 或 `session_model`。
- **FR-005**: 覆写的 `session_create` MUST 保持现有参数与行为：按 `task_type` 取普通或复杂任务的模型与预设，显式 `agent_preset`、`provider`、`model`、`effort` 优先，创建后建立任务并发送首条提示。
- **FR-006**: 调度提示词 MUST 说明：用户按名称指定预设时先读 `list_presets` 取 id，再传给 `session_create` 的 `agent_preset`。
- **FR-007**: 测试 MUST 断言 `sa-dispatch` 的注册结果只含调度专属工具，且预设补丁的 `meta-tools` 配置与 0.1.8 的十四个开关一致。
- **FR-008**: `docs/how-it-works.md` 与 `docs/known-risks.md` MUST 只保留三个工具的名称与调度侧约束，行为细节由 meta-tools 文档承担。
- **FR-009**: 用户可见行为变化 MUST 在 `CHANGELOG.md` 的 `Unreleased` 记录，包版本号由 `release` 脚本处理。

### Key Entities

- **meta-tools 行**：`SA-调度会话` 内的子行，按十四项开关注册工作区、会话、模型与预设工具。
- **调度专属工具**：由 `sa-dispatch` 子行注册的工具，含覆写的 `session_create`。
- **工具表**：一个会话可见的工具集合，同一作用域内工具名唯一。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `pnpm check` 与 `pnpm build` 通过，测试断言调度预设的工具名集合无重复。
- **SC-002**: 真实宿主加载预设后，`SA-调度会话` 的工具表含 `list_models`、`session_model`、`list_presets` 与覆写的 `session_create`，每项各一次。
- **SC-003**: 仓库中不存在本插件自带的 `list_models`、`session_model` 工具定义与对应测试。
- **SC-004**: 真实宿主上的调度会话按名称请求预设时，能从 `list_presets` 取得 id 并成功新建任务会话。

## Assumptions

- meta-tools 0.1.8 与宿主 `@deepseek-ai/*@0.2.2-rc.5` 兼容，开发依赖版本未变。
- meta-tools 0.1.8 的 `session_create` 与本插件覆写所依据的 0.1.7 版本行为一致。
- 任务类型模型映射依赖调度配置，继续留在本插件。