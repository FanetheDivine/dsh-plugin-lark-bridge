# Research: 调度会话加入后台任务工具

## 1. 宿主 `tool-jobs` 的能力与声明

- **Decision**: 在 `SA-调度会话` 预设中声明 `id: tool-jobs`、`name: '@deepseek-ai/dsh-tool-jobs'` 子行，不写 `config`，声明与宿主标准预设一致。
- **Rationale**: 宿主包 `@deepseek-ai/dsh-tool-jobs@0.3.0-rc.1` 注册 `job_output`、`job_list`、`job_kill`，附加后台任务系统提示词段并处理完成通知；`dsh-tool-bash` 与 `dsh-tool-pwsh` 在 jobs 服务存在时开放 `run_in_background`，前台命令超时后转交后台任务。声明一个子行即可完整获得 D-001 要求的能力。
- **Alternatives Considered**:
  - 自实现 `job-*` 工具：重复宿主能力并随宿主版本漂移，放弃。
  - 关闭 shell 的 `run_in_background`：与 D-001 的完整启用决定冲突，放弃。
  - 写 `completionDelivery: quiet` 等配置：与 D-002 的沿用宿主默认决定冲突，放弃。

## 2. 预设结构与测试断言

- **Decision**: 在 `cordis.patch.yml` 的 `tool-fs-search` 之后、`tool-web` 之前加入 `tool-jobs` 子行；更新 `tests/presets-patch.test.ts` 的子行列表断言，并新增断言确认该子行与标准预设声明一致且无 `config`。
- **Rationale**: 子行顺序与标准预设一致；现有测试逐项断言预设子行，必须同步。`tests/support/standard-preset.yml` 已有标准声明可供对比，避免两处漂移。
- **Alternatives Considered**:
  - 放在预设末尾：可运行，但与标准预设顺序不一致，不采用。
  - 只更新列表断言：缺少与标准预设的一致性约束，补充独立断言。

## 3. 文档与变更记录

- **Decision**:
  - `README.md` 在「关于调度会话」节补充一句后台任务工具说明。
  - `docs/how-it-works.md` 的预设组成表与说明更新为包含 `tool-jobs`、`job_output`、`job_list`、`job_kill` 及后台 shell 行为，删除「不含 `tool-jobs`」的旧说明。
  - `docs/known-risks.md` 将「shell 后台任务」节更新为后台任务风险：完成通知按宿主默认唤醒空闲调度会话、后台任务没有前台超时需主动终止、jobs 服务缺失时子行不激活。
  - `CHANGELOG.md` 在 `## Unreleased` 下记录本次变更。
- **Rationale**: 符合宪章原则 III 的文档归属与同步要求；用户可见行为变化写入 README，机制写入 `how-it-works.md`，风险写入 `known-risks.md`。
- **Alternatives Considered**:
  - 只更新开发者文档：用户可见变化缺少 README 说明，违反宪章原则 III，放弃。

## 4. 验证方式

- **Decision**: 自动化验证使用 `pnpm exec vitest run --project code tests/presets-patch.test.ts`、`pnpm format && pnpm check && pnpm build`；真实宿主验证按 `quickstart.md` 使用 DSH 0.3.0-rc.1 宿主加载插件预设，检查工具表、`run_in_background`、超时转后台、`job_list`、`job_output`、`job_kill` 与完成通知。
- **Rationale**: 预设组合与工具声明由宿主加载决定，单元测试只能验证 YAML 结构；D-004 要求实机确认。
- **Alternatives Considered**:
  - 只跑单元测试：无法验证宿主是否正确组合 `tool-jobs` 与 shell 工具，放弃。
