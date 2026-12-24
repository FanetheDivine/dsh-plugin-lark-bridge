# Implementation Plan: 升级插件至 DSH 0.4.0-alpha.1

**Branch**: `feat/110-upgrade-dsh-0-4` | **Date**: 2026-12-24 | **Spec**: [spec.md](./spec.md)

## Summary

将 `dsh-plugin-lark-bridge` 的全部 `@deepseek-ai/dsh-*` 开发依赖升级至 `0.4.0-alpha.1`，`dsh-plugin-meta-tools` 升级至 `0.2.2`，并完成宿主接口破坏性变更适配：`Workspace` 迁移至环境主目录解析与环境变更失效、配置页 `ModelSelect` 补齐 `useProjection` 契约、客户端远程服务键名迁移至冒号分隔、`cordis.patch.yml` 显式配置 `compaction-basic` 的 `retainTail: true`，同步更新测试基线与文档并通过隔离实机验证。

## Technical Context

**Language/Version**: TypeScript 6.0 / Node.js >= 24.9.0 / React 19.3
**Primary Dependencies**: `@deepseek-ai/dsh-*@0.4.0-alpha.1`, `dsh-plugin-meta-tools@0.2.2`, `@deepseek-ai/cordis@~4.2.2-alpha.3`, `@deepseek-ai/cordis-plugin-loader@~1.2.2-alpha.3`, `@deepseek-ai/schemastery@~3.20.2-alpha.3`
**Storage**: 文件系统状态文件（`state.json`、`workspaces.json`、`message-task-status.json`、`dispatch-notes.json`）与宿主存储域
**Testing**: Vitest 4（`pnpm test:code` 纯 Node 单测 + `pnpm test:dist` 产物测试）、Biome、TypeScript `tsc`、隔离实机测试（`.dsh/skills/real-device-test` + Playwright）
**Target Platform**: DeepSeek Harness (`0.4.0-alpha.1`) Node Host + Web/Desktop Client
**Project Type**: DSH Plugin (`dist/index.mjs`, `dist/client.js`, `dist/lark-super-agent.mjs`, `dist/sa-dispatch.mjs`)
**Performance Goals**: 保持现有构建与事件注入延迟基线，无新增阻塞型磁盘或网络操作
**Constraints**: 严格遵循依赖版本锁定与传递依赖单一解析（`tests/dependency-versions.test.ts`）、external 共享实例边界、`pnpm format && pnpm run full-check` 门禁及四重隔离实机测试约束
**Scale/Scope**: 涉及依赖清单（2 文件）、源码适配（6 文件）、测试与预设快照（4 文件）、文档与变更记录（3 文件）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

1. **原则 I（宿主依赖版本）**：全部 `@deepseek-ai/dsh-*` 锁定为 `0.4.0-alpha.1`，`dsh-plugin-meta-tools` 升至 `0.2.2`，`cordis`/`cordis-plugin-loader`/`schemastery` 与共享传递包对齐 `@deepseek-ai/dsh@0.4.0-alpha.1`，全部条目列入 `pnpm-workspace.yaml` `minimumReleaseAgeExclude`，且 `pnpm peers check` 与 `tests/dependency-versions.test.ts` 通过。— **合规**
2. **原则 II（测试原则 — 五项条款）**：
   - **范围**：仅更新与本插件行为、`package-pack` 与 `dependency-versions` 相关的测试，不测静态文案/脚本/CSS 字面值。— **合规**
   - **单元测试**：纯 Node 环境运行，覆盖正常与边界分支。待测函数边界清单：
     - `SuperAgentService.registeredWorkspace` / `workspaceOf` / `manageSession`：有效 `defaultEnvironmentId` 与 `environments.mainDirectory()`、缺失环境或 `mainDirectory()` 抛错/空串、未注册工作区、`resolveBySession` 优先匹配（多工作区共享目录场景）、回退按主目录匹配。
     - `WorkspaceSelection.invalidate`：`workspaces.deleted` 匹配 `currentId` 失效、`environments.updated` 与 `environments.deleted` 匹配 `selectedWorkspace.defaultEnvironmentId` 失效、不相关表或 key 保持有效。
     - `emptyModelProjection` / `ModelSelect` 接入契约：返回 `undefined` 且不抛错；`src/client/index.ts` 服务注入键名检查（通过导出常量或纯映射函数校验时，避免依赖假 DOM）。
     - `tests/presets-patch.test.ts` 与 `tests/dependency-versions.test.ts`：对齐 `0.4.0-alpha.1` 标准预设与 `compaction-basic` 配置。
   - **确定性**：测试使用依赖注入桩与临时目录，无宿主探针或真实短延时。— **合规**
   - **隔离实机验证**：涉及前端 `ModelSelect`、宿主工作区与插件装载，必须执行隔离实机测试，覆盖：
     - A1 隔离装载（`@deepseek-ai/dsh@0.4.0-alpha.1`、三行激活、dist 一致性）
     - B1-B4 后端链路（`lark_notify` 可见性、配置热更新、`SA-调度会话` 预设、同源路由）
     - C1-C5 前端交互（对话冒烟、插件页、主行与调度行配置页中 `ModelSelect` 展开与保存、控制台零报错）
   - **发布回归与升级提醒**：`package-pack` + `dist-freshness` 全通；交付报告明确提醒用户执行目标版本 `0.4.0-alpha.1` 的隔离实机测试。— **合规**
