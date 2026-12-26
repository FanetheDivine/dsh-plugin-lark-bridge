# Feature Specification: 升级插件至 DSH 0.4.0-rc.1

**Feature Branch**: `feat/116-upgrade-dsh-rc1`

**Created**: 2026-12-26

**Status**: Draft

**变更类别**: 插件变更

**Input**: User description: "升级本插件到最新 DSH（0.4.0-rc.1），自行推进：修复兼容问题、检查新版本有没有能更好实现当前功能的 API、做实机测试保证功能正常，合并 PR，然后 release。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 对齐 0.4.0-rc.1 宿主与共享核心依赖版本 (Priority: P1)

开发者将插件全部 `@deepseek-ai/dsh-*` 依赖锁定为 `0.4.0-rc.1`，并将 `cordis`、`cordis-plugin-{group,include,loader}`、`schemastery`、`cosmokit` 与 `pnpm-workspace.yaml` 的排除清单同步对齐 `@deepseek-ai/dsh@0.4.0-rc.1`，使插件可在目标宿主中安装、校验并激活三行。

**Why this priority**: 依赖版本锁与传递依赖单一解析是编译、打包和实机装载的前置条件。

**Independent Test**: 运行依赖版本校验测试与 peer 检查，确认全部直接、peer 与传递依赖对齐 `0.4.0-rc.1` 及其对应 vendor 版本。

**Acceptance Scenarios**:

1. **Given** `package.json`、`pnpm-workspace.yaml` 与 `pnpm-lock.yaml` 更新至目标版本，**When** 运行依赖版本校验 `[Unit: Function I/O]`，**Then** 全部 `@deepseek-ai/dsh-*` 直接与传递依赖锁定为 `0.4.0-rc.1`，共享 `cordis`、`cosmokit`、`schemastery` 依赖各自解析为唯一版本并全部列入 `minimumReleaseAgeExclude`。
2. **Given** 依赖安装与构建完成，**When** 在隔离的 `0.4.0-rc.1` 宿主装载本插件 `[Real-Device: DSH]`，**Then** 主行、`lark-super-agent` 与 `preset-sa-dispatch` 三行全部激活且构建产物校验一致。

---

### User Story 2 - 适配 `MessageSourceMap` 类型模块迁移并复核宿主 API (Priority: P1)

开发者将插件中全部 `MessageSourceMap` 模块声明扩展从 `@deepseek-ai/dsh-llm` 迁移至 `@deepseek-ai/dsh-llm/types`，并验证跨端类型隔离与现有宿主 API 适配，保证全量类型检查与消息来源字段推断正常。

**Why this priority**: `0.4.0-rc.1` 将 `MessageSourceMap` 移至 `@deepseek-ai/dsh-llm/types`，未同步迁移会导致模块扩展合并失配并阻断 TypeScript 编译。

**Independent Test**: 运行 `pnpm typecheck` 与消息来源相关的源码及产物单测，确认类型检查零错误且各注入消息 `source` 字段编译与运行行为正确。

**Acceptance Scenarios**:

1. **Given** 6 处 `declare module '@deepseek-ai/dsh-llm'` 已迁移为 `declare module '@deepseek-ai/dsh-llm/types'`，**When** 执行 `pnpm typecheck` `[Unit: Function I/O]`，**Then** 源码与客户端类型声明构建均零错误通过。
2. **Given** 桥接消息、调度注入、任务日志、派发说明、提问取消提醒与 `lark_notify` 来源均写入对应 `source` 键，**When** 运行对应消息构筑与注入单测 `[Unit: Function I/O]`，**Then** 来源标识与载荷保持预期结构。

---

### User Story 3 - 同步文档、预设基线复核与质量门禁 (Priority: P2)

开发者核对 `0.4.0-rc.1` 标准预设与已知风险，同步更新技术文档、`CHANGELOG.md` 并在通过全量检查与隔离实机测试后完成交付准备。

**Why this priority**: 保持文档事实单一归属、预设快照一致性与发布前质量基线。

**Independent Test**: 执行 `pnpm format && pnpm run full-check` 与隔离实机端到端测试，确认全部通过。

**Acceptance Scenarios**:

1. **Given** 文档版本说明与变更记录更新至 `0.4.0-rc.1`，**When** 运行 `pnpm format && pnpm run full-check` `[Unit: Function I/O]`，**Then** 类型检查、lint、源码单元测试、构建与产物测试全部退出码为 0。
2. **Given** 构建产物就绪，**When** 在隔离的 `0.4.0-rc.1` 宿主运行完整实机测试 `[Real-Device: DSH]`，**Then** A 类宿主装载、B 类后端链路与 C 类前端交互全部通过，浏览器控制台零报错。

