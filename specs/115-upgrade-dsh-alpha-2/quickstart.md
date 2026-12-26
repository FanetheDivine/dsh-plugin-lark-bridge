# Quickstart: 验证 DSH 0.4.0-alpha.2 升级

## 1. 静态与单测全量门禁

```sh
pnpm install
pnpm peers check
pnpm format
pnpm run full-check
```

预期：依赖解析单一对齐，类型检查、Biome lint、纯 Node 单元测试、构建与 `test:dist` 产物校验全部通过，退出码为 0。

## 2. 隔离实机测试（`@deepseek-ai/dsh@0.4.0-alpha.2`）

```sh
eval "$(.dsh/skills/real-device-test/scripts/setup-env.sh --export)"
(cd "$RDT_PROFILE_DIR" && node run-test.mjs)
eval "$(.dsh/skills/real-device-test/scripts/gui-up.sh)"
node .dsh/skills/real-device-test/scripts/browser-test.mjs
.dsh/skills/real-device-test/scripts/gui-down.sh --clean
```

预期：
- 隔离宿主自动解析为 `@deepseek-ai/dsh@0.4.0-alpha.2`，四重隔离校验通过。
- `run-test.mjs` 的 A1 与 B1–B4 用例全部通过。
- `browser-test.mjs` 的 C1–C5 用例全部通过，控制台报错数为 0。
