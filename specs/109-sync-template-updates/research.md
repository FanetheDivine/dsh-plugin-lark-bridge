# Research: 同步模板最新脚本、Skill 与构建配置

## External References

| Source | Public URL | Cached Path |
| --- | --- | --- |
| dsh-plugin-template | https://github.com/FanetheDivine/dsh-plugin-template | — |

## Repository Findings

- 本仓库此前已在 `specs/108-migrate-template-spec/` 完成模板 `be1267f` 基线迁移，并在主分支近期提交中同步了 `package.json` 的 `release` 脚本顺序、`.dsh/skills/release/SKILL.md` 去除 `pnpm format` 以及 `.dsh/skills/speckit-clarify/SKILL.md` 的链接格式精简。
- 当前模板上游新增两项有效变更：
  1. `chore/038 npm version poll`（PR #37）：将 `wait-ci-run.sh` 从 `.specify/scripts/` 迁入 `.dsh/skills/release/scripts/`，新增 `.dsh/skills/release/scripts/wait-npm-version.sh`，更新 `.dsh/skills/release/SKILL.md` 改用 `./scripts/wait-ci-run.sh` 与 `./scripts/wait-npm-version.sh`，并从 `docs/development.md` 的 `.specify/scripts/` 列表移除 `wait-ci-run.sh`。
  2. `chore/038 quiet build dev`（PR #38）：在 `package.json` 的 `dev` 与 `build` 脚本为 `tsdown` 增加 `--logLevel warn`。
- 其余差异项的本地事实：
  - `.dsh/skills/speckit-*` 11 个 skill、`.specify/templates/` 5 个模板、`.specify/scripts/` 6 个 worktree/PR 脚本与 `.specify/worktree-config.yml` 已与模板一致。
  - `.dsh/skills/real-device-test/` 保留本插件三行装载、`lark_notify`、`/lark-bridge/status` 与 `/lark-bridge/tasks`、`AuthOverlay` 及 `lark-super-agent` 配置页实机用例，不回退为模板 `demo_echo` 示例。
  - `.specify/constitution.md` 已达 v3.0.0，保留原则 I 的传递依赖与 `dsh-plugin-meta-tools` 对齐规则、原则 II 的 `rows` 进包边界及原则 III 的 `README.md` 规则。
  - `AGENTS.md`、`docs/`、`README.md`、`.github/workflows/ci.yml`、`cordis.patch.yml`、`biome.json`、`src/` 与 `tests/` 保留本插件专有内容；`docs/template-conversion.md` 仅用于新插件转化模板，不引入本仓库。

## Technical Decisions

### Decision 1: `wait-npm-version.sh` 的包名与版本读取方式

- **Decision**: 直接采用模板 `.dsh/skills/release/scripts/wait-npm-version.sh`，无参数时自动向上四级读取仓库根目录 `package.json` 的 `name` 与 `version`。
- **Rationale**: 脚本位于 `.dsh/skills/release/scripts/`，相对路径向上四级即为仓库根目录，自动解析 `dsh-plugin-lark-bridge` 与当前发布版本，无需硬编码包名。
- **Alternatives considered**: 在 `SKILL.md` 手动传 `--package dsh-plugin-lark-bridge`；会引入不必要的差异且增加维护负担。

### Decision 2: `docs/development.md` 与 `CHANGELOG.md` 同步范围

- **Decision**: 在 `docs/development.md` 的 `## 维护 worktree 与轮询脚本` 移除 `wait-ci-run.sh` 条目；保留 `docs/development.md` 中本插件现有的命令表、`## 发布`、测试清单与文件地图，仅按实际路径修正。
- **Rationale**: 模板 `docs/development.md` 命令表仍残留未在 `package.json` 定义的 `build:types` 与旧 `release` 文案，直接照搬反而引入失真；本仓库仅移除已迁出的 `wait-ci-run.sh` 描述即可保持文档准确。
- **Alternatives considered**: 全量覆写 `docs/development.md` 命令表；会破坏本插件已有准确描述并带入模板失真条目。
