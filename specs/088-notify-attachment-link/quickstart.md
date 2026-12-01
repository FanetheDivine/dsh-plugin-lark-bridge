# 快速验证：通知卡片附件链接

**Feature**: `specs/088-notify-attachment-link/spec.md`
**Date**: 2026-12-01

## 前置

- 仓库依赖已安装（`pnpm install`）。
- 本机有可用的原生 DSH 安装，GUI 可打开。

## 命令

| 步骤 | 命令 |
| --- | --- |
| 代码检查与单元测试 | `pnpm check` |
| 格式化 | `pnpm format` |
| 构建产物与产物测试 | `pnpm build` |
| 全量门禁 | `pnpm full-check` |

## 场景 1：单元测试断言链接行为

1. 运行 `pnpm test:code -- notify-card`。
2. 断言含两个附件的卡片渲染出两个 `data-dsh-lark-notify-attachment` 按钮，文本为文件名。
3. 点击第二个按钮后，打开回调收到的路径等于第二个附件的原始路径。
4. 不传 `openFile` 时按钮带 `disabled`。

## 场景 2：数据解析保留路径

1. 运行 `pnpm test:code -- notify-node`。
2. 断言 `parseNotifyArgs` 保留原始路径，`buildNotifyNode` 产出的卡片数据带路径而非文件名。

## 场景 3：样式共享

1. 运行 `pnpm test:code -- card-styles`。
2. 断言附件链接与会话链接出现在同一组 CSS 规则中，且使用主前景色与下划线。

## 场景 4：实机点击打开

1. 运行 `pnpm build`。
2. 在原生 DSH 的会话里产生一条带附件的通知卡片。
3. 点击附件名，确认右侧栏展开并显示该文件。
4. 比较附件名与会话标识的外观：同色、同下划线、同悬停表现。
5. 再次点击同一附件，确认右栏聚焦已有标签页。

## 预期

- 四个场景全部通过说明数据、组件、样式与宿主链路一致。
- 场景 4 的失败通常指向宿主未重新加载构建产物，需要重启 DSH 或重新加载插件。