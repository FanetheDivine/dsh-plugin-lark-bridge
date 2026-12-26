# Quickstart: 验证 dsh-plugin-meta-tools 0.2.3 升级

## 1. 依赖与构建校验

```sh
pnpm install
node -p "require('./node_modules/dsh-plugin-meta-tools/package.json').version"
pnpm peers check
pnpm format && pnpm run full-check
```

## 2. 隔离实机校验（`@deepseek-ai/dsh@0.4.0-rc.1`）

```sh
eval "$(.dsh/skills/real-device-test/scripts/setup-env.sh --export)"
(cd "$RDT_PROFILE_DIR" && node run-test.mjs)
eval "$(.dsh/skills/real-device-test/scripts/gui-up.sh)"
node .dsh/skills/real-device-test/scripts/browser-test.mjs
.dsh/skills/real-device-test/scripts/gui-down.sh --clean
```
