# 开发

## 本地加载

1. 运行 `pnpm dev`，tsdown 监听 `src/` 并重建 `dist/index.mjs` 与 `dist/client.js`。
2. 在 profile 的 `cordis.patch.yml` 中加入：

```yaml
- insert:
    - id: dsh-plugin-lark-bridge-dev
      name: file:///<repo>/dist/index.mjs
```

前端部分不需要额外的插件行。宿主读到包的 `dsh.client` 声明后加载 `dist/client.js`。改动前端代码后重建并刷新页面。

## 热更新

在同一文件启用 `hmr` 并监听 `dist`：

```yaml
- id: hmr
  disabled: false
  config:
    root: ["<repo>/dist"]
    ignored: ["**/node_modules"]
```

- 修改补丁后无需重启 DSH，运行中的 profile 会重新应用补丁。
- 插件行指向新路径时同时修改 `id`，确保宿主加载新路径的模块。
- 仓库路径含 `.dsh` 等点目录时，去掉默认的 `**/.*` 忽略规则。

## 前端构建

`tsdown.config.ts` 有两组构建：

| 构建组 | 入口 | 产物 |
| --- | --- | --- |
| 宿主 | `src/index.ts` | `dist/index.mjs` |
| 浏览器 | `src/client/index.ts` | `dist/client.js` |

- 浏览器组用 banner/footer/intro 包成 `window.__ModuleLoader__.load({ id, factory })` 闭包工厂。
- `PLATFORM_MODULES` 列出宿主冻结模块表提供的模块，构建时保持 external。
- 新增或升级宿主客户端依赖时，核对平台种子表与宿主版本。
- 类型声明由 `tsc -p tsconfig.build.json` 生成到 `dist/client/`。
- 前端 UI 风格与组件复用约束见[宪章](../.specify/constitution.md)原则 VI。

## 前端 UI 链接

前端 UI 里 `a` 标签的 `href` MUST 使用完整 URL：

- 完整 URL 含协议与主机，例如 `https://github.com/FanetheDivine/dsh-plugin-lark-bridge`。
- Desktop 用应用内地址加载前端页面。`href` 写成相对路径时，点击后指向应用地址，打不开目标。

## 环境要求

- Node.js 24.9 及以上，与 DSH 的运行要求一致；CI 使用 Node 24。
- pnpm 11。

## 命令

| 命令 | 作用 |
| --- | --- |
| `pnpm dev` | 监听并构建 |
| `pnpm build` | 打包、生成类型声明并运行 `test:dist` |
| `pnpm check` | 依次运行类型检查、lint 和 `test:code` |
| `pnpm full-check` | 依次运行 `check` 与 `build` |
| `pnpm typecheck` | 类型检查 |
| `pnpm lint` | biome 检查 |
| `pnpm lint:fix` | biome 检查并自动修复 |
| `pnpm format` | biome 格式化 |
| `pnpm test:code` | 只运行源码测试 |
| `pnpm test:dist` | 只运行产物测试，要求 `dist` 新鲜 |
| `pnpm run release` | 检查并发布新版本 |

代码质量门禁见[宪章](../.specify/constitution.md)原则 IV；`test:code` 与 `test:dist` 用于局部验证。

## 发布

npm 包为 `dsh-plugin-lark-bridge`，之后由 CI 用 Trusted Publishing 发布。

首次发布由维护者手工完成，因为 npm 要求包已存在才能绑定 Trusted Publisher。

| 步骤 | 命令 | 说明 |
| --- | --- | --- |
| 登录 | `npm login --auth-type=web` | 浏览器授权，凭据写入 `~/.npmrc` |
| 引导发布 | `pnpm build && npm publish` | 只有 `0.1.0` 需要 |
| 绑定 | `npm trust github dsh-plugin-lark-bridge --repo FanetheDivine/dsh-plugin-lark-bridge --file ci.yml --allow-publish -y` | 需要 2FA 口令 |
| 核对 | `npm trust list dsh-plugin-lark-bridge` | 只有 1 条 GitHub Actions 绑定 |
| 后续发布 | `pnpm run release` | 递增版本、归档 CHANGELOG、推送 commit 与 tag |

绑定参数必须与 workflow 一致：

| 字段 | 值 |
| --- | --- |
| Provider | GitHub Actions |
| Repository | `FanetheDivine/dsh-plugin-lark-bridge` |
| Workflow | `.github/workflows/ci.yml` |
| Environment | 空 |
| 允许的动作 | publish |

- `scripts/publish-guard.mjs` 查询 registry；目标版本已存在时 `publish` job 跳过发布。
- `publish` job 使用 runner 自带的 npm；npm 低于 11.5.1 时该 job 直接失败。
- 引导发布不带 provenance，从 CI 发布的版本开始生成。

