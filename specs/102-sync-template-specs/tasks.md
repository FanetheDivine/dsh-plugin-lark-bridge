# Tasks: 同步模板 Spec Kit 流程、前端 UI 风格宪章与 `.specify/` 精简布局

**Input**: Design documents from `specs/102-sync-template-specs/`
**Prerequisites**: `plan.md` (Approved), `spec.md` (Approved), `research.md`, `quickstart.md`

## Phase 1: 宪章、前端风格约定与 `.specify/` 精简布局

**Goal**: 打薄 `.specify/` 为 13 个自有文件，新增宪章原则 VI（前端 UI 风格）与原则 III 更新，移除上游外壳并清理 `.gitignore`

- [X] T001 [US1] [US2] 迁移并更新宪章至 `.specify/constitution.md`（保留原则 I、同步原则 III 用户/技术文档区分、新增原则 VI 前端 UI 风格、版本升至 `2.3.0`）
- [X] T002 [P] [US2] [US4] 写入 `.specify/worktree-config.yml` 并同步 6 个脚本到 `.specify/scripts/`（含 `sync-main.sh --prepare`、`finish-worktree.sh --abandon` 与新路径校验）
- [X] T003 [US2] 删除 `.specify/` 上游外壳文件与目录（`.specify/.gitignore`、`extensions.yml`、`extensions/`、`init-options.json`、`integration.json`、`integrations/`、`memory/`、`scripts/bash/`、`workflows/`）
- [X] T004 [P] [US2] 从 `.gitignore` 移除 `.specify/extensions/*/.specify-dev/` 条目

**Checkpoint**: `git ls-files .specify`（含工作区新增）恰好覆盖 13 个目标文件，无上游外壳残留。

---

## Phase 2: `.dsh/skills/` 工作流与 `speckit-intake` 同步

**Goal**: 同步模板 PR #24/#25/#28/#30/#31 的 12 个 Spec Kit skill，移除 hook 机制并启用分支定位与直接模板读取

- [ ] T005 [P] [US3] 新增 `.dsh/skills/speckit-intake/SKILL.md`（英文精简版，使用分支定位、`author: dsh-plugin-lark-bridge`、`source: local`）
- [ ] T006 [P] [US2] [US3] [US4] 更新 `.dsh/skills/speckit-worktree-create/SKILL.md` 与 `.dsh/skills/speckit-worktree-finish/SKILL.md`（移除 hook、新脚本路径、`15s`/`10s`-`30s` 轮询、`sync-main.sh --json --prepare`、deliver 前检查 `issues.md`、`--abandon` 关 PR 删远程分支）
- [ ] T007 [P] [US2] [US3] 更新 `.dsh/skills/speckit-specify/SKILL.md`、`.dsh/skills/speckit-clarify/SKILL.md`、`.dsh/skills/speckit-plan/SKILL.md`、`.dsh/skills/speckit-tasks/SKILL.md` 与 `.dsh/skills/speckit-implement/SKILL.md`（移除 hook、分支定位、直接读模板/宪章、就地增量更新、冻结已提交阶段、阶段 commit 边界、`issues.md` 过滤与 `[P]` 子代理并行）
- [ ] T008 [P] [US2] 更新 `.dsh/skills/speckit-analyze/SKILL.md`、`.dsh/skills/speckit-checklist/SKILL.md`、`.dsh/skills/speckit-constitution/SKILL.md` 与 `.dsh/skills/speckit-converge/SKILL.md`（移除 hook、分支定位、直接读模板与 `.specify/constitution.md`、`author: dsh-plugin-lark-bridge`）

**Checkpoint**: `.dsh/skills/` 中全部 12 个 `speckit-*` skill 无 `extensions.yml` 或 `hooks.` 引用，统一使用 `.specify/` 新路径。

---

## Phase 3: 文档、测试与变更记录同步

**Goal**: 同步 `AGENTS.md`、`docs/`、`tests/` 与 `CHANGELOG.md`，确保文档链接、测试覆盖与本插件专有内容一致

- [ ] T009 [P] [US3] 更新 `AGENTS.md`（保留插件说明与索引，同步 `# 主工作区` 可恢复操作与 `# 开发流程` 8 步主流程、`speckit-intake` 说明及 `## 提交规则`）
- [ ] T010 [P] [US1] [US2] [US3] 更新 `docs/development.md`（`## 前端构建` 增加宪章原则 VI 链接，更新全部宪章链接、测试描述、Spec Kit 流程表、维护说明与 `.specify/` 文件地图，保留 `## 发布` 与本插件专有内容）与 `docs/known-risks.md`（宪章链接改为 `../.specify/constitution.md`）
- [ ] T011 [P] [US4] 同步 `tests/sync-main.test.ts` 与 `tests/worktree-extension.test.ts`（改为 `.specify/scripts/` 新路径并同步 `--prepare` 与 `--abandon` 用例）
- [ ] T012 [P] [US2] 在 `CHANGELOG.md` 的 `## Unreleased` 记录本次模板规范与 `.specify/` 布局同步

**Checkpoint**: 全部文档与测试路径指向 `.specify/` 新布局。

---

## Phase 4: 质量门禁与核验

**Goal**: 验证全部静态检查、单元测试、产物打包测试与静态引用规范

- [ ] T013 在 worktree 执行 `pnpm install` 并运行 `pnpm format && pnpm full-check`
- [ ] T014 运行 `quickstart.md` 全部校验命令（`git ls-files .specify` 恰好 13 个文件、无旧 `.specify/` 残留、`src/` 无改动），勾选本阶段任务并完成交付收尾

**Checkpoint**: 全部测试与构建门禁通过，满足 PR 合并与收尾条件。
