# Feature Specification: 升级插件至 DSH 0.4.0-alpha.1

**Feature Branch**: `feat/110-upgrade-dsh-0-4`

**Created**: 2026-12-24

**Status**: Draft

**变更类别**: 插件变更

**Input**: User description: "meta-tools@0.2.2已经升级到了最新的dsh依赖 现在 升级此插件"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 对齐宿主与 meta-tools 依赖版本 (Priority: P1)

开发者将插件全部宿主依赖升级到 `@deepseek-ai/dsh-*@0.4.0-alpha.1` 并把 `dsh-plugin-meta-tools` 升级到 `0.2.2`，使插件能在 `0.4.0-alpha.1` 宿主上安装、构建与装载。

**Why this priority**: 依赖版本锁与 `dsh-plugin-meta-tools@0.2.2` 是其余代码适配与实机装载的前置条件。

**Independent Test**: 运行依赖版本校验测试与全量构建测试，确认所有 `@deepseek-ai/dsh-*`、`cordis`、`cosmokit`、`schemastery` 与 `minimumReleaseAgeExclude` 对齐且构建产物通过校验。

**Acceptance Scenarios**:

1. **Given** `package.json` 与 `pnpm-workspace.yaml` 更新至目标版本，**When** 运行依赖版本校验 `[Unit: Function I/O]`，**Then** 全部 `dsh-*` 直接与传递依赖均锁定为 `0.4.0-alpha.1`，`dsh-plugin-meta-tools` 为 `0.2.2`，共享核心依赖仅存在单一解析版本且全部列入 `minimumReleaseAgeExclude`。
2. **Given** 依赖安装完成且完成源码类型检查，**When** 在隔离的 `0.4.0-alpha.1` 宿主装载本插件 `[Real-Device: DSH]`，**Then** 主行、`lark-super-agent` 与 `preset-sa-dispatch` 三行均激活成功，`SA-调度会话` 预设可用。

---

### User Story 2 - 适配调度工作区与 `session_create` 契约 (Priority: P1)

使用 `SA-调度会话` 的用户派发任务、设置工作区笔记或纳管已有会话时，插件通过 `v0.4.0-alpha.1` 的环境存储解析工作区主目录与会话归属，保证调度流程稳定执行。

**Why this priority**: `Workspace.path` 移除直接导致 `workspace_note_set`、`session_create` 与 `session_manage` 不可用。

**Independent Test**: 使用符合 `0.4.0-alpha.1` 接口的模拟 `WorkspaceRegistry` 与 `EnvironmentStore` 运行服务端单元测试，并在隔离宿主中验证调度工具与预设生效。

**Acceptance Scenarios**:

1. **Given** 注册表中的工作区仅包含 `id` 与 `defaultEnvironmentId`，且主目录由 `environments.mainDirectory()` 提供，**When** 调用 `registeredWorkspace()` 或执行 `workspace_note_set` 与带 `workspace_id` 的 `session_create` `[Unit: Function I/O]`，**Then** 插件校验工作区及其主目录成功并完成任务创建。
2. **Given** 已有会话属于某工作区或其工作目录与工作区默认环境主目录一致，**When** 调用 `session_manage` `[Unit: Function I/O]`，**Then** 插件正确解析并记录该会话所属的 `workspaceId`。
3. **Given** `dsh-plugin-meta-tools@0.2.2` 的 `session_create` 参数或工作区解析行为存在更新，**When** 在 `SA-调度会话` 中使用 `session_create` 与工作区工具 `[Real-Device: DSH]`，**Then** 工具声明与执行流程与 `meta-tools@0.2.2` 及 `0.4.0-alpha.1` 宿主协同正常。

---

### User Story 3 - 修复插件配置页模型选择器与客户端连接 (Priority: P1)

打开「用飞书和DSH对话」与「调度会话」配置页的用户能够正常查看、选择和保存默认模型、任务模型、预设与工作区，浏览器控制台零报错。

**Why this priority**: `ModelSelect` 缺少 `useProjection` 会在打开配置页时直接抛出运行时异常。

**Independent Test**: 在隔离的 `0.4.0-alpha.1` 宿主 GUI 中打开主行配置页与调度行配置页，检查模型选择器与预设选择器交互，确认控制台无报错。

**Acceptance Scenarios**:

1. **Given** 插件配置页在 `plugins.row.config` 槽位挂载 `ModelSelect`，**When** 打开主行配置页与调度行配置页并展开模型选择器 `[Real-Device: DSH]`，**Then** 模型列表与推理档位可正常渲染与切换，控制台无任何异常。
2. **Given** 客户端插件声明注入的远程服务键名，**When** 在 `0.4.0-alpha.1` 宿主连接初始化 `[Unit: Function I/O]` & `[Real-Device: DSH]`，**Then** 客户端通过 `remote:models` 与 `remote:agentPresets` 获取模型与预设名册。

---

### User Story 4 - 对齐压缩配置、工作区环境失效与项目文档 (Priority: P2)

升级后 `SA-调度会话` 保持明确的上下文压缩配置，桥接工作区在宿主环境主目录变更时正确失效缓存，且仓库测试基线与文档同步反映 `0.4.0-alpha.1` 状态。

**Why this priority**: 保持压缩策略可控、避免缓存陈旧工作区状态并保证仓库文档与测试长期一致。

