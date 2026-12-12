# Implementation Plan: 升级 DSH 依赖并规范传递 peer 依赖

**Branch**: `chore/100-upgrade-dsh-deps` | **Date**: 2026-12-13 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/100-upgrade-dsh-deps/spec.md`

**Status**: Approved

## Open Decisions

无。

## Clarifications

### Session 2026-12-13

- [P-001] Q: 传递 peer 依赖在清单与测试中如何落地？ -> A: `package.json` `devDependencies` 仅保留直接导入（及 `dsh-client-ui-model-selection` 源码类型所需）的依赖；`pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 列入相关关联与传递依赖；扩展 `tests/dependency-versions.test.ts` 校验 `pnpm-lock.yaml` 中传递依赖只解析出单一对齐版本。
- [P-002] Q: `tests/support/standard-preset.yml` 与 `docs/development.md` 中的标准预设快照版本号是否同步更新为 `0.3.0-rc.1`？ -> A: 同步更新 `tests/support/standard-preset.yml` 为 `@deepseek-ai/dsh-web-app@0.3.0-rc.1` 的 `standard.patch.yml`，并更新 `docs/development.md` 注记为 `0.3.0-rc.1`。
- [D-004 修订] 用户授权按核实后的 4 项 `0.3.0-rc.1` 接口方案同步适配源码与测试（`AgentToolRegistry`、`ModelCatalogModel` + 3 个开发依赖、`useMobile`/`useDocumentPortal` 透传、`ui-primitives/src/client/` 路径），免复审直接推进至门禁、实机测试、合并与发版 `0.4.23`。

## Review Record

- 2026-12-13 | Decision: Approved | Scope: current full document（用户已批准 P-001、P-002 及完整计划） | Open items: none | Risks: 主工作区 main 执行 pnpm run release 是 AGENTS 主工作区约束的例外（D-003）；实机测试在 ~/.dsh-local/dsh-0.3.0-rc.1 隔离执行
- 2026-12-13 | Decision: Approved | Scope: current full document（按用户指令同步适配 4 项 0.3.0-rc.1 接口变化并免复审直接推进） | Open items: none | Risks: 动态工具可见性改由 `AgentToolRegistry` 维护，需在真实 `0.3.0-rc.1` 宿主验证首步与状态变化后的可见性

## Summary

将 `dsh-plugin-meta-tools` 升级至 `0.2.1`，全部 28 个 `@deepseek-ai/dsh-*` 开发依赖锁定至 `0.3.0-rc.1`，`cordis`/`cordis-plugin-loader`/`schemastery` 与 React 对齐至 `0.3.0-rc.1` 配套版本（React 19），并确保 `cordis-plugin-include`、`cordis-plugin-group`、`cosmokit`、`dsh-credentials` 等传递 peer 与间接依赖在 `pnpm-lock.yaml` 中单一对齐且被 `minimumReleaseAgeExclude` 覆盖。同步完成 4 项 `0.3.0-rc.1` 接口适配：`AgentToolRegistry` 动态工具显隐、`ModelCatalogModel` 导入调整、`useMobile`/`useDocumentPortal` 透传及 `tests/support/primitives.ts` 路径更新。修订 `.specify/memory/constitution.md` 原则 I 沉淀传递 peer 依赖规则，按单一归属原则更新 `docs/` 与 `CHANGELOG.md`。在 `0.3.0-rc.1` 隔离真实宿主完成前后端实机测试后，合并 PR 并于主工作区发布 `0.4.23`。

## Technical Context

**Language/Version**: TypeScript 6，Node.js ≥ 24.9

**Primary Dependencies**: `dsh-plugin-meta-tools@0.2.1`、28 个 `@deepseek-ai/dsh-*@0.3.0-rc.1`、`@deepseek-ai/cordis@~4.2.0`、`@deepseek-ai/cordis-plugin-loader@~1.2.0`、`@deepseek-ai/schemastery@~3.20.0`、React `^19.3.1`

**Storage**: N/A（依赖清单与工作区配置）

**Testing**: vitest（`pnpm check` 运行 typecheck + biome + `test:code`；`pnpm build` 运行 tsdown + dts + `test:dist`）+ `real-device-test`（`0.3.0-rc.1` 隔离宿主）

**Target Platform**: DSH 宿主进程（Node.js）与 Web GUI（浏览器）

**Project Type**: DSH 插件

**Performance Goals**: 保持现有包体积与插件加载行为不变

**Constraints**: 仅做与 `0.3.0-rc.1` 接口变更直接相关的最小适配，不修改 `cordis.patch.yml` 预设开关；`main` 主工作区发版沿用用户确认例外（D-003）

