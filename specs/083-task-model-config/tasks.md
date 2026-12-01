---
description: "Task list for 083-task-model-config"
---

# Tasks: 普通任务与复杂任务的模型及预设配置

**Input**: Design documents from `specs/083-task-model-config/`

**Prerequisites**: `plan.md` (Waived), `spec.md` (Approved), `research.md`, `data-model.md`, `contracts/session-create.md`, `quickstart.md`

**Tests**: 按项目宪章原则 II，所有代码变更同步更新对应单元测试，并在最终阶段运行 `pnpm format && pnpm check && pnpm build`。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行执行（不同文件，无未完成依赖）
- **[Story]**: 对应用户故事（`US1`、`US2`）
- 实施规则：`tasks.md` 的每个阶段对应一个 git commit。

---

## Phase 1: Foundational (配置 Schema、读取与服务接口)

**Purpose**: 将 `lark-super-agent` 行的任务预设配置拆分为 `commonTaskPreset` 与 `complexTaskPreset`（移除旧 `taskPreset`），更新读取函数与 `LarkSuperAgentService` 签名。

- [X] T001 更新 `src/lark-super-agent/config.ts`：移除 `taskPreset`，新增 `commonTaskPreset` 与 `complexTaskPreset`（均为 `Schema.string().default('').volatile()`），同步接口字段与注释
- [X] T002 [P] 更新 `src/lark-super-agent/api.ts`：将 `LarkSuperAgentService.taskPreset` 签名改为 `(taskType?: TaskType) => string` 并更新注释
- [X] T003 更新 `src/lark-super-agent/task-model.ts`：将 `readTaskPreset(config: unknown, taskType?: TaskType): string` 改为按 `taskType ?? readDefaultTaskType(config)` 读取 `commonTaskPreset` 或 `complexTaskPreset`，缺失/非字符串返回空串，不在两种任务间回退
- [X] T004 更新 `src/lark-super-agent/service.ts` 与 `src/lark-super-agent/index.ts`：`SuperAgentServiceOptions.taskPreset`、`SuperAgentService.taskPreset` 及 `apply` 接线改为透传可选 `taskType`
- [X] T005 [P] 更新 `tests/task-model.test.ts` 与 `tests/lark-super-agent-index.test.ts`：覆盖 `commonTaskPreset`、`complexTaskPreset`、`defaultTaskType` 读取、不跨类型回退及忽略旧 `taskPreset` 键

**Checkpoint**: 后端配置与服务接口完成并通过对应单元测试，提交 Phase 1 commit。

---

## Phase 2: User Story 1 - 按任务类型分组配置模型与预设并设置默认任务 (Priority: P1) 🎯 MVP

**Goal**: 「调度会话」配置页按「普通任务」和「复杂任务」两个分组展示，每组标题旁提供「默认」/「设为默认」切换，组内包含独立的模型选择器与预设选择器（两个预设菜单均排除 `sa-dispatch`）。

**Independent Test**: 渲染 `TaskConfigPage` 并测试 `TaskConfigForm` / `PresetDefaults` / `ModelDefaults`，验证两个分组结构、默认切换、两组模型与预设字段独立读写，以及两个预设菜单均不含 `sa-dispatch`（已存值显示为禁用不可用项）。

- [X] T006 [P] [US1] 更新 `src/client/locales.ts`：将 `taskConfig.*` 中英文字典替换为「普通任务」「复杂任务」分组标题、模型与预设子标签及说明，保持中英文键集一致
- [X] T007 [US1] 更新 `src/client/task-model-field.tsx`：导出 `COMMON_TASK_PRESET_FIELD`、`COMPLEX_TASK_PRESET_FIELD` 与分组组件 `TaskTypeGroup`（保留 `COMMON_TASK_MODEL_FIELD_NAMES`、`COMPLEX_TASK_MODEL_FIELD_NAMES`、`DEFAULT_TASK_TYPE_FIELD`），渲染分组容器 `data-dsh-lark-task-group`、顶部标题与默认切换 `Pill`、模型子项（`data-dsh-lark-config-model`）与预设子项（`data-dsh-lark-config-preset`）
- [X] T008 [US1] 更新 `src/client/task-config.tsx` 与 `src/client/index.ts`：`TaskConfigFields`/`TaskConfigState`/`TaskConfigForm` 替换 `taskPreset` 为 `commonTaskPreset` 与 `complexTaskPreset`；`src/client/index.ts` 创建 `commonTaskPresets` 与 `complexTaskPresets` 两个 `PresetDefaults` 实例（均传入 `TASK_PRESET_EXCLUDED_IDS`）并在 `remote.agentPresets` 就绪时同时 `attach`、卸载时 `dispose`；`TaskConfigPage` 渲染普通任务与复杂任务两个分组
- [X] T009 [P] [US1] 更新 `tests/preset-defaults.test.ts`、`tests/model-defaults.test.ts` 与 `tests/client.test.ts`：验证双任务预设字段读写、排除 `sa-dispatch`、已存值保留、中英文字典键一致，以及 `TaskConfigPage` 分组渲染与默认切换交互

