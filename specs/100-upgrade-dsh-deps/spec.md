# Feature Specification: 升级 DSH 依赖并规范传递 peer 依赖

**Feature Branch**: `chore/100-upgrade-dsh-deps`

**Created**: 2026-12-12

**Status**: Approved

**Input**: User description: "要求将 dsh 依赖升级到最新版本。注意：本插件依赖 meta-tools 的 npm 包，meta-tools 已经升级（dsh-plugin-meta-tools 已发 0.2.1，其依赖为 DSH 0.3.0-rc.1）。升级时同样注意传递 peers 依赖（cordis-plugin-include/group、cosmokit 这类），并改文档或宪法把该要求写进去。要求实机测试，可自行合并收尾、合并 PR。"

**变更类别**: 插件变更

## Open Decisions

无。

## Clarifications

### Session 2026-12-12

- [D-001] Q: 目标版本是否确认将全部 `@deepseek-ai/dsh-*` 升至 `0.3.0-rc.1`、`dsh-plugin-meta-tools` 升至 `0.2.1`，并同步将 `react`/`react-dom` 及对应 `@types` 升至 `^19.3.1` / `~19.3.0`？ -> A: 全部对齐 `0.3.0-rc.1`、`dsh-plugin-meta-tools@0.2.1` 与 React 19（`^19.3.1` / `~19.3.0`）。

### Session 2026-12-13

- [D-002] Q: 「升级 DSH 依赖时同步检查与对齐传递 peer 依赖（如 `cordis-plugin-include`、`cordis-plugin-group`、`cosmokit`）」这一规则写入何处？ -> A: 写入 `.specify/memory/constitution.md` 原则 I，并在 `docs/` 文档中只放链接引用。
- [D-003] Q: PR 合并并清理 worktree 后，是否还需在主工作区执行 `pnpm run release` 发布 npm 新版本？ -> A: 合并 PR 后在主工作区执行 `pnpm run release`，按 patch 发布 `0.4.23`。该操作沿用 `090-meta-tools-020-upgrade` 的用户确认例外，允许在主工作区 `main` 生成发版提交与 tag。
- [D-004] Q: 面对 `@deepseek-ai/dsh@0.3.0-rc.1` 的 4 项破坏性接口与导出变化，如何处理？ -> A: 在本任务中按最小变更同步适配源码、测试夹具与补充 `devDependencies`：用 `AgentToolRegistry` 替代 `ctx.tools.register` 的 `{ when }` 参数；`ModelCatalogModel` 改从 `@deepseek-ai/dsh-api-settings-controller/types` 导入并补齐 3 个 `0.3.0-rc.1` 客户端开发依赖；透传 `useMobile` 与 `useDocumentPortal` 至 `ModelSelect`；同步 `tests/support/primitives.ts` 至 `src/client/` 目录布局。
- 探索发现：`dsh-plugin-meta-tools@0.2.1` 的工具集、行配置键与 `session_create` 流程与 `0.2.0` 一致；`@deepseek-ai/cordis@4.2.0`、`@deepseek-ai/cordis-plugin-include@1.2.0`、`@deepseek-ai/cordis-plugin-group@1.2.0`、`@deepseek-ai/cordis-plugin-loader@1.2.0`、`@deepseek-ai/cosmokit@1.10.0` 与 `@deepseek-ai/schemastery@3.20.0` 均于 `2026-12-12` 发布。

## Review Record

- 2026-12-13 | Decision: Approved | Scope: current full document | Open items: none | Risks: 主工作区 main 执行 pnpm run release 产生提交与 tag，是 AGENTS 主工作区约束的例外（D-003）；实机测试在隔离的 0.3.0-rc.1 宿主实例执行
- 2026-12-13 | Decision: Approved | Scope: current full document（按用户指令修订 D-004 为同步适配 0.3.0-rc.1 破坏性接口变化，并授权免复审直接推进至门禁、实机测试、合并与发版 0.4.23） | Open items: none | Risks: 同上；动态工具可见性由 `{ when }` 迁移至 `AgentToolRegistry`，需在真实 `0.3.0-rc.1` 宿主验证无时序遗漏

## User Scenarios & Testing *(mandatory)*

### User Story 1 - 对齐 0.3.0-rc.1、传递 peer 依赖与适配接口 (Priority: P1)

维护者将本插件的 `dsh-plugin-meta-tools` 升级到 `0.2.1`，将全部 `@deepseek-ai/dsh-*` 依赖对齐到 `0.3.0-rc.1`，将 React 对齐到 19，对齐 `cordis`/`cosmokit` 等传递 peer 依赖，并同步适配 `0.3.0-rc.1` 的四项接口与目录变化。

**Why priority**: 宿主依赖、传递 peer 依赖与接口调用方式保持一致，才能在共享同一份宿主与 Cordis 运行时实例时正常编译、打包与运行。

**Independent Test**: 检查 `package.json`、`pnpm-workspace.yaml`、`pnpm-lock.yaml` 与 `pnpm peers check` 结果，确认无版本分裂或未满足 peer，并运行质量门禁与打包测试。

