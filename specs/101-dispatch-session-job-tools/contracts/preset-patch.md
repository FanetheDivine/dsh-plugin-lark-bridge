# Contract: 预设补丁中的后台任务子行

## `SA-调度会话` 子行列表

`cordis.patch.yml` 中 `preset-sa-dispatch.config.plugins` 的顺序为：

1. `persona`
2. `agent-instructions`
3. `time-context`
4. `tool-bash`
5. `tool-pwsh`
6. `tool-fs`
7. `tool-fs-search`
8. `tool-jobs`
9. `tool-web`
10. `skill-filesystem`
11. `tool-skill`
12. `compaction`
13. `meta-tools`
14. `sa-dispatch`

## `tool-jobs` 声明

```yaml
- id: tool-jobs
  name: '@deepseek-ai/dsh-tool-jobs'
```

- 声明 MUST 与 `tests/support/standard-preset.yml` 中 `tool-jobs` 子行一致。
- 子行 MUST NOT 包含 `config`、`disabled` 或其他覆盖字段。
- 现有 `tool-bash`、`tool-pwsh` 平台条件、`compaction` 配置、`meta-tools` 开关与 `sa-dispatch` 子行保持不变。

## 宿主可见结果

- `SA-调度会话` 工具表包含 `job_output`、`job_list`、`job_kill` 各一次。
- 宿主提供 jobs 服务时，调度会话的 shell 工具声明包含 `run_in_background`。
- 后台任务完成通知、等待超时与输出内联沿用宿主默认。
