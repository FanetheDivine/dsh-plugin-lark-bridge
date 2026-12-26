# Implementation Plan: 升级插件至 DSH 0.4.0-alpha.2

**Branch**: `feat/115-upgrade-dsh-alpha-2` | **Date**: 2026-12-26 | **Spec**: [spec.md](./spec.md)

## Summary

将 `dsh-plugin-lark-bridge` 全部 `@deepseek-ai/dsh-*` 开发依赖与共享 `cordis`/`cosmokit`/`schemastery` 依赖升级至 `@deepseek-ai/dsh@0.4.0-alpha.2` 对齐版本，完成两项宿主行为适配：监听 `workspace/session-deleted` 及时归档被永久删除的受管会话并投递带 `reason="session_missing"` 的通知，以及在 `NotifyCard` 中改用 `MarkdownText` 的 `textInteractionSource` 属性。随后同步文档与测试，通过 `pnpm format && pnpm run full-check` 与隔离实机验证，合入 PR 并发布新版本。

## Technical Context

**Language/Version**: TypeScript 6.0 / Node.js >= 24.9.0 / React 19.3
**Primary Dependencies**: `@deepseek-ai/dsh-*@0.4.0-alpha.2`, `dsh-plugin-meta-tools@0.2.2`, `@deepseek-ai/cordis@~4.2.2-alpha.4`, `@deepseek-ai/cordis-plugin-{group,include,loader}@~1.2.2-alpha.4`, `@deepseek-ai/schemastery@~3.20.2-alpha.4`
**Storage**: 调度工作区状态文件（`message-task-status.json`、`archive-notices.json`、`task-logs/*.jsonl`、`dispatch-notes.json`、`workspaces.json`）与 `state.json`
**Testing**: Vitest 4（`pnpm test:code` 纯 Node 单测 + `pnpm test:dist` 产物测试）、Biome、TypeScript `tsc`、隔离实机测试（`.dsh/skills/real-device-test` + Playwright）
**Target Platform**: DeepSeek Harness (`0.4.0-alpha.2`) Node Host + Web/Desktop Client
**Project Type**: DSH Plugin (`dist/index.mjs`, `dist/client.js`, `dist/lark-super-agent.mjs`, `dist/sa-dispatch.mjs`)
**Performance Goals**: 保持现有事件注入与打包性能基线，批量处理 `workspace/session-deleted` 时顺序复用既有单会话串行写锁
**Constraints**: 遵循依赖版本单一解析约束、`external` 共享实例边界、`pnpm format && pnpm run full-check` 门禁以及四重隔离实机测试约束
**Scale/Scope**: 涉及依赖清单（3 文件）、服务端与客户端源码（7 文件）、单元测试（6 文件）、文档与变更记录（4 文件）

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