3. **原则 III（文档结构）**：同步更新 `docs/known-risks.md`、`docs/development.md` 与 `changelogs/`（分支 push/merge 前记录），每条信息仅归属单一技术文档。— **合规**
4. **原则 IV（质量门禁）**：交付前执行 `pnpm format && pnpm run full-check`。— **合规**
5. **原则 V（公开引用）**：`specs/`、代码与文档仅引用公网 URL 与仓库相对路径。— **合规**
6. **原则 VI（前端 UI 风格）**：继续复用宿主 `ModelSelect` 并补齐 `useProjection` 参数，不另造控件。— **合规**
7. **原则 VII（脚本输出克制）**：本次不改动自动化轮询脚本；实机测试沿用已收敛的 `.dsh/skills/real-device-test/scripts/`。— **合规**

## Project Structure

### Documentation (this feature)

```text
specs/110-upgrade-dsh-0-4/
├── spec.md
├── research.md
├── plan.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── host-compat.md
└── tasks.md
```

### Source Code (repository root)

```text
package.json                          # 升级 dsh-* 至 0.4.0-alpha.1，meta-tools 至 0.2.2，补充 dsh-agent-team 等类型依赖
pnpm-workspace.yaml                   # 同步 minimumReleaseAgeExclude 清单
pnpm-lock.yaml                        # 更新依赖解析锁文件
cordis.patch.yml                      # compaction-basic 显式设置 retainTail: true
src/
├── workspace.ts                      # WorkspaceSelection.invalidate 增加默认环境变更失效
├── client/
│   ├── index.ts                      # remote.models / remote.agentPresets 迁移为 remote:models / remote:agentPresets
│   ├── config-page.tsx               # ModelSelect 传入 useProjection
│   └── task-model-field.tsx          # ModelSelect 传入 useProjection
└── lark-super-agent/
    ├── api.ts                        # 更新 WorkspaceLike 与 WorkspaceRegistryLike 接口
    └── service.ts                    # registeredWorkspace 与 workspaceOf 迁至 environments.mainDirectory 与 resolveBySession
tests/
├── support/standard-preset.yml       # 同步 dsh-v0.4.0-alpha.1 标准预设快照
├── presets-patch.test.ts             # 对齐 compaction-basic 新配置断言
├── workspace.test.ts                 # 补充 environments 表变更失效与 defaultEnvironmentId 测试桩
└── lark-super-agent-service.test.ts  # 迁移工作区桩至 defaultEnvironmentId/environments，补充多工作区与异常边界用例
docs/
├── development.md                    # 更新标准预设快照版本号说明
└── known-risks.md                    # 更新宿主版本 0.4.0-alpha.1、meta-tools 0.2.2 与 remote:agentPresets 说明
```

**Structure Decision**: 保持现有单包结构与构建出口不变，直接在既有模块内完成版本对齐与接口适配。

## Complexity Tracking

无宪章偏离项。
