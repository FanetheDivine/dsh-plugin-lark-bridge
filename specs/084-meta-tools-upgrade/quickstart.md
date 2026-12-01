# Quickstart: 采用 meta-tools 0.1.8 的模型与预设工具

**Feature**: `specs/084-meta-tools-upgrade/spec.md` | **Date**: 2026-12-01

## 前置

- Node.js ≥ 24.9、pnpm 11.7。
- 在 `worktrees/084-meta-tools-upgrade` 内执行全部命令。

## 命令

```sh
pnpm install          # 解析 dsh-plugin-meta-tools@0.1.8
pnpm format
pnpm check            # typecheck + biome + test:code
pnpm build            # tsdown + dts + test:dist
```

## 验证场景

| 场景 | 做法 | 期望 |
| --- | --- | --- |
| 依赖版本 | `node -p "require('./node_modules/dsh-plugin-meta-tools/package.json').version"` | `0.1.8` |
| 补丁开关 | `pnpm test:code -- tests/presets-patch.test.ts` | 十四键全开，`session_create` 为 `false` |
| 注册收敛 | `pnpm test:code -- tests/sa-dispatch.test.ts` | 只注册八个调度专属工具，含 `session_create` |
| 提示词 | `pnpm test:code -- tests/sa-dispatch.test.ts` | 「Start a task」段含 `list_presets` 指引 |
| 打包 | `pnpm test:dist -- tests/package-pack.test.ts` | 依赖版本断言为 `0.1.8` |

## 实机验证

1. 在真实 DSH 宿主安装本地构建产物并启用插件。
2. 打开「用飞书和DSH对话」配置页，确认桥接会话预设为 `SA-调度会话`。
3. 在调度会话请求工具表，确认 `list_models`、`session_model`、`list_presets`、`session_create` 各出现一次。
4. 新建任务会话，确认普通或复杂任务模型与预设生效。
5. 让调度会话按名称指定一个预设，确认它先调用 `list_presets`。

## 失败处理

- `pnpm install` 报 release age 限制：确认 `pnpm-workspace.yaml` 已列入 `dsh-plugin-meta-tools@0.1.8`。
- 调度会话提示重名注册：确认 `meta-tools` 行的 `session_create` 为 `false`，且本插件未注册 `list_models`、`session_model`。