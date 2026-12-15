# 实机测试报告 0.4.23 feat/101-dispatch-session-job-tools

## 环境

- 宿主版本：0.3.0-rc.1
- profile：`rdt-101-dispatch-jobs`
- 平台：Windows，shell 工具 `pwsh`
- 驱动方式：宿主 `runProfile` + mock provider，隔离 profile 的 `cordis.patch.yml` 使用 `workspaceRoot: ''`，运行环境设置 `DSH_PERMISSION_MODE=danger-full-access` 以避开本机 Windows ACL 沙箱写入限制

## 后端用例

| 用例 | 结果 | 关键断言 |
| --- | --- | --- |
| A1 插件与 `SA-调度会话` 预设已激活 | PASS | 插件 fiber 状态为 2；名册含 `standard` 与 `sa-dispatch`，两项均无 `broken` |
| B1 调度会话工具表含三项 job 工具，shell 工具声明 `run_in_background` | PASS | `job_output`、`job_list`、`job_kill` 各出现 1 次；`pwsh` 声明含 `run_in_background`；无 `ask_user_question`；含 `session_create`、`task_update`、`list_models`、`session_model`、`list_presets` 等调度工具；系统提示含调度提示词与 `tool-jobs` 自带的后台任务规则 |
| B2 后台任务完成通知唤醒调度会话并可 `job_output` 读取结果 | PASS | 后台任务 `pwsh-44b09ae80b4d4338` 运行中不阻塞首轮；2 秒后完成通知唤醒空闲调度会话并产生 2 次模型请求；`job_output` 读取到 `BG_START`、`BG_END` 与 `[status: completed...]`，输出约 2649 字节 |
| B3 前台命令超时转入后台并可用 `job_output` 收取结果 | PASS | 1000ms 超时返回 `[still running after 1000ms; moved to background job ...]`；随后 `job_output(wait: true)` 读取到 `TIMEOUT_BG_OK` 与 `[status: completed...]` |
| B4 `job_list` 列出后台任务，`job_kill` 终止任务并确认 killed 状态 | PASS | 后台任务 `pwsh-38ad0e1031ca4005` 出现在 `job_list`；`job_kill` 返回取消请求；`job_output(wait: true)` 确认 `[status: killed...]` |

## 浏览器流程

本次变更只涉及调度会话的宿主工具组合，无新增前端界面；未运行浏览器流程。

## 热更新验证

本次未修改插件运行时代码，未执行热更新验证。

## 发现的问题

无插件缺陷。测试驱动首次运行时从 `[still running after ...; moved to background job <id>]` 中按空白提取 job id，误把尾部 `]` 带入 `job_output` 请求；修正测试驱动的 job id 提取规则后 B3 通过。

## 产物

- 后端结果：`specs/101-dispatch-session-job-tools/real-device-results.json`（5 项全部 PASS）
- 模型请求记录与会话落盘：位于测试时创建的临时 profile，验证完成后已清理
