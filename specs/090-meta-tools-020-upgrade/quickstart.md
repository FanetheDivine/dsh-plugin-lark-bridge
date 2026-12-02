# Quickstart: 采用 meta-tools 0.2.0 并发布新版本

**Feature**: `specs/090-meta-tools-020-upgrade/spec.md` | **Date**: 2026-12-02

## 前置

- Node.js ≥ 24.9、pnpm 11.7。
- 在 `worktrees/090-meta-tools-020-upgrade` 内执行升级与验证命令。
- 发版在合并后的主工作区执行（D-001）。

## 命令

```sh
pnpm install          # 解析 dsh-plugin-meta-tools@0.2.0
pnpm format
pnpm check            # typecheck + biome + test:code
pnpm build            # tsdown + dts + test:dist
```

## 验证场景

| 场景 | 做法 | 期望 |
| --- | --- | --- |
| 依赖版本 | `node -p "require('./node_modules/dsh-plugin-meta-tools/package.json').version"` | `0.2.0` |
| 补丁开关 | `pnpm test:code -- tests/presets-patch.test.ts` | 十四键不变，`session_create` 为 `false` |
| 打包 | `pnpm test:dist -- tests/package-pack.test.ts` | 依赖版本断言为 `0.2.0` |

## 实机验证

1. 用 `real-device-test` skill 搭建环境，全局 `dsh` 0.2.2-rc.5 与 `package.json` 一致。
2. A1：插件与 `sa-dispatch` 预设装载，fiber 已激活。
3. B1：调度会话工具表每个工具名只出现一次，含 `session_list`、`session_create`、`list_models`、`session_model`、`list_presets`。
4. `session_list` 参数 schema 含 `session_id` 与 `title`，不含 `query`。
5. 传入 `title` 片段只返回标题命中的会话；传入 `session_id` 片段只返回 id 命中的会话。
6. 结论写入 `real-device-report.md`，驱动脚本不入库。

## 发版

1. PR 合并到 `main`，主工作区 `git pull` 同步。
2. 在主工作区执行 `pnpm run release`：检查、格式化、`npm version patch`（`0.4.16`）、归档 CHANGELOG、推送 commit 与 tag。
3. CI `publish` job 用 Trusted Publishing 发布 `0.4.16`。
4. 核对 npm registry 版本、tag、`package.json`、`changelogs/CHANGE.0.4.16.md` 一致。

## 失败处理

- `pnpm install` 报 release age 限制：确认 `pnpm-workspace.yaml` 已列入 `dsh-plugin-meta-tools@0.2.0`。
- 调度会话提示重名注册：确认 `meta-tools` 行的 `session_create` 为 `false`（本次未改补丁）。
- 全量 `test:code` 偶发失败：`managed-task-log`、`worktree-extension`、`sync-main` 单独运行，与本变更无关（见 `docs/development.md`）。