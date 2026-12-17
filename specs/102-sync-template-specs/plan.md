# Implementation Plan: 同步模板 Spec Kit 流程、前端 UI 风格宪章与 `.specify/` 精简布局

**Branch**: `refactor/102-sync-template-specs` | **Date**: 2026-12-17 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/102-sync-template-specs/spec.md`

**Status**: Approved

## Open Decisions

无待确认决策。

## Clarifications

### Session 2026-12-17

- [D-001] Q: 宪章原则 III 同步模板 `024` 时如何兼容本插件 `README.md` 现状？ -> A: 同步「用户文档 vs 技术文档」分类与 README 不计入单一归属原则；README 规则按本插件现状表述为允许保留用户侧 `lark-cli` 使用步骤（`## 使用`）与调度建议，省略 `dsh plugin add` 安装命令、配置表、工具表与开发者内容。
- [D-002] Q: worktree 脚本与测试如何迁移？ -> A: 直接采用模板 PR #31 的 `.specify/scripts/*.sh`（已包含 `022` `--prepare` 与 `023` `--abandon` 能力）、`.specify/worktree-config.yml` 及 `tests/sync-main.test.ts`、`tests/worktree-extension.test.ts`。
- [D-003] Q: worktree 内如何运行 `pnpm format` 与 `pnpm full-check`？ -> A: 在 worktree 执行 `pnpm install` 后运行 `pnpm format && pnpm full-check`，验证源码、产物打包与全部工作流脚本测试。

## Review Record

- 2026-12-17 | Decision: Approved | Scope: current full document | Open items: none | Risks: 全部技术细节以模板仓库 `dsh-plugin-template` PR #31 及相关提交与本插件现状对齐；用户授权完全自行推进

## Summary

把模板仓库自 `027-template-sync` 以来的 Spec Kit 流程与规范演进完整同步到 `dsh-plugin-lark-bridge`：新增前端 UI 风格宪章原则 VI 并升级宪章至 `2.3.0`，同步 worktree 脚本的 `--prepare` 与 `--abandon` 能力及测试，接入 `speckit-intake`、阶段提交与增量更新规则，并将 `.specify/` 精简为 13 个自有文件，更新全部 12 个 `speckit-*` skill、`AGENTS.md`、`docs/development.md`、`docs/known-risks.md`、`.gitignore` 与 `CHANGELOG.md`。

## Technical Context

**Language/Version**: TypeScript 6 / Node.js >= 24.9 / Bash (Git Bash / POSIX)
**Primary Dependencies**: pnpm 11, vitest, biome, tsdown, `gh` CLI（脚本测试使用 mock `WORKTREE_GH`）
**Storage**: 仓库内 Markdown / YAML / Bash 文件（不涉及运行时存储或配置变更）
**Testing**: `vitest`（`code` 与 `dist` project）、`biome check`、`tsc --noEmit`
**Target Platform**: Windows (MSYS2 Git Bash) / macOS / Linux
**Project Type**: DSH 插件仓库工作流与治理文档/脚本同步
**Constraints**: `src/` 运行时源码零改动；`specs/` 与 `changelogs/` 历史归档不改写；保留本插件既有原则 I、发布章节与插件专有文档

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本**: 通过。本变更不修改 `package.json` 或 `pnpm-workspace.yaml` 依赖，并保留原则 I 既有的传递依赖与 `pnpm peers check` 条款。
- **II. 测试同步**: 通过。同步更新 `tests/sync-main.test.ts` 与 `tests/worktree-extension.test.ts` 覆盖 `--prepare`、`--abandon` 与 `.specify/scripts/` 新路径。
- **III. 文档结构**: 通过。按新修订的原则 III 保持技术文档单一归属与链接引用，`docs/development.md` 与 `docs/known-risks.md` 仅链接宪章，不复述条文。
- **IV. 质量门禁**: 通过。全部阶段完成后运行 `pnpm format && pnpm full-check`。
- **V. 公开引用**: 通过。所有提交文件仅使用仓库内相对路径与公网 URL，不含任何本机盘符路径。
- **VI. 前端 UI 风格（本次新增）**: 通过。本次不修改 `src/client/` 代码，仅将原则 VI 写入 `.specify/constitution.md` 并在 `docs/development.md` 前端构建节链接引用。

## Project Structure

### Documentation (this feature)

```text
specs/102-sync-template-specs/
├── spec.md
├── plan.md
├── research.md
├── quickstart.md
├── tasks.md
└── checklists/
    └── requirements.md
```

### Target Repository Layout Changes

```text
.specify/
├── constitution.md
├── worktree-config.yml
├── scripts/
│   ├── check-spec-number.sh
│   ├── create-worktree.sh
│   ├── finish-worktree.sh
│   ├── spec-number-lib.sh
│   ├── sync-baseline.sh
│   └── sync-main.sh
└── templates/
    ├── checklist-template.md
    ├── constitution-template.md
    ├── plan-template.md
    ├── spec-template.md
    └── tasks-template.md
.dsh/skills/
└── speckit-*/SKILL.md (12 files, incl. speckit-intake)
tests/
├── sync-main.test.ts
└── worktree-extension.test.ts
docs/
├── development.md
└── known-risks.md
AGENTS.md
.gitignore
CHANGELOG.md
```

**Structure Decision**: 按模板 PR #31 打薄 `.specify/` 为两层共 13 个文件，删除上游外壳目录与文件；`src/` 保持不变。

## Complexity Tracking

无偏离项。
