# Quickstart & Verification

## 前置条件

- 位于 `worktrees/102-sync-template-specs`
- 已执行 `pnpm install`

## 验收命令

1. 核对 `.specify/` 跟踪文件恰好为 13 个：

   ```sh
   git ls-files .specify
   ```

2. 检查残留旧路径引用（`specs/` 与 `changelogs/` 除外）：

   ```sh
   grep -rnE "\.specify/(memory|extensions|integrations|workflows|scripts/bash)|extensions\.yml|hooks\." \
     --exclude-dir=specs --exclude-dir=changelogs --exclude-dir=node_modules --exclude-dir=.git .
   ```

   预期无输出。

3. 确认 `src/` 未改动：

   ```sh
   git diff origin/main -- src/
   ```

   预期输出为空。

4. 运行格式化与全量质量门禁：

   ```sh
   pnpm format && pnpm full-check
   ```

   预期全部通过，退出码为 0。
