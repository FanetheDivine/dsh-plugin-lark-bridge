# 实机测试报告 0.4.12（未发版） fa0d582

## 环境

- 宿主版本：`dsh` 0.2.2-rc.5（全局安装，与 `package.json` 的 `@deepseek-ai/dsh-agent` 一致）
- profile：`rdt-084`，插件以链接方式安装当前检出，`dist` 由 `pnpm build` 生成
- mock provider：`mock-model` 与 `mock-strong` 两个模型，按消息标记发出工具调用
- 调度行配置：`commonTaskProvider: mock`、`commonTaskModel: mock-strong`、`commonTaskPreset: sa-dispatch`
- 浏览器：不适用。本变更不改前端，前置阶段 3（浏览器用例）跳过

## 后端用例

| 用例 | 结果 | 关键断言 |
| --- | --- | --- |
| A1 插件与预设装载 | PASS | 插件 fiber 已激活；预设名册含 `sa-dispatch`（`standard`、`ptc`、`minimal`、`cordis`、`sa-dispatch`） |
| B1 调度会话工具表 | PASS | 32 个工具中 `list_models`、`session_model`、`list_presets`、`session_create` 各 1 个，全部工具名无重复 |
| B2 提示词预设指引 | PASS | 模型请求的系统提示词含 `read list_presets first and pass its id as agent_preset` |
| B3 `list_models` | PASS | 返回 `mock` 下 `mock-model` 与 `mock-strong` 两个模型 |
| B4 `list_presets` | PASS | 返回宿主名册，含 `sa-dispatch` |
| B5 `session_create` | PASS | 返回 `sessionId`、`taskId` 与 `prompted`；新会话模型为 `mock/mock-strong`，会话头 `agentPreset` 为 `sa-dispatch`；`larkSuperAgent.managedTask` 能按新会话查到同一任务 |

B1 的完整工具表：

```text
edit, glob, grep, list_models, list_presets, pwsh, read, read_image, send_report,
session_archive, session_create, session_get, session_list, session_manage,
session_model, session_pin, session_restore, session_send, session_stop,
session_unmanage, skill, task_end, task_update, web_fetch, working_directory,
workspace_create, workspace_list, workspace_note_remove, workspace_note_set,
workspace_remove, workspace_rename, write
```

`meta-tools` 提供十三项，`sa-dispatch` 提供 `session_create` 与七个调度专属工具，其余来自标准预设与全局行。

## 浏览器流程

不适用。变更不改前端产物，本次只跑后端用例。

## 热更新验证

不适用。本变更不新增配置项，`meta-tools` 开关由预设补丁固定；热更新链路未改动。

## 发现的问题

- `agents.create` 的 `meta.agentPreset` 不会组合预设，驱动需改用 `sessionController.create({ agentPreset })` 才能装载 `sa-dispatch`。属驱动脚本用法，插件行为符合预期。
- profile 中 `workspaceRoot` 指向检出目录时，任务台账文件不落在该目录，`larkSuperAgent.managedTask` 仍可按会话查到任务。驱动最终改用服务查询，未追查文件落点。
- 全量 `pnpm test:code` 在本机偶发失败：`tests/managed-task-log.test.ts`（固定 80ms 等待，`docs/development.md` 已记录）、`tests/worktree-extension.test.ts` 与 `tests/sync-main.test.ts`（git 脚本 hook 超时）。三个文件单独运行全部通过，与本变更无关。

## 产物

- 驱动与 mock provider：profile 目录 `run-084.mjs`、`mock-provider.mjs`，一次性脚本未入库
- 结果：profile 目录 `results-084.json`、`requests.jsonl`
- 会话落盘：profile 目录 `test-sessions/`
- profile 已删除，无截图