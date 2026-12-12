# 实机测试报告 dsh-plugin-lark-bridge 0.4.22（准备发布 0.4.23）

## 环境

- 宿主版本：`@deepseek-ai/dsh@0.3.0-rc.1`（隔离安装于 `~/.dsh-local/dsh-0.3.0-rc.1`）
- 关联版本：`dsh-plugin-meta-tools@0.2.1`、React 19
- profile：隔离测试 profile `rdt-100-upgrade`（已清理）
- 浏览器：本机 Chrome（Playwright headless，1280x1000）

## 后端用例

| 用例 | 结果 | 关键断言 |
| --- | --- | --- |
| A1 插件、子行与 meta-tools 装载 | PASS | 主插件与 `lark-super-agent` 均激活，`dist/index.mjs` sha256 一致（`f797d394f3cc`），`dsh-plugin-meta-tools` 为 `0.2.1` |
| B1 非桥接会话工具可见性 | PASS | 请求工具表含 `send_report`，隐藏 `lark_notify`，无重复工具 |
| B2 桥接会话工具可见性 | PASS | 请求工具表含 `lark_notify`，隐藏 `send_report`，无重复工具 |
| B3 `SA-调度会话` 预设与首步同步 | PASS | `sa-dispatch` 预设可用；`ensureDispatchSession` 创建后首步工具表（31 个工具）含 `lark_notify` 及 8 个覆写/任务工具且隐藏 `send_report` |
| B4 配置热更新与恢复 | PASS | 更新 `workspaceRoot` 保持插件 `fiber.uid`（209）不变，未知配置键失败后可恢复激活 |

## 浏览器流程

| 流程 | 结果 | 关键断言 |
| --- | --- | --- |
| C0 `AuthOverlay` 共享配置弹窗 | PASS | 启动弹窗挂载并展示连接检测与工作区选择器，「本次不再提示」正常关闭 |
| C1 对话冒烟 | PASS | 选择测试工作区后发送消息并收到 mock 回复 |
| C2 插件页状态 | PASS | `dsh-plugin-lark-bridge` 已安装且启用开关为开 |
| C3 主行配置页与 `ModelSelect` | PASS | 工作区、模型与预设选择器渲染正常，点击 `ModelSelect` 弹出目录菜单（`useMobile` 与 `useDocumentPortal` 正常） |
| C4 调度会话配置页与 `TaskTypeGroup` | PASS | 普通任务与复杂任务分组渲染正常，点击任务模型选择器弹出目录菜单 |
| C5 前端异常检查 | PASS | 全程 `pageerror` 为 0，`console.error` 为 0 |

## 实机发现并修复的问题

1. **插件卸载时延迟异步可见性同步触发未捕获异常**：插件重载或配置校验失败卸载时，已启动但尚未完成的异步 `syncNotifyVisibility` / `syncReportVisibility` 在 `AgentToolRegistry` 清空后调用 `.set(...)` 会抛出 `cannot add unregistered tool "lark_notify" to an Agent`。已在 `src/index.ts` 与 `src/lark-super-agent/managed/index.ts` 增加 `disposed` 标记与工具已注册检查，并补充回归测试。
2. **新建桥接或调度会话首步工具捕获早于 `agent/pre-step`**：`dsh-agent-loop@0.3.0-rc.1` 在 `agent/pre-step` 之前执行 `ToolStep.capture`，而 `SessionManager.create` 在 `sessionController.create` 之后才写回 `state.json`。在 `src/sessions.ts` 写回状态后通过 `ctx.serial('lark-bridge/session-changed')` 同步各行刷新全量活跃 Agent 可见性，确保新建会话首步工具表立即准确。

## 产物

- 测试 profile 与临时截图在报告整理后已清理，仓库无残留一次性驱动脚本。
