# dsh-plugin-lark-bridge

[![npm](https://img.shields.io/npm/v/dsh-plugin-lark-bridge?logo=npm&label=npm)](https://www.npmjs.com/package/dsh-plugin-lark-bridge)

借助 lark-cli，让 DSH 以飞书机器人身份和你私聊对话。

## 使用

1. 安装或升级 lark-cli：

   ```sh
   npm install -g @larksuite/cli@latest
   ```

2. 配置机器人身份：

   ```sh
   lark-cli config init
   ```

3. 登录授权用户：

   ```sh
   lark-cli auth login --scope auth:user.id:read
   ```

4. 在「用飞书和DSH对话」的配置页选择工作区。
5. 在飞书私聊机器人，与 DSH 对话。

## 关于调度会话

本插件提供 `SA-调度会话` 预设，用于派发与统一管理任务会话。

桥接会话默认使用 `SA-调度会话` 预设，如果希望使用会话调度能力，请勿改此配置。

`SA-调度会话` 支持后台任务工具 `job_output`、`job_list`、`job_kill`，也可以把长时间运行的 shell 命令放入后台。

`SA-调度会话` 内置持久化调度笔记系统，可记录暂不能立刻创建的待建任务、针对单个任务的特殊要求或延迟指令，以及遇到 429 限流等运行场景的自定义处理策略，并在新建调度会话与上下文压缩后自动恢复可见。
