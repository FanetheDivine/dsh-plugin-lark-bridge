# Implementation Plan: 调度会话派发消息剥离元信息与重写口语化请求

**Branch**: `fix/099-rewrite-dispatch-message` | **Date**: 2026-12-11 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/099-rewrite-dispatch-message/spec.md`

**Status**: Waived

## Open Decisions

无。

## Clarifications

### Session 2026-12-11

- 全部技术落点、测试更新策略、脱敏英文正反例形式与归属文档同步范围已通过仓库探索确认，无未决实现问题；用户已明确回复「自行推进吧，自行收尾 合并PR」，授权按推荐方案完成计划、任务拆分、实现、PR 创建与合并。

## Review Record

- 2026-12-11 | Decision: Waived | Scope: current full document | Open items: none | Risks: 调度元信息剥离、口语重写与原始飞书 message_id 保留依赖调度会话模型遵守系统提示词，插件不做运行期自然语言过滤 | Reason: 用户明确指示「自行推进吧，自行收尾 合并PR」，授权豁免计划人工审查并直接进入任务拆分、实施与合并

## Summary

修订 `SA_DISPATCH_PROMPT`（`src/sa-dispatch/prompt.ts`）的 `## Start a task` 与 `## Add messages to a task` 两个小节：清除五处要求「原样透传用户原话」的冲突措辞；明确列出写入任务会话前必删的调度元信息清单（任务类型、目标工作区名与建单词、模型/预设/推理等级指定、目标任务名/id、纯转述词）；要求将口语化、碎片化或人称错位表达重写为清晰、书面化、直接面向任务会话的指令并保留精确实体标识；要求将转发对话或引用背景整理为简洁客观事实，且对转发的多条消息记录（`<forwarded_messages>`）保留原始飞书 `message_id` 以便任务会话按需查看原消息与图片；同时继续守住反扩大化边界、保留四类反扩大化脱敏英文正反例，并新增「元信息剥离 + 口语重写」双反例对照示例。同步更新 `tests/sa-dispatch.test.ts`、`docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md`，通过 `pnpm format && pnpm full-check` 验证。

## Technical Context

**Language/Version**: TypeScript 6.x / Node.js >= 24.9（ESM）

**Primary Dependencies**: `@deepseek-ai/dsh-*`、`dsh-plugin-meta-tools`（本次不变更任何依赖）

**Storage**: N/A（无数据结构或状态文件变更）

**Testing**: Vitest（`pnpm test:code`、`pnpm test:dist`），核心测试文件 `tests/sa-dispatch.test.ts`

**Target Platform**: DSH 宿主插件（Node.js 服务端 + tsdown 打包产物）

**Project Type**: DSH 插件单仓项目

**Performance Goals**: N/A（纯系统提示词更新，无运行时性能影响）

**Constraints**: 保持 `SA_DISPATCH_PROMPT` 既有 15 个 `##` 小节标题顺序、全英文祈使句风格与不相关条款不变；不修改运行期代码逻辑；提示词与示例全部脱敏

**Scale/Scope**: 1 个源码文件、1 个测试文件、3 个文档/变更日志文件

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

- **I. 宿主依赖版本**: PASS — 本次不修改任何依赖、`package.json` 或 `pnpm-workspace.yaml`。
- **II. 测试同步（不可协商）**: PASS — 同步更新 `tests/sa-dispatch.test.ts`，验证元信息必删清单、口语重写规则、转发消息保留 `message_id`、新增双反例对照示例、保留的四类反扩大化正反例以及无残留原样透传措辞；运行 `pnpm full-check` 覆盖 `test:code` 与 `test:dist` 打包回归。不涉及宿主装载或运行期链路变更，无需实机测试。
- **III. 文档结构**: PASS — 按文档归属同步更新 `docs/how-it-works.md`、`docs/known-risks.md` 与 `CHANGELOG.md`，无跨文档复述；`README.md` 不涉及该提示词细节无需修改；`src/sa-dispatch/prompt.ts` 保持文件顶部注释清晰。
- **IV. 质量门禁**: PASS — 变更完成后执行 `pnpm format && pnpm full-check`（覆盖 `pnpm check` 与 `pnpm build`），确认零错误通过。
- **V. 公开引用**: PASS — 全部提示词、正反例、测试与规格文档采用脱敏通用英文或中文表述，不含内部人名、私有项目名、本机路径或私有 URL。

设计阶段后复核：五条原则全部 PASS，无偏离。

## Project Structure

### Documentation (this feature)

```text
specs/099-rewrite-dispatch-message/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/
│   └── requirements.md
└── tasks.md
```

### Source Code (repository root)

```text
src/
└── sa-dispatch/
    └── prompt.ts        # SA_DISPATCH_PROMPT 的 Start a task 与 Add messages to a task 段落更新

tests/
└── sa-dispatch.test.ts  # 提示词规则、元信息剥离、口语重写、转发 message_id 与正反例断言更新

docs/
├── how-it-works.md      # 调度会话写入任务文本规则同步
└── known-risks.md       # 提示词边界风险同步

CHANGELOG.md             # Unreleased 条目补充
```

**Structure Decision**: 复用现有单仓结构，仅修改 `sa-dispatch` 提示词、对应单元测试与归属文档，不新增模块或目录。

## Complexity Tracking

无宪章偏离。
