# Data Model: 升级 DSH 依赖并规范传递 peer 依赖

**Feature**: `specs/100-upgrade-dsh-deps/spec.md` | **Date**: 2026-12-13

## 1. 直接依赖与开发依赖版本表

| 文件 | 字段 | 包名 | 目标版本 |
| --- | --- | --- | --- |
| `package.json` | `dependencies` | `dsh-plugin-meta-tools` | `0.2.1` |
| `package.json` | `devDependencies` | 全部 25 个 `@deepseek-ai/dsh-*` | `0.3.0-rc.1` |
| `package.json` | `devDependencies` | `@deepseek-ai/cordis` | `~4.2.0` |
| `package.json` | `devDependencies` | `@deepseek-ai/cordis-plugin-loader` | `~1.2.0` |
| `package.json` | `devDependencies` | `@deepseek-ai/schemastery` | `~3.20.0` |
| `package.json` | `devDependencies` | `react` | `^19.3.1` |
| `package.json` | `devDependencies` | `react-dom` | `^19.3.1` |
| `package.json` | `devDependencies` | `@types/react` | `~19.3.0` |
| `package.json` | `devDependencies` | `@types/react-dom` | `~19.3.0` |

## 2. 传递 peer 依赖与相关内部依赖对齐表

在 `@deepseek-ai/dsh@0.3.0-rc.1` 与 `@deepseek-ai/cordis@4.2.0` 闭包中解析出的非 `dsh-*` `@deepseek-ai/*` 包（锁文件 MUST 仅存在单一对齐版本）：

| 包名 | 目标解析版本 | 引入路径 |
| --- | --- | --- |
| `@deepseek-ai/cordis` | `4.2.0` | 直接 devDependency + DSH peer |
| `@deepseek-ai/cordis-plugin-loader` | `1.2.0` | 直接 devDependency + `cordis` peer |
| `@deepseek-ai/cordis-plugin-include` | `1.2.0` | `cordis` peer + `@deepseek-ai/dsh` dep |
| `@deepseek-ai/cordis-plugin-group` | `1.2.0` | `dsh-app-boot` peer |
| `@deepseek-ai/cordis-plugin-timer` | `1.3.0` | `@deepseek-ai/dsh` dep |
| `@deepseek-ai/cosmokit` | `1.10.0` | `cordis`、`cordis-plugin-*`、`schemastery` dep |
| `@deepseek-ai/schemastery` | `3.20.0` | 直接 devDependency + `cordis-plugin-loader` dep |

## 3. `pnpm-workspace.yaml` 发布年龄排除清单

`minimumReleaseAgeExclude` 包含：
- 25 个 `@deepseek-ai/dsh-*@0.3.0-rc.1`
- `dsh-plugin-meta-tools@0.2.1`
- 本次同步升级且受发布年龄限制的关联包：`@deepseek-ai/cordis@4.2.0`、`@deepseek-ai/cordis-plugin-loader@1.2.0`、`@deepseek-ai/cordis-plugin-include@1.2.0`、`@deepseek-ai/cordis-plugin-group@1.2.0`、`@deepseek-ai/cordis-plugin-timer@1.3.0`、`@deepseek-ai/cosmokit@1.10.0`、`@deepseek-ai/schemastery@3.20.0`（以及若 `pnpm install` 报出其他 `0.3.0-rc.1` 传递 `@deepseek-ai/dsh-*` 包时的确切条目）。

## 4. 宪章原则 I 修订要素

- 版本号：`2.1.0` → `2.2.0`（MINOR，原则 I 实质扩展传递 peer 依赖对齐要求）。
- 新增约束维度：除直接声明的 `@deepseek-ai/*` 外，升级时 MUST 检查目标 `@deepseek-ai/dsh` 的传递 `dependencies` 与 `peerDependencies`（如 `cordis-plugin-include`、`cordis-plugin-group`、`cosmokit` 等），确保 `pnpm-lock.yaml` 解析单一对齐版本且无旧版本残留，并同步更新 `minimumReleaseAgeExclude`。

## 5. 发布交付单元

| 产物 | 值 |
| --- | --- |
| `package.json` 版本 | `0.4.23` |
| `changelogs/CHANGE.0.4.23.md` | 归档本次 `CHANGELOG.md` 条目 |
| git tag | `v0.4.23` |
| npm registry | `dsh-plugin-lark-bridge@0.4.23` |
