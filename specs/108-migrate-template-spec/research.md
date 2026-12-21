# Research: 迁移模板 Spec 流程与 Skills

## Repository Findings

- `.dsh/skills/`：当前包含 `real-device-test/`、`release/`、`speckit-checklist/` 及 11 个旧版 `speckit-*` skill；模板仓库包含 `real-device-test/`、`release/` 与 11 个新版 `speckit-*` skill（含 `034-align-official-speckit`、`036-adjust-spec-workflow`、`037-skill-guardrails`），不含 `speckit-checklist/`。
- `.dsh/skills/real-device-test/` 与 `.dsh/skills/release/`：已在 `specs/107-template-test-constitution/` 同步自模板 commit `3658e9f` 并适配 `dsh-plugin-lark-bridge`（`lark_notify`、三行装载、调度预设、同源路由及 `npm view dsh-plugin-lark-bridge version`）；模板在 `3658e9f` 之后未再修改这两个目录。
- `.specify/scripts/`：9 个脚本与模板逐字节一致，无需修改。
- `.specify/templates/`：模板包含 `constitution-template.md`、`plan-template.md`、`research-template.md`、`spec-template.md`、`tasks-template.md`；当前仓库缺失 `research-template.md`，保留了旧的 `checklist-template.md`，且 `spec-template.md`、`plan-template.md` 仍含已移除的 `Open Decisions`、`Review Record`、`Status: Draft` 区块。
- `.specify/constitution.md`：已在 `107-template-test-constitution` 升级到 v3.0.0，包含本插件专有的原则 I 传递依赖、原则 II `rows` 进包及原则 III README 规则；Governance 阶段门禁表与模板一致。
- `AGENTS.md`、`docs/development.md` 与 `docs/change-categories.md`：仍记录旧 8 步流程、`speckit-clarify` 独立步骤、三节点规划门禁 commit 与 `checklist-template.md`。

## Technical Decisions

### Decision 1: Skill 对齐范围

- **Decision**: 完整复制模板 11 个 `speckit-*` `SKILL.md` 并删除 `.dsh/skills/speckit-checklist/`；保留 `.dsh/skills/real-device-test/` 与 `.dsh/skills/release/` 中已针对 `dsh-plugin-lark-bridge` 适配的内容。
- **Rationale**: 模板在 `3658e9f` 之后仅迭代了 `speckit-*`；若把 `real-device-test` 与 `release` 回退到模板占位版本，会破坏本插件的实机验证与发版检查。
- **Alternatives considered**: 无条件覆盖 `.dsh/skills/` 下全部 13 个目录，会导致 `real-device-test` 查找不存在的 `demo_echo` 工具、`release` 查询 `dsh-plugin-template` 包名。

### Decision 2: 模板与文档同步边界

- **Decision**: 对齐 `.specify/templates/` 为模板的 5 个文件（含新增 `research-template.md` 与删除 `checklist-template.md`）；更新 `AGENTS.md` `# 开发流程`、`docs/development.md` 的 Spec Kit 流程/维护/脚本/文件地图以及 `docs/change-categories.md` 确认阶段，同时保留 `dsh-plugin-lark-bridge` 专有项目说明、文档索引、发布节与测试/源码清单。
- **Rationale**: 遵守宪章原则 III 单一归属与原则 V 公开引用约束，同时维持本插件既有文档完整性。
- **Alternatives considered**: 直接覆盖 `AGENTS.md` 与 `docs/development.md` 整文件，会丢失 `dispatch-signals.md`、`## 发布`、`rows/` 与插件源码地图。
