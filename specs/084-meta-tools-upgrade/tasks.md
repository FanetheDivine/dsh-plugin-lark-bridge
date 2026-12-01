---
description: "Task list for 084-meta-tools-upgrade"
---

# Tasks: 采用 meta-tools 0.1.8 的模型与预设工具

**Input**: Design documents from `specs/084-meta-tools-upgrade/`

**Prerequisites**: `plan.md` (Waived), `spec.md` (Approved), `research.md`, `data-model.md`, `contracts/preset-patch.md`, `quickstart.md`

**Tests**: 按项目宪章原则 II，所有代码变更同步更新对应单元测试，并在最终阶段运行 `pnpm format && pnpm check && pnpm build`。

## Format: `[ID] [P?] [Story] Description`

- **[P]**: 可并行执行（不同文件，无未完成依赖）
- **[Story]**: 对应用户故事（`US1`、`US2`）
- 实施规则：`tasks.md` 的每个阶段对应一个 git commit。

---

## Phase 1: Foundational (依赖升级与预设补丁)

**Purpose**: 把 `dsh-plugin-meta-tools` 升到 0.1.8，并在 `SA-调度会话` 的 `meta-tools` 子行写出十四个开关。升级后同名工具尚未收敛，此阶段结束时工具仍会重复注册，因此不单独运行整体测试。

- [X] T001 更新 `package.json`：`dependencies["dsh-plugin-meta-tools"]` 改为 `0.1.8`
- [X] T002 [P] 更新 `pnpm-workspace.yaml`：`minimumReleaseAgeExclude` 中的 `dsh-plugin-meta-tools@0.1.7` 改为 `dsh-plugin-meta-tools@0.1.8`
- [X] T003 更新 `cordis.patch.yml`：`meta-tools` 行按 `contracts/preset-patch.md` 写出十四个开关，`session_create: false` 保留并更新注释说明；新增 `list_models: true`、`session_switch_model: true`、`list_presets: true`
- [X] T004 运行 `pnpm install` 更新 `pnpm-lock.yaml`，确认 `node_modules/dsh-plugin-meta-tools/package.json` 的 version 为 `0.1.8`

**Checkpoint**: 依赖与补丁就位，提交 Phase 1 commit。

---

## Phase 2: User Story 1 - 升级后调度预设照常加载 (Priority: P1) 🎯 MVP

**Goal**: `SA-调度会话` 在 meta-tools 0.1.8 下正常装载，工具表中的模型与预设能力由 meta-tools 提供，`session_create` 仍由本插件覆写。

**Independent Test**: `pnpm test:code -- tests/sa-dispatch.test.ts tests/presets-patch.test.ts` 通过；`session_create` 注册成功且工具名无重复。

- [X] T005 [US1] 更新 `src/sa-dispatch/index.ts`：移除 `list-models.ts` 与 `session-model.ts` 的导入，`scoped` 注入块只注册 `buildSessionCreateTool`，更新注释说明其余能力由 `meta-tools` 子行提供
- [X] T006 [P] [US1] 删除 `src/sa-dispatch/list-models.ts` 与 `src/sa-dispatch/session-model.ts`
- [X] T007 [P] [US1] 删除 `tests/list-models.test.ts` 与 `tests/session-model.test.ts`
- [X] T008 [US1] 更新 `tests/sa-dispatch.test.ts`：注册断言改为八个工具（七个调度专属工具加 `session_create`），并断言不注册 `list_models`、`session_model`、`list_presets`
- [X] T009 [P] [US1] 更新 `tests/presets-patch.test.ts`：`meta-tools` 行配置断言为十四个键，标题与用例名改为「十三项全开，`session_create` 关闭」
- [X] T010 [P] [US1] 更新 `tests/package-pack.test.ts`：`dsh-plugin-meta-tools` 依赖版本断言改为 `0.1.8`

**Checkpoint**: User Story 1 独立完成并通过工具与补丁测试，提交 Phase 2 commit。

---

## Phase 3: User Story 2 - 本插件只保留调度专属能力 (Priority: P2)

**Goal**: 本仓库不再存在模型目录与模型切换实现，提示词指引用户按名称指定预设时先读 `list_presets`，文档收敛到工具名与调度侧约束。

**Independent Test**: 仓库中检索不到 `list_models`、`session_model` 的工具定义与测试；`pnpm test:code -- tests/sa-dispatch.test.ts` 断言提示词含预设指引；文档无重复行为描述。

- [X] T011 [US2] 更新 `src/sa-dispatch/prompt.ts`：在「Start a task」段增加一句，用户按名称指定预设时先读 `list_presets` 取 id，再传给 `session_create` 的 `agent_preset`
- [X] T012 [US2] 更新 `tests/sa-dispatch.test.ts`：断言「Start a task」段含 `list_presets` 与 `agent_preset` 指引
- [X] T013 [P] [US2] 更新 `docs/how-it-works.md`：预设组成表改为「meta-tools 十三项能力与本插件覆写的 `session_create` 与调度专属工具」，子行说明同步；`session_model` 条目只留调度侧约束，行为细节交给 meta-tools
- [X] T014 [P] [US2] 更新 `docs/known-risks.md`：「任务会话模型与预设」段的覆写对照版本改为 0.1.8，删除「调度会话不提供列举预设工具」的限制；「会话模型切换与恢复」段只留调度侧约束
- [X] T015 [P] [US2] 更新 `CHANGELOG.md` 的 `Unreleased`：记录 meta-tools 升级到 0.1.8、本插件移除自带 `list_models` 与 `session_model`、预设行开启三个新能力、提示词增加预设取值指引

**Checkpoint**: User Story 2 独立完成并通过提示词与文档检查，提交 Phase 3 commit。

---

## Phase 4: Polish & 验证

**Purpose**: 质量门禁、打包回归与实机验证。

- [X] T016 运行 `pnpm format && pnpm check`，修复 typecheck、biome 与 `test:code` 的全部问题
- [X] T017 运行 `pnpm build`，确认 `test:dist`（含 `tests/package-pack.test.ts`）通过
- [X] T018 在真实 DSH 宿主按 `quickstart.md` 做端到端验证：调度会话工具表含 `list_models`、`session_model`、`list_presets`、`session_create` 各一次，`session_create` 仍套用任务模型与预设，按名称请求预设时先调用 `list_presets`
- [X] T019 复核 `research.md`、`plan.md`、`data-model.md`、`contracts/preset-patch.md` 与实现一致，提交 Phase 4 commit

**Checkpoint**: 全部质量门禁与实机验证通过。

---

## Dependencies

- Phase 1 完成依赖与补丁，是 Phase 2 的前提（0.1.8 已注册同名工具，删除本插件实现前无法避免重复）。
- Phase 2 完成注册收敛，是 Phase 3 的前提（提示词与文档按最终工具集编写）。
- Phase 4 依赖前三阶段全部完成。

## Parallel Execution

- Phase 2：T006、T007 与 T009、T010 互不冲突，可与 T005 同时进行。
- Phase 3：T013、T014、T015 分属不同文件，可并行。

## Implementation Strategy

- MVP 为 User Story 1：升级依赖、收敛注册、补丁与测试同步后，调度预设即可在 0.1.8 下正常装载。
- User Story 2 在同一分支紧随其后，补齐提示词、文档与变更记录。