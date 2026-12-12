# Contract: DSH 依赖与传递 peer 依赖对齐契约

**Feature**: `specs/100-upgrade-dsh-deps/spec.md` | **Date**: 2026-12-13

## 1. 宿主版本对齐契约

- 全部 `@deepseek-ai/dsh-*` 依赖版本 MUST 锁定为确切版本号 `0.3.0-rc.1`。
- `dsh-plugin-meta-tools` 运行时依赖 MUST 锁定为 `0.2.1`。
- `@deepseek-ai/cordis`（`~4.2.0`）、`@deepseek-ai/cordis-plugin-loader`（`~1.2.0`）、`@deepseek-ai/schemastery`（`~3.20.0`）MUST 与 `@deepseek-ai/dsh@0.3.0-rc.1` 声明一致。
- `react`、`react-dom`（`^19.3.1`）与 `@types/react`、`@types/react-dom`（`~19.3.0`）MUST 与 `0.3.0-rc.1` 客户端组件和 `dsh-plugin-meta-tools@0.2.1` 一致。

## 2. 传递 peer 依赖锁文件契约

`pnpm-lock.yaml` 中以下包各自 MUST 仅解析为一个版本，且不得并存旧版：

| 包名 | 唯一解析版本 |
| --- | --- |
| `@deepseek-ai/cordis` | `4.2.0` |
| `@deepseek-ai/cordis-plugin-loader` | `1.2.0` |
| `@deepseek-ai/cordis-plugin-include` | `1.2.0` |
| `@deepseek-ai/cordis-plugin-group` | `1.2.0` |
| `@deepseek-ai/cosmokit` | `1.10.0` |
| `@deepseek-ai/schemastery` | `3.20.0` |
| 全部 `@deepseek-ai/dsh-*` | `0.3.0-rc.1` |

## 3. 源码不变与中止契约（D-004）

- 本次变更 MUST NOT 修改 `src/` 与 `cordis.patch.yml`。
- 执行 `pnpm check`、`pnpm build` 或实机测试时，若因 `0.3.0-rc.1` 或 React 19 导致破坏性接口或类型报错，MUST 立即中止后续合并与发版并向用户汇报完整错误细节。
