# Feature Specification: 同步模板最新 Skill 脚本与构建输出收紧

**Feature Branch**: `chore/109-sync-template-updates`

**Created**: 2026-12-23

**Status**: Draft

**变更类别**: 插件变更

**Input**: User description: "对照模板仓库与当前仓库的差异，同步模板中的 spec、命令、skill 等内容。完成后说明同步了什么、有哪些差异及处理方式。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 发版 Skill 内置 CI 与 npm 版本轮询脚本 (Priority: P1)

维护者在主工作区执行 `/release` 发版时，直接调用 `.dsh/skills/release/scripts/wait-ci-run.sh` 等待 GitHub Actions 运行结束，再调用 `.dsh/skills/release/scripts/wait-npm-version.sh` 以克制单行输出轮询 npm registry 直到线上版本与 `package.json` 一致；`.specify/scripts/` 仅保留 worktree 与 PR 流程脚本。

**Why this priority**: 将发版专用的 `wait-ci-run.sh` 收口到 `release` skill，并把手工重试 `npm view` 替换为满足宪章原则 VII 的自动轮询，能减少发版过程中的人工等待与上下文噪音。

**Independent Test**: 核对 `.dsh/skills/release/` 目录文件与 `.specify/scripts/` 目录文件，分别运行 `wait-ci-run.sh --help` 与 `wait-npm-version.sh --help` 并通过桩命令验证 `wait-npm-version.sh` 的启动行、状态变化单行输出、零刷屏轮询与终态退出码。 `[Unit: Function I/O]`（不改写 `src/` 业务代码，以命令行脚本实测与仓库校验验证）

**Acceptance Scenarios**:

1. **Given** `.specify/scripts/wait-ci-run.sh` 存在于本仓库，**When** 完成同步，**Then** `wait-ci-run.sh` 已移至 `.dsh/skills/release/scripts/wait-ci-run.sh`，与模板逐字节一致，且 `.specify/scripts/` 下不再保留该文件。
2. **Given** `.dsh/skills/release/scripts/wait-npm-version.sh` 新增就位，**When** 无参数运行该脚本，**Then** 自动读取仓库根目录 `package.json` 的 `name`（`dsh-plugin-lark-bridge`）与 `version`，启动输出 1 行，版本未变化周期输出 0 行，匹配目标版本输出 `MATCH` 并返回退出码 0，超时或连续查询失败超限返回非零退出码。
3. **Given** 维护者查阅 `.dsh/skills/release/SKILL.md` 与 `docs/development.md`，**When** 核对命令与目录归属，**Then** `release/SKILL.md` 使用 `./scripts/wait-ci-run.sh <run-id>` 与 `./scripts/wait-npm-version.sh` 并记录超时失败处理，`docs/development.md` 的 `## 维护 worktree 与轮询脚本` 不再列出 `wait-ci-run.sh`。

---

### User Story 2 - 收紧 `build` 与 `dev` 脚本打包日志噪音 (Priority: P1)

开发者与 Agent 执行 `pnpm build`、`pnpm run full-check` 或 `pnpm dev` 时，`tsdown` 打包器使用 `--logLevel warn`，正常构建或监听重建不输出例行横幅与体积表，出现警告或错误时仍完整输出并保持非零失败退出码。

**Why this priority**: 降低日常构建与 `full-check` 输出噪音，避免大量 `info` 级别日志干扰错误定位与 Agent 上下文。

**Independent Test**: 修改 `package.json` 后运行 `pnpm format && pnpm run full-check`，确认 `tsdown` 阶段正常构建无例行 `info` 日志、全量产物完整产出且全部 `test:code` 与 `test:dist` 测试通过。 `[Unit: Function I/O]`

**Acceptance Scenarios**:

1. **Given** 仓库根目录 `package.json`，**When** 核对 `scripts.dev` 与 `scripts.build`，**Then** `dev` 为 `tsdown --watch --logLevel warn`，`build` 为 `tsdown --logLevel warn && tsc -p tsconfig.build.json && pnpm run test:dist --reporter=minimal --silent=passed-only`。
2. **Given** 源码有效，**When** 执行 `pnpm format && pnpm run full-check`，**Then** 退出码为 0，`dist/` 多入口产物与类型声明完整生成，打包测试与新鲜度测试全通。

---

### User Story 3 - 明确差异对齐与本插件保留边界 (Priority: P2)

维护者对照模板仓库检查当前仓库的 `speckit-*`、`real-device-test`、`.specify/`、`AGENTS.md`、`docs/`、`src/` 与 `tests/` 时，确认已对齐项保持一致，本插件专有适配与配置完整保留且不引入模板示例残留。

**Why this priority**: 防止在同步模板过程中误覆盖本插件的三行构建配置、实机测试脚本、宪章规则或文档归属。

