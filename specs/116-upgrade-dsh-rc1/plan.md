# Implementation Plan: 升级插件至 DSH 0.4.0-rc.1

**Branch**: `feat/116-upgrade-dsh-rc1` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

将 `dsh-plugin-lark-bridge` 全部 `@deepseek-ai/dsh-*` 开发依赖锁定为 `0.4.0-rc.1`，同步更新 `cordis`（`~4.3.0`）、`cordis-plugin-{group,include,loader}`（`~1.3.0`）、`schemastery`（`~3.21.0`）、`cosmokit`（`~1.11.0`）与 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`；将服务端与公共消息模型中的 6 处 `MessageSourceMap` 模块声明扩展从 `@deepseek-ai/dsh-llm` 迁移至 `@deepseek-ai/dsh-llm/types` 并复核跨端类型隔离。完成文档与 `CHANGELOG.md` 同步、通过 `pnpm format && pnpm run full-check` 与隔离 `@deepseek-ai/dsh@0.4.0-rc.1` 实机测试后，合入 PR 并执行 `pnpm run release`。

## Technical Context

**Language/Version**: TypeScript 6.0 / Node.js >= 24.9.0 / React 19.3
**Primary Dependencies**: `@deepseek-ai/dsh-*@0.4.0-rc.1`, `dsh-plugin-meta-tools@0.2.2`, `@deepseek-ai/cordis@~4.3.0`, `@deepseek-ai/cordis-plugin-{group,include,loader}@~1.3.0`, `@deepseek-ai/schemastery@~3.21.0`
**Storage**: 现有插件状态与调度工作区文件结构不变（`state.json`、`message-task-status.json`、`archive-notices.json`、`task-logs/*.jsonl`、`dispatch-notes.json`、`workspaces.json`）
**Testing**: Vitest 4（`pnpm test:code` + `pnpm test:dist`）、Biome、TypeScript `tsc`、`pnpm peers check`、四重隔离实机测试（`.dsh/skills/real-device-test` + Playwright）
**Target Platform**: DeepSeek Harness (`0.4.0-rc.1`) Node Host + Web/Desktop Client
**Project Type**: DSH Plugin (`dist/index.mjs`, `dist/client.js`, `dist/lark-super-agent.mjs`, `dist/sa-dispatch.mjs`)
**Performance Goals**: 保持现有构建体积与运行性能基线，零新增运行时开销
**Constraints**: 遵循依赖版本单一解析约束、`external` 共享实例边界、`pnpm format && pnpm run full-check` 门禁、四重隔离实机测试约束
**Scale/Scope**: 依赖清单（3 文件）、`MessageSourceMap` 声明扩展与类型导入复核（6+ 文件）、文档与变更记录（3 文件）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

1. **原则 I（宿主依赖版本）**：全部 `@deepseek-ai/dsh-*` 锁定为 `0.4.0-rc.1`，`cordis`/`cosmokit`/`schemastery` 对齐 `@deepseek-ai/dsh@0.4.0-rc.1`，全部新发布条目列入 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`，并通过 `tests/dependency-versions.test.ts` 与 `pnpm peers check` 校验。— **合规**
2. **原则 II（测试原则 — 五项条款）**：
   - **范围**：本次仅升级依赖版本与迁移 `MessageSourceMap` 模块扩展路径，不引入新业务算法或新运行分支，复用既有纯 Node 单元测试覆盖消息构筑、来源注入、依赖版本与预设补丁校验，不测静态文案/脚本/CSS 字面值。— **合规**
   - **单元测试边界**：
     - `tests/dependency-versions.test.ts`：验证 `@deepseek-ai/dsh-*` 全部锁定 `0.4.0-rc.1`、共享 vendor 单一解析且 `minimumReleaseAgeExclude` 无缺失或过期项。
     - 既有消息注入与来源测试（`tests/bridge.test.ts`、`tests/lark-super-agent-service.test.ts`、`tests/managed-task-log.test.ts`、`tests/managed-task-rules.test.ts`、`tests/sa-dispatch-notes.test.ts`）：验证消息 `source` 字段在类型检查与运行输出下保持一致。
     - `tests/presets-patch.test.ts`：验证 `cordis.patch.yml` 与标准预设基线一致。
   - **确定性**：测试全部在纯 Node 环境下使用依赖注入桩、固定时钟与临时目录执行，无外部宿主依赖与真延时。— **合规**
   - **隔离实机验证**：涉及宿主版本升级与跨端类型隔离，执行四重隔离 `@deepseek-ai/dsh@0.4.0-rc.1` 实机测试：
     - A1 隔离装载（`0.4.0-rc.1` 版本对齐、三行激活、dist 哈希一致）
     - B1-B4 后端链路（`lark_notify` 可见性、配置热更新、`SA-调度会话` 预设、同源路由）
     - C1-C5 前端交互（对话冒烟、插件页、主行与调度行配置页交互与保存、浏览器控制台零报错）
   - **发布回归与升级提醒**：`package-pack` + `dist-freshness` 全通；交付报告明确记录 `0.4.0-rc.1` 实机测试结论。— **合规**
3. **原则 III（文档结构）**：同步更新 `docs/known-risks.md`、`docs/development.md` 与 `CHANGELOG.md`，保持单一事实归属。— **合规**
4. **原则 IV（质量门禁）**：交付与合入前执行 `pnpm format && pnpm run full-check`。— **合规**
5. **原则 V（公开引用）**：代码、文档与 `specs/` 仅引用公网 URL 与仓库内相对路径。— **合规**
6. **原则 VI（前端 UI 风格）**：维持既有复用 `ui-primitives`、`ui-model-selection`、`ui-settings` 的一致界面。— **合规**
7. **原则 VII（脚本输出克制）**：沿用现有 `.specify/scripts/` 与 `.dsh/skills/real-device-test/scripts/`，不新增冗余输出脚本。— **合规**

## Project Structure

### Documentation (this feature)

```text
specs/116-upgrade-dsh-rc1/
├── spec.md
├── research.md
├── plan.md
├── quickstart.md
├── contracts/
│   └── host-compat.md
└── tasks.md
```

### Source Code (repository root)

```text
package.json                                           # 升级 dsh-* 至 0.4.0-rc.1，同步 cordis/schemastery 版本
pnpm-workspace.yaml                                    # 同步 minimumReleaseAgeExclude 清单
pnpm-lock.yaml                                         # 更新依赖解析锁文件
src/
├── message.ts                                         # MessageSourceMap 扩展迁移至 @deepseek-ai/dsh-llm/types
└── lark-super-agent/
    ├── service.ts                                     # MessageSourceMap 扩展迁移至 @deepseek-ai/dsh-llm/types
    └── managed/
        ├── dispatch-message.ts                        # MessageSourceMap 扩展迁移至 @deepseek-ai/dsh-llm/types
        ├── dispatch-notes-injector.ts                 # MessageSourceMap 扩展迁移至 @deepseek-ai/dsh-llm/types
        ├── task-log-injector.ts                       # MessageSourceMap 扩展迁移至 @deepseek-ai/dsh-llm/types
        └── task-rules.ts                              # MessageSourceMap 扩展迁移至 @deepseek-ai/dsh-llm/types
docs/
├── development.md                                     # 更新标准预设快照版本号说明
└── known-risks.md                                     # 更新宿主版本 0.4.0-rc.1 说明
CHANGELOG.md                                           # 增加 Unreleased 升级条目
```

**Structure Decision**: 保持现有单包四入口布局与目录结构，仅更新依赖清单、6 处 `MessageSourceMap` 声明合并目标以及对应文档与变更记录。若安装后 `tsc --noEmit` 暴露额外跨端导入或预设快照字段变动，按 `contracts/host-compat.md` 同步纳入处理范围。

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| `speckit-worktree-finish` 步骤 7 要求由审核者合并 PR，本次由 Agent 直接执行 PR 合并与 `pnpm run release` | 用户明确指示「自行推进：修复兼容问题、做实机测试保证功能正常，合并 PR，然后 release」 | 保留未合并 PR 会中断用户指定的完整交付与发版流程（依据宪章 Governance 用户明确要求优先于流程默认条款，理由：用户要求） |
