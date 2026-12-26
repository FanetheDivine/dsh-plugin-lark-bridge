# Feature Specification: 升级插件至 DSH 0.4.0-alpha.2

**Feature Branch**: `feat/115-upgrade-dsh-alpha-2`

**Created**: 2026-12-26

**Status**: Draft

**变更类别**: 插件变更

**Input**: User description: "升级本插件到最新 DSH（0.4.0-alpha.2），自行推进：修复兼容问题、做实机测试保证功能正常，合并 PR，然后 release。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 对齐 0.4.0-alpha.2 宿主依赖版本 (Priority: P1)

开发者将插件全部宿主依赖升级到 `@deepseek-ai/dsh-*@0.4.0-alpha.2` 与同批次 `cordis`/`cosmokit`/`schemastery` 版本，使插件能在 `0.4.0-alpha.2` 宿主上安装、类型检查、构建并激活三行。

**Why this priority**: 依赖版本锁与传递依赖对齐是编译验证与实机装载的前置条件。

**Independent Test**: 运行依赖版本测试与全量构建测试，确认全部 `@deepseek-ai/dsh-*`、共享核心依赖与 `minimumReleaseAgeExclude` 对齐目标版本。

**Acceptance Scenarios**:

1. **Given** `package.json`、`pnpm-workspace.yaml` 与 `pnpm-lock.yaml` 更新至目标版本，**When** 运行依赖版本校验 `[Unit: Function I/O]`，**Then** 全部 `dsh-*` 直接与传递依赖锁定为 `0.4.0-alpha.2`，共享 `cordis`/`cosmokit`/`schemastery` 依赖各自解析为唯一版本并全部列入 `minimumReleaseAgeExclude`。
2. **Given** 依赖安装与构建完成，**When** 在隔离的 `0.4.0-alpha.2` 宿主装载本插件 `[Real-Device: DSH]`，**Then** 主行、`lark-super-agent` 与 `preset-sa-dispatch` 三行全部激活且构建产物校验一致。

---

### User Story 2 - 适配会话永久删除生命周期 (Priority: P1)

用户在 DSH 宿主中直接永久删除被管理会话时，插件立即结束对应任务并向调度会话投递明确标识会话已删除的通知，保持任务台账与前端活跃任务状态一致。

**Why this priority**: `0.4.0-alpha.2` 的永久删除只触发 `workspace/session-deleted` 而不触发 `workspace/session-archived`，未处理会导致已删会话的任务长期残留为进行中。

**Independent Test**: 使用模拟 `workspace/session-deleted` 载荷运行服务与全局行单元测试，确认任务按 `session_missing` 归档并记录通知，且批内含无效 ID 时不影响有效会话清理。

**Acceptance Scenarios**:

1. **Given** 某被管理会话存在未结束任务，**When** 宿主派发包含该会话 ID 的 `workspace/session-deleted` 事件 `[Unit: Function I/O]`，**Then** 对应任务以 `session_missing` 结束并记录带 `reason="session_missing"` 的 `<task_session_archived>` 通知。
2. **Given** `workspace/session-deleted` 载荷包含多个会话 ID 或混入非字符串、空字符串及未管理会话 ID，**When** 监听处理器执行清理 `[Unit: Function I/O]`，**Then** 仅有效且受管的会话任务被归档，其余条目被安全忽略。
3. **Given** 调度会话收到带 `reason="session_missing"` 的通知块，**When** 调度会话进入下一步注入与提示词引导 `[Unit: Function I/O]`，**Then** 消息只注入一次，且提示词指引调度会话识别会话已被永久删除且不可通过 `session_restore` 恢复。

---

### User Story 3 - 对齐 NotifyCard 文本选区来源属性 (Priority: P2)

用户在对话界面中拖拽选中通知卡片正文的文字或链接并使用「引用文本」功能时，卡片直接复用 `0.4.0-alpha.2` `MarkdownText` 的 `textInteractionSource` 能力，避免外层容器与正文节点嵌套冲突，同时启用链接防拖拽与文件链接元数据保留。

**Why this priority**: 保持通知卡片在宿主文本选区系统升级后的原生引用交互一致性。

**Independent Test**: 在隔离的 `0.4.0-alpha.2` 宿主 GUI 中打开会话与配置页并检查通知卡片及控制台状态，确认前端无报错。

**Acceptance Scenarios**:

1. **Given** 通知卡片展开渲染非空正文，**When** `<MarkdownText>` 接收 `textInteractionSource` 属性且外层正文容器移除重复标记 `[Real-Device: DSH]`，**Then** 卡片正文正常渲染，页面与浏览器控制台零报错。

---

### User Story 4 - 同步文档、已知风险与质量门禁 (Priority: P2)

升级后技术文档、压缩与生命周期说明以及版本发布清单同步反映 `0.4.0-alpha.2` 状态，并通过全量质量门禁与实机端到端验证。

