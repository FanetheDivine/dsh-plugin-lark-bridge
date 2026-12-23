# Implementation Plan: 同步模板最新 Skill 脚本与构建输出收紧

**Branch**: `chore/109-sync-template-updates` | **Date**: 2026-12-23 | **Spec**: [spec.md](./spec.md)

## Summary

同步 `dsh-plugin-template` 在 `be1267f` 之后新增的两项变更：将 `wait-ci-run.sh` 从 `.specify/scripts/` 迁入 `.dsh/skills/release/scripts/` 并新增 `wait-npm-version.sh` 与更新 `.dsh/skills/release/SKILL.md` 和 `docs/development.md`；在 `package.json` 的 `dev` 与 `build` 脚本为 `tsdown` 添加 `--logLevel warn`。其余已对齐项与本插件专有适配保持不变。

## Technical Context

**Language/Version**: Node.js >= 24.9.0、Bash（Git Bash / POSIX）、JSON / Markdown
**Primary Dependencies**: `tsdown ^0.22.14`、`pnpm@11.7.0`、`npm`、`gh`
**Storage**: N/A
**Testing**: `vitest`（`test:code` 与 `test:dist`）、命令行脚本桩测试（`NPM_BIN` / `--help`）与 `pnpm format && pnpm run full-check`
**Target Platform**: Windows Git Bash / macOS / Linux
**Project Type**: DSH 插件仓库流程与构建脚本同步
**Performance Goals**: `wait-npm-version.sh` 默认每 10 秒轮询、300 秒超时；`pnpm build` 正常构建跳过 `tsdown` 例行 `info` 日志
**Constraints**: 不改动 `src/` 运行时代码与 `tests/` 源码测试；遵循宪章原则 V（公开引用）与原则 VII（克制单行输出）
**Scale/Scope**: 涉及 `.dsh/skills/release/`（3 个文件）、`.specify/scripts/wait-ci-run.sh` 删除、`docs/development.md`、`package.json` 与 `CHANGELOG.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本**: 不改动任何 `@deepseek-ai/*` 依赖或 `pnpm-workspace.yaml`，`tests/dependency-versions.test.ts` 保持通过。
- **II. 测试原则**:
  1. 只测插件自身行为、`package-pack` 与 `dependency-versions`：不新增 shell 脚本单元测试文件，保留现有 `test:code` 与 `test:dist` 套件不变。
  2. 函数输入输出边界测试：本次无 `src/` 函数变更；对新增与迁移的 `.dsh/skills/release/scripts/*.sh` 执行 `--help` 与临时桩 `NPM_BIN` 命令行边界验证（匹配、超时与连续错误阈值）。
  3. 确定性与无真实等待：`wait-npm-version.sh` 桩验证使用 `--interval 1 --timeout 2 --max-errors 2` 控制快速完成。
  4. 实机验证仅用于前端/通信/宿主交互：本次不涉及 `src/`、前端或宿主通信，不触发隔离实机测试。
  5. 发布回归与 `dist` 新鲜度：`package.json` 修改后运行 `pnpm format && pnpm run full-check` 验证 `test:dist` 与 `package-pack`。
- **III. 文档结构**: `docs/development.md` 仅移除不再位于 `.specify/scripts/` 的 `wait-ci-run.sh` 描述；`CHANGELOG.md` 在 `## Unreleased` 追加条目；不重复他处内容。
- **IV. 质量门禁**: 交付前执行 `pnpm format && pnpm run full-check`。
- **V. 公开引用**: 全部新增与修改跟踪文件仅使用仓库内相对路径或公网 URL，禁止盘符路径或本机绝对路径。
- **VI. 前端 UI 风格**: 本次不涉及前端界面。
- **VII. 脚本输出克制**: `wait-ci-run.sh` 与 `wait-npm-version.sh` 均按启动 1 行、状态变化 1 行、未变化 0 行、终态/超限报错输出，非 TTY 管道安全；`build` 与 `dev` 脚本通过 `--logLevel warn` 消除冗余 `info` 输出。

## Project Structure

### Documentation (this feature)

```text
specs/109-sync-template-updates/
├── spec.md              # Feature specification
├── research.md          # Exploration & technical decisions
├── plan.md              # This file
├── quickstart.md        # Validation steps
└── tasks.md             # Task breakdown (/speckit-tasks)
```

### Source Code (repository root)

```text
.dsh/skills/release/
├── SKILL.md                     # 更新脚本相对路径与 npm 版本轮询步骤
└── scripts/
    ├── wait-ci-run.sh           # 从 .specify/scripts/ 迁入
    └── wait-npm-version.sh      # 从模板同步新增
.specify/scripts/
└── (移除 wait-ci-run.sh，保留其余 6 个 worktree/PR 脚本)
docs/
└── development.md               # 从脚本清单移除 wait-ci-run.sh
package.json                     # dev 与 build 增加 --logLevel warn
CHANGELOG.md                     # Unreleased 记录本次同步
```

**Structure Decision**: 本次无数据模型与外部接口契约变更，跳过 `data-model.md` 与 `contracts/`；仅同步 `.dsh/skills/release/`、`package.json`、`docs/development.md` 与 `CHANGELOG.md`。

## Complexity Tracking

无偏离宪章项。
