# 验证指南：GUI 端口占用时的系统分配回退

## 前置条件

- 仓库依赖已安装，`pnpm format` 与 `pnpm full-check` 可运行。
- 自动化验证通过 `tests/gui-up.test.ts` 完成，不依赖真实宿主。

## 自动化验证

```sh
pnpm format && pnpm full-check
```

预期：

- `tests/gui-up.test.ts` 覆盖空闲端口、占用回退、端口参数优先级与日志缺失失败，全部断言通过。
- `typecheck`、`lint`、`test:code` 与 `build`（含 `test:dist`）全部通过。

## 实机验证（可选）

1. 在 Git Bash 中占用 `3210` 端口。
2. 执行 `eval $(bash .dsh/skills/real-device-test/scripts/gui-up.sh <profile名>)`。
3. 预期：
   - 占用 `3210` 的进程保持运行。
   - `$RDT_GUI_PORT` 为系统分配的新端口。
   - `$RDT_GUI_URL` 中的端口与 `$RDT_GUI_PORT` 一致。
4. 清理时按 `$RDT_GUI_PORT` 查找并终止 GUI 进程。