1. **原则 I（宿主依赖版本）**：全部 `@deepseek-ai/dsh-*` 锁定为 `0.4.0-alpha.2`，`cordis`/`cosmokit`/`schemastery` 对齐 `@deepseek-ai/dsh@0.4.0-alpha.2`，全部新发布条目列入 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`，并通过 `tests/dependency-versions.test.ts` 与 `pnpm peers check` 校验。— **合规**
2. **原则 II（测试原则 — 五项条款）**：
   - **范围**：仅覆盖依赖版本、打包内容、服务端删除生命周期与通知格式化逻辑，不测静态文案/脚本/CSS 字面值。— **合规**
   - **单元测试**：纯 Node 环境运行，待测函数边界清单：
     - `ArchiveNotice` 序列化与 `taskSessionArchived`：`reason` 省略与 `'session_archived'` 输出不含 `reason` 属性，`'session_missing'` 输出 `reason="session_missing"` 且特殊字符经 XML 转义；`readArchiveNotices` / `appendArchiveNotice` 兼容无 `reason` 的历史记录与含非法 `reason` 值的过滤边界。
     - `SuperAgentService.notifyDeleted`：存在未结束任务时以 `session_missing` 结束任务并写入 `reason: 'session_missing'` 通知；`workspaceRoot` 为 `null`、会话无未结束任务、重复调用（幂等跳过）与底层存储异常捕获记日志不抛错。
     - `applyManagedSessions` 的 `workspace/session-deleted` 监听：合法多 `sessionIds` 依次调用 `notifyDeleted`；非对象载荷、`sessionIds` 非数组、空字符串、非字符串元素安全跳过；`notifyDeleted` 异步拒绝时记告警。
     - `TaskLogInjector.build`：未消费的 `reason: 'session_missing'` 通知注入 `<task_session_archived ... reason="session_missing"/>` 并在下次扫描按 `id` 去重及清理。
   - **确定性**：测试使用依赖注入桩、固定 `now` 回调与临时目录，无宿主探针或真实短延时。— **合规**
   - **隔离实机验证**：涉及前端 `NotifyCard`、宿主依赖升级与插件装载，执行四重隔离 `@deepseek-ai/dsh@0.4.0-alpha.2` 实机测试，覆盖：
     - A1 隔离装载（`0.4.0-alpha.2` 版本对齐、三行激活、dist 哈希一致）
     - B1-B4 后端链路（`lark_notify` 可见性、配置热更新、`SA-调度会话` 预设、同源路由）
     - C1-C5 前端交互（对话冒烟、插件页、主行与调度行配置页交互与保存、控制台零报错）
   - **发布回归与升级提醒**：`package-pack` + `dist-freshness` 全通；交付报告明确提示目标版本 `0.4.0-alpha.2` 的实机测试结论。— **合规**
3. **原则 III（文档结构）**：同步更新 `docs/known-risks.md`、`docs/development.md`、`docs/dispatch-signals.md` 与 `CHANGELOG.md`，每条信息归属单一技术文档。— **合规**
4. **原则 IV（质量门禁）**：交付与合入前执行 `pnpm format && pnpm run full-check`。— **合规**
5. **原则 V（公开引用）**：代码、文档与 `specs/` 仅引用公网 URL 与仓库内相对路径。— **合规**
6. **原则 VI（前端 UI 风格）**：复用 `MarkdownText` 原生 `textInteractionSource` 能力，保持与宿主一致的文本交互与样式。— **合规**
7. **原则 VII（脚本输出克制）**：沿用现有已收敛的 `.specify/scripts/` 与 `.dsh/skills/real-device-test/scripts/`，不新增冗余输出脚本。— **合规**

## Project Structure

### Documentation (this feature)

```text
specs/115-upgrade-dsh-alpha-2/
├── spec.md
├── research.md
├── plan.md
├── data-model.md
├── quickstart.md
├── contracts/
│   └── host-compat.md
└── tasks.md
```

### Source Code (repository root)

```text
package.json                               # 升级 dsh-* 至 0.4.0-alpha.2，同步 cordis/schemastery 版本
pnpm-workspace.yaml                        # 同步 minimumReleaseAgeExclude 清单
pnpm-lock.yaml                             # 更新依赖解析锁文件
src/
├── client/
│   └── notify-card.tsx                    # 向 MarkdownText 传入 textInteractionSource，移除外层重复标记
├── lark-super-agent/
│   ├── api.ts                             # LarkSuperAgentService 新增 notifyDeleted，补充删除原因类型
│   ├── archive-notices.ts                 # ArchiveNotice 增加可选 reason 字段并校验合法值
│   ├── blocks.ts                          # taskSessionArchived 支持可选 reason="session_missing"
│   ├── service.ts                         # SuperAgentService 实现 notifyDeleted
│   └── managed/
│       ├── index.ts                       # 监听 workspace/session-deleted 并批量调用 notifyDeleted
│       └── task-log-injector.ts           # 将 notice.reason 透传给 taskSessionArchived
└── sa-dispatch/
    └── prompt.ts                          # 补充 reason="session_missing" 语义与不可使用 session_restore 的引导
tests/
├── archive-notices.test.ts                # 补充 reason 字段读写与非法值过滤用例
├── lark-super-agent-blocks.test.ts        # 补充 taskSessionArchived 的 reason="session_missing" 序列化用例
├── lark-super-agent-index.test.ts         # 补充 workspace/session-deleted 批量与异常载荷过滤用例
├── lark-super-agent-service.test.ts       # 补充 notifyDeleted 正常、幂等与异常边界用例
├── managed-task-log.test.ts               # 补充带 reason="session_missing" 通知注入与去重清理用例
├── sa-dispatch.test.ts                    # 补全 mock 服务 notifyDeleted 方法
├── sa-dispatch-notes.test.ts              # 补全 mock 服务 notifyDeleted 方法
└── tool-schema.test.ts                    # 补全 mock 服务 notifyDeleted 方法
docs/
├── development.md                         # 更新标准预设快照版本号说明
├── dispatch-signals.md                    # 补充 workspace/session-deleted 触发重要信号路径说明
└── known-risks.md                         # 更新宿主版本 0.4.0-alpha.2、压缩策略变化与删除通知说明
CHANGELOG.md                               # 增加 Unreleased 升级条目
```

**Structure Decision**: 保持现有插件单包与四入口构建布局，直接在原有模块内扩展删除事件处理、前端文本选区属性与版本配置。

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
| --- | --- | --- |
| `speckit-worktree-finish` 步骤 7 要求由审核者合并 PR，本次由 Agent 直接执行 PR 合并与 `pnpm run release` | 用户明确指示「自行推进：修复兼容问题、做实机测试保证功能正常，合并 PR，然后 release」 | 保留未合并 PR 会中断用户指定的完整交付与发版流程（依据宪章 Governance 用户明确要求优先于流程默认条款，理由：用户要求） |