**Independent Test**: 逐项比对模板仓库与本仓库的 `.dsh/skills/speckit-*`、`.specify/`、`AGENTS.md`、`docs/`、`package.json` 与 `src/`，确认差异均落在预期保留清单内。

**Acceptance Scenarios**:

1. **Given** `.dsh/skills/speckit-*` 11 个 skill 与 `.specify/templates/`、`.specify/scripts/`（除已移出的 `wait-ci-run.sh`），**When** 与模板比对，**Then** 差异为 0。
2. **Given** `.dsh/skills/real-device-test/`、`.specify/constitution.md`、`AGENTS.md`、`docs/`（除 `development.md` 移除 `wait-ci-run.sh`）、`src/` 与 `tests/`，**When** 完成同步，**Then** 保留本插件三行适配、依赖对齐宪章、插件专有文档与业务代码不变，不引入 `docs/template-conversion.md` 与模板 `demo_echo` 示例。

---

### Edge Cases

- 在嵌套 worktree 下运行 `.dsh/skills/release/scripts/wait-npm-version.sh` 时，通过脚本相对路径向上四级定位所在工作区 `package.json`，不依赖固定目录名。
- `wait-npm-version.sh` 在 Windows Git Bash 下运行 `npm view` 时，兼容 CRLF 回车符与连续网络报错重试阈值（`--max-errors`）。
- 模板 `docs/development.md` 中的 `pnpm build:types` 与旧 `release` 描述在本仓库 `package.json` 中并不存在或已过时，同步时不回退本仓库准确的命令描述。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `.specify/scripts/wait-ci-run.sh` MUST 迁移至 `.dsh/skills/release/scripts/wait-ci-run.sh`，内容与模板一致。
- **FR-002**: `.dsh/skills/release/scripts/wait-npm-version.sh` MUST 从模板同步新增，遵守 `.specify/constitution.md` 原则 VII 的单行增量输出契约。
- **FR-003**: `.dsh/skills/release/SKILL.md` MUST 与模板逐字节一致，使用 `./scripts/wait-ci-run.sh <run-id>` 与 `./scripts/wait-npm-version.sh`，并更新超时失败处理说明。
- **FR-004**: `docs/development.md` MUST 从 `## 维护 worktree 与轮询脚本` 移除 `wait-ci-run.sh` 条目，同时保留本插件专有命令说明、发布说明、测试列表与文件地图。
- **FR-005**: `package.json` 的 `scripts.dev` MUST 更新为 `tsdown --watch --logLevel warn`，`scripts.build` MUST 更新为 `tsdown --logLevel warn && tsc -p tsconfig.build.json && pnpm run test:dist --reporter=minimal --silent=passed-only`，其余插件元数据与依赖声明保持不变。
- **FR-006**: `.dsh/skills/real-device-test/`、`.specify/constitution.md`、`AGENTS.md`、`docs/how-it-works.md`、`docs/i18n.md`、`docs/known-risks.md`、`README.md`、`biome.json`、`cordis.patch.yml`、`.github/workflows/ci.yml`、`src/` 与 `tests/` MUST 保持本插件现状不变；不引入 `docs/template-conversion.md` 与模板历史 `specs/`。
- **FR-007**: `CHANGELOG.md` MUST 在 `## Unreleased` 记录本次同步变更。
- **FR-008**: 全部跟踪文件 MUST 遵守 `.specify/constitution.md` 原则 V（公开引用，禁止本机绝对路径），且交付前 MUST 通过 `pnpm format && pnpm run full-check`。

### Key Entities

- **Release Skill Scripts（`.dsh/skills/release/scripts/`）**: 随发版技能维护的 CI 运行等待脚本 `wait-ci-run.sh` 与 npm 版本轮询脚本 `wait-npm-version.sh`。
- **Build/Dev Scripts（`package.json`）**: 抑制 `tsdown` 常规 `info` 日志噪音的 `--logLevel warn` 构建与监听脚本配置。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `.dsh/skills/release/` 目录全部文件（`SKILL.md`、`scripts/wait-ci-run.sh`、`scripts/wait-npm-version.sh`）与模板逐字节一致，且 `.specify/scripts/wait-ci-run.sh` 已删除。
- **SC-002**: `.dsh/skills/speckit-*`、`.specify/templates/` 与 `.specify/scripts/` 与模板差异为 0。
- **SC-003**: `package.json` 的 `dev` 与 `build` 脚本均包含 `--logLevel warn`，且 `pnpm format && pnpm run full-check` 退出码为 0。
- **SC-004**: `git diff origin/main -- src/ tests/` 为空，新增与修改文件不含任何本机盘符路径。

## Assumptions

- 本仓库主分支最新基线已包含模板的 `speckit-clarify` 链接格式调整、`release` 跳过重复 `pnpm format` 以及 `package.json` 的 `release` 脚本更新，本次无需重复改动。
- 模板 `specs/001`–`038` 为模板自身演进历史目录，不作为文件直接复制到本仓库 `specs/`。
