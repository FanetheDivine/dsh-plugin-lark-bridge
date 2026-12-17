# Research: 同步模板 Spec Kit 流程与 `.specify/` 精简布局

## Decision 1: 模板覆盖范围界定

- **Decision**: 同步模板 PR #24 (`022-merge-poll-sync`)、PR #25 (`023-abandon-remote-cleanup`)、PR #26 (`024-readme-user-facing`)、PR #28 (`028-midflow-intake`)、PR #29 (`030-frontend-dsh-style`)、PR #30 (`031-phase-commit-rules`) 与 PR #31 (`032-drop-specify-shell`)。
- **Rationale**: `018-npm12-pack-json` 已由 `scripts/pack-report.mjs` 落地，`020`/`021` 已由 `027-template-sync` 同步，`025-tool-params-lossless-json` 源自本插件 `064-tool-params-lossless-json` 且已有 `tests/support/lossless-json.ts` 与 `tests/tool-schema.test.ts`。
- **Alternatives considered**: 全盘覆盖模板文件；被拒绝，因为本插件有独立的原则 I 修订、`## 发布` 说明、`dispatch-signals.md`、`change-categories.md` 与 `real-device-test` 定制。

## Decision 2: 宪章合并策略

- **Decision**: 以本插件 `.specify/memory/constitution.md` (`2.2.0`) 为基底迁移至 `.specify/constitution.md`，保留原则 I 传递依赖条款，按模板 `024` 调整原则 III 分类，按模板 `030` 新增原则 VI，版本号递增为 `2.3.0`。
- **Rationale**: 本插件在 `100-upgrade-dsh-deps` 已将宪章升至 `2.2.0`，保留两条演进链路可避免丢失传递 peer 依赖约束，且符合语义化版本 MINOR 递增规则。
- **Alternatives considered**: 直接复制模板 `constitution.md`；被拒绝，因为会覆盖本插件原则 I 的传递依赖条款与项目名称。

## Decision 3: `speckit-*` skill 元数据归属

- **Decision**: 全部 12 个 `.dsh/skills/speckit-*/SKILL.md` 的 `metadata.author` 设为 `dsh-plugin-lark-bridge`，`source` 设为 `local`。
- **Rationale**: 移除上游外壳与 `integrations/` 后，工作流 skill 归本仓库自有维护。
- **Alternatives considered**: 保留 `dsh-plugin-template`；被拒绝，因为本仓库为具体插件仓库。