## CI

`.github/workflows/ci.yml` 有两个 job：

| Job | 触发 | 内容 |
| --- | --- | --- |
| `check` | PR、打 tag | Node 24 上运行 `pnpm run full-check` |
| `publish` | 打 tag | 用 OIDC 发布新版本；版本已存在时跳过 |

- `full-check` 依次运行 `check` 与 `build`：`check` 不读取 `dist`，产物测试在 `build` 末尾执行。
- `pnpm run release` 推送 tag 后触发 `publish`。

## 测试

| 文件 | 覆盖内容 |
| --- | --- |
| `tests/plugin.test.ts` | 配置校验、热重载、工具与路由接线 |
| `tests/cli.test.ts` | 本机命令调用、JSON 解包、stdin 与退出码 |
| `tests/cli-process.test.ts` | Unix/Windows 进程参数、安全 token 与同步启动异常 |
| `tests/auth.test.ts` | CLI、bot、user 独立状态、完整检测与并发复用 |
| `tests/workspace.test.ts` | 注册解析、删除失效与异步乱序 |
| `tests/workspace-path.test.ts` | Linux 风格路径、平台比较与 Host 转换 |
| `tests/bridge.test.ts` | 事件过滤、去重、提醒格式化与注入 |
| `tests/sessions.test.ts` | 工作区校验、创建/复用、标题、置顶与持久化 |
| `tests/tools.test.ts` | 参数校验、分段发送与失败返回 |
| `tests/routes.test.ts` | 同源校验、状态投影与动作路由 |
| `tests/state.test.ts` | 状态读写、去重窗口与损坏恢复 |
| `tests/lark-super-agent-index.test.ts` | 调度行提供 `larkSuperAgent` 服务与被管理会话能力 |
| `tests/lark-super-agent-service.test.ts` | 桥接状态读取与路径转换、被管理判定、上报投递、失败与归档通知 |
| `tests/lark-super-agent-notes.test.ts` | 任务与工作区笔记、zod 校验、状态转换、结束与 git 提交 |
| `tests/lark-super-agent-reports.test.ts` | 上报记录、附件复制与任务归属 |
| `tests/lark-super-agent-git.test.ts` | git 初始化、路径限定提交与串行队列 |
| `tests/lark-super-agent-blocks.test.ts` | 上报、失败与归档通知块的格式与转义 |
| `tests/sa-dispatch.test.ts` | 任务与会话管理工具契约与提示词注册 |
| `tests/session-create.test.ts` | 覆写的 `session_create`：任务会话预设、模型优先级、建任务与注册 |
| `tests/task-model.test.ts` | 任务会话模型与预设的配置读取 |
| `tests/managed-ask-guard.test.ts` | 被管理提问的固定 S 结果、未管理调用透传、等待中止与网关取消 |
| `tests/managed-task-rules.test.ts` | S 的固定上报指令及等待取消提醒 |
| `tests/managed-turn-report.test.ts` | 轮次结束自动上报的触发与接管补发 |
| `tests/presets-patch.test.ts` | 补丁行、调度预设子行与标准预设快照的差异 |
| `tests/config-form.test.ts` | 主行与调度行配置页草稿模型、校验、保存、恢复默认、放弃与卸载 |
| `tests/client-logic.test.ts` | 前端工作区选项、鉴权弹窗 reducer、共享状态控制器与预设下拉纯逻辑 |
| `tests/managed-task-log.test.ts` | 托管任务日志写入与异步事件处理 |
| `tests/pack-report.test.ts` | npm 包产物清单汇总与 `pack-report` 门禁检查 |
| `tests/package-pack.test.ts` | npm 包全量构建产物、三行资产、依赖声明与打包边界校验（产物测试） |
| `tests/dependency-versions.test.ts` | 全部 `@deepseek-ai/*` 直接、peer 与传递依赖对齐及 `minimumReleaseAgeExclude` 校验 |
| `tests/dist-freshness.test.ts` | 基于打包入口、声明与导出目标推导的产物新鲜度判定 |
| `tests/helpers.ts` | 模拟宿主 `ctx` 与表单作用域，记录注册、事件监听与日志 |
| `tests/support/standard-preset.yml` | 宿主 `0.3.0-rc.1` 标准预设快照，供预设补丁测试比对 |
| `tests/support/primitives.ts` | 把平台表单模型解析到源码，并为纯逻辑导入提供 UI 最小占位 |
| `tests/support/dist-freshness.ts` | 全量构建产物清单推导与新鲜度判定 |
| `tests/support/pack-report.ts` | 打包清单汇总报告生成与校验 |

测试要求见[宪章](../.specify/constitution.md)原则 II。文案与元数据的规范见 [i18n.md](./i18n.md)。

