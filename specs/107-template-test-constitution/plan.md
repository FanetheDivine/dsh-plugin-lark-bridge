# Implementation Plan: 迁移模板测试、隔离实机、轮询脚本与宪章 v3.0.0

**Branch**: `refactor/107-template-test-constitution` | **Date**: 2026-12-20 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `/specs/107-template-test-constitution/spec.md`

**Status**: Approved

## Open Decisions

无未决项。

## Clarifications

### Session 2026-12-20

- 无额外技术待决项；按模板 commit `3658e9f` 架构与本插件多行结构落实实现。

## Review Record

- 2026-12-20 | Decision: Approved | Scope: current full document | Open items: none | Risks: none

## Summary

将 `dsh-plugin-template` commit `3658e9f` 的四项核心优化迁移并适配到 `dsh-plugin-lark-bridge`：
1. 删除 12 个非插件脚本、静态资产/CSS/元数据、`jsdom` 伪渲染与产物模拟测试文件，移除 `jsdom` 依赖与 `makeClientCtx`，抽取前端纯状态逻辑至纯 Node 单测，消除 `tests/managed-task-log.test.ts` 等测试中的真实短延时并完善临时目录/环境变量清理；导出 `tsdown.config.ts` 的 `HOST_ENTRIES` 与 `CLIENT_BUNDLE_FILES` 作为单一事实源，重构 `dist-freshness.ts`、`package-pack.test.ts` 与 `dependency-versions.test.ts`。
2. 迁移 `.specify/scripts/wait-pr-checks.sh`、`wait-pr-merge.sh`、`wait-ci-run.sh` 并修复 `package.json` `release` 执行顺序。
3. 重构 `.dsh/skills/real-device-test/` 落实四重隔离，新增 `gui-down.sh`，并全面适配 `dsh-plugin-lark-bridge` 的三行装载、`lark_notify` 工具与路由、`workspaceRoot` 热更新与主行/调度行配置页交互验证。
4. 升级 `.specify/constitution.md` 至 v3.0.0，同步 `.specify/templates/tasks-template.md`、`.dsh/skills/`、`docs/` 与 `CHANGELOG.md`。

## Technical Context

**Language/Version**: TypeScript 6.0 / Node.js >= 24.9 / Bash（`.specify/scripts/` 与 `.dsh/skills/real-device-test/scripts/`）

**Primary Dependencies**: Vitest 4.1（纯 Node 环境，零 `jsdom`）、Playwright 1.65（隔离实机浏览器端到端）、`yaml` ^2.9.1、`@deepseek-ai/dsh-*` `0.3.0-rc.1`、`gh` CLI

**Storage**: 单元测试使用 `afterEach` 清理的隔离临时目录；实机测试使用隔离临时 `DSH_HOME` 与仓库外 `test-workspace`

**Testing**:
- `pnpm test:code`：纯 Node 函数输入输出与边界单元测试 + `dependency-versions.test.ts` + `presets-patch.test.ts`
- `pnpm test:dist`：`package-pack.test.ts` + 单一事实源派生的 `dist-freshness.ts`
- `.dsh/skills/real-device-test/`：四重隔离同版本 `@deepseek-ai/dsh@0.3.0-rc.1` 端到端实机验证
- 非 TTY 轮询脚本验证：以模拟 `WORKTREE_GH` 桩脚本验证 `wait-pr-checks.sh`、`wait-pr-merge.sh`、`wait-ci-run.sh`

**Target Platform**: 跨平台（Windows Git Bash / Linux / macOS），单元测试零平台与宿主机假设

**Project Type**: DSH 多行插件（3 个宿主入口 `index`、`lark-super-agent`、`sa-dispatch` + 1 个浏览器入口 `client.js` + `rows/` 资产）

**Performance Goals**: 移除 `jsdom`、shell 子进程测试与真实 `setTimeout` 延时后，`pnpm test:code` 迅速且确定性执行；轮询脚本在未变化周期 0 行输出

**Constraints**:
- 保持 `@deepseek-ai/dsh-*` 锁定版本为 `0.3.0-rc.1`
- 不引入任何 DOM 模拟库（移除 `jsdom`）
- 实机测试强制四重隔离：同版本独立 `@deepseek-ai/dsh`、独立 `DSH_HOME`、独立 profile 与仓库外 `test-workspace`

**Scale/Scope**: 删除 12 个测试文件、1 个 `scripts/pack-report.mjs` 与 `jsdom` 依赖；新增 `tests/client-logic.test.ts`、`tests/support/pack-report.ts`、`tests/pack-report.test.ts`、3 个轮询脚本、`gui-down.sh`；更新构建/测试配置、核心单测、实机脚本、宪章、模板、技能与文档

## Constitution Check

