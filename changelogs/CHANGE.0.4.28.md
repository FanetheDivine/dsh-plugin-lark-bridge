# Changelog

## [0.4.28] - 2026-12-25

## Unreleased

- `SA-调度会话` 新增 `session_fork` 工具：仅传入 `session_id` 即可从源会话最末端（`latest-started`）分叉创建新会话，不中断源会话，也不自动加入任务台账

- 调度会话系统提示词新增要求：向用户列举任务时总是使用有序列表
- 同步 `dsh-plugin-template` `0.0.4` → `0.0.5` 更新：加固 `.specify/scripts/`（`finish-worktree.sh` 校验已注册关联 worktree、长路径与 `rmSync` 重试及先本地后远程顺序；`create-worktree.sh` 占号前目录预检；`wait-pr-merge.sh` 基线 `reviewDecision` 与 bot 评论过滤），合并轮询脚本每轮单次 Node 解析，简化 `.dsh/skills/real-device-test/` 参数并新增 `gui-down.sh --clean` 安全清理（保留本插件三行与实机用例定制），统一直接调用 `.sh` 脚本并补齐可执行权限位
- 同步 `dsh-plugin-template` 提交 `e3f9322`，将 `.dsh/skills/release/SKILL.md` 中的 `wait-ci-run.sh` 与 `wait-npm-version.sh` 调用改为仓库根目录相对路径 `.dsh/skills/release/scripts/`
