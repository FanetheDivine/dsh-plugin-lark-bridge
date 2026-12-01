# Quickstart: 验证 GUI 卡片 header hover 与收起热区

**Feature**: [spec.md](./spec.md)

## 1. 自动化验证

在 worktree 根目录运行：

```sh
pnpm format
pnpm check
pnpm build
```

重点覆盖测试：

- `tests/card-styles.test.ts`：校验两类卡片容器无 `:hover` 变色且带 `overflow: hidden`，header 按钮拥有 `transition: background-color 0.1s`、`@media (hover: hover)` 下的 `:hover` 背景令牌与 `prefers-reduced-motion: reduce` 禁用过渡。
- `tests/report-card.test.ts`：校验点击 header 及子元素切换折叠，点击正文与附件不切换折叠。
- `tests/notify-card.test.ts`：校验点击 header 切换折叠，点击正文与底部会话链接不切换折叠。
- `tests/dist-freshness.test.ts` & `tests/client-bundle.test.ts`（`pnpm build` 内运行）：校验客户端打包产物与样式同步更新。

## 2. 预期结果

- `pnpm format` 完成后代码格式与 biome 规范一致。
- `pnpm check`（typecheck + biome lint + `test:code`）全部通过。
- `pnpm build`（tsdown + `tsc -p tsconfig.build.json` + `test:dist`）全部通过。
