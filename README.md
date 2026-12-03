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

## 关于通知

`lark_notify` 的正文按 Markdown 渲染，飞书私聊与 DSH 界面都显示标题、列表、粗体、代码块与链接。

DSH 界面的通知卡片默认展开。标题下方显示关联的任务行与会话行，展示任务名称、会话标题与标识，点击可跳转到对应会话；任务已结束或会话已归档时取消链接并附带状态标签。正文可以选中后用「引用文本」带到输入框。

正文超过单条消息上限时，插件改发一张正文直接铺开的卡片，标题取正文第一行。

需要把文件或截图发给用户时，把本地路径写进 `attachments`：插件在正文之后按顺序逐个发送，图片显示为图片消息，其余显示为文件消息。一次最多 10 个，图片上限 10 MB，其他文件上限 30 MB。路径先按会话工作目录解析，找不到再按完整路径解析，`~/`、`/c/...` 与 `C:\...` 写法都可用。DSH 界面的通知卡片在底部常显附件列表，折叠正文时保持可见，点击在右侧打开该文件。
