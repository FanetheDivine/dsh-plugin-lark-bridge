---
description: "Task list for upgrading dsh-plugin-meta-tools dependency to 0.2.3"
---

# Tasks: 同步更新 dsh-plugin-meta-tools 至 0.2.3

**Input**: Design documents from `specs/117-bump-meta-tools/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `quickstart.md`

## Phase 1: Setup & Dependency Upgrade (User Story 1)

**Goal**: 将 `dsh-plugin-meta-tools` 更新至 `0.2.3`，同步排除清单与锁文件，更新打包测试断言、文档与变更日志

**Independent Test**: `[Unit: Function I/O]` 运行 `pnpm peers check`、`pnpm format && pnpm run full-check` 退出码为 0

- [X] T001 [P] 更新 `package.json` 中的 `dependencies["dsh-plugin-meta-tools"]` 为 `0.2.3`
- [X] T002 [P] 更新 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`，将 `'dsh-plugin-meta-tools@0.2.2'` 替换为 `'dsh-plugin-meta-tools@0.2.3'`
- [X] T003 运行 `pnpm install` 刷新 `pnpm-lock.yaml`，验证 `node -p "require('./node_modules/dsh-plugin-meta-tools/package.json').version"` 为 `0.2.3` 且 `pnpm peers check` 通过
- [X] T004 [P] 更新 `tests/package-pack.test.ts` 中 `dsh-plugin-meta-tools` 版本断言为 `0.2.3`
- [X] T005 [P] 更新 `docs/known-risks.md`（`session_create` 覆写对照版本 `0.2.3`）并在 `CHANGELOG.md` 的 `## Unreleased` 记录 `dsh-plugin-meta-tools@0.2.3` 升级条目

---

## Phase 2: Verification & Real-Device Test

**Goal**: 通过全量门禁与隔离 `@deepseek-ai/dsh@0.4.0-rc.1` 实机测试

**Independent Test**: `[Real-Device: DSH]` 隔离 `dsh@0.4.0-rc.1` 实机测试 A1、B1–B5 与 C1–C5 全通且控制台零报错

- [ ] T006 运行 `pnpm format && pnpm run full-check`（含 `tests/dependency-versions.test.ts` 与 `tests/package-pack.test.ts`）确认全部退出码为 0
- [ ] T007 在隔离 `@deepseek-ai/dsh@0.4.0-rc.1` 宿主执行完整实机测试（`setup-env.sh`、`run-test.mjs`、`gui-up.sh`、`browser-test.mjs`、`gui-down.sh --clean`），确认 `meta-tools@0.2.3` 协同装载与前后端用例全通
