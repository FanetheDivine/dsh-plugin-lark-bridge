# Research: 通知发送附件

## R1 附件模块的职责边界

**Decision**: 参数解析后的路径校验、体积判定与形态判定放进 `src/attachments.ts`；`src/tools.ts` 只负责编排（解析任务、拼正文、逐个发附件）。

**Rationale**: `tools.ts` 已经 299 行，混入文件系统与路径规则后难以单测。`attachments.ts` 只依赖 `node:fs/promises`、`node:path` 与 `workspace-path.ts`，可独立断言。

**Alternatives considered**: 全部写进 `tools.ts`——单测需要构造 CLI 桩才能触达校验逻辑，失败路径难覆盖。

## R2 会话工作目录的来源

**Decision**: 从 `exec.agent.session.header.cwd` 取会话工作目录；缺失或为空时退回 `process.cwd()`。

**Rationale**: 宿主 `ToolExecutionInput` 带 `agent`，`Agent.session` 是 `Session`，`SessionHeader.cwd` 是创建会话时校验过的绝对路径。附件工具与 `send_report` 不同，调用发生在桥接会话里，`header.cwd` 正是模型使用相对路径时的直觉基准。

**Alternatives considered**: 用配置项 `workspaceRoot`——那是注入目标工作区，不等于当前会话目录。

## R3 让 lark-cli 接受任意位置的本地文件

**Decision**: 给 `RunOptions` 加可选 `cwd`，`defaultRunner` 把它传给 `spawn`；附件消息以文件所在目录为 CLI 工作目录，`--image`/`--file` 只传文件名。

**Rationale**: lark-cli 文档规定媒体参数只接受相对于当前工作目录、且解析后仍在该目录内的路径，绝对路径与 `..` 被拒绝。把 cwd 设为文件所在目录后，文件名即满足两条约束，且飞书侧显示的文件名保持原样。

**Alternatives considered**:
- 复制到临时目录：安全，但飞书侧文件名变成临时名，用户看到的是 `a1.png` 这类名字。
- 直接传绝对路径：被 lark-cli 拒绝。

## R4 Windows 参数字符串的安全引号

**Decision**: `createSpawnSpec` 保留现有安全 token 快路径；不满足时，只要 token 不含 `"`、`%`、`!`、`^`、`&`、`|`、`<`、`>` 与换行，就用双引号包裹，末尾反斜杠加倍；仍含上述字符时报 `unsafe-arg`。

**Rationale**: Windows 上用 `shell: true` 启动 npm 的 `.cmd` 垫片，参数会被拼进命令字符串。中文名与空格在引号内是安全的字面量；`%`、`!`、`&`、`|`、`<`、`>`、`^` 在 `cmd.exe` 内仍有特殊含义，继续拒绝。

**Alternatives considered**: 关闭 `shell`——Node 在 Windows 上无法直接执行 `.cmd`，`lark-cli` 是 npm 垫片。

## R5 图片与文件的判定

**Decision**: 扩展名（小写）属于 `jpg`、`jpeg`、`png`、`webp`、`gif`、`bmp`、`ico`、`tiff`、`heic` 时走 `--image`，其余走 `--file`。

**Rationale**: 扩展名集合取自飞书上传图片接口的支持列表；lark-cli 按 `--image`/`--file` 自行推断消息类型，插件不需要读文件头。

**Alternatives considered**: 读文件魔数——多一次读取，且 TIFF/HEIC 会与飞书行为不一致。

## R6 GUI 卡片的数据来源

**Decision**: `parseNotifyArgs` 读取 `attachments` 数组，逐项取文件名（同时按 `/` 与 `\` 切分）；`buildNotifyNode` 在正文为空但附件非空时也产出卡片。

**Rationale**: 卡片数据完全来自 `tool/call` 参数，与现有 `text`、`summary`、`task_id` 的取法一致；只发附件的通知必须在 GUI 留下记录。

**Alternatives considered**: 从工具结果读附件名——结果只带计数，历史会话补载时也拿不到参数。

## R7 结果字段

**Decision**: 保留 `messageId`（第一条消息），新增 `attachmentCount` 与 `messageIds`。

**Rationale**: 模型需要知道发了几个附件；界面与测试需要逐条消息标识。第一条消息可能是正文，也可能是第一个附件，`messageId` 的语义不变。

**Alternatives considered**: 只回 `attachmentCount`——排障时缺少每条消息的标识。

## R8 文档同步范围

**Decision**: 更新 `README.md` 的工具说明、`docs/how-it-works.md` 的 `lark_notify` 段落、`docs/known-risks.md` 的附件限制，push 前在 `CHANGELOG.md` 增加条目。

**Rationale**: 宪章按读者分文档归属：功能说明归 README，机制归 how-it-works，限制归 known-risks，条目按分支规则归 CHANGELOG。

**Alternatives considered**: 只写 CHANGELOG——用户查功能时找不到附件用法。