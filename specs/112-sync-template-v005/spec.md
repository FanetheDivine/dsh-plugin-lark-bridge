# Feature Specification: 同步模板 v0.0.5 工作流与实机脚本更新

**Feature Branch**: `chore/112-sync-template-v005`

**Created**: 2026-12-25

**Status**: Draft

**变更类别**: 插件变更

**Input**: User description: "将 dsh-plugin-template 的 0.0.4 → 0.0.5 版本变更同步到当前插件仓库 dsh-plugin-lark-bridge，沿用之前同步模板提交 e3f9322 时的做法，保留本插件自己的定制。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 加固 worktree 与 PR 轮询脚本 (Priority: P1)

维护者在 Windows 或 POSIX 环境使用 `.specify/scripts/` 与 `.dsh/skills/release/scripts/` 推进分支生命周期与等待 CI/PR 时，脚本能够识别已注册的关联 worktree、避免产生远程孤儿占号分支、过滤 bot 评论并防止旧的 `CHANGES_REQUESTED` 状态触发死循环，同时每轮轮询只启动单次 Node 解析进程。

**Why this priority**: 工作流脚本直接决定 worktree 创建、PR 等待与合并后清理的可靠性，故障会阻塞日常研发交付。

**Independent Test**: 在隔离临时 git 仓库与模拟 `WORKTREE_GH` 桩环境下运行 `create-worktree.sh`、`finish-worktree.sh`、`wait-pr-checks.sh`、`wait-pr-merge.sh` 与 `wait-ci-run.sh`，验证退出码、错误输出、占号回收与单次 Node 解析行为。 `[Unit: N/A — 工作流 shell 脚本；通过隔离临时仓库与桩命令实测]`

**Acceptance Scenarios**:

1. **Given** `--path` 指向未注册在 `git worktree list` 中的目录，**When** 执行 `.specify/scripts/finish-worktree.sh`，**Then** 脚本退出非零并保留原目录与主工作区 `main`。 `[Unit: N/A — 工作流脚本]`
2. **Given** 目标为已注册且已合并的关联 worktree，**When** 执行 `.specify/scripts/finish-worktree.sh --json --merged --path <worktree>`，**Then** 脚本使用 `-c core.longpaths=true` 并在回退 `fs.rmSync` 时启用重试，先清理本地 worktree 与分支再删除远程分支，远程删除失败时记录 `WARNINGS` 并退出 `5`。 `[Unit: N/A — 工作流脚本]`
3. **Given** 主工作区 `worktrees/<NNN>-<slug>` 目录已存在，**When** 执行 `.specify/scripts/create-worktree.sh --short-name <slug>`，**Then** 脚本在推送远程占号前报错退出且不在远程残留占号分支；后续失败时调用 `release_claim` 清理占号。 `[Unit: N/A — 工作流脚本]`
4. **Given** PR 在启动等待时已处于 `CHANGES_REQUESTED` 或轮询期间新增 bot 评论，**When** 执行 `.specify/scripts/wait-pr-merge.sh`，**Then** 脚本继续等待直到出现新的非 bot 评审/评论、新转为 `CHANGES_REQUESTED`、冲突、关闭或合并；人工账号（含 PR 作者）评论正常输出 `FEEDBACK`。 `[Unit: N/A — 轮询脚本]`
5. **Given** `.specify/scripts/wait-pr-merge.sh`、`.specify/scripts/wait-pr-checks.sh` 与 `.dsh/skills/release/scripts/wait-ci-run.sh` 处于等待循环，**When** 解析单轮状态 JSON，**Then** 每轮只调用 1 次 Node 进程并遵守原则 VII 单行增量输出。 `[Unit: N/A — 轮询脚本]`

---

### User Story 2 - 简化 real-device-test 脚本并保留本插件定制 (Priority: P1)

维护者在仓库根目录运行实机测试时，可以直接执行 `setup-env.sh --export`、`gui-up.sh` 与 `gui-down.sh --clean` 省略冗余参数并自动安全清理隔离目录，同时保留本插件的三行补丁叠加、`workspaceRoot` 注入、主行与调度行配置页验证及 `AuthOverlay` 弹窗处理。

**Why this priority**: 简化命令降低日常实机验证操作成本，`--clean` 保证临时运行目录安全回收，保留定制确保本插件三行与多行配置测试不退化。

