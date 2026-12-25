# Implementation Plan: 调度会话列举任务始终使用有序列表

**Branch**: `feat/113-dispatch-ordered-task-list` | **Date**: 2026-12-25 | **Spec**: [spec.md](./spec.md)

## Summary

在 `src/sa-dispatch/prompt.ts` 的 `SA_DISPATCH_PROMPT`（`## Reply style` 小节）新增指令，要求调度会话向用户列举任务时始终使用有序列表（`1., 2., 3., ...`），保持既有 `<title> (<task id>)` 格式与 15 个小节结构不变；同步更新归属文档 `docs/how-it-works.md` 与 `CHANGELOG.md`，并通过 `pnpm format && pnpm run full-check` 验证。

## Technical Context

**Language/Version**: TypeScript（Node.js 24+）、Markdown

**Primary Dependencies**: `@deepseek-ai/dsh-*`、vitest、tsdown、biome（无新增依赖）

**Storage**: N/A

**Testing**: `pnpm format && pnpm run full-check`（覆盖类型检查、biome lint、vitest 源码测试、tsdown 构建与产物测试；遵循宪章原则 II 不新增提示词原文断言）

**Target Platform**: DSH 插件运行时（Node.js）

**Project Type**: DSH 插件（`dsh-plugin-lark-bridge`）

**Performance Goals**: N/A（静态提示词文本更新）

**Constraints**: 遵守 `.specify/constitution.md` 原则 II（禁止测试提示词原文）、原则 III（同步归属文档）、原则 IV（`pnpm format && pnpm run full-check` 门禁）与原则 V（仅使用仓库相对路径或公网 URL）

**Scale/Scope**: 修改 `src/sa-dispatch/prompt.ts`、`docs/how-it-works.md` 与 `CHANGELOG.md`，不改动运行期逻辑或前端代码

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本**: 不涉及 `package.json` 或 `pnpm-workspace.yaml` 依赖变更 — **PASS**
- **II. 测试原则（逐条核对五项条款）**:
  1. **范围**: 仅修改提示词常量文本与文档，不新增提示词原文或静态文案测试 — **PASS**
  2. **单元测试**: 函数边界清单为空（无运行期函数逻辑新增或修改，既有 `sa-dispatch` 注册与小节结构测试继续生效） — **PASS**
  3. **确定性**: 现有 `tests/` 保持纯 Node 确定性运行 — **PASS**
  4. **实机验证**: 隔离实机场景为空（本变更不涉及前端 UI、用户交互、DOM、宿主装载机制或前后端 HTTP 通信） — **PASS**
  5. **发布回归与升级提醒**: `pnpm run full-check` 覆盖构建与 `package-pack` / `dist-freshness` 产物回归；无 `dsh` 版本变更 — **PASS**
- **III. 文档结构**: 同步更新技术归属文档 `docs/how-it-works.md` 与 `CHANGELOG.md` `## Unreleased`；`README.md` 不涉及提示词排版细节 — **PASS**
- **IV. 质量门禁**: 交付前执行 `pnpm format && pnpm run full-check` 且退出码为 `0` — **PASS**
- **V. 公开引用**: 所有文件仅使用仓库内相对路径或公网 URL — **PASS**
- **VI. 前端 UI 风格**: 不涉及前端 UI — **PASS**
- **VII. 脚本输出克制**: 不涉及仓库脚本修改 — **PASS**

*Phase 1 设计后复核*: 全部条款保持 **PASS**，无偏离项。

## Project Structure

### Documentation (this feature)

```text
specs/113-dispatch-ordered-task-list/
├── spec.md              # Feature specification (/speckit-specify)
├── research.md          # Exploration & technical decisions (/speckit-specify, /speckit-plan)
├── plan.md              # Implementation plan (/speckit-plan)
├── quickstart.md        # Validation steps (/speckit-plan)
└── tasks.md             # Task breakdown (/speckit-tasks)
```

### Source Code (repository root)

```text
src/
└── sa-dispatch/
    └── prompt.ts        # 在 ## Reply style 新增列举任务使用有序列表规则

docs/
└── how-it-works.md      # 同步记录调度会话列举任务始终使用有序列表

CHANGELOG.md             # 在 ## Unreleased 记录本次变更
```

**Structure Decision**: 沿用既有 `src/sa-dispatch/prompt.ts`、`docs/how-it-works.md` 与 `CHANGELOG.md` 结构，不新增源文件或测试文件。

## Complexity Tracking

无宪章偏离项。
