# Host Compatibility Contracts: DSH 0.4.0-rc.1

## 1. LLM MessageSourceMap Module Augmentation (`@deepseek-ai/dsh-llm@0.4.0-rc.1`)

- `MessageSourceMap` 接口归属 `@deepseek-ai/dsh-llm/types`（PR #11237）。
- 插件扩展 `MessageSourceMap` 时 MUST 声明 `declare module '@deepseek-ai/dsh-llm/types'`，禁止继续在 `@deepseek-ai/dsh-llm` 根入口声明。
- 运行时辅助函数与枚举（`createUserMessage`、`ReasoningEffortId`、`freezeMessage`）继续从 `@deepseek-ai/dsh-llm` 根入口导入；仅需类型的文件可直接使用 `@deepseek-ai/dsh-llm/types`。

## 2. Cross-Face Cordis Context Isolation (`@deepseek-ai/dsh-*@0.4.0-rc.1`)

- 客户端模块（`src/client/*`）只导入 `/client`、`/types`（以及既有 `@deepseek-ai/dsh-client-ui-slots`、`@deepseek-ai/dsh-client-ui-model-selection/src/client/*`），避免引入仅限宿主的 `Cordis Context` 服务声明（PR #11230）。
- 公共类型文件 `src/types.ts` 仅做类型合并与 `Events` 扩展，不重导出宿主 `Context` 服务声明。

## 3. Dependency Alignment (`@deepseek-ai/dsh@0.4.0-rc.1`)

- 全部 `@deepseek-ai/dsh-*` 直接依赖锁定 `0.4.0-rc.1`。
- 共享 vendor 依赖范围对齐 `@deepseek-ai/dsh@0.4.0-rc.1`：
  - `@deepseek-ai/cordis`: `~4.3.0`
  - `@deepseek-ai/cordis-plugin-{group,include,loader}`: `~1.3.0`
  - `@deepseek-ai/schemastery`: `~3.21.0`
  - `@deepseek-ai/cosmokit`: `~1.11.0`（锁文件单一解析）
- [pnpm-workspace.yaml](../../../pnpm-workspace.yaml) 的 `minimumReleaseAgeExclude` MUST 精确列出锁文件中全部 `@deepseek-ai/dsh-*@0.4.0-rc.1` 与上述共享 vendor 包解析版本。
