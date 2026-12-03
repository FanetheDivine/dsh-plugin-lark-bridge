# Specification Quality Checklist: 通知正文支持「引用文本」

**Purpose**: Validate specification completeness and quality before proceeding to planning
**Created**: 2026-12-03
**Feature**: [spec.md](../spec.md)

## Content Quality

- [x] CHK001 Focuses on user-visible behavior: 选中通知正文、出现「引用文本」、插入输入框
- [x] CHK002 Grounded in repository exploration (`NotifyCard`、`MarkdownText`、宿主选区契约)
- [x] CHK003 Written clearly for stakeholders and developers
- [x] CHK004 All mandatory sections completed

## Requirement Completeness

- [x] CHK005 All open decisions (`D-001`…`D-004`) resolved and recorded in Clarifications
- [x] CHK006 Codebase-confirmed facts documented under Exploration Findings
- [x] CHK007 Every functional requirement is unambiguous and testable
- [x] CHK008 Success criteria are measurable
- [x] CHK009 Edge cases cover 纯附件通知、正文收起、选区跨界、长正文滚动、宿主缺引用插件
- [x] CHK010 Scope and documentation sync assumptions clearly stated

## Feature Readiness

- [x] CHK011 User scenarios cover 通知正文可引用、上报正文可引用、卡片其他部分不可引用
- [x] CHK012 Functional requirements align with user scenarios
- [x] CHK013 Spec status is `Draft`, ready for user full-spec review

## Notes

- Four decisions answered (D-001…D-004); `Open Decisions` is empty.
- `Exploration Findings` records the host selection contract and the current card markup.
- Awaiting the user's review decision (`Approved` / `Waived` / `Changes requested`) on the complete specification.