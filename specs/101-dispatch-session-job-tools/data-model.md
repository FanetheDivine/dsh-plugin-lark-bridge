# Data Model: 调度会话加入后台任务工具

本特性不引入持久化数据。涉及以下配置与运行时概念。

## `SA-调度会话` 预设子行

| 字段 | 值 | 约束 |
| --- | --- | --- |
| `id` | `tool-jobs` | 与标准预设一致，预设内唯一 |
| `name` | `@deepseek-ai/dsh-tool-jobs` | 宿主按包名加载 |
| `config` | 无 | 沿用宿主默认完成通知、等待超时与输出内联配置 |

`SA-调度会话` 的其余子行、顺序约束与配置保持不变。

## 工具集合

| 工具 | 来源 | 说明 |
| --- | --- | --- |
| `job_output` | `tool-jobs` | 读取后台任务增量输出与最终结果，支持 `wait` |
| `job_list` | `tool-jobs` | 列出当前会话可见的后台任务 |
| `job_kill` | `tool-jobs` | 终止仍在运行的后台任务 |
| `bash` / `pwsh` | `tool-bash` / `tool-pwsh` | 在 jobs 服务可用时声明 `run_in_background`；前台命令超时后转入后台 |

## 后台任务

| 属性 | 说明 |
| --- | --- |
| job id | 后台任务标识，由宿主任务运行时分配 |
| 状态 | `running`、`stopping`、`completed`、`killed`、`failed` |
| 输出 | stdout 与 stderr 的增量读取与最终结果 |
| 完成通知 | 任务结束时由 `tool-jobs` 投递给所属调度会话 |

## 状态转换

1. 调度会话以 `run_in_background: true` 启动命令，或以超时前台命令触发宿主转交，获得 job id。
2. 任务从 `running` 进入 `completed`、`killed` 或 `failed`。
3. `job_output` 读取未消费输出；`job_list` 查看当前任务；`job_kill` 把运行中的任务转为 `stopping` 并等待宿主确认终止。
4. 任务完成通知按宿主默认 `completionDelivery: wakeup` 在调度会话空闲时开启新轮次，忙碌时进入下一步输入。
