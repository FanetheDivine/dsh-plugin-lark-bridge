# Changelog

## [0.4.23] - 2026-12-12

- 升级全部 `@deepseek-ai/dsh-*` 依赖至 `0.3.0-rc.1`、`dsh-plugin-meta-tools` 至 `0.2.1`、React 至 19，并对齐 `cordis` 子包、`cosmokit`、`schemastery` 等传递 peer 依赖与 `pnpm-workspace.yaml` 发布年龄排除清单。
- 适配 `0.3.0-rc.1` 接口变更：`lark_notify` 与 `send_report` 改用 `AgentToolRegistry` 控制按会话可见性；更新 `ModelCatalogModel` 导入、`remote.models.catalog()` 与 `@deepseek-ai/dsh-client-ui-primitives/client` 平台种子引用；向 `ModelSelect` 透传 `useMobile` 与 `useDocumentPortal`。
- 修订宪章原则 I 固化传递 peer 依赖对齐规则，扩展 `tests/dependency-versions.test.ts` 校验锁文件单一对齐与排除清单覆盖，并同步更新相关文档与测试快照。
