# Quickstart: 迁移模板 Spec 流程与 Skills

## Prerequisites

- 位于 `chore/108-migrate-template-spec` worktree，Node >= 24.9.0 与 pnpm 11 可用。

## Validation Steps

1. 核查 11 个 `speckit-*` skill 与模板完全一致，且 `.dsh/skills/speckit-checklist` 已删除。
2. 核查 `.specify/templates/` 与模板完全一致（含 `research-template.md`），且 `checklist-template.md` 已删除。
3. 核查 `.dsh/skills/real-device-test/` 与 `.dsh/skills/release/` 保留 `dsh-plugin-lark-bridge` 适配逻辑。
4. 核查 `AGENTS.md`、`docs/development.md` 与 `docs/change-categories.md` 符合新 7 步流程、单一归属与公开引用原则（无盘符路径）。
5. 核查 `git diff origin/main -- src/` 输出为空。
6. 运行完整质量门禁：

   ```sh
   pnpm format && pnpm run full-check
   ```

   预期：退出码为 0，typecheck、lint、`test:code`、build 与 `test:dist` 全部通过。
