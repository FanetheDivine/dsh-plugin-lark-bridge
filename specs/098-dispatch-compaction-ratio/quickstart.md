# Quickstart: 调度会话压缩比例调整

## Prerequisites

- Node.js >= 24.9.0
- pnpm 11.7.0
- 已安装依赖

## Inspect

```sh
grep -n "thresholdRatio\|retainRatio" cordis.patch.yml docs/how-it-works.md tests/presets-patch.test.ts
```

预期：调度预设显示 `thresholdRatio: 0.2` 与 `retainRatio: 0.05`；标准预设没有新增配置。

## Validate

```sh
pnpm exec vitest run --project code tests/presets-patch.test.ts
pnpm format
pnpm check
pnpm build
```

预期：

- 预设结构测试通过。
- 格式、类型、Lint 与代码测试通过。
- 构建与 dist 测试通过。

## Behavior

调度会话上下文压力达到模型窗口的 20% 时触发压缩，压缩后原样保留最近 5% 的对话预算。