**Independent Test**: 分别执行 `setup-env.sh --help`、`gui-up.sh --help`、`gui-down.sh --help`、`gui-down.sh --clean` 隔离拒绝测试，并核对 `setup-env.sh`、`browser-test.mjs`、`SKILL.md` 与 `references/pitfalls.md` 保留全部 `dsh-plugin-lark-bridge` 定制逻辑。 `[Unit: N/A — 实机测试脚本与 skill 文档]`

**Acceptance Scenarios**:

1. **Given** 维护者位于插件仓库根目录，**When** 执行 `eval "$(.dsh/skills/real-device-test/scripts/setup-env.sh --export)"`，**Then** 脚本默认取当前目录为仓库并生成默认 profile 名，支持 `--profile <name>` 与原有位置参数，且在写入 `cordis.patch.yml` 时保留 `toLinuxPath`、`workspaceRoot`、`# RDT_ISOLATION_BEGIN` / `# RDT_ISOLATION_END` 块与本插件工作区 `README.md` 描述。 `[Unit: N/A — 实机脚本]`
2. **Given** 当前 shell 已导出 `RDT_PROFILE` 与 `RDT_RUN_ROOT`，**When** 执行 `.dsh/skills/real-device-test/scripts/gui-up.sh` 与 `.dsh/skills/real-device-test/scripts/gui-down.sh --clean`，**Then** 两个脚本默认读取 `RDT_PROFILE`，`gui-down.sh --clean` 停止进程后校验 `RDT_RUN_ROOT` 隔离不变量并删除运行目录。 `[Unit: N/A — 实机脚本]`
3. **Given** `RDT_RUN_ROOT` 未设置或与 `~/.dsh`、仓库目录重叠，**When** 执行 `.dsh/skills/real-device-test/scripts/gui-down.sh --clean`，**Then** 脚本拒绝删除并退出非零。 `[Unit: N/A — 实机脚本]`
4. **Given** `.dsh/skills/real-device-test/SKILL.md`、`references/pitfalls.md` 与 `scripts/browser-test.mjs`，**When** 核对内容，**Then** 全部调用示例与提示改为直接执行脚本路径并补充 `--clean` 说明，同时完整保留三行装载、主行/调度行配置页与 `AuthOverlay` 等插件专有内容。 `[Unit: N/A — skill 文档与脚本]`

---

### User Story 3 - 统一脚本直接调用与可执行权限并记录变更 (Priority: P2)

维护者与 Agent 在文档、脚本提示与仓库脚本间直接调用 `.sh` 文件，所有被直接调用的脚本均具备 Git 索引 `100755` 可执行位，且 `CHANGELOG.md` 在 `## Unreleased` 记录本次模板同步。

**Why this priority**: 统一直接执行约定与权限位可消除跨平台权限报错，变更记录保持与历史模板同步提交一致的追溯性。

**Independent Test**: 核对 `.dsh/` 与 `.specify/` 下全部被直接调用的 `.sh` 脚本 Git mode 为 `100755`，`.dsh/` 与 `.specify/` 中不存在 `bash <script>.sh` 调用示例，且 `pnpm format && pnpm run full-check` 退出码为 0。 `[Unit: N/A — 仓库配置与质量门禁]`

**Acceptance Scenarios**:

1. **Given** `.dsh/` 与 `.specify/` 下全部 `.sh` 文件，**When** 查询 Git 索引模式与内容，**Then** `setup-env.sh`、`gui-up.sh`、`gui-down.sh`、`wait-ci-run.sh`、`wait-npm-version.sh`、`create-worktree.sh`、`finish-worktree.sh`、`sync-baseline.sh`、`sync-main.sh`、`check-spec-number.sh`、`wait-pr-checks.sh`、`wait-pr-merge.sh` 均为 `100755`，且 `.dsh/`、`.specify/` 与 `docs/` 中无 `bash <script>.sh` 调用形式。 `[Unit: N/A — Git 索引与文本核对]`
2. **Given** `CHANGELOG.md`，**When** 完成本次同步，**Then** `## Unreleased` 下包含本次同步 `dsh-plugin-template` `0.0.4` → `0.0.5` 更新的条目，且不写入任何本地绝对路径。 `[Unit: N/A — 文档核对]`

