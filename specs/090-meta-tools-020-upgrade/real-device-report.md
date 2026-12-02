# 实机测试报告 090（meta-tools 0.2.0 升级）

## 环境

- 宿主版本：`dsh` 0.2.2-rc.5（全局安装，与 `package.json` 的 `@deepseek-ai/dsh-agent` 一致）
- profile：`rdt-090`，插件以链接方式安装当前检出，`dist` 由 `pnpm build` 生成
- 随包 `dsh-plugin-meta-tools`：`0.2.0`
- mock provider：`mock-model` 与 `mock-strong`，按消息标记发出 `session_list`/`session_create` 调用
- 调度会话经 `sessionController.create({ agentPreset: 'sa-dispatch' })` 创建
- 浏览器：不适用。本变更不改前端，阶段 3 跳过

## 后端用例

| 用例 | 结果 | 关键断言 |
| --- | --- | --- |
| A1 插件与预设装载 | PASS | 插件 fiber 已激活；加载版本与仓库一致；随包 meta-tools 为 `0.2.0`；预设名册含 `sa-dispatch`（`standard`、`ptc`、`minimal`、`cordis`、`sa-dispatch`） |
| B1 调度会话工具表 | PASS | 32 个工具，工具名无重复；含 `session_list`、`session_create`、`list_models`、`session_model`、`list_presets` |
| C1 session_list 参数 | PASS | 参数为 `workspace_id`、`cwd`、`session_id`、`title`、`limit`、`titles`、`include_archived`；含 `session_id` 与 `title`，无 `query` |
| C2 session_list 无筛选 | PASS | 返回两个工作会话（alpha-090-task、beta-090-task） |
| C3 session_list title 筛选 | PASS | `title=alpha-090` 只命中 alpha-090-task，不含 beta |
| C4 session_list session_id 筛选 | PASS | `session_id=a20f5a19`（beta 的 id 片段）只命中 beta-090-task，不含 alpha |

B1 的完整工具表：

```text
edit, glob, grep, list_models, list_presets, pwsh, read, read_image, send_report,
session_archive, session_create, session_get, session_list, session_manage,
session_model, session_pin, session_restore, session_send, session_stop,
session_unmanage, skill, task_end, task_update, web_fetch, working_directory,
workspace_create, workspace_list, workspace_note_remove, workspace_note_set,
workspace_remove, workspace_rename, write
```

`meta-tools` 提供十三项，`sa-dispatch` 提供 `session_create` 与七个调度专属工具，其余来自标准预设与全局行。工具集与 0.1.8 时一致。

## 浏览器流程

不适用。变更不改前端产物，本次只跑后端用例。

## 热更新验证

不适用。本变更不新增配置项，`meta-tools` 开关由预设补丁固定；热更新链路未改动。

## 发现的问题

- 驱动初次运行 C1、C4 失败，均为驱动脚本用法问题，非插件缺陷：
  - C1：请求里的工具 schema 是 JSON Schema（`{ type, properties }`），需读 `parameters.properties` 的键。
  - C4：会话 id 统一以 `session-` 开头，取前 8 位会同时命中两个会话；改用去掉前缀后的 id 片段。
  - 修正后 6/6 通过。
- 全量 `pnpm test:code` 在本机 `tests/worktree-extension.test.ts` 失败：`create-worktree.sh` 在 native-Windows bash shim 下从 `.specify` 点目录路径执行时 line 112 解析报错。该脚本与测试文件相对 `origin/main` 逐字未改，`bash -n` 通过，从 `/tmp` 副本执行正常，属本机 shim 环境问题，Linux CI 不受影响。typecheck、lint、`test:dist` 均通过。

## 产物

- 驱动与 mock provider：profile 目录 `run-090.mjs`、`mock-090.mjs`，一次性脚本未入库
- 结果：profile 目录 `results-090.json`、`requests.jsonl`
- 会话落盘：profile 目录 `test-sessions/`
- profile 已删除，无截图