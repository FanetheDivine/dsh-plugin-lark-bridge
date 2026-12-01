# Research: 普通任务与复杂任务的模型及预设配置

**Date**: 2026-12-01  
**Spec**: [spec.md](./spec.md)

## 1. 行配置字段命名与 Schema 演进

- **Decision**: 在 `src/lark-super-agent/config.ts` 中删除 `taskPreset`，新增 `commonTaskPreset` 与 `complexTaskPreset`（均为 `Schema.string().default('').volatile()`），与已有的 `commonTaskProvider`/`commonTaskModel`/`commonTaskEffort`、`complexTaskProvider`/`complexTaskModel`/`complexTaskEffort` 与 `defaultTaskType` 对称。
- **Rationale**:
  - 前缀命名完全一致（`commonTask*` / `complexTask*`），读取函数 `readTaskPreset(config, taskType?)` 可与 `readTaskModel(config, taskType?)` 复用同一套 `prefix = resolved === 'complex' ? 'complexTask' : 'commonTask'` 规则。
  - `Schema.object(...)` 不拒绝历史未知键，已保存旧 `taskPreset` 的用户升级后加载不报错（满足 spec FR-001 与 D-003）。
- **Alternatives Considered**:
  - 嵌套对象 `commonTask: { provider, model, effort, preset }`：与现有平铺的 6 个 volatile 字段及 `SettingsFormModel` 扁平字段模型不兼容，需破坏现有模型配置键，代价大且不必要。

## 2. 服务端接口与热重载读取

- **Decision**:
  - `src/lark-super-agent/task-model.ts` 中 `readTaskPreset(config: unknown, taskType?: TaskType): string` 按 `taskType ?? readDefaultTaskType(config)` 读取 `commonTaskPreset` 或 `complexTaskPreset`，空值或非字符串返回 `''`，不在两种任务间回退。
  - `LarkSuperAgentService.taskPreset`、`SuperAgentServiceOptions.taskPreset` 与 `SuperAgentService.taskPreset` 的签名更新为 `(taskType?: TaskType) => string`，与 `taskModel: (taskType?: TaskType) => ModelSelection | undefined` 完全对齐。
- **Rationale**: 沿用既有实时读取模式，保存配置后无需重启即对下一次 `session_create` 生效。
- **Alternatives Considered**:
  - 新增 `taskConfig(taskType?)` 合并返回 `{ model, preset }`：会破坏既有 `taskModel` 调用点与测试，且当前两项解析独立（显式参数各自覆盖），保持两个独立读取方法最清晰。

## 3. `session_create` 的 `agent_preset` 覆盖与优先级

- **Decision**:
  - 在 `src/sa-dispatch/session-create.ts` 参数中新增可选 `agent_preset`（置于 `task_type` 之后、`provider` 之前）。
  - 解析顺序：
    1. 读取 `explicitPreset = typeof args.agent_preset === 'string' ? args.agent_preset.trim() : ''`。
    2. 若 `explicitPreset !== ''`，直接使用 `agentPreset = explicitPreset`，不经 `availablePreset` 过滤，直接传给 `sessionController.create`，也不调用 `service.taskPreset`；无效或损坏时由宿主 `sessionController.create` 报错（与 `dsh-plugin-meta-tools@0.1.7` 行为一致）。
    3. 若 `explicitPreset === ''`，读取 `configuredPreset = service.taskPreset(taskType)`，经 `availablePreset(reads, configuredPreset)` 校验；不可用时（且 `agentPresets` 服务存在）记录警告并回退宿主默认（传空，省略 `agentPreset` 字段）。
  - 模型解析独立：显式 `provider`/`model`/`effort` 仅覆盖模型，未传时仍读取 `service.taskModel(taskType)`；两者互不干扰。
- **Rationale**: 与 spec D-005、D-006、FR-004 ~ FR-006 以及 `meta-tools` 保持完全一致。
- **Alternatives Considered**:
  - 对显式 `agent_preset` 先查 `agentPresets.list()` 再自行报错：在 `agentPresets` 服务缺失时反而无法工作，而宿主 `sessionController.create` 本身是权威校验入口，且 `meta-tools` 正是直接透传。

