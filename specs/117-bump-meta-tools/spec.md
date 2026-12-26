# Feature Specification: 同步更新 dsh-plugin-meta-tools 至 0.2.3

**Feature Branch**: `chore/117-bump-meta-tools`

**Created**: 2026-12-27

**Status**: Draft

**Input**: User description: "meta-tools 已发布新版本 0.2.3，请同步更新 lark-bridge 对 meta-tools 的依赖，自行推进：验证、合并 PR、release。"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 升级运行时依赖 dsh-plugin-meta-tools 至 0.2.3 (Priority: P1)

维护者将本插件随包安装的 `dsh-plugin-meta-tools` 从 `0.2.2` 升级为 `0.2.3`，同步更新工作区发布年龄排除清单与锁文件，并更新文档与测试基线，确保构建、打包与全量门禁通过。

**Why this priority**: `dsh-plugin-meta-tools@0.2.3` 已对齐 `@deepseek-ai/dsh@0.4.0-rc.1` 并优化 `session_list` 标题读取路径，是当前唯一的运行时依赖同步目标。

**Independent Test**: 运行 `pnpm peers check`、`pnpm format && pnpm run full-check`（含 `tests/dependency-versions.test.ts` 与 `tests/package-pack.test.ts`），全部退出码为 0。

**Acceptance Scenarios**:

1. **Given** `package.json`、`pnpm-workspace.yaml` 与 `pnpm-lock.yaml` 更新至 `dsh-plugin-meta-tools@0.2.3`，**When** 运行 `pnpm install` 与 `tests/dependency-versions.test.ts` `[Unit: Function I/O]`，**Then** 依赖通过供应链策略校验且 `dsh-plugin-meta-tools@0.2.3` 列入 `minimumReleaseAgeExclude`。
2. **Given** `tests/package-pack.test.ts`、`docs/known-risks.md` 与 `CHANGELOG.md` 已同步更新，**When** 运行 `pnpm format && pnpm run full-check` `[Unit: Function I/O]`，**Then** 类型检查、lint、源码单测、构建与产物打包测试全部通过。
3. **Given** 构建产物就绪，**When** 在隔离的 `@deepseek-ai/dsh@0.4.0-rc.1` 宿主执行实机装载与后端/浏览器冒烟 `[Real-Device: DSH]`，**Then** 主行、`lark-super-agent`、`preset-sa-dispatch` 及 `meta-tools@0.2.3` 子行全部正常装载运行，控制台零报错。

---

### Edge Cases

- 当 `dsh-plugin-meta-tools@0.2.3` 新发布受 `minimumReleaseAge` 冷却限制时，`pnpm-workspace.yaml` 必须列入 `dsh-plugin-meta-tools@0.2.3` 才能通过 `pnpm install`。
- `dsh-plugin-meta-tools@0.2.3` 在 `0.4.0-rc.1` 下 `session_list` 使用 `ctx.sessionProjections`；`cordis.patch.yml` 的 14 个工具开关键名与覆写的 `session_create` 参数保持兼容。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: [package.json](package.json) 的 `dependencies["dsh-plugin-meta-tools"]` MUST 更新为 `0.2.3`。
- **FR-002**: [pnpm-workspace.yaml](pnpm-workspace.yaml) 的 `minimumReleaseAgeExclude` MUST 将 `'dsh-plugin-meta-tools@0.2.2'` 更新为 `'dsh-plugin-meta-tools@0.2.3'`，并刷新 [pnpm-lock.yaml](pnpm-lock.yaml)。
- **FR-003**: [tests/package-pack.test.ts](tests/package-pack.test.ts) 的 `dsh-plugin-meta-tools` 依赖版本断言 MUST 更新为 `0.2.3`。
- **FR-004**: [docs/known-risks.md](docs/known-risks.md) 的 `session_create` 覆写对照版本与 [CHANGELOG.md](CHANGELOG.md) 的 `## Unreleased` 条目 MUST 同步反映 `dsh-plugin-meta-tools@0.2.3`。
- **FR-005**: 变更后 MUST 通过 `pnpm format && pnpm run full-check` 与隔离 `@deepseek-ai/dsh@0.4.0-rc.1` 实机验证，随后完成 PR 合并与 `pnpm run release`。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `node -p "require('./node_modules/dsh-plugin-meta-tools/package.json').version"` 输出 `0.2.3`。
- **SC-002**: `pnpm peers check` 与 `pnpm format && pnpm run full-check` 退出码均为 0。
- **SC-003**: 隔离 `@deepseek-ai/dsh@0.4.0-rc.1` 实机测试全部通过且控制台零报错，PR 合入 `main` 后 `pnpm run release` 成功上线新版本。

## Assumptions

- `dsh-plugin-meta-tools@0.2.3` 保持与 `0.2.2` 一致的工具名称、行配置键及 `session_create` 入参契约，无需修改插件源码与 `cordis.patch.yml`。
- 主工作区在合并 PR 后保持干净 `main` 状态并执行 `pnpm run release`。
