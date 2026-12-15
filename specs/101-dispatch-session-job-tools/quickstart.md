# Quickstart: 调度会话加入后台任务工具

## 自动化验证

在 worktree 根目录执行：

```sh
pnpm install --frozen-lockfile
pnpm exec vitest run --project code tests/presets-patch.test.ts
pnpm format
pnpm check
pnpm build
```

预期结果：

- `tests/presets-patch.test.ts` 通过，断言 `SA-调度会话` 含 `tool-jobs` 子行且无配置覆盖。
- `pnpm format` 无未格式化文件。
- `pnpm check` 通过类型检查、lint 与源码测试。
- `pnpm build` 通过构建与产物测试。

## 真实宿主验证

前置条件：安装与依赖对齐的 DSH 宿主（0.3.0-rc.1），并准备临时 profile。

1. 在临时 profile 中加载本插件，启用 `SA-调度会话` 预设与必要的飞书桥接配置。
2. 新建或打开使用 `SA-调度会话` 的调度会话，检查工具表：
   - `job_output`、`job_list`、`job_kill` 各出现一次。
   - shell 工具（Windows 为 `pwsh`，其他平台为 `bash`）声明包含 `run_in_background`。
3. 在调度会话启动一条短时间运行的后台命令，例如 `run_in_background: true`，确认返回 job id。
4. 调用 `job_list` 确认任务存在，调用 `job_output` 读取输出，确认任务完成后收到完成通知且 `job_output` 返回最终结果。
5. 再启动一条长时间运行的后台命令，调用 `job_kill`，确认任务终止。
6. 启动一条前台命令并设置较短超时，确认超时后返回 `[still running after <timeoutMs>ms; moved to background job <id>]` 或宿主对应文案，并可继续用 `job_output` 读取。
7. 确认非 `SA-调度会话` 的预设与其他会话行为未变化。

## 文档检查

- `README.md` 提及调度会话支持后台任务工具。
- `docs/how-it-works.md` 与 `docs/known-risks.md` 不再出现 `SA-调度会话` 不含 `tool-jobs` 的陈述。
- `CHANGELOG.md` 在 `Unreleased` 下记录本次变更。