**Scale/Scope**: 依赖清单、工作区排除清单、锁文件、4 处源码模块、宪章原则 I、测试设施与 6 份测试文件、3 份文档、`CHANGELOG.md` 与隔离宿主实机验证

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | Phase 0 前 | Phase 1 后 | 说明 |
| --- | --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 通过 | 全部 28 个 `@deepseek-ai/dsh-*` 锁定 `0.3.0-rc.1`，`cordis`/`loader`/`schemastery` 与传递 peers 对齐 `@deepseek-ai/dsh@0.3.0-rc.1`，同期新包列入 `minimumReleaseAgeExclude`，并修订原则 I 固化传递 peer 依赖要求 |
| II. 测试同步 | 通过 | 通过 | 同步更新 `package-pack.test.ts`、`dependency-versions.test.ts`、`standard-preset.yml`、`helpers.ts`、`plugin.test.ts`、`lark-super-agent-index.test.ts`、`client.test.ts`、`primitives.ts`，并在 `0.3.0-rc.1` 真实宿主完成前后端实机测试 |
| III. 文档结构 | 通过 | 通过 | 硬约束归属 `.specify/memory/constitution.md`（v2.2.0），`docs/` 只放链接与版本/机制更新，`CHANGELOG.md` 随发版归档 |
| IV. 质量门禁 | 通过 | 通过 | 变更后执行 `pnpm format && pnpm check && pnpm build` |
| V. 公开引用 | 通过 | 通过 | 全部跟踪文件仅使用仓库内相对路径与公网 URL |

## Project Structure

### Documentation (this feature)

```text
specs/100-upgrade-dsh-deps/
├── spec.md
├── checklists/
│   └── requirements.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── dependencies.md
├── real-device-report.md   # 实机验证阶段产出
└── tasks.md
```

### Source Code (repository root)

```text
.specify/memory/
└── constitution.md               # 原则 I 补充传递 peer 依赖对齐规则，版本 2.1.0 → 2.2.0
package.json                      # 28 个 dsh-*、meta-tools 0.2.1、cordis、schemastery 与 React 19
pnpm-workspace.yaml               # minimumReleaseAgeExclude 更新
pnpm-lock.yaml                    # pnpm install 刷新（无 peer 告警）
src/
├── index.ts                      # lark_notify 改用 AgentToolRegistry 控制按会话可见性
├── lark-super-agent/managed/
│   └── index.ts                  # send_report 改用 AgentToolRegistry 控制按会话可见性
└── client/
    ├── index.ts                  # 导入 @deepseek-ai/dsh-client-ui-responsive/client 类型增强
    ├── model-defaults.ts         # ModelCatalogModel 改从 @deepseek-ai/dsh-api-settings-controller/types 导入
    ├── config-page.tsx           # 透传 useMobile 与 useDocumentPortal 至 ModelSelect
    ├── task-config.tsx           # 透传 useMobile 与 useDocumentPortal 至 TaskTypeGroup
    └── task-model-field.tsx      # 接收并透传 useMobile 与 useDocumentPortal 至 ModelSelect
tests/
├── helpers.ts                    # ctx.tools.include 与按 agent 可见性校验支持 AgentToolRegistry
├── support/
│   ├── primitives.ts             # 导入路径迁移至 @deepseek-ai/dsh-client-ui-primitives/src/client/*
│   └── standard-preset.yml       # 同步 0.3.0-rc.1 标准预设快照
├── dependency-versions.test.ts   # 扩展校验 pnpm-lock.yaml 传递 peer 唯一版本与排除列表
├── package-pack.test.ts          # dsh-plugin-meta-tools 断言 0.2.0 → 0.2.1
├── plugin.test.ts                # 验证 AgentToolRegistry 动态工具显隐
├── lark-super-agent-index.test.ts # 验证 send_report 动态工具显隐
└── client.test.ts                # ConfigPageProps 与 TaskConfigPageProps 补充 useMobile/useDocumentPortal 桩
docs/
├── how-it-works.md               # 同步动态工具可见性机制描述（若涉及）
├── known-risks.md                # 宿主版本 0.3.0-rc.1、覆写对照 0.2.1、链接宪章原则 I
└── development.md                # 标准预设快照注记改为 0.3.0-rc.1；链接宪章原则 I
CHANGELOG.md                      # 记录本次升级、适配与宪章更新，发布时归档至 changelogs/CHANGE.0.4.23.md
```

**Structure Decision**: 沿用单包 DSH 插件布局，仅针对 `0.3.0-rc.1` 破坏性接口做最小就地适配，不新增运行入口或额外抽象层。

## Complexity Tracking

| 偏离 | 理由 | 被拒绝的更简方案 |
| --- | --- | --- |
| PR 合并后在主工作区 `main` 执行 `pnpm run release`，偏离 AGENTS「主工作区只运行 `git fetch` 与 `git pull`」 | 用户明确要求（D-003），且 `pnpm release` 会对当前分支执行 `git push` 与 tag 推送，仓库历史发版均在主工作区 `main` 完成 | 在特性分支执行发版：版本提交会落在特性分支而非 `main` 直线发布记录 |
