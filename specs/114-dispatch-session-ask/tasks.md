---

description: "Task list for sa-dispatch session_fork tool implementation"
---

# Tasks: 调度会话 Fork 会话工具

**Input**: Design documents from `specs/114-dispatch-session-ask/`

**Prerequisites**: `plan.md`, `spec.md`, `research.md`, `contracts/session-fork-tool.md`, `quickstart.md`

**Organization**: Tasks are grouped by phase and user story to enable independent implementation, deterministic unit testing, and isolated real-device verification.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (`US1`, `US2`)
- Every task includes exact file paths

## Phase 1: Setup & Contract Alignment

**Purpose**: Verify baseline tooling and test environment in the feature worktree

- [X] T001 Verify baseline tests pass in `tests/sa-dispatch.test.ts` before changes

---

## Phase 2: User Story 1 - 从指定会话最末端 Fork 新会话 (Priority: P1) 🎯 MVP

**Goal**: Provide `session_fork` in `sa-dispatch` accepting only `session_id`, calling `sessionController.forkSession` with `{ kind: 'latest-started' }`, returning `{ sessionId }`, and keeping the forked session unmanaged.

**Independent Test**: Unit tests in `tests/session-fork.test.ts` and `tests/sa-dispatch.test.ts` pass using mock `sessionController.forkSession` without invoking `createTask` or `manageSession`.

### Tests for User Story 1

> **NOTE: Write these tests FIRST and ensure they FAIL before implementation**

- [X] T002 [P] [US1] Write unit tests for `buildSessionForkTool` happy path, `latest-started` cut selection, `render` output, and no task creation in `tests/session-fork.test.ts`
- [X] T003 [P] [US1] Update `sa-dispatch` registration test expectations for `session_fork` alongside `session_create` and missing `forkSession` guard in `tests/sa-dispatch.test.ts`

### Implementation for User Story 1

- [X] T004 [US1] Implement `buildSessionForkTool` and `SessionForkController` in `src/sa-dispatch/session-fork.ts`
- [X] T005 [US1] Register `session_fork` inside `dispatchCtx.inject(['sessionController'], ...)` in `src/sa-dispatch/index.ts`

**Checkpoint**: User Story 1 unit tests pass; `session_fork` is registered when `sessionController.forkSession` is present and forks from `latest-started` without creating a task.

---

## Phase 3: User Story 2 - 参数校验、错误反馈与提示词引导 (Priority: P2)

**Goal**: Validate `session_id` inputs, surface clear errors for missing/unforkable/aborted sessions, guide `SA-调度会话` in `SA_DISPATCH_PROMPT`, and verify end-to-end behavior in isolated real-device DSH.

**Independent Test**: Unit tests cover empty/non-string `session_id`, `AbortSignal`, and host errors; real-device test `B3` and `B5` pass in isolated DSH `0.4.0-alpha.1`.

### Tests for User Story 2

> **NOTE: Write these tests FIRST and ensure they FAIL before implementation**

- [X] T006 [P] [US2] Add unit tests for blank/missing/non-string `session_id`, `trim()` handling, pre-aborted `AbortSignal`, and host error propagation (`session/not-found`, `session/fork-unavailable`) in `tests/session-fork.test.ts`
- [X] T007 [P] [US2] Update isolated real-device test `B3` (`hasTool(..., 'session_fork')`) and add `B5` (fork completed session, fork running session without interrupting it, verify unmanaged, verify blank session throws `session/fork-unavailable`) in `.dsh/skills/real-device-test/scripts/run-test.mjs`

### Implementation for User Story 2

- [X] T008 [US2] Refine `session_id` trim validation, `AbortSignal` check, and error formatting in `src/sa-dispatch/session-fork.ts`
- [X] T009 [US2] Update `SA_DISPATCH_PROMPT` (`Respond to the user` and `Manage existing sessions`) to document `session_fork` usage, unmanaged behavior, and `lark_notify` rule in `src/sa-dispatch/prompt.ts`

**Checkpoint**: All `session-fork` unit tests and `sa-dispatch` tests pass.

---

## Phase 4: Polish, Documentation & Quality Gates

**Purpose**: Sync technical documentation, changelog, full quality gates, and run complete isolated real-device verification.

- [X] T010 [P] Update `sa-dispatch` tool table and `session_fork` mechanism summary in `docs/how-it-works.md`
- [X] T011 [P] Add `session_fork` release note entry under `## Unreleased` in `CHANGELOG.md`
- [X] T012 Run `pnpm format && pnpm run full-check` and review all changed tests against Constitution Principle II
- [X] T013 Execute complete four-way isolated real-device test (`setup-env.sh`, `run-test.mjs`, `gui-up.sh`, `browser-test.mjs`, `gui-down.sh --clean`) from `specs/114-dispatch-session-ask/quickstart.md`

---

## Dependencies & Execution Order

- **Phase 1 (Setup)**: Starts immediately (`T001`).
- **Phase 2 (US1)**: Depends on `T001`; tests `T002`/`T003` first, then `T004` -> `T005`.
- **Phase 3 (US2)**: Depends on Phase 2; tests `T006`/`T007` first, then `T008` and `T009`.
- **Phase 4 (Polish)**: Depends on Phase 3; `T010` and `T011` run in parallel, followed by `T012` (`full-check`) and `T013` (real-device test).

## Implementation Strategy

1. Complete Phase 1 and commit only if files change (none expected).
2. Complete Phase 2 (US1 tests -> implementation -> verify `pnpm test:code`), check off `[X]`, and commit.
3. Complete Phase 3 (US2 tests -> implementation -> verify `pnpm test:code`), check off `[X]`, and commit.
4. Complete Phase 4 (docs + changelog + `pnpm format && pnpm run full-check` + isolated real-device test), check off `[X]`, and commit.
