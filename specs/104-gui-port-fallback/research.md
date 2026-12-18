# 研究记录：GUI 端口占用时的系统分配回退

## 宿主对 `--port 0` 的支持

- 决策：端口被占用时以 `--port 0` 启动 GUI。
- 理由：`.dsh/skills/real-device-test/scripts/run-test.mjs` 已用 `--port 0` 启动宿主，宿主会将实际监听端口写入启动日志的访问地址。
- 备选：在脚本内循环探测其他固定端口。逻辑更复杂且存在探测到启动之间的竞态冲突，放弃。

## 实际端口来源

- 决策：从 `gui-run.log` 的 `http://127.0.0.1:<端口>` 地址解析实际端口。
- 理由：`gui-up.sh` 已从日志提取该地址，解析出的端口与宿主实际监听端口一致。
- 备选：从 `netstat` 按后台 PID 反查端口。`nohup` 启动的 `$!` 在 Windows Git Bash 下不保证对应最终监听端口的进程，放弃。

## 占用检测

- 决策：保留 `netstat -ano | grep ":$PORT " | grep -q LISTENING`，期望端口为 `0` 时跳过检测。
- 理由：与现有脚本检测方式一致，仅把占用分支从 `taskkill` 替换为 `PORT=0`。
- 备选：改用 TCP 连接探测。需要额外端口连接工具或脚本依赖，放弃。

## 测试方式

- 决策：使用 `PATH` 桩命令（`dsh`、`netstat`、`cygpath`、`taskkill`）与临时 `DSH_HOME`。
- 理由：可在 Windows 与 Linux CI 环境中脱离真实宿主验证端口选择、参数传递、禁止 `taskkill` 与环境变量导出。
- 备选：仅做手工实机测试。违反宪章原则 II 的测试同步要求，放弃。