**Independent Test**: 运行预设补丁测试、工作区选择测试与全量质量门禁 `pnpm format && pnpm run full-check`。

**Acceptance Scenarios**:

1. **Given** `cordis.patch.yml` 中的 `compaction-basic` 配置，**When** 校验预设补丁与标准预设结构 `[Unit: Function I/O]`，**Then** 压缩配置显式符合 `0.4.0-alpha.1` schema 并保留预期压缩行为。
2. **Given** 桥接工作区已缓存当前工作区，**When** 宿主触发对应工作区删除或默认环境目录变更事件 `[Unit: Function I/O]`，**Then** `WorkspaceSelection` 正确使缓存失效并重新解析。
3. **Given** 仓库源码、依赖、测试与文档全部更新完成，**When** 执行 `pnpm format && pnpm run full-check` `[Unit: Function I/O]`，**Then** 类型检查、lint、源码单测、构建与产物校验全部退出码为 0。

---

### Edge Cases

- 当 `workspace.defaultEnvironmentId` 对应的环境记录在 `environments.mainDirectory()` 中抛出异常或返回空串时，`registeredWorkspace()` 应明确报错并拒绝派发。
- 当多个工作区共享同一主目录时，`session_manage` 优先按宿主 `resolveBySession()` 解析已归属的工作区，仅在未归属时回退按主目录匹配。
- 当用户配置了 `pi-ai` 1.11.0 已移除的模型 ID 时，运行时回退宿主默认模型并保留原配置值。
- 在配置页无会话上下文场景渲染 `ModelSelect` 时，`useProjection` 返回安全空值，界面不显示 Agent Team 标识且不报错。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 项目 MUST 将 `package.json` 中全部 `@deepseek-ai/dsh-*` 开发依赖锁定为 `0.4.0-alpha.1`，将 `dsh-plugin-meta-tools` 升级为 `0.2.2`，并将 `cordis`、`cordis-plugin-loader`、`schemastery` 及 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 对齐 `@deepseek-ai/dsh@0.4.0-alpha.1`。
- **FR-002**: 项目 MUST 补充编译 `ModelSelect.tsx` 所需的同版本类型开发依赖，使 `tsc --noEmit` 与打包类型检查通过。
- **FR-003**: 服务端工作区解析与校验逻辑 MUST 通过 `workspace.defaultEnvironmentId` 与 `workspaceRegistry.environments.mainDirectory()` 获取主目录，并支持通过 `resolveBySession()` 解析会话所属工作区。
- **FR-004**: 被覆写的 `session_create` 工具 MUST 与 `dsh-plugin-meta-tools@0.2.2` 的工作区与参数契约保持一致。
- **FR-005**: 前端主行与调度行配置页渲染 `ModelSelect` 时 MUST 传入符合 `0.4.0-alpha.1` 契约的 `useProjection` 回调。
- **FR-006**: 前端服务注入键名 MUST 使用标准冒号分隔格式（`remote:models` 与 `remote:agentPresets`）。
- **FR-007**: `cordis.patch.yml` 中 `SA-调度会话` 预设的 `compaction-basic` 配置 MUST 显式声明以维持预期尾部保留或引用行为，且 `tests/support/standard-preset.yml` 与 `tests/presets-patch.test.ts` MUST 与 `0.4.0-alpha.1` 标准预设同步。
- **FR-008**: 桥接工作区选择缓存 MUST 响应宿主工作区删除及默认环境变更导致的目录变化。
- **FR-009**: 技术文档（`docs/known-risks.md`、`docs/development.md`）与 `CHANGELOG.md` MUST 同步更新目标宿主版本与对应已知风险说明，并在版本变更后提醒执行目标版本 `0.4.0-alpha.1` 的隔离实机测试。

### Key Entities

- **Workspace（工作区实体）**：包含稳定标识 `id` 与默认环境标识 `defaultEnvironmentId`，主目录由 `EnvironmentStore` 提供。
- **EnvironmentStore（环境存储）**：提供 `mainDirectory(environmentId)` 读取工作区主目录的宿主只读接口。
- **ModelSelectProps（模型选择器属性）**：在 `0.4.0-alpha.1` 中包含必填的 `useProjection` 订阅函数。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 依赖版本测试与全量质量门禁 `pnpm format && pnpm run full-check` 退出码为 0。
- **SC-002**: 全部现有及新增单元测试在纯 Node 环境确定性通过，覆盖 `Workspace` 环境解析、配置页 `ModelSelect` 契约、预设补丁与工作区缓存失效边界。
- **SC-003**: 在隔离的 `@deepseek-ai/dsh@0.4.0-alpha.1` 真实宿主上完成全量实机测试（A 类宿主装载、B 类后端链路、C 类前端配置页交互与控制台零报错），所有用例通过。

## Assumptions

- 本次升级目标是 `@deepseek-ai/dsh@0.4.0-alpha.1` 与 `dsh-plugin-meta-tools@0.2.2`。
- 宿主在配置页场景下无会话级投影上下文，向 `ModelSelect` 传入返回 `undefined` 的 `useProjection` 即可安全关闭 Agent Team 标识。
- `SA-调度会话` 的 `compaction-basic` 通过显式设置 `retainTail: true` 保留既有 5% 原始对话尾部策略。
