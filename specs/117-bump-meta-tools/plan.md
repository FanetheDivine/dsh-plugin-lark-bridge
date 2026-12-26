# Implementation Plan: 同步更新 dsh-plugin-meta-tools 至 0.2.3

**Branch**: `chore/117-bump-meta-tools` | **Date**: 2026-12-27 | **Spec**: [spec.md](./spec.md)

## Summary

将 `dsh-plugin-lark-bridge` 唯一运行时依赖 `dsh-plugin-meta-tools` 从 `0.2.2` 升级为 `0.2.3`，同步更新 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 与 `pnpm-lock.yaml`，更新 `tests/package-pack.test.ts` 的版本断言、`docs/known-risks.md` 标注与 `CHANGELOG.md` 条目，通过 `pnpm format && pnpm run full-check` 及隔离 `@deepseek-ai/dsh@0.4.0-rc.1` 实机测试后合并 PR 并执行 `pnpm run release`。

## Technical Context

**Language/Version**: TypeScript 6.0 / Node.js `^24.22.3 || >=26.13.1`

**Primary Dependencies**: `dsh-plugin-meta-tools@0.2.3`, `@deepseek-ai/dsh-*@0.4.0-rc.1`, `@deepseek-ai/cordis@~4.3.0`, `@deepseek-ai/schemastery@~3.21.0`

**Storage**: 文件系统状态与配置（`pnpm-lock.yaml`、`package.json`、`pnpm-workspace.yaml`）

**Testing**: `pnpm peers check`、`pnpm format && pnpm run full-check`（Vitest `code` + `dist`）、隔离实机测试（`.dsh/skills/real-device-test/`）

**Target Platform**: DeepSeek Harness (`0.4.0-rc.1`) Node Host + Web/Desktop Client

**Project Type**: DeepSeek Harness 多行插件包（主行 + `lark-super-agent` + `preset-sa-dispatch`）

**Constraints**: 遵循 `.specify/constitution.md` 原则 I–V；`dsh-plugin-meta-tools@0.2.3` 必须列入 `minimumReleaseAgeExclude` 且与 `tests/package-pack.test.ts` 断言一致

**Scale/Scope**: 依赖配置与锁文件、打包测试断言、技术文档、变更日志与发版闭环

## Constitution Check

1. **原则 I（宿主依赖版本）**：`@deepseek-ai/dsh-*` 保持锁定 `0.4.0-rc.1`；`dsh-plugin-meta-tools` 更新为 `0.2.3` 并列入 `pnpm-workspace.yaml` `minimumReleaseAgeExclude`；`pnpm peers check` 与 `tests/dependency-versions.test.ts` 通过。— **合规**
2. **原则 II（测试原则）**：同步更新 `tests/package-pack.test.ts` 版本断言，执行 `pnpm format && pnpm run full-check` 与隔离 `@deepseek-ai/dsh@0.4.0-rc.1` 实机验证。— **合规**
3. **原则 III（文档结构）**：仅更新 `docs/known-risks.md` 的单一归属标注与 `CHANGELOG.md` 的 `## Unreleased` 条目。— **合规**
4. **原则 IV（质量门禁）**：交付前执行 `pnpm format && pnpm run full-check`。— **合规**
5. **原则 V（公开引用）**：全部跟踪文件仅使用公开 URL 与仓库内相对路径。— **合规**

## Project Structure

### Documentation (this feature)

```text
specs/117-bump-meta-tools/
├── spec.md              # 规格说明
├── research.md          # 调研与技术决策
├── plan.md              # 本实现计划
├── quickstart.md        # 验证清单
└── tasks.md             # 任务拆分
```

### Source Code (repository root)

```text
package.json                 # dependencies["dsh-plugin-meta-tools"] 更新为 0.2.3
pnpm-workspace.yaml          # minimumReleaseAgeExclude 更新为 dsh-plugin-meta-tools@0.2.3
pnpm-lock.yaml               # 重新解析锁文件
tests/package-pack.test.ts   # dsh-plugin-meta-tools 断言更新为 0.2.3
docs/known-risks.md          # session_create 对照版本更新为 0.2.3
CHANGELOG.md                 # ## Unreleased 记录升级条目
```

**Structure Decision**: 本次变更仅涉及依赖清单、锁文件、打包测试断言、文档与变更日志，插件源码与 `cordis.patch.yml` 无需调整。

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| Agent 自主推进 PR 合并与 `pnpm run release` | 用户指令明确要求“自行推进：验证、合并 PR、release” | 停在等待人工合并 PR 无法完成用户指定的闭环交付 |
