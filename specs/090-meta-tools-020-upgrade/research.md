# Research: 采用 meta-tools 0.2.0 并发布新版本

**Feature**: `specs/090-meta-tools-020-upgrade/spec.md` | **Date**: 2026-12-02

## R-001 0.2.0 相对 0.1.8 的差异

- Decision: 0.2.0 只改 `session_list` 的参数与说明，工具集、行配置键与 `session_create` 流程不变。
- Rationale: 对照 npm 上 `dsh-plugin-meta-tools@0.2.0` 与 `0.1.8` 的 tarball，逐文件比较只有 `package.json`（版本号）、`README.md`、`dist/index.mjs`、`dist/client.js`、`dist/client/locales.d.ts`、`dist/session-tools.d.ts.map` 变化。`dist/index.mjs` 的 `TOOL_NAMES`、`TOOL_CONFIG_KEYS` 与 `session-ops` 模块逐字相同。上游 `src/session-tools.ts` 的 diff 只新增 `session_id`、`title` 参数与 `needleOf`/`rootsMatchingId`，移除 `query`。
- Alternatives Considered: 假设工具集或配置键变化而改预设补丁——已排除，tarball 比较证明不变。

## R-002 本插件是否受参数改名影响

- Decision: 不改本插件源码。
- Rationale: 全仓检索 `session_list`、`query`，`src/` 与 `docs/` 均无调用 `session_list` 或读取其 `query` 参数的代码。`session_list` 由 meta-tools 行注册，本插件不包装它。
- Alternatives Considered: 给调度提示词补 `session_id`/`title` 用法——按 D-002 不补，工具用法由上游 README 承担。

## R-003 依赖升级与锁文件

- Decision: `package.json` 的 `dependencies["dsh-plugin-meta-tools"]` 改为 `0.2.0`，`pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 条目改为 `dsh-plugin-meta-tools@0.2.0`，运行 `pnpm install` 刷新 `pnpm-lock.yaml`。
- Rationale: 0.2.0 今天发布，受 release age 限制，必须先列入排除条目才能安装。与 084 升级 0.1.8 的做法一致。
- Alternatives Considered: 用 `^0.2.0` 范围——仓库运行依赖锁定确切版本，沿用 `0.1.8` 的写法。

## R-004 测试同步范围

- Decision: 只改 `tests/package-pack.test.ts` 的依赖版本断言（`0.1.8` → `0.2.0`）。`tests/presets-patch.test.ts` 的 `meta-tools` 配置断言不变。
- Rationale: `package-pack` 断言 `manifest.dependencies['dsh-plugin-meta-tools']`；`presets-patch` 断言十四键配置，0.2.0 配置键不变。`dependency-versions.test.ts` 只检查 `@deepseek-ai/dsh-*` 前缀，不含 meta-tools，无需改。
- Alternatives Considered: 新增 `session_list` 筛选的单元测试——本插件不实现该工具，筛选行为由上游测试覆盖，实机验证确认即可。

## R-005 文档版本引用

- Decision: `docs/known-risks.md` 第 181 行「覆写的 `session_create` 复制了 meta-tools 0.1.8 的创建流程」改为 0.2.0。`docs/how-it-works.md` 不改。
- Rationale: 0.2.0 未改 `session_create` 流程，对照基准随依赖版本前进（D-003）。`how-it-works.md` 只写工具名与调度侧约束，0.2.0 工具名不变。
- Alternatives Considered: 保持 0.1.8——依赖已升 0.2.0，对照基准应同步。

## R-006 实机验证

- Decision: 用 `real-device-test` skill 在真实宿主验证：A1 插件与预设装载、B1 调度会话工具表无重复、`session_list` 接受 `session_id` 与 `title` 并按其筛选。
- Rationale: 宪章原则 II 对涉及宿主装载的变更要求实机验证（D-005）。全局 `dsh` 0.2.2-rc.5 与 `package.json` 的 `dsh-agent` 一致，无需另装宿主。驱动为一次性脚本，不入库。
- Alternatives Considered: 只跑质量门禁——本次换的是唯一运行依赖，实机确认装载与筛选更稳妥。

## R-007 发版位置与版本

- Decision: 合并到 `main` 后在主工作区执行 `pnpm run release`，按 patch 递增到 `0.4.16`。
- Rationale: `release` 脚本为 `pnpm check && pnpm format && npm version patch && node scripts/release-archive.mjs && git push && git push --tags`。`main` 上既有发布提交（`0.4.13`~`0.4.15`）都由该命令产生。`git push` 推送当前分支，必须在 `main` 上执行（D-001、D-004）。
- Alternatives Considered: 在特性分支发版——版本提交落在特性分支，与历史不一致；minor `0.5.0`——本插件自身工具与配置不变，按 patch。