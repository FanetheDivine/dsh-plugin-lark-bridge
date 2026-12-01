# Quickstart: 普通任务与复杂任务的模型及预设配置

## 前置条件

- Node.js ≥ 24.9，pnpm 11
- 工作目录位于 feature worktree：`worktrees/083-task-model-config`

## 验证命令

```sh
pnpm format
pnpm check
pnpm build
```

若本机全量 `pnpm test:code` 遇到既有 `tests/managed-task-log.test.ts` 时序抖动，可按 `docs/development.md` 单独复测该文件。

## 验收场景

1. **配置读取（`tests/task-model.test.ts`、`tests/lark-super-agent-index.test.ts`）**
   - `readTaskPreset(config)` 按 `defaultTaskType` 读取 `commonTaskPreset` 或 `complexTaskPreset`。
   - `readTaskPreset(config, 'common' | 'complex')` 读取指定任务类型预设；未配置时返回 `''`，不在两种任务间回退。
   - 旧配置仅含 `taskPreset` 时被忽略且不报错。
2. **工具契约与优先级（`tests/session-create.test.ts`、`tests/sa-dispatch.test.ts`）**
   - `session_create` 参数包含 `task_type` 与 `agent_preset`；工具描述与 `SA_DISPATCH_PROMPT` 均说明非用户明确要求时全部省略或传空。
   - `task_type` 为空 / `common` / `complex` 时同时应用对应任务类型的模型与预设。
   - 显式传入 `agent_preset` 时直接覆盖任务类型预设并透传给宿主（不走 `service.taskPreset`、不静默回退），模型仍按任务类型生效。
   - 显式传入 `provider`/`model`/`effort` 时仅覆盖模型，预设仍按任务类型生效。
   - 所选任务类型预设未配置或不可用时回退宿主默认并记警告，不在两种任务预设间回退。
3. **配置页与预设目录（`tests/preset-defaults.test.ts`、`tests/model-defaults.test.ts`、`tests/client.test.ts`）**
   - `TaskConfigPage` 渲染「普通任务」和「复杂任务」两个分组，每组包含「默认/设为默认」切换、模型选择器与预设选择器。
   - 两个预设选择器分别读写 `commonTaskPreset` 与 `complexTaskPreset`，可选项均排除 `sa-dispatch`，已存值保留并标注不可用。
   - 中英文字典键集一致，无孤立旧键。
4. **产物与打包回归（`pnpm build`）**
   - `dist/index.mjs`、`dist/lark-super-agent.mjs`、`dist/sa-dispatch.mjs`、`dist/client.js` 与类型声明构建通过，`test:dist` 全部通过。
