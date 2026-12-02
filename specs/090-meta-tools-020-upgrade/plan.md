# Implementation Plan: 采用 meta-tools 0.2.0 并发布新版本

**Branch**: `chore/090-meta-tools-020-upgrade` | **Date**: 2026-12-02 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/090-meta-tools-020-upgrade/spec.md`

**Status**: Waived

## Open Decisions

无。实现选择由规格（D-001 ~ D-005）与仓库既有约定唯一确定，见 [research.md](./research.md)。

## Clarifications

### Session 2026-12-02

- 无额外实现歧义：依赖升级方式、锁文件刷新、测试断言替换、文档版本引用、实机验证流程与发版位置均直接由规格与仓库既有模式确定。

## Review Record

- 2026-12-02 | Decision: Waived | Scope: current full document（用户已批准完整规格，并授权一次走完 plan → tasks → 实现 → 验证 → PR → 发版，不再逐项确认） | Open items: none | Risks: 发版在主工作区产生提交与 tag，是 AGENTS 主工作区约束的例外（D-001，用户要求）；实机验证用例为一次性脚本

## Summary

把随包安装的 `dsh-plugin-meta-tools` 从 0.1.8 升到 0.2.0。0.2.0 只改 `session_list` 的参数（新增 `session_id`、`title`，移除 `query`）、README、dist 与前端字典，工具名集合与行配置键不变，`session_create` 所在模块逐字相同。本插件源码不调用 `session_list`，无 `query` 引用，因此不改源码、不改预设补丁。只升级依赖版本与 `minimumReleaseAgeExclude`、刷新锁文件、更新打包测试的版本断言、把 `docs/known-risks.md` 的覆写对照版本改为 0.2.0、在 `CHANGELOG.md` 增条目。门禁通过后在真实宿主验证装载与 `session_list` 筛选，合并到 `main` 后在主工作区执行 `pnpm run release` 发布 `0.4.16`。

## Technical Context

**Language/Version**: TypeScript 6，Node.js ≥ 24.9

**Primary Dependencies**: `@deepseek-ai/dsh-*` 0.2.2-rc.5、`@deepseek-ai/cordis` ~4.1.0、`dsh-plugin-meta-tools` 0.2.0、React 18

**Storage**: N/A（配置在 `cordis.patch.yml` 与行配置中）

**Testing**: vitest（`pnpm check` 运行 typecheck + biome + `test:code`；`pnpm build` 运行 tsdown + dts + `test:dist`）

**Target Platform**: DSH 宿主进程（Node.js）与 Web GUI（浏览器）

**Project Type**: DSH 插件

**Performance Goals**: 工具数量与升级前一致，注册与热重载路径不变

**Constraints**: 不变更宿主 `@deepseek-ai/*` 依赖版本；`cordis.patch.yml` 的 `meta-tools` 行开关不变；本插件源码不改；发版在主工作区执行（用户要求的 AGENTS 例外）

**Scale/Scope**: 1 个依赖版本、1 个 workspace 排除条目、1 个锁文件、1 个测试断言、1 处文档版本引用、1 个 CHANGELOG 条目；实机验证一次性脚本

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| 原则 | Phase 0 前 | Phase 1 后 | 说明 |
| --- | --- | --- | --- |
| I. 宿主依赖版本 | 通过 | 通过 | 不改 `@deepseek-ai/*` 版本；只升级 `dsh-plugin-meta-tools` 并以同版本列入 `minimumReleaseAgeExclude` |
| II. 测试同步 | 通过 | 通过 | 更新 `package-pack` 的版本断言；`presets-patch` 配置键不变故不改；实机验证在真实宿主完成 |
| III. 文档结构 | 通过 | 通过 | `known-risks.md` 覆写对照版本改 0.2.0；`CHANGELOG.md` 增 `Unreleased` 条目；`how-it-works.md` 工具名与调度侧约束不变故不改 |
| IV. 质量门禁 | 通过 | 通过 | 变更后执行 `pnpm format && pnpm check` 与 `pnpm build` |
| V. 公开引用 | 通过 | 通过 | 只引用仓库内路径与公网 URL |

## Project Structure

### Documentation (this feature)

```text
specs/090-meta-tools-020-upgrade/
├── spec.md
├── checklists/
│   └── requirements.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── session-list.md
├── real-device-report.md # 实机验证结论
└── tasks.md              # 由 /speckit-tasks 生成
```

### Source Code (repository root)

```text
package.json                          # dependencies 升级到 0.2.0
pnpm-workspace.yaml                   # minimumReleaseAgeExclude 条目改版本
pnpm-lock.yaml                        # pnpm install 更新
tests/
└── package-pack.test.ts              # 依赖版本断言 0.1.8 → 0.2.0
docs/
└── known-risks.md                    # 覆写对照版本 0.1.8 → 0.2.0
CHANGELOG.md                          # Unreleased 条目
```

不改：`cordis.patch.yml`、`tests/presets-patch.test.ts`、`src/`、`docs/how-it-works.md`。

**Structure Decision**: 沿用仓库单包 DSH 插件布局，不新增目录、入口或依赖。

## Complexity Tracking

| 偏离 | 理由 | 被拒绝的更简方案 |
| --- | --- | --- |
| 发版在主工作区执行 `pnpm run release`，产生提交与 tag，偏离 AGENTS「主工作区只运行 `git fetch` 与 `git pull`」 | 用户要求（D-001）。`main` 上既有发布提交都由该命令产生，`pnpm release` 的 `git push` 推送当前分支，在特性分支执行会把版本提交推到特性分支 | 在特性分支发版再合并：版本提交落在特性分支，`main` 不出现版本提交，与历史不一致；新建检出 `main` 的 worktree：`main` 同时被两个 worktree 检出在 git 上不成立 |