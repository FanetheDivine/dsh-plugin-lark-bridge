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
