# Quickstart & Verification: 防止调度会话扩大化用户任务

## 前置条件

- 当前位于特性 worktree：`worktrees/097-dispatch-scope-guard`（分支 `fix/097-dispatch-scope-guard`）。
- Node.js >= 24.9，pnpm 11，依赖已安装。

## 验证命令

```bash
pnpm format
pnpm full-check
```

其中 `pnpm full-check` 依次执行：
1. `pnpm run typecheck`（`tsc --noEmit`）
2. `pnpm run lint --diagnostic-level=error`（`biome check .`）
3. `pnpm run test:code --reporter=minimal --silent=passed-only`（含 `tests/sa-dispatch.test.ts`）
4. `pnpm run build`（`tsdown`、`tsc -p tsconfig.build.json` 与 `pnpm run test:dist`）

## 验证场景与预期结果

1. **提示词结构回归**: `SA_DISPATCH_PROMPT` 保持既有 15 个 `##` 小节标题与顺序。
2. **新建任务防扩大化**: `## Start a task` 明确要求 `prompt` 只包含用户原话与任务运行必需事实（路径、环境、链接），且缺失子范围时按原话直接派发、不猜测补全。
3. **重写尺度与四类正反例**: `## Add messages to a task` 收紧重写许可为默认保留原话 + 最小化清晰整理，包含动作升级、范围外扩、擅自加验收项、过度扩写结构四类 `Good` / `Bad` 脱敏英文对照，并完整保留既有调度侧事实禁入清单。
4. **文档与产物一致**: `docs/how-it-works.md`、`docs/known-risks.md`、`CHANGELOG.md` 同步更新；`pnpm full-check` 退出码为 0。