## 4. 「调度会话」配置页分组结构与客户端状态

- **Decision**:
  - `src/client/index.ts`：将原有的单个 `taskPresets` 拆分为 `commonTaskPresets`（绑定 `commonTaskPreset`）与 `complexTaskPresets`（绑定 `complexTaskPreset`）两个 `PresetDefaults` 实例，均传入 `TASK_PRESET_EXCLUDED_IDS`（`['sa-dispatch']`），并在 `remote.agentPresets` 就绪时同时 `attach(remote)`，卸载时一并 `dispose()`。
  - `src/client/task-config.tsx` 与 `src/client/task-model-field.tsx`（可保留原文件导出或演进为任务分组组件）：
    - `TaskConfigFields` / `TaskConfigState` / `TaskConfigForm` 替换 `taskPreset` 为 `commonTaskPreset` 与 `complexTaskPreset`。
    - 页面按「普通任务」和「复杂任务」渲染两个分组（`data-dsh-lark-task-group="common"` / `"complex"`），每组包含：
      - 顶部标题行：左侧组标题（「普通任务」/「复杂任务」），右侧 `Pill` 切换默认任务（`data-dsh-lark-default-task-type="common" | "complex"`，「默认」/「设为默认」）。
      - 组内模型区（`data-dsh-lark-config-model="common" | "complex"`）：子标签「模型」、`ModelSelect` 与说明文案。
      - 组内预设区（`data-dsh-lark-config-preset="common" | "complex"`）：子标签「预设」、`PresetSelect` 与说明文案。
  - 中英文字典 `src/client/locales.ts` 同步替换旧键为分组标题、模型与预设子标签及说明，键集保持中英文完全一致。
- **Rationale**: 复用已有的 `ModelDefaults`、`ModelSelect`、`PresetDefaults`、`PresetSelect` 与 `Pill`，零新增外部依赖，且保留 `data-dsh-lark-config-model`、`data-dsh-lark-default-task-type` 与新增 `data-dsh-lark-config-preset` 属性便于测试定位。
- **Alternatives Considered**:
  - 用卡片边框包住两个分组 vs 使用分隔线 + 分组标题：当前插件配置页（`ConfigPage`、`TaskConfigPage`）统一使用 `borderTop: '0.5px solid var(--dsw-alias-border-l2)'` 分隔块，沿用同视觉语言或轻分组容器更贴合宿主设置页风格（将在实现决策 `P-001` 中确认是否用轻分组容器还是分隔线样式，或默认沿用宿主样式）。

## 5. 提示词、文档与测试影响面

- **Affected source files**:
  - `src/lark-super-agent/api.ts`
  - `src/lark-super-agent/config.ts`
  - `src/lark-super-agent/task-model.ts`
  - `src/lark-super-agent/service.ts`
  - `src/lark-super-agent/index.ts`
  - `src/sa-dispatch/session-create.ts`
  - `src/sa-dispatch/prompt.ts`
  - `src/client/locales.ts`
  - `src/client/task-model-field.tsx`（或新增/重命名分组组件）
  - `src/client/task-config.tsx`
  - `src/client/index.ts`
- **Affected docs & config**:
  - `cordis.patch.yml`（注释同步）
  - `docs/how-it-works.md`
  - `docs/known-risks.md`
  - `docs/development.md`（若文件名或测试描述变化）
  - `CHANGELOG.md`（push/merge 前或按宪章规则维护）
- **Affected tests**:
  - `tests/task-model.test.ts`
  - `tests/lark-super-agent-index.test.ts`
  - `tests/session-create.test.ts`
  - `tests/sa-dispatch.test.ts`
  - `tests/list-models.test.ts`、`tests/tool-schema.test.ts`（mock `LarkSuperAgentService` 若受签名影响）
  - `tests/preset-defaults.test.ts`
  - `tests/model-defaults.test.ts`
  - `tests/client.test.ts`（及补充 `TaskConfigPage` 渲染/切换测试）
