# Feature Specification: 同步模板 Spec Kit 流程、前端 UI 风格宪章与 `.specify/` 精简布局

**Feature Branch**: `refactor/102-sync-template-specs`

**Created**: 2026-12-17

**Status**: Approved

**变更类别**: 插件变更

**Input**: User description: "要求完全同步模板的 spec 变更，包括前端和移除 `.specify` 上游外壳两个主要部分。完全自行推进，包括合并 PR 和收尾。参考模板仓库：`D:\Git\self\dsh-plugin-template`（最新变更见 PR #31 等）。"

## Open Decisions

无待确认决策。

## Clarifications

### Session 2026-12-17

- [D-001] Q: 模板自 `027-template-sync` 之后有哪些需要同步的变更？ -> A: 合并同步模板 `022-merge-poll-sync`（`sync-main.sh --prepare`、合并轮询与主工作区可恢复操作）、`023-abandon-remote-cleanup`（`finish-worktree.sh --abandon` 关闭 PR 并删除远程分支）、`024-readme-user-facing`（宪章原则 III 区分用户文档与技术文档）、`028-midflow-intake` 与 `031-phase-commit-rules`（`speckit-intake`、增量计划/任务、阶段提交与 `AGENTS.md` 精简）、`030-frontend-dsh-style`（宪章新增原则 VI 前端 UI 风格与 `docs/development.md` 链接）以及 `032-drop-specify-shell`（移除 `.specify/` 上游外壳并打薄为 13 个文件、更新 12 个 skill 与测试/文档）。`018-npm12-pack-json` 与 `025-tool-params-lossless-json` 已在 `dsh-plugin-lark-bridge` 各自既有变更中落地，保持现状。
- [D-002] Q: 宪章原则 I、III 与 VI 如何与本插件现状融合？ -> A: 保留本插件原则 I 已有的传递依赖与 `pnpm peers check` 规则；原则 III 同步「用户文档 vs 技术文档」与 README 不计入单一归属的规则，同时允许 `README.md` 保留 `lark-cli` 用户使用步骤并继续省略 `dsh plugin add`、配置表、工具表与开发者内容；新增原则 VI（前端 UI 风格）。本插件宪章当前版本为 `2.2.0`，因此本次递增为 `2.3.0`。
- [D-003] Q: 是否修改 `src/client/` 现有前端代码？ -> A: 不修改 `src/`。模板 `030-frontend-dsh-style` 仅确立宪章原则 VI 与 `docs/development.md` 引用，保持现有前端实现与测试不变；本插件已有前端组件均已复用宿主组件与 `--dsw-*` 令牌。
- [D-004] Q: `.dsh/skills/speckit-*/SKILL.md` 的 `metadata.author` 取什么值？ -> A: 使用 `dsh-plugin-lark-bridge`，`source` 为 `local`。
- [D-005] Q: `docs/` 与 `AGENTS.md` 中本插件专有内容如何处理？ -> A: 保留 `AGENTS.md` 的插件说明与文档索引（含 `dispatch-signals.md`、`change-categories.md`），保留 `docs/development.md` 的 `## 发布`、测试列表与本插件文件地图条目，仅同步主工作区规则、开发流程、`## 前端构建` 宪章链接、Spec Kit 流程与维护章节、测试描述与 `.specify/` 文件地图。

## Review Record

- 2026-12-17 | Decision: Approved | Scope: current full document | Open items: none | Risks: 用户授权完全自行推进（含合并 PR 与收尾）；本插件宪章版本号与模板错位一版（`2.3.0` 对应模板 `2.2.0` 的原则 VI + 本插件既有原则 I 修订）；`src/` 运行时源码保持不变

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 前端 UI 风格与文档结构写入宪章 (Priority: P1)

开发者与 Agent 在规划或实现本插件前端界面时，在 `.specify/constitution.md` 原则 VI 读到 DSH 原生风格要求、组件微调与 DSH 组件/CSS 复用指导及 Complexity Tracking 例外机制，并在 `docs/development.md` 前端构建章节通过链接跳转查阅。

**Why this priority**: 宪章原则 VI 是后续所有前端变更在 `speckit-plan` 与 `speckit-analyze` 的硬性核对依据。

**Independent Test**: 阅读 `.specify/constitution.md` 原则 I、III、VI 及版本号 `2.3.0`，核对 `docs/development.md` 的前端构建链接，确认无原则复述且 `src/` 无改动。

**Acceptance Scenarios**:

1. **Given** 开发者准备变更本插件前端 UI，**When** 查阅 `.specify/constitution.md`，**Then** 明确前端 UI MUST 符合 DSH 原生视觉与交互风格，SHOULD 优先在原有组件上微调并引用 DSH 自带组件与 `--dsw-*` 令牌，偏离时在 `plan.md` 的 Complexity Tracking 记录。
2. **Given** 维护者查阅 `docs/development.md` 的「前端构建」，**When** 点击风格约束链接，**Then** 跳转到 `.specify/constitution.md` 原则 VI。
3. **Given** 本插件已有原则 I 的传递依赖规则，**When** 合并同步模板宪章，**Then** 原则 I 完整保留，原则 III 区分用户文档与技术文档，版本号为 `2.3.0`。

