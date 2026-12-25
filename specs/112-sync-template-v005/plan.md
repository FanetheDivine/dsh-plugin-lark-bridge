# Implementation Plan: 同步模板 v0.0.5 工作流与实机脚本更新

**Branch**: `chore/112-sync-template-v005` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

## Summary

将 `dsh-plugin-template` 从 `v0.0.4` 到 `v0.0.5` 的工作流脚本加固、单次 Node 轮询解析、`real-device-test` 参数简化与 `--clean` 安全清理、直接脚本调用及可执行权限同步到本仓库，同时完整保留 `dsh-plugin-lark-bridge` 的三行加载、`workspaceRoot` 注入、`AuthOverlay` 与主行/调度行配置页实机定制，并在 `CHANGELOG.md` 记录本次同步。

## Technical Context

**Language/Version**: Bash（`#!/usr/bin/env bash`）、Node.js 24+、Markdown

**Primary Dependencies**: `git`、`node`、`gh` CLI（无新增 npm 依赖）

**Storage**: N/A

**Testing**: 隔离临时 git 仓库与 `WORKTREE_GH` 桩脚本实测、`bash -n` / `node --check` 语法检查、`git ls-files --stage` 权限核对与 `pnpm format && pnpm run full-check`

**Target Platform**: 跨平台（Windows Git Bash / macOS / Linux）

**Project Type**: DSH 插件仓库（工作流脚本、Skill 文档与实机测试脚本）

**Performance Goals**: 三个轮询脚本（`wait-pr-checks.sh`、`wait-pr-merge.sh`、`wait-ci-run.sh`）每轮状态解析仅启动 1 次 Node 进程

**Constraints**: 严格遵守 `.specify/constitution.md` 原则 II（不在 `tests/` 测试 shell 脚本与静态文案）、原则 V（禁止本机绝对路径）、原则 VII（非 TTY 克制输出）

**Scale/Scope**: 修改 `.specify/scripts/` 5 个脚本、`.dsh/skills/release/scripts/` 2 个脚本、`.dsh/skills/real-device-test/` 6 个文件与 `CHANGELOG.md`，不改动 `src/`、`tests/`、`package.json`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本**: 不涉及依赖与 `package.json`、`pnpm-workspace.yaml` 变更 — **PASS**
- **II. 测试原则（逐条核对五项条款）**:
  1. **范围**: 本次仅修改 `.specify/scripts/`、`.dsh/skills/` 与 `CHANGELOG.md`，不新增针对 shell 脚本或静态文案的 vitest 测试 — **PASS**
  2. **单元测试**: 函数边界清单为空（无 `src/` 插件逻辑函数新增或修改） — **PASS**
  3. **确定性**: 现有 `tests/` 保持纯 Node 确定性运行，不改动 — **PASS**
  4. **实机验证**: 隔离实机场景为脚本 CLI 契约验证（`setup-env.sh --help`、`gui-up.sh --help`、`gui-down.sh --help` 与 `gui-down.sh --clean` 隔离守卫），本次未修改 `src/` 与前端 UI，不触发完整宿主 GUI 实机测试 — **PASS**
  5. **发布回归与升级提醒**: `pnpm run full-check` 覆盖 `package-pack` 回归，确认 `.specify/` 与 `.dsh/` 不进包；无 `dsh` 版本变更 — **PASS**
- **III. 文档结构**: 同步更新 `.dsh/skills/real-device-test/SKILL.md`、`references/pitfalls.md` 与 `CHANGELOG.md` `## Unreleased`，不修改已归档 `changelogs/` 与无关技术文档 — **PASS**
- **IV. 质量门禁**: 交付前执行 `pnpm format && pnpm run full-check`，退出码为 0 — **PASS**
- **V. 公开引用**: 全部跟踪文件仅引用公网 URL 或仓库内相对路径，严禁写入盘符绝对路径 — **PASS**
- **VI. 前端 UI 风格**: 不涉及前端 UI — **PASS**
- **VII. 脚本输出克制**: 三个轮询脚本合并单次 Node 解析并保持启动 1 行、状态变化 1 行、未变化 0 行、终态输出结论的单行增量契约 — **PASS**

*Phase 1 设计后复核*: 全部条款保持 **PASS**，无偏离项。

## Project Structure

### Documentation (this feature)

```text
specs/112-sync-template-v005/
├── spec.md              # Feature specification (/speckit-specify)
├── research.md          # Exploration & technical decisions (/speckit-specify, /speckit-plan)
├── plan.md              # This file (/speckit-plan command output)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
└── tasks.md             # Task breakdown (/speckit-tasks command)
```

### Source Code (repository root)

```text
.specify/scripts/
├── create-worktree.sh   # 同步：推送占号前预检 worktree 路径与失败释放占号
├── finish-worktree.sh   # 同步：校验已注册关联 worktree、longpaths、rmSync 重试与 --merged 先本地后远程
├── sync-baseline.sh     # 补齐 Git 索引可执行位 100755
├── wait-pr-checks.sh    # 同步 + 100755：单轮合并为 1 次 Node 解析
└── wait-pr-merge.sh     # 同步 + 100755：过滤 bot、记录 reviewDecision 基线、单次 Node 解析

.dsh/skills/release/scripts/
├── wait-ci-run.sh       # 同步 + 100755：单轮合并为 1 次 Node 解析
└── wait-npm-version.sh  # 补齐 Git 索引可执行位 100755

.dsh/skills/real-device-test/
├── SKILL.md             # 合并：简化直接调用命令与 --clean 说明，保留三行插件描述
├── references/
│   └── pitfalls.md      # 合并：更新 setup-env.sh --export 简化调用示例，保留插件排查项
└── scripts/
    ├── browser-test.mjs # 合并：去掉错误提示中的 bash 前缀，保留 C1–C5 插件浏览器用例
    ├── gui-down.sh      # 同步 + 100755：#!/usr/bin/env bash、--help、默认 RDT_PROFILE、--clean 安全清理
    ├── gui-up.sh        # 同步：#!/usr/bin/env bash、--help、默认 RDT_PROFILE、直接调用 gui-down.sh
    └── setup-env.sh     # 合并 + 100755：#!/usr/bin/env bash、--help、--profile、默认目录与直接命令，保留三行与 workspaceRoot 定制

CHANGELOG.md             # 在 ## Unreleased 新增模板 v0.0.5 同步记录
```

**Structure Decision**: 沿用既有 `.specify/scripts/` 与 `.dsh/skills/` 目录结构，不新增配置文件或源码测试文件。

## Complexity Tracking

无宪章偏离项。
