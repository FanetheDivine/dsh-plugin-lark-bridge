# Data Model: 采用 meta-tools 0.2.0 并发布新版本

**Feature**: `specs/090-meta-tools-020-upgrade/spec.md` | **Date**: 2026-12-02

## 依赖版本

| 位置 | 字段 | 值 |
| --- | --- | --- |
| `package.json` | `dependencies["dsh-plugin-meta-tools"]` | `0.2.0` |
| `pnpm-workspace.yaml` | `minimumReleaseAgeExclude` 条目 | `dsh-plugin-meta-tools@0.2.0` |
| `pnpm-lock.yaml` | `dsh-plugin-meta-tools` 解析版本 | `0.2.0` |
| `node_modules/dsh-plugin-meta-tools/package.json` | `version` | `0.2.0` |

## meta-tools 行开关（不变）

`cordis.patch.yml` 中 `preset-sa-dispatch` 的 `meta-tools` 子行配置，十四个布尔字段，与 0.1.8 相同：

| 键 | 值 |
| --- | --- |
| `workspace_list`、`workspace_create`、`workspace_remove`、`workspace_rename` | `true` |
| `session_list`、`session_get` | `true` |
| `session_create` | `false`（由 `sa-dispatch` 覆写） |
| `session_stop`、`session_send`、`session_pin`、`session_archive` | `true` |
| `list_models` | `true` |
| `session_switch_model` | `true`（工具名 `session_model`） |
| `list_presets` | `true` |

## session_list 参数（0.2.0）

见 [contracts/session-list.md](./contracts/session-list.md)。`session_id`、`title` 取代 `query`，其余参数不变。本插件不读取这些参数。

## 发布单元

| 产物 | 值 |
| --- | --- |
| `package.json` 版本 | `0.4.16` |
| `changelogs/CHANGE.0.4.16.md` | 归档本次 CHANGELOG 条目 |
| git tag | `v0.4.16` |
| npm registry | `dsh-plugin-lark-bridge@0.4.16`，带 provenance |

四者由 `pnpm run release` 与 CI `publish` job 保持一致。