---

### User Story 2 - 移除 `.specify/` 上游外壳并打薄目录布局 (Priority: P1)

Agent 与维护者在任意平台（含 Windows）执行 Spec Kit 流程时，直接使用 `.specify/` 下的 13 个自有文件，按当前 git 分支定位 `specs/<NNN>-<name>/` 并直接读取模板与宪章，不依赖上游 bash 脚本、hook、manifest 或双份渲染源。

**Why this priority**: 上游脚本在 Windows 上受 `python3` stub 等外壳机制阻塞，双份源与 SHA-256 账本增加维护成本。

**Independent Test**: 运行 `git ls-files .specify` 确认恰好 13 个文件；检查全部 `.dsh/skills/speckit-*/SKILL.md` 无 `extensions.yml` 与 `hooks.` 引用，且均从 git 分支推出 `FEATURE_DIR`。

**Acceptance Scenarios**:

1. **Given** 本变更完成，**When** 列出 `.specify/` 跟踪文件，**Then** 恰好包含 `.specify/constitution.md`、`.specify/worktree-config.yml`、5 个 `.specify/templates/*.md` 与 6 个 `.specify/scripts/*.sh`。
2. **Given** Agent 位于特性分支 `refactor/102-sync-template-specs`，**When** 执行 `speckit-specify`、`speckit-clarify`、`speckit-plan`、`speckit-tasks`、`speckit-analyze`、`speckit-checklist`、`speckit-converge`、`speckit-implement`、`speckit-intake` 或 `speckit-worktree-finish`，**Then** 均从当前分支推出 `specs/102-sync-template-specs/`。
3. **Given** Agent 不在特性 worktree（如处于 `main`），**When** 执行 `speckit-specify`，**Then** 停止并指引先执行 `speckit-worktree-create`。

---

### User Story 3 - 同步完整 Spec Kit 工作流与 `speckit-intake` (Priority: P1)

Agent 收到需求、缺陷或途中报告时，按 `AGENTS.md` 显式 8 步主流程（以 `speckit-worktree-create` 为第 1 步）推进，途中任意来源的缺陷、新需求或需求更正均通过 `speckit-intake` 记入 `issues.md` 并分流，规划门禁与实施阶段按提交规则分离 commit，已提交阶段在 `tasks.md` 中冻结。

**Why this priority**: 防止流程入口遗漏 worktree 创建、途中反馈绕过门禁或已提交阶段历史被改写。

**Independent Test**: 核对 `AGENTS.md`、`docs/development.md` 与 12 个 `speckit-*` skill，确认主流程步骤、`speckit-intake` 规则、阶段提交规则与增量更新门禁一致。

**Acceptance Scenarios**:

1. **Given** 开发者查阅 `AGENTS.md`，**When** 查看 `# 主工作区` 与 `# 开发流程`，**Then** 明确 `speckit-worktree-create` 为第 1 步、可恢复操作清单、8 步主流程、`## 关于 issue 的说明` 与 `## 提交规则`。
2. **Given** 流程途中出现用户反馈、子代理汇报或 Agent 自检缺陷，**When** 触发 `speckit-intake`，**Then** 在 `FEATURE_DIR/issues.md` 记录、判定并路由到 `speckit-converge` 或 `speckit-specify`。
3. **Given** `tasks.md` 中部分阶段已提交，**When** 再次运行 `speckit-tasks` 或 `speckit-implement`，**Then** 已提交阶段冻结不变，失效任务按 `issues.md` 过滤，每阶段产出一个包含 `[X]` 更新的 commit。

---

### User Story 4 - 同步 worktree 脚本能力与测试覆盖 (Priority: P2)

`sync-main.sh --prepare` 在主工作区有未提交改动、非 `main` 分支、领先提交或 detached HEAD 时先可恢复整理再快进 `main`；`finish-worktree.sh --abandon` 关闭关联 PR 并删除远程分支；`speckit-worktree-finish` 按新轮询节奏等待合并并在清理前调用 `sync-main.sh --json --prepare`；对应测试在新路径下全部通过。

**Why this priority**: 防止主工作区脏状态阻塞自动收尾或放弃分支后遗留开放 PR 与远程分支。

**Independent Test**: 运行 `pnpm full-check`，确认 `tests/sync-main.test.ts` 与 `tests/worktree-extension.test.ts` 在 `.specify/scripts/` 新路径下全部通过。

**Acceptance Scenarios**:

1. **Given** 主工作区处于非 `main` 分支或有未提交改动，**When** 执行 `.specify/scripts/sync-main.sh --json --prepare`，**Then** 改动存入 stash、领先提交保存到 `wip/*` 分支并切回 `main` 快进。
2. **Given** 特性分支存在 open PR 与远程分支，**When** 执行 `.specify/scripts/finish-worktree.sh --json --abandon`，**Then** 关闭 PR、删除远程分支并清理本地 worktree 与分支。

### Edge Cases

