---
description: "Task list for 104-gui-port-fallback implementation"
---

# Tasks: 同步模板 GUI 端口占用时的系统分配回退

**Input**: Design documents from `/specs/104-gui-port-fallback/`

**Prerequisites**: plan.md (Approved), spec.md (Approved), research.md, quickstart.md

**Tests**: 新增 `tests/gui-up.test.ts` 覆盖端口空闲、占用回退、端口优先级与日志缺失失败。

**Organization**: 按实施阶段分组，每个阶段完成后勾选 `[X]` 并形成 1 个独立实施 commit。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可在同一阶段内并行修改不同文件
- **[Story]**: 所属用户故事（US1）

## Phase 1: 端口回退脚本与行为测试（US1）

**Goal**: `gui-up.sh` 在期望端口被占用时不终止占用进程，改为传 `--port 0` 由系统分配端口，并导出实际端口为 `RDT_GUI_PORT` 与 `RDT_GUI_URL`；新增 `tests/gui-up.test.ts` 验证 FR-001 至 FR-005 与 FR-008。

**Independent Test**: 运行 `pnpm run test:code -- tests/gui-up.test.ts`，5 个测试用例全部通过。

- [X] T001 [US1] 更新 `.dsh/skills/real-device-test/scripts/gui-up.sh`：移除 `taskkill` 逻辑，期望端口非 `0` 且处于 `LISTENING` 时改为 `PORT=0`，从 `gui-run.log` 解析 `ACTUAL_PORT` 并导出为 `RDT_GUI_PORT` 与 `RDT_GUI_URL`，无法确定端口或地址与 token 均缺失时打印日志路径并以非零码退出，同步更新顶部注释
- [X] T002 [US1] 新增 `tests/gui-up.test.ts`：以临时 `DSH_HOME` 与 POSIX sh 桩命令（`dsh`、`netstat`、`cygpath`、`taskkill`）覆盖端口空闲、端口占用传 `--port 0` 且不调用 `taskkill`、端口来源优先级（命令行 > `RDT_GUI_PORT` > `3210`）、日志缺失地址与 token 失败及 `--port 0` 日志缺地址失败
- [X] T003 [US1] 运行 `pnpm format && pnpm check`，确认 `tests/gui-up.test.ts` 与全部代码门禁通过

**Checkpoint**: `gui-up.sh` 行为与自动化测试验证通过；本阶段形成 1 个实施 commit。

---

## Phase 2: skill 文档同步与变更记录（Polish）

**Goal**: 同步 `.dsh/skills/real-device-test/SKILL.md` 与 `references/pitfalls.md`，补充 `CHANGELOG.md`，并完成全量门禁验证（FR-006、FR-007）。

**Independent Test**: 核对 `SKILL.md` 与 `pitfalls.md` 端口描述与 `gui-up.sh` 一致，运行 `pnpm format && pnpm full-check` 退出码为 0。

- [X] T004 [P] 更新 `.dsh/skills/real-device-test/SKILL.md`：阶段 2 热更新与阶段 5 清理改用 `$RDT_GUI_PORT`，阶段 3 补充端口占用回退系统分配说明，环境变量表更新 `RDT_GUI_PORT` 说明，同时保留 `lark_notify` 与插件配置键定制内容
- [X] T005 [P] 更新 `.dsh/skills/real-device-test/references/pitfalls.md` 第 14 行端口占用处理说明，使其与 `gui-up.sh` 系统分配回退行为一致
- [X] T006 [P] 更新 `CHANGELOG.md`，在 `## Unreleased` 添加本次变更条目
- [X] T007 运行 `pnpm format && pnpm full-check`，确认类型检查、lint、单元测试与构建产物测试全部通过

**Checkpoint**: 文档与脚本完全一致，全量门禁通过；本阶段形成 1 个实施 commit。

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1（US1）**：无前置依赖，先完成脚本与测试。
- **Phase 2（Polish）**：依赖 Phase 1 完成，文档描述与最终脚本行为对齐。

### Within Each Phase

- Phase 1：`T001` → `T002` → `T003`。
- Phase 2：`T004`、`T005`、`T006` 修改不同文件可并行执行，随后执行 `T007`。

### Implementation Strategy

1. 完成 Phase 1 并提交独立 commit。
2. 完成 Phase 2 并提交独立 commit。