**Why this priority**: 保持文档事实单一归属与交付基线可追溯。

**Independent Test**: 执行 `pnpm format && pnpm run full-check` 与隔离实机全量测试，全部通过。

**Acceptance Scenarios**:

1. **Given** 技术文档与预设快照说明更新至 `0.4.0-alpha.2`，**When** 运行 `pnpm format && pnpm run full-check` `[Unit: Function I/O]`，**Then** 类型检查、lint、源码单元测试、构建与打包校验全部退出码为 0。
2. **Given** 构建产物就绪，**When** 在隔离的 `0.4.0-alpha.2` 宿主运行完整实机测试 `[Real-Device: DSH]`，**Then** A 类宿主装载、B 类后端链路与 C 类前端交互全部通过，控制台零报错。

---

### Edge Cases

- 当 `workspace/session-deleted` 载荷格式异常（非对象、`sessionIds` 非数组）或全部会话 ID 均未受管时，处理器静默返回且不报错。
- 当同一会话同时触发多个删除回调或任务已结束时，`notifyDeleted` 幂等跳过，不写入重复归档目录或重复通知。
- 当永久删除的是桥接/调度会话自身而非被管理任务会话时，现有 `resolveAgent` 缺失回退机制重建调度会话，`workspace/session-deleted` 仅记录与跳过无任务会话。
- 当 `NotifyCard` 折叠或正文为空白时，`<MarkdownText>` 不挂载，标题与附件页脚不带文本选区来源标记。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 项目 MUST 将 `package.json` 中全部 `@deepseek-ai/dsh-*` 开发依赖锁定为 `0.4.0-alpha.2`，并将 `cordis`、`cordis-plugin-{group,include,loader}`、`schemastery`、`cosmokit` 与 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 对齐 `@deepseek-ai/dsh@0.4.0-alpha.2` 及其传递依赖。
- **FR-002**: 服务端全局行 [src/lark-super-agent/managed/index.ts](src/lark-super-agent/managed/index.ts) MUST 监听宿主 `workspace/session-deleted` 事件（载荷 `{ sessionIds }`），逐个处理有效的被管理会话 ID。
- **FR-003**: `SuperAgentService` MUST 提供 `notifyDeleted(sessionId)` 方法，在存在未结束任务时以 `session_missing` 结束任务，并记录带 `reason: 'session_missing'` 的归档通知；`taskSessionArchived` MUST 在 `reason` 为 `'session_missing'` 时输出 `reason="session_missing"` 属性，并在未传或为 `'session_archived'` 时保持原输出格式兼容。
- **FR-004**: `SA-调度会话` 提示词 MUST 说明 `task_session_archived` 携带 `reason="session_missing"` 时代表用户永久删除了会话且不可使用 `session_restore` 恢复。
- **FR-005**: 前端通知卡片 [src/client/notify-card.tsx](src/client/notify-card.tsx) MUST 向 `<MarkdownText>` 传递 `textInteractionSource`，并移除外层正文容器 `.dsh-lark-notify-body` 上的重复 `data-text-interaction-source` 属性。
- **FR-006**: 技术文档（`docs/known-risks.md`、`docs/development.md`、`docs/dispatch-signals.md`）与 `CHANGELOG.md` MUST 同步更新为 `0.4.0-alpha.2` 及相关机制与风险说明，并在交付说明中提示已完成 `0.4.0-alpha.2` 隔离实机测试。

### Key Entities

- **ArchiveNotice（归档通知记录）**：持久化在 `archive-notices.json` 中待注入调度会话的事件条目，包含 `id`、`taskId`、`sessionId`、`time` 与可选 `reason`（`'session_archived' | 'session_missing'`）。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `pnpm format && pnpm run full-check` 退出码为 0，覆盖类型检查、lint、源码单元测试、构建与打包检验。
- **SC-002**: 单元测试确定性覆盖 `workspace/session-deleted` 多 ID 批量处理、非法载荷过滤、`notifyDeleted` 归档原因与通知序列化边界。
- **SC-003**: 隔离 `@deepseek-ai/dsh@0.4.0-alpha.2` 实机测试全部用例通过（A 类宿主装载、B 类后端链路、C 类前端交互与控制台零报错）。

## Assumptions

- 本次升级目标为 `@deepseek-ai/dsh@0.4.0-alpha.2`，`dsh-plugin-meta-tools` 保持最新可用版本 `0.2.2`。
- `@deepseek-ai/dsh-agent-preset@0.4.0-alpha.2` 的标准预设结构未变更，`tests/support/standard-preset.yml` 继续有效。
- `SA-调度会话` 预设的 `compaction-basic` 配置（`thresholdRatio: 0.2`、`retainTail: true`、`retainRatio: 0.05`）与 `0.4.0-alpha.2` 兼容，无需调整预设阈值。
