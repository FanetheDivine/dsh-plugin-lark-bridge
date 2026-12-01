# Research: 采用 meta-tools 0.1.8 的模型与预设工具

**Feature**: `specs/084-meta-tools-upgrade/spec.md` | **Date**: 2026-12-01

## R-001 0.1.8 相对 0.1.7 的差异

- Decision: 只做依赖升级并删除本插件的两个同名工具，`session_create` 覆写保持不变。
- Rationale: 对照发布的 `dsh-plugin-meta-tools@0.1.8` tarball 与 0.1.7，`dist/index.mjs` 新增 `model-tools` 与 `preset-tools` 两个模块，`session-ops.d.ts` 逐字未变；上游 changelog 的 0.1.8 条目只列 `list_models`、`session_model`、`list_presets` 三项新增与配置页分组。
- Alternatives Considered: 继续保留本插件实现并在补丁里关闭上游同名工具。被否：两份实现随上游升级漂移，且上游 spec 027 的 SC-004 已把「本插件关掉同名工具、不保留自己实现」定为交付目标。

## R-002 同名工具注册冲突

- Decision: 删除 `src/sa-dispatch/list-models.ts` 与 `src/sa-dispatch/session-model.ts`，`sa-dispatch` 只注册 `session_create` 与七个调度专属工具。
- Rationale: 宿主工具表同一作用域内重名注册会让后注册者失败，`sa-dispatch` 的注册包在 `try` 中，失败时整组工具（含 `session_create`）都不注册。工具名唯一是预设能装载的前提。
- Alternatives Considered: 用 `tools.restrict` 收窄。被否：`tools.restrict` 只作用于全局与祖先工具，对同作用域工具无效。

## R-003 开关键名

- Decision: 补丁里模型切换开关写 `session_switch_model`，工具名仍是 `session_model`。
- Rationale: 上游 `TOOL_CONFIG_KEYS` 把 `session_model` 映射到 `session_switch_model`，因为 `session_model` 已被「新建会话默认模型」的配置键占用。写成 `session_model: true` 会被当成默认模型字符串并触发成对校验错误。
- Alternatives Considered: 省略该键，依赖默认 `true`。被否：见 R-004。

## R-004 补丁开关写法

- Decision: `meta-tools` 行显式写出十四个开关。
- Rationale: 现有补丁逐项写明，`tests/presets-patch.test.ts` 用 `toEqual` 断言整份配置，缺省值变化时能立即发现（D-003）。
- Alternatives Considered: 只写关闭项。被否：上游新增开关时测试与补丁同时静默变化。

## R-005 提示词指引

- Decision: 在 `SA_DISPATCH_PROMPT` 的「Start a task」段增加一句：用户按名称指定预设时先读 `list_presets` 取 id，再传给 `session_create` 的 `agent_preset`。
- Rationale: 预设 id 不可猜；「Change a session's model」段已有「用户只报模型名时先读 `list_models`」的同类指引（D-002）。
- Alternatives Considered: 不改提示词。被否：`list_presets` 对调度会话不可见，模型仍只能猜。

## R-006 文档归属

- Decision: `docs/how-it-works.md` 的预设组成表与子行说明只写工具名；`session_model` 的实现细节从该文档与 `docs/known-risks.md` 移除，只保留调度侧约束，例如切换从下一步生效、需要先读 `list_models`。
- Rationale: 宪章原则 III 要求每条信息只有一个归属文档；三个工具的行为由 `dsh-plugin-meta-tools` 的 README 承担（D-004）。
- Alternatives Considered: 在本仓继续完整描述。被否：两份描述会随上游发布漂移。

## R-007 覆写与上游版本的对照

- Decision: `docs/known-risks.md` 的对照说明改为「覆写的 `session_create` 与 meta-tools 0.1.8 的创建流程一致」，并在升级时对照。
- Rationale: 0.1.8 未改 `session_create`，原条目指向 0.1.7 已过期。

## R-008 测试同步

- Decision: 删除 `tests/list-models.test.ts` 与 `tests/session-model.test.ts`；更新 `tests/sa-dispatch.test.ts` 的注册断言与提示词断言、`tests/presets-patch.test.ts` 的十四键断言、`tests/package-pack.test.ts` 的依赖版本断言。
- Rationale: 宪章原则 II 要求测试同步；被删测试覆盖的行为改由上游包承担，本仓保留「不注册同名工具」的断言即可。
- Alternatives Considered: 保留测试并改为导入上游包内部模块。被否：上游只发布 `dist/index.mjs` 汇总产物，内部模块路径不作为稳定接口。

## R-009 实机验证

- Decision: 在真实 DSH 宿主加载本插件后读取 `SA-调度会话` 的工具表，确认 `list_models`、`session_model`、`list_presets`、`session_create` 各出现一次，并确认 `session_create` 仍套用任务模型。
- Rationale: 同名注册冲突与预设装载只在宿主内暴露（D-006）。
- Alternatives Considered: 只用单元测试。被否：模拟 `ctx` 无法覆盖宿主真实工具表。

## R-010 版本与变更记录

- Decision: 只增加 `CHANGELOG.md` 的 `Unreleased` 条目，不改 `package.json` 版本号。
- Rationale: `release` 脚本统一执行 `npm version patch`（D-005）。