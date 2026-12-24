# Implementation Plan: 统一 release skill 脚本调用路径

**Branch**: `fix/111-release-skill-paths` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

**Note**: This template is filled in by the `/speckit-plan` command; its definition describes the execution workflow.

## Summary

同步 `dsh-plugin-template` 提交 `e3f9322a619f9cd2e876412ae75e9d659ce5f9a0`，将 `.dsh/skills/release/SKILL.md` 步骤 4 与步骤 5 中的 `./scripts/wait-ci-run.sh` 和 `./scripts/wait-npm-version.sh` 改为仓库根目录相对路径 `.dsh/skills/release/scripts/wait-ci-run.sh` 与 `.dsh/skills/release/scripts/wait-npm-version.sh`，并在 `CHANGELOG.md` 的 `## Unreleased` 新增同步记录。

## Technical Context

**Language/Version**: Markdown / Bash（仅文档与 skill 路径修改）

**Primary Dependencies**: 无新增依赖；复用现有 `.dsh/skills/release/scripts/` 脚本与 pnpm 工具链

**Storage**: N/A

**Testing**: `pnpm format && pnpm run full-check`（Biome + TypeScript + Vitest 源码测试 + tsdown 构建 + 产物/打包回归）与路径存在性核对

**Target Platform**: 跨平台（Windows Git Bash / macOS / Linux）

**Project Type**: DSH 插件仓库（TypeScript + Skill 文档）

**Performance Goals**: N/A（文档路径修正，无运行时性能变化）

**Constraints**: 严格遵守 `.specify/constitution.md` 原则 V（仅引用仓库内相对路径或公开引用）与原则 VII（不破坏既有轮询脚本单行输出契约）

**Scale/Scope**: 仅修改 `.dsh/skills/release/SKILL.md` 与 `CHANGELOG.md` 两个文件

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本**: 不涉及依赖变更 — **PASS**
- **II. 测试原则（逐条核对五项条款）**:
  1. **范围**: 本次仅修改 `.dsh/skills/release/SKILL.md` 与 `CHANGELOG.md`，不改动插件源码或测试套件；遵守禁止测试静态文案与工作流 shell 脚本的规定 — **PASS**
  2. **单元测试**: 函数边界清单为空（无插件后端/前端逻辑函数新增或修改） — **PASS**
  3. **确定性**: 现有测试套件保持纯 Node 确定性运行，不新增任何环境探测或时序测试 — **PASS**
  4. **实机验证**: 隔离实机场景为空（本次不涉及前端 UI、用户交互、DOM、宿主装载或前后端 HTTP 通信） — **PASS**
  5. **发布回归与升级提醒**: `pnpm run full-check` 继续覆盖全量构建产物新鲜度与 `package-pack` 回归，确认 `.dsh/` 不进包；无 `dsh` 版本变更 — **PASS**
- **III. 文档结构**: 仅修正 `.dsh/skills/release/SKILL.md` 命令块路径并在 `CHANGELOG.md` `## Unreleased` 新增条目，不修改已归档的 `changelogs/CHANGE.0.4.27.md`，不重复他处内容 — **PASS**
- **IV. 质量门禁**: 交付前执行 `pnpm format && pnpm run full-check`，要求退出码为 0 — **PASS**
- **V. 公开引用**: `.dsh/skills/release/SKILL.md`、`CHANGELOG.md` 与 `specs/111-release-skill-paths/` 仅使用仓库内相对路径，不写入任何本地绝对路径 — **PASS**
- **VI. 前端 UI 风格**: 不涉及前端 UI — **PASS**
- **VII. 脚本输出克制**: 不修改 `.dsh/skills/release/scripts/` 下脚本实现；`.dsh/skills/release/SKILL.md` 命令块仅修正脚本路径，保持既有单行输出轮询契约 — **PASS**

*Phase 1 设计后复核*: 上述全部条款保持 **PASS**，无偏离项。

## Project Structure

### Documentation (this feature)

```text
specs/111-release-skill-paths/
├── spec.md              # Feature specification (/speckit-specify)
├── research.md          # Exploration & technical research (/speckit-specify, /speckit-plan)
├── plan.md              # This file (/speckit-plan command output)
├── quickstart.md        # Phase 1 output (/speckit-plan command)
└── tasks.md             # Task breakdown (/speckit-tasks command)
```

### Source Code (repository root)

```text
.dsh/skills/release/
├── SKILL.md                       # 修改步骤 4、5 的脚本调用为仓库根相对路径
└── scripts/
    ├── wait-ci-run.sh             # 保持不变
    └── wait-npm-version.sh        # 保持不变

CHANGELOG.md                       # 新增 ## Unreleased 同步条目
```

**Structure Decision**: 沿用既有 `.dsh/skills/release/` 与根目录 `CHANGELOG.md` 结构，仅修改目标两处文本与发版记录，不新增额外脚本或配置文件。

## Complexity Tracking

无宪章偏离项。