**Acceptance Scenarios**:

1. **Given** 目标版本为 `@deepseek-ai/dsh@0.3.0-rc.1`、`dsh-plugin-meta-tools@0.2.1` 与 React 19，**When** 更新依赖清单、工作区排除列表与锁文件，**Then** 全部 `@deepseek-ai/dsh-*` 依赖锁定 `0.3.0-rc.1`，`cordis` 与 `cosmokit` 等传递 peer 依赖与目标版本 DSH 一致，`pnpm peers check` 无告警。
2. **Given** 已适配 `AgentToolRegistry`、`ModelCatalogModel` 导入、`useMobile`/`useDocumentPortal` 透传与 `ui-primitives/src/client/` 路径，**When** 执行质量门禁与构建测试，**Then** 类型检查、代码检查、单元测试与构建产物测试全部通过。

---

### User Story 2 - 沉淀传递 peer 依赖对齐规则 (Priority: P1)

维护者在项目宪章原则 I 中明确升级 DSH 依赖时同步检查与对齐传递 peer 依赖的硬约束，并在开发者文档与已知风险文档通过链接引用该规则。

**Why priority**: 明确记录传递 peer 依赖约束后，后续升级 DSH 时可按统一依据核对 `cordis-plugin-include`、`cordis-plugin-group`、`cosmokit` 等依赖。

**Independent Test**: 检查 `.specify/memory/constitution.md`、相关 `docs/` 文档与版本一致性测试，确认约束表达清晰且符合单一归属规则。

**Acceptance Scenarios**:

1. **Given** 宪章原则 I 定义宿主依赖版本对齐规则，**When** 补充传递 peer 依赖对齐要求并递增宪章版本，**Then** 宪章明确列出 `cordis` 子包、`cosmokit` 等传递 peer 依赖的对齐与发布年龄排除规则。
2. **Given** 宪章原则 I 已更新，**When** 核对 `docs/known-risks.md`、`docs/development.md` 与 `docs/how-it-works.md`，**Then** 规则文档通过链接引用宪章原则 I，遵守单一归属规则。

---

### User Story 3 - 实机测试、合并 PR 与发布 0.4.23 (Priority: P1)

维护者在真实 `0.3.0-rc.1` DSH 宿主上完成端到端实机测试，验证插件装载、`SA-调度会话` 预设、飞书桥接、动态工具可见性与前端配置页正常，随后合并 PR、清理 worktree 并在主工作区执行 patch 发版 `0.4.23`。

**Why priority**: 依赖升级、传递 peer 依赖与工具注册机制变化直接影响宿主装载与运行时协同，必须通过真实宿主验证后合并并发布。

**Independent Test**: 在 `0.3.0-rc.1` 真实 DSH 宿主启用本插件，验证插件装载、动态工具可见性、预设工具表与浏览器 GUI 交互，随后检查 `main` 合并、`v0.4.23` tag、`changelogs/CHANGE.0.4.23.md` 与 npm registry 版本。

**Acceptance Scenarios**:

1. **Given** 构建产物已安装到 `0.3.0-rc.1` 真实 DSH 宿主，**When** 启动宿主并加载插件与 `SA-调度会话` 预设，**Then** 插件正常就绪，`lark_notify` 与 `send_report` 按会话身份正确显隐。
2. **Given** 插件在真实宿主运行中，**When** 打开浏览器 GUI 的插件配置页并操作模型选择与会话，**Then** React 19 下界面渲染与交互正常，无控制台错误。
3. **Given** 检查与实机测试通过，**When** 推送分支、合并 PR 并清理 worktree，**Then** 变更合入 `main` 且工作区整洁。
4. **Given** 变更已合入 `main`，**When** 在主工作区执行 `pnpm run release`，**Then** 版本号递增到 `0.4.23`，CHANGELOG 归档到 `changelogs/CHANGE.0.4.23.md`，并完成推送与 CI 发布。

### Edge Cases

