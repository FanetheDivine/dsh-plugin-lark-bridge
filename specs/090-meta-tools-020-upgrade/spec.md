# Feature Specification: 采用 meta-tools 0.2.0 并发布新版本

**Feature Branch**: `chore/090-meta-tools-020-upgrade`

**Created**: 2026-12-02

**Status**: Approved

**Input**: User description: "把 lark-bridge 使用的 dsh-plugin-meta-tools 依赖升级到最新版本 0.2.0（今天刚发布，session_list 新增 session_id/title 模糊筛选、title 取代 query），并按仓库既有流程发版。"

**变更类别**: 插件变更

## Open Decisions

无。

## Clarifications

### Session 2026-12-02

- [D-001] Q: 发版在哪个工作区执行？ -> A: 合并后在主工作区执行 `pnpm run release`。用户确认这是 AGENTS「主工作区只运行 `git fetch` 与 `git pull`」的例外。
- [D-002] Q: 是否给调度提示词补 `session_list` 的 `session_id`/`title` 用法？ -> A: 不补。工具用法由上游 README 承担，本仓只保留工具名与调度侧约束。
- [D-003] Q: `docs/known-risks.md` 的覆写对照版本如何写？ -> A: 改为 0.2.0。
- [D-004] Q: 本次递增哪一位版本号？ -> A: patch，`0.4.15` → `0.4.16`。
- [D-005] Q: 是否在真实宿主上做端到端验证？ -> A: 做。

## Review Record

- 2026-12-02 | Decision: Approved | Scope: current full document | Open items: none | Risks: 发版在主工作区产生提交与 tag，是 AGENTS 主工作区约束的例外（D-001）；实机验证用例为一次性脚本；覆写的 `session_create` 依赖 0.2.0 创建流程不变，已核对 `session-ops` 逐字相同

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 升级后调度预设照常加载 (Priority: P1)

维护者把随包安装的 meta-tools 升级到 0.2.0。`SA-调度会话` 仍能启动，工具表与 0.1.8 时一致，调度会话照常派发任务、切换模型、查看预设与列举会话。

**Why priority**: meta-tools 是本插件唯一的运行依赖，升级失败会让调度预设缺少工具。

**Independent Test**: 在真实宿主加载本插件的预设补丁，读取 `SA-调度会话` 的工具表，检查每个工具名只出现一次，且 `session_list` 接受 `session_id` 与 `title`。

**Acceptance Scenarios**:

1. **Given** meta-tools 升级到 0.2.0，**When** 宿主加载 `SA-调度会话`，**Then** 工具表中的工具名集合与 0.1.8 时相同，每个工具名只出现一次。
2. **Given** 一个已注册工作区与若干会话，**When** 调度会话调用 `session_list` 并传入 `title` 片段，**Then** 只返回标题命中的会话。
3. **Given** 一个已注册工作区，**When** 调度会话调用 `session_list` 并传入 `session_id` 片段，**Then** 只返回 id 命中的会话，命中 subagent 时返回它的主会话。
4. **Given** 调度会话派发任务，**When** 调用覆写的 `session_create`，**Then** 仍按普通或复杂任务配置套用模型与预设。

### User Story 2 - 发版走仓库既有流程 (Priority: P1)

维护者合并变更后在主工作区执行一次发布，仓库版本号、归档的 CHANGELOG 与 tag 一致，CI 用 Trusted Publishing 发布新版本。

**Why priority**: 用户要求本次变更随发版交付；版本号、CHANGELOG 与 tag 不一致会让 npm 上出现缺说明的版本。

**Independent Test**: 检查 `package.json` 版本、`changelogs/CHANGE.<version>.md`、git tag 与 npm registry 上的版本一致。

**Acceptance Scenarios**:

1. **Given** 变更已合并到 `main`，**When** 在主工作区执行 `pnpm run release`，**Then** 版本号递增到 `0.4.16`，CHANGELOG 归档到 `changelogs/CHANGE.0.4.16.md`，并推送 commit 与 tag。
2. **Given** `v0.4.16` 已推送，**When** CI 的 `publish` job 运行，**Then** npm registry 上出现同版本且带 provenance。

### Edge Cases

- `pnpm install` 受 release age 限制拒绝 0.2.0 时，`pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 必须先列入 `dsh-plugin-meta-tools@0.2.0`。
- 用户独立安装 meta-tools 0.2.0 并与预设子行同时启用时，同名工具重复注册，行为与升级前一致。
- 发版命令在已发布版本上重复执行时，CI 检测到版本已存在并跳过发布。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: 本插件的运行时依赖 MUST 指向 `dsh-plugin-meta-tools@0.2.0`，并在 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 列出同一版本。
- **FR-002**: `pnpm-lock.yaml` MUST 解析到 `dsh-plugin-meta-tools@0.2.0`。
- **FR-003**: `SA-调度会话` 的 `meta-tools` 子行开关 MUST 保持不变：`session_create` 关闭，其余开启。0.2.0 的工具集与配置键与 0.1.8 相同。
- **FR-004**: 覆写的 `session_create` MUST 保持现有参数与行为，并与 0.2.0 的创建流程一致。
- **FR-005**: 测试 MUST 断言包依赖版本为 `0.2.0`，且预设补丁的 `meta-tools` 开关集合不变。
- **FR-006**: `docs/known-risks.md` 中覆写对照的 meta-tools 版本 MUST 为 0.2.0。
- **FR-007**: `CHANGELOG.md` MUST 记录本次升级，发版时归档到 `changelogs/CHANGE.0.4.16.md`。
- **FR-008**: 发版 MUST 在合并后于主工作区执行 `pnpm run release`，按 patch 递增版本：检查、格式化、递增版本、归档 CHANGELOG、推送 commit 与 tag。
- **FR-009**: 质量门禁 MUST 通过：`pnpm format && pnpm check && pnpm build`。
- **FR-010**: 变更 MUST 在真实宿主上完成端到端验证：`SA-调度会话` 正常装载，`session_list` 支持 `session_id` 与 `title` 筛选。
- **FR-011**: 本插件 MUST NOT 为 `session_list` 增加提示词说明或包装，工具用法由上游文档承担。

### Key Entities

- **meta-tools 行**：`SA-调度会话` 内的子行，按开关注册工作区、会话、模型与预设工具。
- **发布**：`package.json` 版本、`CHANGELOG.md` 条目、`changelogs/CHANGE.<version>.md` 与 git tag 四者一致的交付单元。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `node -p "require('./node_modules/dsh-plugin-meta-tools/package.json').version"` 输出 `0.2.0`。
- **SC-002**: `pnpm check` 与 `pnpm build` 通过。
- **SC-003**: 真实宿主上 `SA-调度会话` 的工具表与升级前一致，`session_list` 接受 `session_id` 与 `title` 并按其筛选。
- **SC-004**: npm registry 上的 `0.4.16` 与仓库 tag、`package.json` 版本一致，且 `changelogs/CHANGE.0.4.16.md` 存在。

## Assumptions

- meta-tools 0.2.0 已在 npm 发布，且与宿主 `@deepseek-ai/*@0.2.2-rc.5` 兼容。
- 0.2.0 只改 `session_list` 的参数与说明，工具集、行配置键与 `session_create` 流程与 0.1.8 相同。
- 本插件源码不读取 `session_list` 的参数，升级不改变本插件的工具实现。