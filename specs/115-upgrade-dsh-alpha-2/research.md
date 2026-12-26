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
- `src/lark-super-agent/managed/index.ts` 当前仅监听 `workspace/session-archived`，尚未监听 `0.4.0-alpha.2` 新增的 `workspace/session-deleted` 事件，该事件载荷为 `{ sessionIds }`，永久删除会话时不触发 `workspace/session-archived`。
- `src/client/notify-card.tsx` 当前在外层容器挂载 `data-text-interaction-source=""`，未向 `MarkdownText` 传入 `0.4.0-alpha.2` 新增的 `textInteractionSource` 属性。
- `docs/known-risks.md`、`docs/development.md` 与 `docs/dispatch-signals.md` 仍记录 `0.4.0-alpha.1` 版本说明与仅含归档事件的通知说明。
- `@deepseek-ai/dsh@0.4.0-alpha.2` 声明核心共享依赖为 `@deepseek-ai/cordis@~4.2.2-alpha.4`、`@deepseek-ai/cordis-plugin-loader@~1.2.2-alpha.4`、`@deepseek-ai/cordis-plugin-include@~1.2.2-alpha.4`、`@deepseek-ai/schemastery@~3.20.2-alpha.4`，以及 `@deepseek-ai/cosmokit@~1.10.2-alpha.4`；`dsh-plugin-meta-tools` 最新版仍为 `0.2.2`。
- `.specify/constitution.md` 原则 I、II、IV、V、VI、VII 约束依赖对齐、函数边界单测、四重隔离实机测试、`pnpm format && pnpm run full-check` 门禁与公开引用规则。

## Technical Decisions

### Decision 1: 依赖版本与 `minimumReleaseAgeExclude` 对齐方式

- **Decision**: 将 `package.json` 全部 `@deepseek-ai/dsh-*` 锁定为 `0.4.0-alpha.2`，`@deepseek-ai/cordis` 升级为 `~4.2.2-alpha.4`，`@deepseek-ai/cordis-plugin-{group,include,loader}` 升级为 `~1.2.2-alpha.4`，`@deepseek-ai/schemastery` 升级为 `~3.20.2-alpha.4`，并在 `pnpm install` 生成 `pnpm-lock.yaml` 后把锁文件中解析出的全部 `@deepseek-ai/*` 新包名及版本精确写入 `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude`。
- **Rationale**: 完全对齐 `@deepseek-ai/dsh@0.4.0-alpha.2` 宿主版本，满足 `.specify/constitution.md` 原则 I 与 `tests/dependency-versions.test.ts` 的单一版本约束。
- **Alternatives considered**: 仅更新直接引用的少数字段会导致 `pnpm-lock.yaml` 版本分裂或受 `minimumReleaseAge` 阻断安装。

### Decision 2: `workspace/session-deleted` 处理策略与通知格式

- **Decision**: 在 `src/lark-super-agent/managed/index.ts` 增加 `workspace/session-deleted` 监听，遍历 `payload.sessionIds` 中非空字符串并调用 `service.notifyDeleted(sessionId)`；`notifyDeleted` 将对应未结束任务以 `session_missing` 归档，并写入带 `reason: 'session_missing'` 的 `ArchiveNotice`；`taskSessionArchived` 在 `reason === 'session_missing'` 时输出 `reason="session_missing"` 属性，其余情形保持原有属性集合。
- **Rationale**: 任务立即从 `message-task-status.json` 归档为 `session_missing`，使 `session_restore` 准确区分不可恢复的已删除会话，同时沿用 `archive-notices.json` 与 `<task_session_archived>` 重要信号管道，无需引入破坏性的新 XML 块名即可向调度会话传递不可恢复语义。
- **Alternatives considered**: 仅依赖 `pruneTasks()` 惰性清理会导致被删除会话的任务长期处于进行中状态；新增独立 `<task_session_deleted>` 块名则会增加注入解析与多处文档维护面。

### Decision 3: `NotifyCard` 的 `textInteractionSource` 迁移

- **Decision**: 将 `data-text-interaction-source` 从 `src/client/notify-card.tsx` 外层 `.dsh-lark-notify-body` 移到 `<MarkdownText text={text} labels={labels} variant="compact" textInteractionSource />`。
- **Rationale**: 避免内外双层 `[data-text-interaction-source]` 嵌套导致宿主选区逻辑跳过内层，同时启用 `0.4.0-alpha.2` `MarkdownText` 的链接防拖拽与本地文件链接元数据还原。
- **Alternatives considered**: 保留外层容器标记会导致通知卡片内拖拽链接或选区引用文件链接失去 `MARKDOWN_NODE_META` 元数据。

### Decision 4: `SA-调度会话` 压缩配置保持现状

- **Decision**: `cordis.patch.yml` 中 `SA-调度会话` 的 `compaction-basic` 配置保持 `thresholdRatio: 0.2`、`retainTail: true`、`retainRatio: 0.05`，仅在 `docs/known-risks.md` 记录 `0.4.0-alpha.2` 的阈值计算与先摘要后修剪行为变化。
- **Rationale**: 现有配置字段与 `0.4.0-alpha.2` 完全兼容，常规模型窗口下 20% 触发点不变。
- **Alternatives considered**: 修改 `thresholdRatio` 会改变既定调度会话上下文预算，无业务收益。
