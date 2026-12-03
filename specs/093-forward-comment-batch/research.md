# Research: 转发消息与评论同批注入

## R1 lark-cli 是否有防抖或合批能力

**Decision**: 没有，插件侧自行实现静默窗口。

**Rationale**: `lark-cli event consume im.message.receive_v1` 逐条输出 NDJSON，参数只有 `--as`、`--jq`、`--max-events`、`--output-dir`、`--quiet`、`--timeout`、`--dry-run`（lark-cli 1.0.98）。`--jq` 只能过滤单条事件，不能跨事件聚合。

**Alternatives considered**:
- `--jq` 内做跨行聚合：每条事件独立求值，做不到。
- 改用 Webhook 接收：仍是逐条推送，且需要公网地址。

## R2 飞书侧的分组信号

**Decision**: 只用时间窗口判批，`reply_to` 只用于省略引用块。

**Rationale**: 事件 schema 没有批次 ID。实测两组「转发 + 评论」都是两条事件，转发在前、评论在后，评论的 `reply_to` 指向转发消息，创建时间相差 446 ms 与 527 ms。转发单条普通消息与原始消息在事件中同构，没有字段标明「这是转发」。

**Alternatives considered**:
- 只按 `reply_to` 合并：需要让第一条一直等到评论到达，没有超时边界，普通消息会被无限期挂起。
- 只合并 `merge_forward`：互动卡片与单条转发覆盖不到。

## R3 窗口取值

**Decision**: 固定 1 秒。

**Rationale**: 实测间隔约 0.45–0.53 s，加上事件到达抖动，1 秒能覆盖；同时把普通消息的注入延迟压到 1 秒内。

**Alternatives considered**:
- 500 ms：抖动下可能把转发与评论拆开。
- 2 秒以上：延迟明显。
- 可配置：当前没有配置入口，新增配置项超出需求。

## R4 窗口实现

**Decision**: 每个窗口一个共享 promise 加一个 `setTimeout` 句柄；入队重置计时，到点清句柄并 resolve。

**Rationale**: 同一窗口内的多个 `handleEvent` 必须都等到批次完成。共享 promise 让重置计时只影响一个句柄，不会留下永不 resolve 的旧 promise。

**Alternatives considered**:
- 每条消息各自计时：先入队消息的 promise 在重置后被丢弃，调用方永久挂起。
- 在 `drain` 内用 `draining` 轮询等待：多一次忙等，且无法反映窗口重置。

## R5 引用读取耗时的处理

**Decision**: 引用读取期间保持窗口打开，读取完成后再重新计时。

**Rationale**: 实测 `lark-cli im +messages-mget` 一次约 1.4 秒，比 1 秒窗口长。若只在入队时计时，转发消息会在评论的引用读完之前先注入，评论只能成为下一批，合批失效。

**Alternatives considered**:
- 入队后再补引用：注入时机取决于读者是否已经读到引用，呈现不稳定。
- 把窗口调到 2 秒以上：普通消息延迟变大，且读取偶发更慢时仍会拆批。

## R6 引用块省略的渲染时机

**Decision**: 队列保存事件与引用，批次组装时再渲染 `<lark-message>`。

**Rationale**: 省略取决于同批的 `message_id` 集合，入队时还看不到后续消息。渲染保持纯函数，`formatLarkMessage(event, quote, { omitQuote })` 由批次调用。

**Alternatives considered**:
- 入队时渲染两个版本（含引用/不含引用）并在批次里选：多一份字符串，逻辑分散。
- 批后再删除 `<quote>` 文本：需要解析字符串边界。

## R7 测试策略

**Decision**: `tests/bridge.test.ts` 通过 `BridgeDeps.messageWindowMs` 传入 50 ms 窗口，用真实计时器覆盖窗口合并、重置、跨批顺序、引用省略、去重、过滤、失败丢弃与停止清理。

**Rationale**: 1 秒真实等待拖慢测试；假计时器与真实文件读写混用会卡在事件循环上。短窗口保留完整异步路径，又能稳定触发窗口。

**Alternatives considered**:
- 假计时器：`handleEvent` 先去重写状态文件，计时器创建要等真实 I/O，推进计时器可能早于计时器建立。
- 测试传 0 窗口：退化为逐条立即注入，验证不了合并。

## R8 文档与变更记录归属

**Decision**: 机制改写 `docs/how-it-works.md` 的「消息」小节；`CHANGELOG.md` 增 `Unreleased` 条目；`README.md` 与 `docs/known-risks.md` 不改。

**Rationale**: README 只写功能、安装、配置与工具，未描述注入节奏。已知风险文档记录宿主限制与模型行为，窗口延迟是确定的实现行为，写在机制文档即可。

**Alternatives considered**:
- 在 `docs/known-risks.md` 增加「窗口可能合并无关消息」：属于产品取舍而非宿主限制，已在 spec 的假设中记录。