| 原则 / 条款 | Phase 0 前核查 | Phase 1 设计后复核 | 说明 |
| --- | --- | --- | --- |
| I. 宿主依赖版本 | PASS | PASS | 保持全部 `@deepseek-ai/dsh-*` 为 `0.3.0-rc.1` 与共享传递依赖单一锁定；`dependency-versions.test.ts` 兼容可选 `peerDependencies` 下界与 stale 条目校验 |
| II. 测试原则（v2.3.0 → v3.0.0） | DEVIATION（见 Complexity Tracking） | DEVIATION（见 Complexity Tracking） | 迁移模板 v3.0.0：移除 `makeClientCtx`、`jsdom`、静态资源与脚本测试，改以纯函数 I/O 单测 + 隔离实机端到端验证，并同步升级宪章 |
| III. 文档结构 | PASS | PASS | 按 `data-model.md` 单一归属映射同步更新 `docs/`、`CHANGELOG.md` 与宪章 |
| IV. 质量门禁 | PASS | PASS | 升级为日常 `pnpm format && pnpm check`、交付 `pnpm format && pnpm run full-check` |
| V. 公开引用 | PASS | PASS | 全部提交文件仅使用公网 URL、仓库相对路径、占位符路径或 `127.0.0.1:<port>` |
| VI. 前端 UI 风格 | N/A | N/A | 本次不修改前端 UI 组件实现或样式 |
| VII. 脚本输出克制（v3.0.0 新增） | PASS | PASS | `.specify/scripts/wait-*.sh` 与 `setup-env.sh` 遵守启动、变化、终态单行与日志隔离契约 |

## Project Structure

### Documentation (this feature)

```text
specs/107-template-test-constitution/
├── spec.md
├── research.md
├── plan.md
├── data-model.md
├── quickstart.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code & Governance Files (repository root)

```text
.specify/
├── constitution.md                    # 升级至 v3.0.0
├── templates/tasks-template.md        # 同步模板 v3.0.0
└── scripts/
    ├── wait-pr-checks.sh              # 新增
    ├── wait-pr-merge.sh               # 新增
    └── wait-ci-run.sh                 # 新增

.dsh/skills/
├── speckit-tasks/SKILL.md             # 清除 Tests are OPTIONAL
├── speckit-worktree-finish/SKILL.md   # 门禁改为 full-check，接入 wait-pr-checks/merge
├── release/SKILL.md                   # 门禁改为 full-check，修复包名残留，接入 wait-ci-run
└── real-device-test/                  # 四重隔离重构 + 适配 dsh-plugin-lark-bridge
    ├── SKILL.md
    ├── references/{cases.md,pitfalls.md}
    └── scripts/{setup-env.sh,register-workspace.mjs,gui-up.sh,gui-down.sh,mock-provider.mjs,run-test.mjs,browser-test.mjs}

package.json                           # 移除 jsdom，修复 release 顺序
pnpm-lock.yaml                         # 同步移除 jsdom
tsdown.config.ts                       # 导出 HOST_ENTRIES 与 CLIENT_BUNDLE_FILES
vitest.config.ts                       # DIST_TESTS 仅保留 package-pack.test.ts，开启 clearMocks/restoreMocks
tests/
├── helpers.ts                         # 仅保留 makeCtx、volatile、makeConfigFormScope（含 mutateResult）
├── support/{dist-freshness.ts,pack-report.ts,primitives.ts}
├── client-logic.test.ts               # 新增：原 client.test.ts 中的纯状态与控制器逻辑（纯 Node）
├── config-form.test.ts                # 强化并补齐 TaskConfigForm / workspaceOptions 边界
├── notify-node.test.ts                # 去除 makeClientCtx 依赖
├── plugin.test.ts                     # 清理临时目录与 DSH_HOME，去掉 setTimeout(20)
├── managed-task-log.test.ts           # 去除 setTimeout(80)，改为显式 Promise 追踪栅栏
├── bridge.test.ts                     # 去除真实 sleep，清理临时目录
├── sessions.test.ts & state.test.ts   # afterEach 清理临时目录
├── pack-report.test.ts                # 替代 tests/pack-report.test.mjs
├── dist-freshness.test.ts             # 单一事实源派生多入口与边界测试
├── dependency-versions.test.ts        # 兼容可选 peerDependencies 与 stale 校验
└── package-pack.test.ts               # 单一事实源全量产物、多行资产、进出包与无 lark-cli/client.css

docs/{development.md,i18n.md,known-risks.md}
CHANGELOG.md
```

**Structure Decision**: 保持现有扁平的 `tests/`、`.specify/scripts/` 与 `.dsh/skills/real-device-test/scripts/` 结构，不新增多余目录或测试依赖。

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| 偏离现行宪章 2.3.0 原则 II「单元测试 MUST 使用 `tests/helpers.ts` 的模拟 `ctx`」 | 迁移模板 commit `3658e9f` 与宪章 v3.0.0，清除失真的 `makeClientCtx`、`jsdom` 与静态 HTML 断言，转为纯函数 I/O 单测 + 隔离实机端到端验证 | 继续保留 `makeClientCtx` 与 `jsdom` 会违背五项测试原则并保留伪覆盖率 |
