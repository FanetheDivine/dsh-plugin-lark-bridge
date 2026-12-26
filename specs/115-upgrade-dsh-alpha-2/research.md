# Research: 升级插件至 DSH 0.4.0-alpha.2

## External References

| Source | Public URL | Cached Path |
| --- | --- | --- |
| DSH `dsh-v0.4.0-alpha.2` 发布标签 | https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-alpha.2 | — |
| `@deepseek-ai/dsh@0.4.0-alpha.2` npm 包清单 | https://www.npmjs.com/package/@deepseek-ai/dsh/v/0.4.0-alpha.2 | — |

## Repository Findings

- `package.json` 当前锁定 `@deepseek-ai/dsh-*` 为 `0.4.0-alpha.1`、`dsh-plugin-meta-tools` 为 `0.2.2`、`@deepseek-ai/cordis` 为 `~4.2.2-alpha.3`、`@deepseek-ai/cordis-plugin-{group,include,loader}` 为 `~1.2.2-alpha.3`、`@deepseek-ai/schemastery` 为 `~3.20.2-alpha.3`。
- `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 记录全部直接与传递 `@deepseek-ai/*` 依赖及 `dsh-plugin-meta-tools@0.2.2`。
- `tests/dependency-versions.test.ts` 校验全部 `@deepseek-ai/dsh-*` 锁定单一确切版本、`cordis`/`cosmokit`/`schemastery` 在 `pnpm-lock.yaml` 单一解析，以及全部新发布条目列入 `minimumReleaseAgeExclude`。
- `tests/support/standard-preset.yml` 与 `tests/presets-patch.test.ts` 校验 `cordis.patch.yml` 的 `SA-调度会话` 预设结构；`@deepseek-ai/dsh-agent-preset@0.4.0-alpha.2` 的标准预设结构保持一致。
- `src/lark-super-agent/managed/index.ts` 当前仅监听 `workspace/session-archived`，尚未监听 `0.4.0-alpha.2` 新增的 `workspace/session-deleted` 事件（载荷 `{ sessionIds }`，永久删除会话时不触发 `workspace/session-archived`）。
- `src/client/notify-card.tsx` 当前在外层容器挂载 `data-text-interaction-source=""`，未向 `MarkdownText` 传入 `0.4.0-alpha.2` 新增的 `textInteractionSource` 属性。
- `docs/known-risks.md`、`docs/development.md` 与 `docs/dispatch-signals.md` 仍记录 `0.4.0-alpha.1` 版本说明与仅含归档事件的通知说明。
- `@deepseek-ai/dsh@0.4.0-alpha.2` 声明核心共享依赖为 `@deepseek-ai/cordis@~4.2.2-alpha.4`、`@deepseek-ai/cordis-plugin-loader@~1.2.2-alpha.4`、`@deepseek-ai/cordis-plugin-include@~1.2.2-alpha.4`、`@deepseek-ai/schemastery@~3.20.2-alpha.4`，以及 `@deepseek-ai/cosmokit@~1.10.2-alpha.4`；`dsh-plugin-meta-tools` 最新版仍为 `0.2.2`。
- `.specify/constitution.md` 原则 I、II、IV、V、VI、VII 约束依赖对齐、函数边界单测、四重隔离实机测试、`pnpm format && pnpm run full-check` 门禁与公开引用规则。

## Technical Decisions

*待 `/speckit-plan` Phase 0 填充。*
