# Implementation Plan: 迁移模板 Spec 流程与 Skills

**Branch**: `chore/108-migrate-template-spec` | **Date**: 2026-12-21 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/108-migrate-template-spec/spec.md`

**Status**: Approved

## Open Decisions

无待确认决策（已按用户授权与模板基线对齐）。

## Clarifications

### Session 2026-12-21

- [D-001] 11 个 `speckit-*` skill 与 `.specify/templates/` 完全对齐 `dsh-plugin-template`；删除 `.dsh/skills/speckit-checklist/` 与 `.specify/templates/checklist-template.md`；保留 `real-device-test/` 与 `release/` 的 `dsh-plugin-lark-bridge` 适配版本。

## Review Record

- 2026-12-21 | Decision: Approved | Scope: current full document | Open items: none | Risks: none

## Summary

将 `dsh-plugin-template` 的精简 7 步 Spec Kit 流程（含 `034`、`036`、`037` 的护栏、研究模板与轻量 `speckit-intake`）完整迁移到本仓库：逐字节同步 11 个 `speckit-*` skill，删除废弃的 `speckit-checklist` 与 `checklist-template.md`，同步 `.specify/templates/`（含新增 `research-template.md`），并更新 `AGENTS.md`、`docs/development.md`、`docs/change-categories.md` 与 `CHANGELOG.md`。不改动 `src/`、`tests/` 与 `.specify/scripts/`。

## Technical Context

**Language/Version**: Markdown / TypeScript 项目仓库规范（Node >= 24.9.0，pnpm 11）

**Primary Dependencies**: 无新增运行时或开发依赖

**Storage**: N/A（仅仓库内 `.dsh/skills/`、`.specify/templates/`、`AGENTS.md`、`docs/`、`CHANGELOG.md`）

**Testing**: `pnpm format && pnpm run full-check`（含 `typecheck`、`lint`、`test:code`、`build` 与 `test:dist`）及目录/文件 diff 核查

**Target Platform**: 跨平台（Git Bash / Linux / macOS / Windows）

**Project Type**: DSH 插件仓库（多宿主入口 + 浏览器前端）

**Performance Goals**: N/A（流程文档与 skill 变更）

**Constraints**: 遵守 `.specify/constitution.md` 原则 II（不为静态文案/提示词新增单测）、原则 III（单一归属）、原则 IV（`full-check` 门禁）与原则 V（公开引用，禁止本机盘符路径）

**Scale/Scope**: 11 个 skill 同步、1 个 skill 删除、3 个模板更新/新增、1 个模板删除、4 个文档更新

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **原则 I（宿主依赖版本）**: 通过。本次不修改 `package.json` 或 `pnpm-workspace.yaml`。
- **原则 II（测试原则）**:
  - 范围：通过。不测试静态文案、提示词或模板原文；不新增违规单测。
  - 单元测试：通过。现有纯 Node 单元测试保持完整通过。
  - 确定性：通过。无非确定性测试改动。
  - 实机验证：通过。不涉及前端 UI、用户交互、DOM、宿主装载或前后端 HTTP 通信变更，无需执行隔离实机测试。
  - 发布回归与升级提醒：通过。`pnpm run full-check` 运行 `test:dist`（`package-pack` + `dist-freshness`），验证 `.dsh/` 与 `.specify/` 不进入发布包。
- **原则 III（文档结构）**: 通过。技术文档单一归属，`AGENTS.md` 与 `docs/development.md` 仅链接宪章与 skill 不复述条款；`CHANGELOG.md` 在 `## Unreleased` 追加条目。
- **原则 IV（质量门禁）**: 通过。交付前执行 `pnpm format && pnpm run full-check`。
- **原则 V（公开引用）**: 通过。所有新增及修改文件仅使用仓库内相对路径或 `https://` 公网 URL，不包含任何本机盘符路径。
- **原则 VI（前端 UI 风格）**: 通过（不适用）。不涉及前端代码。
- **原则 VII（脚本输出克制）**: 通过。不修改 shell 脚本；复用已有的 `.specify/scripts/wait-*.sh`。

**Phase 1 后复核**: 全部原则持续通过，无 Complexity Tracking 偏离项。

## Project Structure

### Documentation (this feature)

```text
specs/108-migrate-template-spec/
├── spec.md              # 需求规格
├── checklists/
│   └── requirements.md  # 规格质量检查单
├── research.md          # 仓库核对与技术决策
├── plan.md              # 本文件
├── quickstart.md        # 验收与校验步骤
└── tasks.md             # 实施任务清单（/speckit-tasks 生成）
```

### Repository Touchpoints

```text
.dsh/skills/
├── speckit-analyze/SKILL.md          # 与模板逐字节对齐
├── speckit-clarify/SKILL.md          # 与模板逐字节对齐
├── speckit-constitution/SKILL.md     # 与模板逐字节对齐
├── speckit-converge/SKILL.md         # 与模板逐字节对齐
├── speckit-implement/SKILL.md        # 与模板逐字节对齐
├── speckit-intake/SKILL.md           # 与模板逐字节对齐
├── speckit-plan/SKILL.md             # 与模板逐字节对齐
├── speckit-specify/SKILL.md          # 与模板逐字节对齐
├── speckit-tasks/SKILL.md            # 与模板逐字节对齐
├── speckit-worktree-create/SKILL.md  # 与模板逐字节对齐
├── speckit-worktree-finish/SKILL.md  # 与模板逐字节对齐
└── speckit-checklist/                # 删除废弃目录

.specify/templates/
├── spec-template.md                  # 与模板对齐
├── plan-template.md                  # 与模板对齐
├── research-template.md              # 从模板新增
└── checklist-template.md             # 删除废弃模板

AGENTS.md                             # 更新 # 开发流程
docs/development.md                   # 更新 Spec Kit 流程、维护说明、脚本清单与文件地图
docs/change-categories.md             # 确认类别阶段更新为 speckit-specify
CHANGELOG.md                          # Unreleased 追加迁移记录
```

**Structure Decision**: 仅更新 Spec Kit skills、产物模板、流程文档与 CHANGELOG，`src/`、`tests/`、`.specify/scripts/` 与 `.specify/constitution.md` 保持不变。

## Complexity Tracking

无宪章偏离项。
