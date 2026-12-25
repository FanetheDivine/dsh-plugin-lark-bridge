# Research: 同步模板 v0.0.5 工作流与实机脚本更新

## Repository Findings

- 上游 `dsh-plugin-template` 在 `v0.0.4` 至 `v0.0.5` 包含两部分演进：直接执行 `.sh` 脚本与补齐可执行位，以及加固 `.specify/scripts/`、`.dsh/skills/release/scripts/` 与 `.dsh/skills/real-device-test/` 脚本。
- 本仓库已通过 `specs/111-release-skill-paths/`（对应提交 `6041614`）提前同步 `.dsh/skills/release/SKILL.md` 的仓库根目录相对路径，该文件已与 `v0.0.5` 对齐。
- `.specify/scripts/` 下 `create-worktree.sh`、`finish-worktree.sh`、`sync-baseline.sh`、`wait-pr-checks.sh`、`wait-pr-merge.sh` 当前与 `dsh-plugin-template` `v0.0.4` 完全一致，无插件定制内容。
- `.dsh/skills/release/scripts/` 下 `wait-ci-run.sh` 与 `wait-npm-version.sh` 当前与 `dsh-plugin-template` `v0.0.4` 完全一致，无插件定制内容。
- `.dsh/skills/real-device-test/` 包含 `dsh-plugin-lark-bridge` 专有定制：
  - `SKILL.md` 与 `references/pitfalls.md` 记录三行装载（主行、`lark-super-agent`、`preset-sa-dispatch`）、`lark_notify` 工具、同源 JSON 路由、`AuthOverlay` 弹窗处理及主行/调度行配置页验证。
  - `scripts/setup-env.sh` 在写入 `cordis.patch.yml` 时使用 `toLinuxPath` 写入 `workspaceRoot`，保留 `# RDT_ISOLATION_BEGIN` / `# RDT_ISOLATION_END` 块以叠加插件三行配置，并将样本工作区 `README.md` 标识为 `dsh-plugin-lark-bridge`。
  - `scripts/browser-test.mjs` 包含读取主行与 `rows/lark-super-agent/locale` 元数据标题、关闭 `AuthOverlay` 及 C1–C5 浏览器断言。
  - `scripts/gui-up.sh` 与 `scripts/gui-down.sh` 当前与 `dsh-plugin-template` `v0.0.4` 一致。
- 仓库 Git 索引中以下 7 个 `.sh` 文件当前 mode 为 `100644`，需要补齐为 `100755`：
  - `.dsh/skills/real-device-test/scripts/gui-down.sh`
  - `.dsh/skills/real-device-test/scripts/setup-env.sh`
  - `.dsh/skills/release/scripts/wait-ci-run.sh`
  - `.dsh/skills/release/scripts/wait-npm-version.sh`
  - `.specify/scripts/sync-baseline.sh`
  - `.specify/scripts/wait-pr-checks.sh`
  - `.specify/scripts/wait-pr-merge.sh`
- `.specify/constitution.md` 约束：
  - 原则 II：禁止在 `tests/` 中测试工作流 shell 脚本或静态文案，脚本与路径契约通过隔离命令行实测与质量门禁验证。
  - 原则 IV：交付前执行 `pnpm format && pnpm run full-check`。
  - 原则 V：全部跟踪文件只使用公网 URL 或仓库内相对路径。
  - 原则 VII：轮询脚本维持非 TTY 安全的单行增量输出契约。

## Technical Decisions

### Decision 1: 模板与插件定制文件的合并策略

- **Decision**: 无定制差异的文件（`.specify/scripts/` 4 个脚本与 `.dsh/skills/release/scripts/wait-ci-run.sh`、`.dsh/skills/real-device-test/scripts/gui-up.sh`、`gui-down.sh`）直接同步 `dsh-plugin-template` `v0.0.5` 实现；有定制差异的文件（`setup-env.sh`、`browser-test.mjs`、`SKILL.md`、`references/pitfalls.md`）基于 `v0.0.4 → v0.0.5` 补丁精准合并，完整保留 `dsh-plugin-lark-bridge` 逻辑。
- **Rationale**: 先前比对确认 `.specify/scripts/` 与 `release/scripts/` 与 `v0.0.4` 完全一致，直接同步零丢失风险；`real-device-test` 的 `setup-env.sh`、`browser-test.mjs`、`SKILL.md` 与 `pitfalls.md` 含三行加载、路由与配置页验证定制，精准合并可在获得 `--help`、默认参数、`--clean` 与直接调用能力的同时保留全部插件实机用例。
- **Alternatives considered**: 全量覆盖后重写定制，容易遗漏 `toLinuxPath`、`# RDT_ISOLATION_BEGIN` 保留块或 `TASK_DISPLAY_NAMES` 等细节，因此弃用。

### Decision 2: 历史目录与归档文件的处理边界

- **Decision**: 本次同步不改动历史 `specs/`、已归档 `changelogs/` 与 `.dsh/skills/release/SKILL.md`，仅在根目录 `CHANGELOG.md` 的 `## Unreleased` 新增同步条目。
- **Rationale**: 沿用 `specs/109-sync-template-updates/` 与 `specs/111-release-skill-paths/` 的约定，历史归档与历史 spec 为过去交付记录；`.dsh/skills/release/SKILL.md` 已在提交 `6041614` 完成直接路径同步。
- **Alternatives considered**: 批量改写仓库历史 `specs/*/quickstart.md` 中的命令示例，但本仓库历史 spec 属于插件既有里程碑档案且包含已归档实机记录，保持只读更稳妥。

### Decision 3: Git 可执行位与直接脚本调用验证方式

- **Decision**: 为全部 7 个缺失可执行位的 `.sh` 文件执行 `git update-index --chmod=+x` 设为 `100755`，使用临时 git 仓库、`WORKTREE_GH` 桩脚本、`--help` 与 `--clean` 安全校验验证脚本行为，并运行 `pnpm format && pnpm run full-check` 收口。
- **Rationale**: 遵守宪章原则 II，不在 `tests/` 中新增 shell 脚本或静态文案测试，同时确保每个修改脚本的真实 CLI 与边界路径都经过实测。
- **Alternatives considered**: 仅做 `bash -n` 语法检查而跳过临时仓库与桩脚本实测，无法覆盖 `finish-worktree.sh`、`create-worktree.sh`、`wait-pr-merge.sh` 与 `gui-down.sh --clean` 的新增分支，因此弃用。
