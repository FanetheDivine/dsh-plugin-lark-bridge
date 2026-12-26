# Research: 同步更新 dsh-plugin-meta-tools 至 0.2.3

## External References

| Source | Public URL | Cached Path |
| --- | --- | --- |
| `dsh-plugin-meta-tools@0.2.3` npm 清单 | https://registry.npmjs.org/dsh-plugin-meta-tools/0.2.3 | — |
| `dsh-plugin-meta-tools` `0.2.2...0.2.3` 上游提交比较 | https://github.com/FanetheDivine/dsh-plugin-meta-tools/compare/86612ba...71379af | — |

## Repository Findings

- [package.json](package.json) 当前在 `dependencies` 中锁定 `dsh-plugin-meta-tools` 为 `0.2.2`，全部 `@deepseek-ai/dsh-*` 开发依赖已锁定 `0.4.0-rc.1`。
- [pnpm-workspace.yaml](pnpm-workspace.yaml) 的 `minimumReleaseAgeExclude` 当前列入 `'dsh-plugin-meta-tools@0.2.2'`。
- [tests/package-pack.test.ts](tests/package-pack.test.ts) 断言 `manifest.dependencies?.['dsh-plugin-meta-tools']` 等于 `'0.2.2'`；[tests/dependency-versions.test.ts](tests/dependency-versions.test.ts) 读取 `package.json` 的 `dependencies['dsh-plugin-meta-tools']` 并校验其列入 `minimumReleaseAgeExclude`。
- [docs/known-risks.md](docs/known-risks.md) 记录覆写的 `session_create` 对齐 `meta-tools 0.2.2` 的创建流程。
- 核对上游 `dsh-plugin-meta-tools@0.2.3` 变更清单（`86612ba...71379af`）：
  - 依赖同步升级至 `@deepseek-ai/dsh-*@0.4.0-rc.1`、`@deepseek-ai/cordis@~4.3.0`、`@deepseek-ai/cordis-plugin-loader@~1.3.0`、`@deepseek-ai/schemastery@~3.21.0`。
  - `session_list` 新增 `ctx.sessionProjections` 标题缓存读取与 `readTitleSnapshots` 回退；`session_create`、14 项工具名称集合、配置开关键及消息来源 `dsh-plugin-meta-tools` 保持不变。
  - 除已列入 `@deepseek-ai/dsh-*@0.4.0-rc.1` 与 `cordis`/`schemastery` 的依赖外，`dsh-plugin-meta-tools@0.2.3` 未引入新的运行时传递依赖。