- `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` 遗漏新发布的 `@deepseek-ai/*` 或传递依赖版本时，`pnpm install` 会被发布年龄限制拦截。
- 传递 peer 依赖在锁文件中出现多版本或残留旧版本时，`pnpm peers check` 报错且运行时可能产生多份 Cordis 或插件实例。
- 桥接会话与调度会话在 `agent/created` 之后状态发生变更时，`AgentToolRegistry` 在 `agent/pre-step` 与创建回调同步更新可见性，保证不遗漏。
- 本机全局 `dsh` 为 `0.2.2-rc.5`，实机测试需要安装隔离的 `0.3.0-rc.1` 宿主环境并保持全局安装不变。

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `package.json` MUST 将 `dsh-plugin-meta-tools` 升级为 `0.2.1`，将全部 28 个 `@deepseek-ai/dsh-*` 依赖（含新增的 `@deepseek-ai/dsh-api-settings-controller`、`@deepseek-ai/dsh-client-ui-responsive`、`@deepseek-ai/dsh-util-text-search`）锁定为 `0.3.0-rc.1`，将 `cordis`、`cordis-plugin-loader`、`schemastery` 对齐到 `@deepseek-ai/dsh@0.3.0-rc.1` 声明的版本，并将 `react`、`react-dom` 及对应 `@types` 升级到 `^19.3.1` 与 `~19.3.0`。
- **FR-002**: 项目依赖与锁文件 MUST 核对并对齐 `@deepseek-ai/dsh@0.3.0-rc.1` 的全部传递 peer 依赖，包括 `@deepseek-ai/cordis-plugin-include`、`@deepseek-ai/cordis-plugin-group`与 `@deepseek-ai/cosmokit`，确保 `pnpm peers check` 通过。
- **FR-003**: `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` MUST 列出本次升级涉及的全部 `@deepseek-ai/dsh-*`、`dsh-plugin-meta-tools@0.2.1` 及受发布年龄限制的传递依赖确切版本。
- **FR-004**: `pnpm-lock.yaml` MUST 重新解析并与声明的依赖版本及传递 peer 依赖保持一致，无旧版本残留。
- **FR-005**: `.specify/memory/constitution.md` 原则 I MUST 补充升级 DSH 时同步检查与对齐传递 peer 依赖的要求并递增宪章版本，相关 `docs/` 文档通过链接引用该规则。
- **FR-006**: `docs/known-risks.md` 中的宿主版本与覆写对照版本 MUST 更新为 `0.3.0-rc.1` 与 `0.2.1`，`docs/how-it-works.md` 同步反映动态工具可见性机制。
- **FR-007**: 插件源码与测试 MUST 按 `0.3.0-rc.1` 接口完成最小适配：使用 `AgentToolRegistry` 控制 `lark_notify` 与 `send_report` 的按会话可见性、更新 `ModelCatalogModel` 导入路径、向 `ModelSelect` 透传 `useMobile` 与 `useDocumentPortal`，并更新 `tests/support/primitives.ts` 与测试夹具。
- **FR-008**: `CHANGELOG.md` MUST 记录本次升级、接口适配与规范更新，并在合并后按 patch 发版归档到 `changelogs/CHANGE.0.4.23.md`。
- **FR-009**: 变更完成后 MUST 通过代码质量检查、类型检查、单元测试、构建及打包产物测试。
- **FR-010**: 变更 MUST 在 `0.3.0-rc.1` 真实 DSH 宿主上完成前后端实机端到端测试并记录验证结果。
- **FR-011**: 验收通过后流程 MUST 完成 PR 创建、CI 等待、PR 合并、worktree 清理，并在主工作区 `main` 执行 `pnpm run release` 发布 `0.4.23`。

### Key Entities

- **宿主对齐依赖集**：`dsh-plugin-meta-tools@0.2.1`、28 个 `@deepseek-ai/dsh-*@0.3.0-rc.1`、React 19 及 `@deepseek-ai/dsh@0.3.0-rc.1` 的直接与传递 peer 依赖集合。
- **按会话工具注册表**：基于 `@deepseek-ai/dsh-tools/pipeline` 的 `AgentToolRegistry`，负责按 Agent 动态暴露或隐藏 `lark_notify` 与 `send_report`。
- **发布年龄排除列表**：`pnpm-workspace.yaml` 中允许安装新发布包的确切 `<包名>@<版本>` 清单。
- **宪章原则 I**：定义 `@deepseek-ai/*`、传递 peer 依赖对齐与发布年龄排除规则的项目硬约束。
- **发布交付单元**：`package.json` 版本 `0.4.23`、`changelogs/CHANGE.0.4.23.md`、git tag `v0.4.23` 与 npm registry 同名版本。

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `package.json` 与 `pnpm-lock.yaml` 中全部 `@deepseek-ai/dsh-*` 为 `0.3.0-rc.1`、`dsh-plugin-meta-tools` 为 `0.2.1`、React 为 19、传递 peer 依赖与 `@deepseek-ai/dsh@0.3.0-rc.1` 一致且无旧版本残留，`pnpm peers check` 退出码为 0。
- **SC-002**: `.specify/memory/constitution.md` 原则 I 已写入传递 peer 依赖对齐要求并更新版本号，引用文档符合单一归属规则。
- **SC-003**: `pnpm format && pnpm check && pnpm build` 退出码为 0。
- **SC-004**: `0.3.0-rc.1` 真实 DSH 宿主前后端实机测试通过，插件装载、动态工具显隐、核心桥接/调度流程与配置页渲染可用。
- **SC-005**: PR 合并至 `main` 且功能 worktree 已清理，`v0.4.23` 发布流程完成。

## Assumptions

- npm registry 上 `@deepseek-ai/dsh@0.3.0-rc.1`、`dsh-plugin-meta-tools@0.2.1` 及配套 `cordis`、`cosmokit`、`schemastery` 包均可正常解析安装。
- `real-device-test` 脚本可通过 `RDT_DSH_VERSION=0.3.0-rc.1` 在本地隔离目录安装 `0.3.0-rc.1` 宿主执行实机测试，同时保持全局 `0.2.2-rc.5` 不变。
- GitHub 仓库权限允许自动创建并合并 PR，且 CI Trusted Publishing 可正常发布 `0.4.23`。