**Checkpoint**: User Story 1 独立完成并通过前端相关测试，提交 Phase 2 commit。

---

## Phase 3: User Story 2 - 创建任务会话时按任务类型同时应用模型与预设，并支持显式覆盖 (Priority: P1)

**Goal**: `session_create` 按 `task_type`（为空时取 `defaultTaskType`）同时解析并应用该任务类型的模型与预设，并新增可选 `agent_preset` 参数允许显式覆盖预设（直接透传宿主校验，不回退）；同步更新工具描述与 `SA_DISPATCH_PROMPT`。

**Independent Test**: 调用 `session_create` 验证 `task_type` 为空/`common`/`complex`、显式 `agent_preset` 覆盖（含无效报错不回退）、显式模型覆盖且预设仍走任务类型配置，以及预设未配置/不可用回退宿主默认；校验提示词与工具描述断言。

- [X] T010 [US2] 更新 `src/sa-dispatch/session-create.ts`：新增可选 `agent_preset` 参数；显式非空时直接透传 `sessionController.create`（不调 `service.taskPreset`、不走 `availablePreset` 回退）；省略或空串时调用 `service.taskPreset(taskType)` 并经 `availablePreset` 校验（不可用记警告回退宿主默认）；更新工具与参数描述说明 `task_type` 映射普通/复杂任务模型与预设、`agent_preset` 与 `provider`/`model`/`effort` 分别覆盖预设与模型、非用户明确要求时全部省略或传空
- [X] T011 [P] [US2] 更新 `src/sa-dispatch/prompt.ts`：`## Start a task` 小节说明除非用户明确要求任务类型、特定预设或特定模型，否则传空 `task_type` 并省略 `agent_preset`、`provider`、`model` 与 `effort`
- [X] T012 [P] [US2] 更新 `tests/session-create.test.ts`、`tests/sa-dispatch.test.ts`（并检查 `tests/list-models.test.ts`、`tests/tool-schema.test.ts`）：全面覆盖 `agent_preset` 契约与透传、按 `task_type` 解析预设与模型、组合覆盖、未配置/不可用回退不跨类型及提示词断言

**Checkpoint**: User Story 2 独立完成并通过工具与提示词测试，提交 Phase 3 commit。

---

## Phase 4: Polish & Cross-Cutting Concerns (文档同步与全量质量门禁)

**Purpose**: 同步配置注释与文档，执行全量格式化、静态检查、测试与构建验证。

- [X] T013 [P] 更新 `cordis.patch.yml`、`docs/how-it-works.md`、`docs/known-risks.md` 与 `docs/development.md`：同步普通/复杂任务模型与预设配置键、配置页双分组、`session_create` 的 `agent_preset` 覆盖语义与测试/文件说明
- [X] T014 运行 `pnpm format && pnpm check && pnpm build` 验证全部类型检查、lint、源码测试、构建产物与打包回归测试（如遇到既有 `tests/managed-task-log.test.ts` 时序抖动则单独复测确认）

**Checkpoint**: 全部任务完成并通过质量门禁，提交 Phase 4 commit。

---

## Dependencies & Execution Order

- **Phase 1 (Foundational)** → 阻塞 Phase 2 与 Phase 3。
- **Phase 2 (US1)** 与 **Phase 3 (US2)** → 均仅依赖 Phase 1，互不阻塞，按 P1 顺序依次实现并各自提交 commit。
- **Phase 4 (Polish)** → 依赖 Phase 2 与 Phase 3 全部完成。