- 历史记录豁免：`specs/` 与 `changelogs/` 中已有目录的历史记录保持原样，不修改其中的旧 `.specify/` 路径。
- 本插件既有 `README.md`：保留面向用户的 `lark-cli` 使用步骤与 `SA-调度会话` 说明，不强行删改 `## 使用`。
- 本插件专有文档：`docs/dispatch-signals.md`、`docs/change-categories.md`、`docs/development.md` 的 `## 发布` 与现有测试清单完整保留。
- 遗留旧路径清理：`docs/known-risks.md` 与 `.gitignore` 中的旧 `.specify/memory/` 与 `.specify/extensions/` 路径同步更新或移除。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `.specify/` MUST 打薄为 13 个跟踪文件：`.specify/constitution.md`、`.specify/worktree-config.yml`、`.specify/templates/` 下 5 个模板文件、`.specify/scripts/` 下 6 个脚本文件。
- **FR-002**: `.specify/.gitignore`、`extensions.yml`、`extensions/`、`init-options.json`、`integration.json`、`integrations/`、`memory/`、`scripts/bash/` 与 `workflows/` MUST 删除。
- **FR-003**: `.specify/constitution.md` MUST 保留原则 I 的传递依赖与 `pnpm peers check` 约束，按模板 `024` 修订原则 III（保留本插件 `README.md` 的用户向 `## 使用` 范围），按模板 `030` 新增原则 VI（前端 UI 风格），并将版本递增为 `2.3.0`。
- **FR-004**: `.specify/scripts/` MUST 同步模板 `sync-main.sh --prepare`、`finish-worktree.sh --abandon` 关闭 PR 与删远程分支、`create-worktree.sh` 校验 `.specify/scripts/create-worktree.sh` 及 `worktree-config.yml` 新路径。
- **FR-005**: `.dsh/skills/` MUST 新增 `speckit-intake/SKILL.md`，并将全部 12 个 `speckit-*` skill 同步为模板 PR #31 的分支定位、直接模板读取、无 hook、增量更新、阶段提交与轮询逻辑；front matter `metadata.author` 设为 `dsh-plugin-lark-bridge`，`source` 设为 `local`。
- **FR-006**: `AGENTS.md` MUST 保留本插件说明与文档索引，同步 `# 主工作区` 可恢复操作清单与 `# 开发流程`（8 步主流程、`speckit-worktree-create` 入口、`## 关于 issue 的说明`、`## 提交规则`）。
- **FR-007**: `docs/development.md` MUST 在 `## 前端构建` 增加宪章原则 VI 链接，更新全部宪章链接到 `../.specify/constitution.md`，同步测试描述、Spec Kit 流程表、维护说明与 `.specify/` 文件地图，保留 `## 发布` 与本插件专有内容。
- **FR-008**: `docs/known-risks.md` MUST 将宪章链接更新为 `../.specify/constitution.md`。
- **FR-009**: `.gitignore` MUST 删除 `.specify/extensions/*/.specify-dev/` 条目。
- **FR-010**: `tests/sync-main.test.ts` 与 `tests/worktree-extension.test.ts` MUST 改为从 `.specify/scripts/` 运行并同步 `--prepare` 与 `--abandon` 测试用例。
- **FR-011**: `CHANGELOG.md` MUST 在 `## Unreleased` 记录本次同步变更。
- **FR-012**: `src/` 运行时代码 MUST 保持不变。
- **FR-013**: 全部变更完成后 MUST 通过 `pnpm format && pnpm full-check`。

### Key Entities

- **`.specify/` 自有布局**：宪章、worktree 配置、5 个产物模板与 6 个 worktree 脚本共 13 个文件。
- **宪章原则 VI**：前端 UI 符合 DSH 原生风格、优先微调与复用 DSH 组件/CSS 令牌及 Complexity Tracking 例外机制。
- **`speckit-intake` 与 `issues.md`**：流程途中所有来源问题的单一写入记录与分流机制。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `git ls-files .specify` 恰好列出 13 个文件。
- **SC-002**: 在 `specs/` 与 `changelogs/` 之外搜索 `.specify/memory/`、`.specify/extensions/`、`.specify/scripts/bash/`、`extensions.yml` 与 `hooks.`，结果为 0 处。
- **SC-003**: `.specify/constitution.md` 包含原则 VI 与版本 `2.3.0`，`docs/development.md` 前端构建章节包含指向原则 VI 的链接。
- **SC-004**: `git diff origin/main -- src/` 输出为空。
- **SC-005**: `pnpm format && pnpm full-check` 退出码为 0，`tests/sync-main.test.ts` 与 `tests/worktree-extension.test.ts` 全部通过。

## Assumptions

- 模板 `018-npm12-pack-json` 与 `025-tool-params-lossless-json` 的能力已由本插件 `scripts/pack-report.mjs`、`tests/support/lossless-json.ts` 与 `tests/tool-schema.test.ts` 覆盖，本次不重复改动。
- 实机测试 skill（`.dsh/skills/real-device-test/`）已按本插件定制（`lark_notify`），保持不变。
