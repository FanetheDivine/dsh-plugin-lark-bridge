# 实现计划：同步模板 GUI 端口占用时的系统分配回退

**分支**：`fix/104-gui-port-fallback` | **日期**：2026-12-18 | **规格**：[spec.md](./spec.md)

**输入**：`specs/104-gui-port-fallback/spec.md`

**状态**：Approved

## Open Decisions

无待确认决策。

## Clarifications

### Session 2026-12-18

- [D-001] Q: 期望端口与系统分配优先级？ -> A: 期望端口空闲时优先使用，被占用时回退 `--port 0` 由系统分配。
- [D-002] Q: 占用进程如何处置？ -> A: 保持占用进程运行，不执行 `taskkill`。
- [D-003] Q: 实际端口如何传递？ -> A: 从 `gui-run.log` 解析并导出为 `RDT_GUI_PORT`，`RDT_GUI_URL` 使用实际端口。
- [D-004] Q: 本仓库 `real-device-test` 定制如何保留？ -> A: 保留 `SKILL.md` 阶段 2 的 `src/tools.ts`（`lark_notify`）与插件配置键说明，同步更新 `references/pitfalls.md` 端口占用条目。

## Review Record

- 2026-12-18 | 决策：Approved | 范围：当前完整计划 | 未决项：无 | 风险：旧版宿主日志无访问地址且以 `--port 0` 启动时无法确定端口，脚本将报错退出并提示查看日志

## 摘要

将 `dsh-plugin-template` 提交 `f7572fb` 的 GUI 端口占用回退变更同步到本仓库：`.dsh/skills/real-device-test/scripts/gui-up.sh` 在目标端口被占用时不再终止占用进程，改为传 `--port 0` 由系统分配空闲端口，并从 `gui-run.log` 解析实际端口导出为 `RDT_GUI_PORT` 与 `RDT_GUI_URL`；新增 `tests/gui-up.test.ts` 验证脚本行为；同步更新 `.dsh/skills/real-device-test/SKILL.md`（保留本插件热更新定制）与 `.dsh/skills/real-device-test/references/pitfalls.md`。

## 技术背景

**语言与版本**：skill 脚本为 Bash；测试为 TypeScript + vitest。

**主要依赖**：Git Bash 的 `cygpath`、`netstat`、`sed`、`grep`；宿主 `dsh --port 0`。

**存储**：profile 目录下的 `gui-run.log`。

**测试**：`pnpm format && pnpm full-check`；新增 `tests/gui-up.test.ts` 以 POSIX sh 桩命令验证脚本，不依赖真实宿主。

**目标平台**：脚本运行于 Windows + Git Bash；测试在 Windows 与 Linux CI 均可运行。

**项目类型**：DSH 插件（`dsh-plugin-lark-bridge`），含 `real-device-test` skill。

**约束**：不修改 `src/` 插件源码与发布包内容；保留 `SKILL.md` 阶段 2 中针对 `lark_notify` 与插件配置键的说明；保留清理阶段按 `$RDT_GUI_PORT` 终止 GUI 进程的指引。

**规模**：修改 `gui-up.sh`、`SKILL.md`、`references/pitfalls.md`、`CHANGELOG.md`，新增 `tests/gui-up.test.ts`。

## 宪法检查

*门禁：研究前通过；设计完成后再次核对。*

| 原则 | 结论 | 依据 |
| --- | --- | --- |
| I 宿主依赖版本 | 通过 | 不增删或修改 `@deepseek-ai/*` 依赖 |
| II 测试同步 | 通过 | 新增 `tests/gui-up.test.ts` 验证脚本真实行为；不进发布包 |
| III 文档结构 | 通过 | 端口说明归属 `real-device-test` skill 与 `references/pitfalls.md`，不复制到其他文档；`CHANGELOG.md` 补充 `## Unreleased` 条目；测试文件包含顶部与函数注释 |
| IV 质量门禁 | 通过 | 变更后执行 `pnpm format && pnpm check` 与 `pnpm full-check` |
| V 公开引用 | 通过 | 测试与文档只引用仓库内路径与回环地址 |
| VI 前端 UI 风格 | 通过 | 不涉及前端 UI |

结论：逐条通过，无复杂度追踪项。

## 实现方案

### 1. 启动脚本（`.dsh/skills/real-device-test/scripts/gui-up.sh`）

1. 删除按端口查找并 `taskkill` 占用进程的逻辑。
2. 当 `PORT` 不等于 `0` 且 `netstat -ano` 检测到 `:$PORT ` 处于 `LISTENING` 时，设置 `PORT=0`。
3. 从 `gui-run.log` 的 `http://127.0.0.1:<端口>` 地址解析 `ACTUAL_PORT`：
   - 解析成功时使用该端口。
   - 解析为空且 `PORT=0` 时打印错误与日志路径并以退出码 `1` 失败。
   - 解析为空且 `PORT` 非 `0` 时回退使用 `PORT`，并拼接旧版宿主访问地址。
4. 导出 `RDT_GUI_PORT=$ACTUAL_PORT`、`RDT_GUI_TOKEN` 与 `RDT_GUI_URL`。
5. 更新脚本顶部注释与环境变量说明。

### 2. 自动化测试（`tests/gui-up.test.ts`）

1. 在临时目录建立 profile 与桩命令目录，置于 `PATH` 首位。
2. 桩 `dsh` 记录参数并写入 `gui-run.log`，`--port 0` 映射为 `FAKE_FREE_PORT`。
3. 覆盖空闲端口、端口占用回退 `--port 0` 且不触发 `taskkill`、端口来源优先级（命令行 > `RDT_GUI_PORT` > `3210`）、日志缺地址与 token 失败、`--port 0` 日志缺地址失败 5 个用例。

### 3. skill 文档与变更记录

1. 更新 `.dsh/skills/real-device-test/SKILL.md`：
   - 阶段 2 热更新第 1 步改用 `:$RDT_GUI_PORT ` 查询进程号，保留后续 `src/tools.ts`、`lark_notify` 与插件配置键说明。
   - 阶段 3 第 1 步补充端口占用时由系统分配、以 `$RDT_GUI_PORT` 为准的说明。
   - 阶段 5 第 2 步改为按 `$RDT_GUI_PORT` 查找 PID。
   - 环境变量表更新 `RDT_GUI_PORT` 说明。
2. 更新 `.dsh/skills/real-device-test/references/pitfalls.md` 第 14 行：将处理说明更新为端口占用时改为 `--port 0` 由系统分配并以 `RDT_GUI_PORT` 为准。
3. 在 `CHANGELOG.md` 的 `## Unreleased` 新增条目。

## 项目结构

### 文档（本功能）

```text
specs/104-gui-port-fallback/
├── checklists/
│   └── requirements.md
├── spec.md
├── plan.md
├── research.md
├── quickstart.md
└── tasks.md
```

### 仓库文件

```text
.dsh/skills/real-device-test/
├── SKILL.md
├── references/
│   └── pitfalls.md
└── scripts/
    └── gui-up.sh
tests/
└── gui-up.test.ts
CHANGELOG.md
```

**结构决策**：沿用现有 `.dsh/skills/real-device-test/` 与 `tests/` 顶层布局。

## 复杂度追踪

无宪法偏离。