vitest 拆成 `code` 与 `dist` 两个 project。产物测试读取 `dist`，由 `build` 末尾的 `test:dist` 执行；`test:code` 不读取 `dist`。产物缺失或早于构建输入时，产物测试失败并提示运行 `pnpm build`。

纯文档流程变更不新增测试文件时，仍须运行质量门禁。专项验收步骤记录在对应 spec 的 `quickstart.md`。

端到端浏览器与宿主装载用例由隔离实机测试流程驱动，见 [real-device-test](../.dsh/skills/real-device-test/SKILL.md)。`vitest.config.ts` 把 `@deepseek-ai/dsh-client-ui-primitives` 及其 `/client` 子路径映射到 `tests/support/primitives.ts` 以便在纯 Node 环境下导入前端纯逻辑模块。

## Spec Kit 流程

DSH 从 `.dsh/skills/` 加载 `speckit-*` skill，在对话框输入 `/` 调用。

- 执行条件见 [AGENTS.md](../AGENTS.md#开发流程) 的开发流程节。
- 分支与 worktree 规则见 `/speckit-worktree-create`。

| 步骤 | 命令 | 产出 |
| --- | --- | --- |
| 1 | `/speckit-worktree-create <需求描述>` | 主工作区 `main` 同步到 `origin/main`，占号分支与 worktree |
| 2 | `/speckit-specify <需求描述>` | 探索现状写入 `research.md`，缓存外部文档/UI 到 `references/`，生成 `spec.md` 并按 `speckit-clarify` 规则澄清需求，完成后等待用户确认规格 |
| 3 | `/speckit-plan` | 补充技术调研到 `research.md`，按 `speckit-clarify` 规则澄清技术取舍，生成 `plan.md` 及 `data-model.md`、`contracts/`、`quickstart.md` 等设计产物，完成后等待用户确认方案 |
| 4 | `/speckit-tasks` | 按用户故事拆分的 `tasks.md`，含 `data-model.md` 受约束字段引用校验 |
| 5 | `/speckit-analyze` | 跨产物一致性报告，含 `data-model.md` 字段约束覆盖与冲突检查 |
| 6 | `/speckit-implement` | 按 `tasks.md` 阶段完成的实现与验收前汇总，完成后等待用户验收 |
| — | `/speckit-clarify` | 供 `speckit-specify` 与 `speckit-plan` 引用的通用提问规则 |
| — | `/speckit-intake <报告>` | `issues.md` 中的轻量记录，并按类型分流到 `/speckit-converge` 或 `/speckit-specify` |
| 7 | `/speckit-worktree-finish` | 基线同步、编号校验、PR、无上限等待 CI 与合并、合并后同步主工作区 `main` 并清理，或以 `abandon` 放弃：删除 worktree 与本地分支，关闭 PR 并删除远程分支；两种模式都在清理前同步 `main` |

- `base_ref` 默认为 `origin/main`，必须已包含 `.specify/scripts/` 与 `.dsh/skills/`。
- 创建 worktree 时，`.specify/scripts/create-worktree.sh` 先同步远程全部分支，再推送 `<type>/<NNN>-<name>` 占号，最后创建 worktree。
- 同号分支按完整分支名排序，保留第一个，其余自动改号；占号失败时中止，不留下分支与 worktree。
- `/speckit-worktree-finish` 在推送与 PR 前运行 `.specify/scripts/check-spec-number.sh`，发现同号时停止。
- `worktrees/` 已加入 `.gitignore`，biome 与 vitest 也会跳过它。
- 记录与分流规则见 [speckit-intake](../.dsh/skills/speckit-intake/SKILL.md)，触发条件见 [AGENTS.md](../AGENTS.md#主流程)。

## 维护 Spec Kit 流程

`.dsh/skills/speckit-*` 与 `.specify/templates/` 由本仓库直接维护，统一按当前 git 分支末段（匹配 `^[0-9]{3,}-`）推导 `specs/<NNN>-<name>/` 并直接读取 `.specify/templates/` 与 `.specify/constitution.md`。

- [speckit-clarify](../.dsh/skills/speckit-clarify/SKILL.md) 定义通用提问规则，由 [speckit-specify](../.dsh/skills/speckit-specify/SKILL.md) 与 [speckit-plan](../.dsh/skills/speckit-plan/SKILL.md) 引用。
- `research.md` 遵循 [research-template.md](../.specify/templates/research-template.md)，在 `speckit-specify` 阶段初始化并在 `speckit-plan` 阶段复用补充；`references/` 与外部来源索引遵循[宪章](../.specify/constitution.md)原则 V。
- [speckit-intake](../.dsh/skills/speckit-intake/SKILL.md) 独立维护 `issues.md` 与分流规则。
- [speckit-worktree-create](../.dsh/skills/speckit-worktree-create/SKILL.md) 与 [speckit-worktree-finish](../.dsh/skills/speckit-worktree-finish/SKILL.md) 管理分支占号、worktree 生命周期与 PR 交付。

## 维护 worktree 与轮询脚本

worktree 与 CI 轮询脚本在 `.specify/scripts/`，配置在 `.specify/worktree-config.yml`。输出规范见[宪章](../.specify/constitution.md)原则 VII。

- `spec-number-lib.sh`：编号解析与同号分支匹配。
- `check-spec-number.sh`：交付前的编号唯一性校验。
- `create-worktree.sh`：同步主工作区、占号并创建 worktree。
- `sync-main.sh`：主工作区 `main` 同步。
- `sync-baseline.sh`：把 `origin/main` 合入当前分支。
- `finish-worktree.sh`：清理 worktree 与分支。
- `wait-pr-checks.sh`：克制输出等待 PR CI 检查完成或快速失败。
- `wait-pr-merge.sh`：克制输出等待 PR 合并、关闭、冲突或评审反馈。
- `wait-ci-run.sh`：克制输出等待 GitHub Actions workflow run 完成。

## 文件地图

```text
cordis.patch.yml            # 主行、调度行与调度预设行，dsh plugin add 时插入 profile
rows/<行>/                  # lark-super-agent 与 sa-dispatch 的图标与元数据
src/
├── index.ts                # 打包入口，导出 name、inject、apply、Config
├── config.ts               # Config schema、默认值、严格校验与热重载读取
├── constants.ts            # 共享常量
├── cli.ts                  # 本机命令与子进程
├── auth.ts                 # CLI、bot、user 独立连接状态
├── bridge.ts               # 事件消费、过滤、去重与注入
├── workspace.ts            # 注册工作区解析与删除失效
├── workspace-path.ts       # Linux 风格路径与 Host 原生路径转换
├── sessions.ts             # 工作区会话创建、恢复、固定标题与置顶
├── state.ts                # 会话标识、归一化路径与去重窗口持久化
├── tools.ts                # lark_notify 工具
├── routes.ts               # 同源 JSON 路由
├── errors.ts               # 可诊断错误
├── types.ts                # 宿主类型再导出
├── utils.ts                # 零依赖工具函数
├── lark-super-agent/       # 调度行：服务、笔记、上报、归档与 git
│   └── managed/            # 被管理会话能力：提问拦截、S、自动上报与通知
├── sa-dispatch/            # SA-调度会话子行：调度工具与提示词
└── client/
    ├── index.ts            # 浏览器入口：字典、弹窗、配置页、任务配置页与通知卡片
    ├── api.ts              # 路由调用与状态类型
    ├── auth-overlay.tsx    # shell.overlay 共用设置弹窗与状态 reducer
    ├── auth-panel.tsx      # 三个连接状态与检测按钮
    ├── terminal-command.tsx # 只读终端命令与复制按钮
    ├── status-controller.ts # 共享检测、订阅与轮询
    ├── config-form.ts      # 单工作区草稿模型与行键常量
    ├── config-page.tsx     # 注册工作区下拉（宿主 Menu）与配置页视图
    ├── task-config.tsx     # lark-super-agent 行的普通/复杂任务模型与预设及默认类型配置页
    ├── notify-card.tsx     # 通知正文卡片的渲染
    ├── notify-node.ts      # 通知正文卡片的 Conversation Definition
    ├── preset-defaults.ts  # 预设名册与选择
    ├── preset-select.tsx   # 预设下拉
    ├── task-model-field.tsx # 普通/复杂任务分组组件（默认切换、模型与预设）
    └── locales.ts          # 中英文字典与命名空间
dist/
├── index.mjs               # 主行宿主产物
├── lark-super-agent.mjs    # 调度行宿主产物
├── sa-dispatch.mjs         # SA-调度会话子行产物
├── client.js               # 浏览器产物（闭包工厂）
├── index.d.ts              # 宿主类型声明
└── client/                 # 前端类型声明
scripts/release-archive.mjs # 发布时归档 CHANGELOG
locale/                     # 插件元数据资源，规范见 i18n.md
tests/                      # vitest 单元测试
docs/                       # 开发者文档
specs/<NNN>-<name>/         # 每个需求的 spec、plan、tasks 与 issues.md
.dsh/skills/
├── real-device-test/       # 四重隔离实机端到端测试 skill 与脚本
├── release/                # 发版 skill
└── speckit-*/              # Spec Kit 流程 skill
.specify/
├── constitution.md         # 项目宪章
├── worktree-config.yml     # worktree 配置
├── templates/              # Spec Kit 产物模板
└── scripts/                # worktree 与 CI 轮询脚本
.github/workflows/ci.yml    # CI：check（Node 24）与 tag 发布
```