---

### Edge Cases

- Windows Git Bash 下 `git worktree list --porcelain` 输出盘符路径而 `pwd` 输出 POSIX 路径，`finish-worktree.sh` 比较前先通过进入目录取 `pwd` 归一。
- `finish-worktree.sh` 在远程分支已被 GitHub 自动删除时跳过删除并返回正常结果。
- `gui-down.sh --clean` 在 `gui.pid` 不存在时继续执行隔离校验与运行目录清理。
- `setup-env.sh` 在缺少 `package.json` 的目录无参运行时报错退出，保护 `~/.dsh` 与用户主目录。
- 本仓库已归档的 `changelogs/` 与历史 `specs/` 目录保持不变，不引入 `dsh-plugin-template` 自身的 `specs/`、`CHANGELOG.md` 或 `package.json` 版本号。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `.specify/scripts/create-worktree.sh`、`finish-worktree.sh`、`wait-pr-checks.sh`、`wait-pr-merge.sh` 与 `.dsh/skills/release/scripts/wait-ci-run.sh` MUST 同步 `dsh-plugin-template` `v0.0.5` 实现，保证工作区注册校验、长路径重试清理、远程分支删除顺序、占号冲突清理、bot 过滤、`reviewDecision` 基线对比与单次 Node 轮询解析。
- **FR-002**: `.dsh/skills/real-device-test/scripts/setup-env.sh`、`gui-up.sh`、`gui-down.sh` MUST 统一使用 `#!/usr/bin/env bash`、支持 `-h | --help`，实现默认工作目录、默认 `RDT_PROFILE`、`--profile` 与 `--clean` 安全清理能力。
- **FR-003**: `.dsh/skills/real-device-test/scripts/setup-env.sh` MUST 保留本插件的 `toLinuxPath`、`workspaceRoot` 注入、`# RDT_ISOLATION_BEGIN` / `# RDT_ISOLATION_END` 多行配置叠加与样本工作区 `README.md` 内容。
- **FR-004**: `.dsh/skills/real-device-test/scripts/browser-test.mjs`、`.dsh/skills/real-device-test/SKILL.md` 与 `.dsh/skills/real-device-test/references/pitfalls.md` MUST 改为直接执行脚本路径并补充 `--clean` 说明，同时保留本插件全部用例与故障排查内容。
- **FR-005**: `.dsh/skills/` 与 `.specify/scripts/` 中所有可独立执行的 `.sh` 文件 MUST 在 Git 索引中设为 `100755`，且 `.dsh/`、`.specify/`、`docs/` 中不再保留 `bash <script>.sh` 调用示例或内部调用。
- **FR-006**: `CHANGELOG.md` MUST 在 `## Unreleased` 记录本次从 `dsh-plugin-template` `0.0.4` → `0.0.5` 的同步内容。
- **FR-007**: 全部跟踪文件 MUST 遵守 `.specify/constitution.md` 原则 V（禁止本机盘符绝对路径），且交付前 MUST 通过 `pnpm format && pnpm run full-check`。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `.specify/scripts/` 与 `.dsh/skills/release/` 下全部脚本与 `dsh-plugin-template` `v0.0.5` 一致且功能实测通过。
- **SC-002**: `.dsh/skills/real-device-test/` 在支持 `--help`、无参 `--export`、默认 `RDT_PROFILE` 与 `--clean` 安全清理的同时，完整保留本插件三行配置与浏览器用例定制。
- **SC-003**: 仓库中全部可独立执行的 `.sh` 脚本 Git 索引 mode 为 `100755`，且 `.dsh/`、`.specify/` 与 `docs/` 中 `bash <script>.sh` 匹配数为 0。
- **SC-004**: `pnpm format && pnpm run full-check` 退出码为 0，且 `git diff origin/main -- src/ tests/` 为空。

## Assumptions

- `.dsh/skills/release/SKILL.md` 已在前期提交 `6041614` 中对齐 `dsh-plugin-template`，本次保持现状。
- 历史 `specs/` 与已归档 `changelogs/` 属于历史记录，不在本次同步修改范围内。
- 本次变更不修改 `src/` 运行时源码、前端 UI 或 `@deepseek-ai/dsh-*` 依赖版本，不需要重跑完整宿主 GUI 实机测试。
