# Research: 升级 DSH 依赖并规范传递 peer 依赖

**Feature**: `specs/100-upgrade-dsh-deps/spec.md` | **Date**: 2026-12-13

## R-001 目标版本清单与发布时间

- **Decision**: 将 `dsh-plugin-meta-tools` 升至 `0.2.1`，全部 25 个 `@deepseek-ai/dsh-*` devDependencies 锁定 `0.3.0-rc.1`，`@deepseek-ai/cordis` 升至 `~4.2.0`，`@deepseek-ai/cordis-plugin-loader` 升至 `~1.2.0`，`@deepseek-ai/schemastery` 升至 `~3.20.0`，`react` 与 `react-dom` 升至 `^19.3.1`，`@types/react` 与 `@types/react-dom` 升至 `~19.3.0`。
- **Rationale**: `@deepseek-ai/dsh` 在 npm 上 `next` tag 为 `0.3.0-rc.1`（发布于 `2026-12-12T11:59:11.336Z`）。`dsh-plugin-meta-tools@0.2.1`（发布于 `2026-12-12T14:05:59.047Z`）及 `@deepseek-ai/dsh-client-ui-primitives@0.3.0-rc.1` 均对齐 `0.3.0-rc.1` 与 React `^19.3.1`（D-001）。
- **Alternatives Considered**: 保持 React 18 或局部升级部分包——已排除，会造成前后端类型或宿主模块表版本错位。

## R-002 传递 peer 依赖与发布年龄排除范围

- **Decision**: 核对 `@deepseek-ai/dsh@0.3.0-rc.1`、25 个直接 `dsh-*` 依赖与 `dsh-plugin-meta-tools@0.2.1` 的完整传递闭包，确保 `cordis` 与 `cosmokit` 相关包在 `pnpm-lock.yaml` 中只解析出一份对齐版本：
  - `@deepseek-ai/cordis@4.2.0`
  - `@deepseek-ai/cordis-plugin-loader@1.2.0`
  - `@deepseek-ai/cordis-plugin-include@1.2.0`
  - `@deepseek-ai/cordis-plugin-group@1.2.0`
  - `@deepseek-ai/cordis-plugin-timer@1.3.0`
  - `@deepseek-ai/cosmokit@1.10.0`
  - `@deepseek-ai/schemastery@3.20.0`
- **Rationale**: 上述 7 个包均发布于 `2026-12-12T09:37Z`–`09:39Z`，其中 `cordis-plugin-include`、`cordis-plugin-group`、`cosmokit` 未直接出现在 `package.json` 中，而是作为 `cordis`、`cordis-plugin-loader` 与 `dsh-app-boot` 的依赖或 `peerDependencies` 传递引入。
- **Alternatives Considered**: 只升级 `package.json` 直接列出的 3 个非 `dsh-*` 包——已排除，遗漏传递 peer 依赖会导致锁文件分裂或 `minimumReleaseAge` 拦截。

## R-003 `dsh-plugin-meta-tools@0.2.1` 相对 `0.2.0` 的差异

- **Decision**: 不修改 `cordis.patch.yml` 与插件 `src/` 中对 meta-tools 的集成逻辑。
- **Rationale**: 比对 `dsh-plugin-meta-tools@0.2.0` 与 `0.2.1` 的 `dist/index.mjs`（忽略注释格式差异）完全一致，`TOOL_NAMES`、`TOOL_CONFIG_KEYS` 与 `session_create` 逻辑无变化；`0.2.1` 仅同步升级开发依赖至 `0.3.0-rc.1` 与 React 19。
- **Alternatives Considered**: 修改预设补丁开关——无依据。

## R-004 宪章修订与文档归属

- **Decision**: 修订 `.specify/memory/constitution.md` 原则 I（版本从 `2.1.0` 升至 `2.2.0`，MINOR），补充传递依赖与传递 `peerDependencies`（含 `cordis-plugin-include`、`cordis-plugin-group`、`cosmokit` 等）的锁文件唯一版本对齐要求与 `minimumReleaseAgeExclude` 覆盖规则；`docs/known-risks.md` 更新宿主版本（`0.3.0-rc.1`）与 meta-tools 对照版本（`0.2.1`），并继续通过链接引用宪章原则 I；`docs/development.md` 在需要处引用宪章原则 I。
- **Rationale**: 遵循 D-002 与宪章原则 III 单一归属规则。
- **Alternatives Considered**: 在 `docs/development.md` 重复书写对齐规则——违反原则 III 禁止复述的条款。

## R-005 标准预设快照与测试对齐

- **Decision**: 对比 `@deepseek-ai/dsh-web-app@0.3.0-rc.1` 的 `presets/standard.patch.yml` 与 `tests/support/standard-preset.yml`：差异仅在于 `tool-fs` 去掉 `config.applyPatch`、新增 `tool-cordis`、`tool-office` 改为 `tool-document`，`compaction` 组完全不变（`tests/presets-patch.test.ts` 断言保持兼容）。`tests/package-pack.test.ts` 更新 `dsh-plugin-meta-tools` 断言为 `0.2.1`。是否更新 `tests/support/standard-preset.yml` 与扩展 `tests/dependency-versions.test.ts` 由 P-001、P-002 确认。
- **Rationale**: 保持测试夹具与实际对齐宿主版本一致，同时不修改任何插件 `src/` 源码（D-004）。
- **Alternatives Considered**: 修改插件源码适配——违反 D-004（遇破坏性变更中止并汇报）。

## R-006 实机测试方案

- **Decision**: 利用 `.dsh/skills/real-device-test/scripts/setup-env.sh` 在 `~/.dsh-local/dsh-0.3.0-rc.1` 搭建隔离的 `0.3.0-rc.1` 真实宿主环境（保持全局 `dsh@0.2.2-rc.5` 不变），同时执行后端用例（插件激活、`lark-super-agent` 服务、`sa-dispatch` 预设工具表与 `session_create`/`lark_notify`）和浏览器用例（GUI 启动、插件设置弹窗/配置页、React 19 下前端槽位与卡片渲染无报错）。
- **Rationale**: 本次升级同时涉及后端 DSH `0.3.0-rc.1`、传递 `cordis` 包和前端 React 19 + `ui-primitives@0.3.0-rc.1`，前后端均需实机验证。一次性脚本不入库，结论写入 `specs/100-upgrade-dsh-deps/real-device-report.md`。
- **Alternatives Considered**: 仅跑后端用例——不足以验证 React 19 与 `0.3.0-rc.1` 前端模块表兼容性。

## R-007 合并收尾与发版流程

- **Decision**: 在功能分支完成所有变更、门禁与实机测试并提交后，通过 `/speckit-worktree-finish` 推送分支、创建 PR、等待 CI 通过后合并至 `main` 并清理 worktree；随后在主工作区同步 `main` 并执行 `pnpm run release`，按 patch 发布 `0.4.23`（归档 `changelogs/CHANGE.0.4.23.md` 并推送 tag），验证 CI `publish` 成功。
- **Rationale**: 严格符合 D-003 及 `090-meta-tools-020-upgrade` 既有的主工作区发版例外流程。
- **Alternatives Considered**: 在特性分支执行 `pnpm run release`——会将发布提交留在特性分支，不符合主线发版历史。
