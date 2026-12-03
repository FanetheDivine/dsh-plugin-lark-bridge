# HTTP Contract: GET /lark-bridge/tasks

**Feature**: `095-lark-notify-ui`
**Date**: 2026-12-03

## Endpoint

- **Method**: `GET`
- **Path**: `/lark-bridge/tasks`
- **Security**: 与 `/lark-bridge/status` 相同的回环地址校验、`Origin` 同源校验与 `ctx.connection.requestRejection` 校验；拒绝时返回 `403`。

## Response `200 OK`

```json
{
  "ok": true,
  "data": {
    "available": true,
    "tasks": [
      {
        "id": "task-20261203175234-2b99",
        "title": "改造通知卡片",
        "sessionId": "session-1"
      }
    ]
  }
}
```

当调度工作区未配置或台账校验失败时：

```json
{
  "ok": true,
  "data": {
    "available": false,
    "tasks": []
  }
}
```

## Data Minimization

响应仅包含 `available` 与活跃任务的 `id`、`title`、`sessionId`，不返回工作区路径、用户消息内容、报告列表或错误堆栈。
