# 快速验证：通知与上报正文支持「引用文本」

**Feature**: `specs/092-notify-body-quote/spec.md`
**Date**: 2026-12-03

## 前置

- 仓库依赖已安装（`pnpm install`）。
- 宿主已挂载 `@deepseek-ai/dsh-message-quotes`，供用户实机确认。

## 命令

| 步骤 | 命令 |
| --- | --- |
| 代码检查与单元测试 | `pnpm check` |
| 格式化 | `pnpm format` |
| 构建产物与产物测试 | `pnpm build` |
| 全量门禁 | `pnpm full-check` |

## 场景 1：通知正文带来源标记

1. 运行 `pnpm test:code -- notify-card`。
2. 断言展开的文本模式卡片里，`.dsh-lark-notify-body` 带 `data-text-interaction-source`。
3. 断言卡片头部、任务行、会话行与附件行都不带该标记。

## 场景 2：上报正文带来源标记

1. 运行 `pnpm test:code -- report-card`。
2. 断言展开的上报卡片里，`.dsh-lark-report-body` 带 `data-text-interaction-source`。
3. 断言标题行与文件行都不带该标记。

## 场景 3：收起与空正文

1. 卡片模式通知收起时，正文容器不存在，页面上没有来源。
2. 纯附件通知没有正文容器，页面上没有来源。

## 场景 4：用户实机确认

1. 运行 `pnpm build`。
2. 在原生 DSH 的会话里产生一条通知卡片，展开正文。
3. 选中正文一段文字，确认出现「引用文本」。
4. 点击按钮，确认输入框出现该段文字且每行带 `> `。

## 预期

- 场景 1 至 3 由单元测试覆盖并通过。
- 场景 4 由用户执行；按钮不出现通常指向宿主未重新加载构建产物，重启 DSH 或重新加载插件后重试。