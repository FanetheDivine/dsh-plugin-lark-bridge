# Feature Specification: 同步模板 GUI 端口占用时的系统分配回退

**Feature Branch**: `fix/104-gui-port-fallback`

**Created**: 2026-12-18

**Status**: Approved

**变更类别**: 缺陷修复

**Input**: User description: "同步 dsh-plugin-template 提交 f7572fb 关于真机测试的变更到本仓库：期望端口被占用时改由系统选择空闲端口，实际端口以导出的 RDT_GUI_PORT 为准，不再终止占用进程；自行推进并合并 PR。"

## Open Decisions

无待确认决策。

## Clarifications

### Session 2026-12-18

- [D-001] Q: 指定端口与系统分配的优先级？ -> A: 期望端口空闲时使用期望端口，被占用时回退系统分配端口。
- [D-002] Q: 端口被占用时如何处理占用进程？ -> A: 保持占用进程运行，GUI 改用 `--port 0` 由系统分配空闲端口。
- [D-003] Q: 实际端口如何传递给后续步骤？ -> A: 从启动日志访问地址解析实际端口并导出为 `RDT_GUI_PORT`，`RDT_GUI_URL` 使用该实际端口。
- [D-004] Q: 本仓库 `real-device-test` 中与模板差异部分如何处理？ -> A: 保留 `SKILL.md` 阶段 2 中针对 `src/tools.ts`（`lark_notify`）与本插件配置键的定制内容，仅同步端口引用与 `RDT_GUI_PORT` 说明；同步更新 `references/pitfalls.md` 中已过时的端口占用说明条目。

## Review Record

- 2026-12-18 | Decision: Approved | Scope: current full document | Open items: none | Risks: 用户授权自行推进并合并 PR；同端口残留 GUI 进程由系统跳过占用而保留，清理阶段需按导出的 `$RDT_GUI_PORT` 定位进程

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 端口占用时 GUI 仍能启动 (Priority: P1)

测试者在执行 `gui-up.sh` 启动 GUI 时，期望端口已被其他进程占用。脚本保持占用进程运行，改用系统分配的空闲端口启动 GUI，并将实际端口与带 token 的访问地址导出给后续浏览器测试与清理步骤。

**Why this priority**: 终止占用进程会误杀无关服务；改用系统分配端口后多轮测试与并行测试都能稳定启动。

**Independent Test**: 运行 `tests/gui-up.test.ts`，在模拟占用目标端口、空闲端口、参数优先级与日志缺失场景下验证输出与退出码。

**Acceptance Scenarios**:

1. **Given** 期望端口空闲，**When** 运行 `gui-up.sh <profile名> <端口>`，**Then** GUI 监听该端口并导出为 `RDT_GUI_PORT`。
2. **Given** 期望端口已被其他进程监听，**When** 运行 `gui-up.sh <profile名> <端口>`，**Then** 不调用 `taskkill`，GUI 以 `--port 0` 启动并导出系统分配的实际端口。
3. **Given** GUI 已启动，**When** 脚本输出环境变量，**Then** `RDT_GUI_PORT` 与 `RDT_GUI_URL` 中的端口一致。

### Edge Cases

- 命令行未传端口时，按 `RDT_GUI_PORT`、默认端口 `3210` 依次取值。
- 期望端口直接指定为 `0` 时跳过占用检测，直接交由系统分配端口。
- 宿主日志无法解析出访问地址且期望端口为 `0` 时，脚本以非零退出码退出并提示查看 `gui-run.log`。
- 宿主日志同时缺少地址与 token 时，脚本以非零退出码退出并提示查看 `gui-run.log`。
- 同端口上一次测试遗留的 GUI 进程仍保持运行，清理步骤依据导出的 `$RDT_GUI_PORT` 定位本轮 GUI 进程。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `.dsh/skills/real-device-test/scripts/gui-up.sh` MUST 按命令行端口参数、`RDT_GUI_PORT`、默认端口 `3210` 的顺序确定期望端口。
- **FR-002**: 期望端口空闲时，`gui-up.sh` MUST 以该端口启动 GUI。
- **FR-003**: 期望端口非 `0` 且 `netstat -ano` 显示处于 `LISTENING` 时，`gui-up.sh` MUST 改用 `--port 0` 启动 GUI，且保持占用进程运行。
- **FR-004**: `gui-up.sh` MUST 从 `gui-run.log` 的 `http://127.0.0.1:<端口>` 访问地址解析实际端口并导出为 `RDT_GUI_PORT`，旧版宿主日志无地址且期望端口非 `0` 时回退期望端口并拼接 `RDT_GUI_URL`。
- **FR-005**: 宿主日志同时缺少地址与 token，或以 `--port 0` 启动但无法从日志确定端口时，`gui-up.sh` MUST 打印日志路径并以非零退出码退出。
- **FR-006**: `.dsh/skills/real-device-test/SKILL.md` MUST 同步 `RDT_GUI_PORT` 环境变量说明、阶段 3 系统分配端口说明以及阶段 2/阶段 5 对 `$RDT_GUI_PORT` 的进程查询方式，同时保留本仓库的 `lark_notify` 热更新验证定制内容。
- **FR-007**: `.dsh/skills/real-device-test/references/pitfalls.md` MUST 同步更新端口占用行的处理说明，消除与 `gui-up.sh` 行为的矛盾。
- **FR-008**: `tests/gui-up.test.ts` MUST 以 PATH 桩命令覆盖空闲端口、占用回退、端口参数优先级与日志缺失失败场景。

### Key Entities

- **`RDT_GUI_PORT`**：启动前表示期望 GUI 端口，启动后由 `gui-up.sh` 导出为 GUI 实际监听端口。
- **`RDT_GUI_URL`**：`gui-up.sh` 导出的带访问令牌与实际端口的 GUI 访问地址。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 期望端口被占用时执行 `gui-up.sh`，不触发 `taskkill` 且导出的 `RDT_GUI_PORT` 为系统分配端口。
- **SC-002**: `pnpm format && pnpm full-check` 退出码为 0，`tests/gui-up.test.ts` 全部通过。
- **SC-003**: `git diff origin/main -- src/` 输出为空，插件运行时源码与发布包内容保持不变。

## Assumptions

- 宿主 `dsh --port 0` 支持由系统分配空闲端口并在启动日志输出访问地址，后端 `run-test.mjs` 已验证该能力。
- 变更仅涉及实机测试 skill、测试与变更记录，不改动插件源码。
