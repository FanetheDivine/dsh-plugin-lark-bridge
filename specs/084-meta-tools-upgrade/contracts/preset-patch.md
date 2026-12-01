# Contract: SA-调度会话 工具与预设补丁

**Feature**: `specs/084-meta-tools-upgrade/spec.md` | **Date**: 2026-12-01

## 预设补丁

`cordis.patch.yml` 插入三行：

```text
dsh-plugin-lark-bridge        # 主行
lark-super-agent              # 调度服务行
preset-sa-dispatch            # SA-调度会话
```

`preset-sa-dispatch` 的子行顺序固定：11 个基础工具、压缩组、`meta-tools`、`sa-dispatch`。

## meta-tools 子行配置契约

```yaml
- id: meta-tools
  name: dsh-plugin-meta-tools
  config:
    workspace_list: true
    workspace_create: true
    workspace_remove: true
    workspace_rename: true
    session_list: true
    session_get: true
    session_create: false
    session_stop: true
    session_send: true
    session_pin: true
    session_archive: true
    list_models: true
    session_switch_model: true
    list_presets: true
```

约束：

- 键集 MUST 恰为上游 0.1.8 的十四个开关，顺序与上游 `TOOL_NAMES` 一致。
- `session_create` MUST 为 `false`。

## sa-dispatch 注册契约

`apply` 注册的工具名集合 MUST 恰为：

```text
task_update, task_end, session_manage, session_unmanage, session_restore,
workspace_note_set, workspace_note_remove, session_create
```

- `session_create` 只在宿主提供 `sessionController` 时注册，注册失败记一条 `warn`。
- 不注册 `list_models`、`session_model`、`list_presets`。

## 提示词契约

`SA_DISPATCH_PROMPT` 的「Start a task」段 MUST 含一句：用户按名称指定预设时先读 `list_presets` 取 id，再传给 `session_create` 的 `agent_preset`。

## 依赖契约

- `package.json` 的 `dependencies["dsh-plugin-meta-tools"]` MUST 为 `0.1.8`。
- `pnpm-workspace.yaml` 的 `minimumReleaseAgeExclude` MUST 含 `dsh-plugin-meta-tools@0.1.8`。