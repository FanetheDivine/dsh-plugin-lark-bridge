# Quickstart: StatusController 快照浅比较

**Feature**: [spec.md](./spec.md) | **Date**: 2026-12-18

## Prerequisites

- Node.js >= 24.9
- pnpm 11

## Verification Commands

1. 局部运行客户端单元测试：

   ```sh
   pnpm exec vitest run --project code tests/client.test.ts
   ```

   预期：`StatusController` 用例全部通过，包含连续一致轮询零通知与快照引用不变断言、单字段变化通知断言、`useStatusSnapshot` 渲染次数断言。

2. 格式化与全量质量门禁（含打包产物测试）：

   ```sh
   pnpm format && pnpm full-check
   ```

   预期：`typecheck`、`lint`、`test:code`、`build` 与 `test:dist` 均以退出码 0 通过。
