# Quickstart: 升级 DSH 依赖并规范传递 peer 依赖

**Feature**: `specs/100-upgrade-dsh-deps/spec.md` | **Date**: 2026-12-13

## 前置条件

- Node.js ≥ 24.9、pnpm 11.7。
- 在 `worktrees/100-upgrade-dsh-deps` 目录执行依赖升级、检查、构建与提交。

## 本地验证命令

```sh
pnpm install
pnpm format
pnpm check            # typecheck + biome + test:code
pnpm build            # tsdown + tsc build + test:dist
```

## 依赖与传递 peer 核对

1. 核对 `package.json` 中 `@deepseek-ai/dsh-*` 为 `0.3.0-rc.1`，`dsh-plugin-meta-tools` 为 `0.2.1`，`react` / `react-dom` 为 `^19.3.1`。
2. 核对 `pnpm-lock.yaml` 中 `cordis`、`cordis-plugin-loader`、`cordis-plugin-include`、`cordis-plugin-group`、`cosmokit`、`schemastery` 与 `@deepseek-ai/dsh-*` 无多版本分裂。
3. 运行 `pnpm test:code -- tests/dependency-versions.test.ts` 与 `pnpm test:dist -- tests/package-pack.test.ts`。

## 实机测试（0.3.0-rc.1 隔离宿主）

1. 使用 `.dsh/skills/real-device-test/scripts/setup-env.sh` 创建测试 profile，安装隔离宿主 `@deepseek-ai/dsh@0.3.0-rc.1` 到 `~/.dsh-local/dsh-0.3.0-rc.1`（不改全局 `0.2.2-rc.5`）。
2. 后端验证：插件主行、`lark-super-agent` 与 `sa-dispatch` 预设在 `0.3.0-rc.1` 宿主中正常装载，工具表无重复注册，`session_create`、`lark_notify` 与热重载正常。
3. 前端验证：启动 `0.3.0-rc.1` GUI，打开插件列表、插件详情、配置页（主行与调度会话行）、设置弹窗及会话页，确认 React 19 下界面渲染与交互无控制台错误。
4. 实机结论记录到 `specs/100-upgrade-dsh-deps/real-device-report.md`，清理测试 profile。

## 合并与发版

1. 执行 `/speckit-worktree-finish` 推送分支、创建 PR、等待 CI 通过、合并至 `main` 并清理 worktree。
2. 在主工作区同步 `main` 后执行 `pnpm run release` 发布 `0.4.23`。
3. 核对 GitHub Actions `publish` job、`v0.4.23` tag、`changelogs/CHANGE.0.4.23.md` 与 npm registry。
