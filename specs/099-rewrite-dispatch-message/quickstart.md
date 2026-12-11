# Quickstart: 验证调度会话消息剥离元信息与重写规则

## 前置条件

- 在特性 worktree（`worktrees/099-rewrite-dispatch-message`）下执行。
- 依赖已安装（`pnpm install` 无需重跑，本次未改依赖）。

## 验证命令

```sh
pnpm format
pnpm full-check
```

## 验证场景与预期结果

1. **提示词结构与无冲突校验**
   - `SA_DISPATCH_PROMPT` 保留全部 15 个 `##` 小节及原有顺序。
   - 不再包含 `Keep the user's own words by default`、`pass the user's own words straight`、`pass through as they are` 等与重写冲突的措辞。
2. **规则完整性测试（`tests/sa-dispatch.test.ts`）**
   - `## Start a task` 与 `## Add messages to a task` 断言覆盖：调度元信息必删清单、口语重写为清晰书面指令、精确实体保真、转发背景提炼与保留原始飞书 `message_id`、缺失子范围留白、四类反扩大化正反例与「元信息剥离 + 口语重写」双反例对照。
3. **打包与全量门禁**
   - `pnpm format && pnpm full-check`（涵盖 `typecheck`、`lint`、`test:code`、`tsdown` 构建、`test:dist` 产物测试）全部零错误通过。
4. **文档一致性**
   - `docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md` 描述与 `SA_DISPATCH_PROMPT` 完全一致，且全文无内部人名、私有项目名或私有 URL。
