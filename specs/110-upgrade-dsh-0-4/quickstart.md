# Quickstart: 验证 DSH 0.4.0-alpha.1 升级

## 1. 静态与单测全量门禁

```sh
pnpm install
pnpm format
pnpm run full-check
```

预期：类型检查、Biome lint、纯 Node 单元测试（含 `dependency-versions` 与 `presets-patch`）、构建与 `test:dist` 产物校验全部通过且退出码为 0。

## 2. 隔离实机测试（`@deepseek-ai/dsh@0.4.0-alpha.1`）

```sh
eval "$(bash .dsh/skills/real-device-test/scripts/setup-env.sh --export "$(pwd)" "rdt-$(date +%Y%m%d-%H%M%S)")"
(cd "$RDT_PROFILE_DIR" && node run-test.mjs)
eval "$(bash .dsh/skills/real-device-test/scripts/gui-up.sh "$RDT_PROFILE")"
node .dsh/skills/real-device-test/scripts/browser-test.mjs
bash .dsh/skills/real-device-test/scripts/gui-down.sh "$RDT_PROFILE"
rm -rf "$RDT_RUN_ROOT"
```

预期：
- 隔离宿主版本自动解析为 `0.4.0-alpha.1`，四重隔离校验通过。
- `run-test.mjs` 的 A1 与 B1-B4 用例全部通过。
- `browser-test.mjs` 的 C1-C5 用例全部通过，主行与调度行配置页均可正常打开、展开模型/预设选择器并保存，控制台报错数为 0。
