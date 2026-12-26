# Changelog

## [0.4.30] - 2026-12-26

## Unreleased

- 升级全部 `@deepseek-ai/dsh-*` 依赖至 `0.4.0-rc.1`，并同步对齐 `cordis`（`~4.3.0`）、`cordis-plugin-{group,include,loader}`（`~1.3.0`）、`schemastery`（`~3.21.0`）、`cosmokit`（`~1.11.0`）与 `pnpm-workspace.yaml` 排除清单
- 将 `src/` 中 6 处 `MessageSourceMap` 模块声明扩展从 `@deepseek-ai/dsh-llm` 迁移至 `@deepseek-ai/dsh-llm/types`，适配宿主跨端类型隔离