---

### Edge Cases

- 当传递依赖引入 `0.4.0-rc.1` 新增子包或 vendor 补丁版本时，`minimumReleaseAgeExclude` MUST 同步补全并移除失效的旧版条目，防止 `tests/dependency-versions.test.ts` 报错。
- 当 `@deepseek-ai/dsh-llm` 根入口仍用于运行时值导入（`createUserMessage`、`ReasoningEffortId`、`freezeMessage`）时，仅将 `MessageSourceMap` 的 `declare module` 目标迁移至 `@deepseek-ai/dsh-llm/types`，避免误删运行时导入。
- 若安装后发现 `0.4.0-rc.1` 的标准预设快照（`@deepseek-ai/dsh-agent-preset`）发生实质字段变化，需同步更新 `tests/support/standard-preset.yml` 与对应文档。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 项目 MUST 将 [package.json](package.json) 中全部 `@deepseek-ai/dsh-*` 开发依赖锁定为 `0.4.0-rc.1`，并将 `@deepseek-ai/cordis`（`~4.3.0`）、`@deepseek-ai/cordis-plugin-{group,include,loader}`（`~1.3.0`）、`@deepseek-ai/schemastery`（`~3.21.0`）、`@deepseek-ai/cosmokit`（`~1.11.0`）以及 [pnpm-workspace.yaml](pnpm-workspace.yaml) 的 `minimumReleaseAgeExclude` 对齐 `@deepseek-ai/dsh@0.4.0-rc.1` 及其传递依赖。
- **FR-002**: 服务端与公共消息类型中的全部 6 处 `MessageSourceMap` 模块声明扩展（[src/message.ts](src/message.ts)、[src/lark-super-agent/service.ts](src/lark-super-agent/service.ts)、[src/lark-super-agent/managed/dispatch-notes-injector.ts](src/lark-super-agent/managed/dispatch-notes-injector.ts)、[src/lark-super-agent/managed/dispatch-message.ts](src/lark-super-agent/managed/dispatch-message.ts)、[src/lark-super-agent/managed/task-log-injector.ts](src/lark-super-agent/managed/task-log-injector.ts)、[src/lark-super-agent/managed/task-rules.ts](src/lark-super-agent/managed/task-rules.ts)）MUST 从 `@deepseek-ai/dsh-llm` 迁移为 `declare module '@deepseek-ai/dsh-llm/types'`。
- **FR-003**: 升级后 MUST 基于 `0.4.0-rc.1` 类型定义复核全仓库跨端导入与现有宿主 API 适配，在确认无更优公开替代 API 后保持既有稳定实现。
- **FR-004**: 技术文档（[docs/known-risks.md](docs/known-risks.md)、[docs/development.md](docs/development.md)）与 [CHANGELOG.md](CHANGELOG.md) MUST 同步更新为 `0.4.0-rc.1` 版本事实，并在交付报告中明确记录目标版本 `0.4.0-rc.1` 的隔离实机测试结论。

### Key Entities

- **HostDependencyAlignment（宿主依赖对齐集合）**：由 [package.json](package.json)、[pnpm-workspace.yaml](pnpm-workspace.yaml) 与 `pnpm-lock.yaml` 共同维护的目标版本锁集合，确保 `@deepseek-ai/dsh-*` 全量锁定 `0.4.0-rc.1` 且共享 `cordis`/`cosmokit`/`schemastery` 单一解析。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `pnpm format && pnpm run full-check` 退出码为 0，覆盖类型检查、lint、源码单元测试、构建与打包校验。
- **SC-002**: `tests/dependency-versions.test.ts` 与 `pnpm peers check` 全量通过，锁定零分裂且排除清单无遗漏或过期条目。
- **SC-003**: 隔离 `@deepseek-ai/dsh@0.4.0-rc.1` 实机测试全部用例通过（A 类宿主装载、B 类后端链路、C 类前端交互与浏览器控制台零报错）。

## Assumptions

- 本次升级目标为 `@deepseek-ai/dsh@0.4.0-rc.1`，`dsh-plugin-meta-tools` 保持最新可用版本 `0.2.2`。
- 若 `0.4.0-rc.1` 引入的宿主压缩或性能重构无公开配置变更需求，则沿用现有 `SA-调度会话` 预设阈值与客户端样式封装。
