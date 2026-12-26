# HowTo Review: choose-handoff-history-scope

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/choose-handoff-history-scope.md`
**Topic:** 5.3 - How to pass full, recent, or no conversation history
**Verdict:** update-needed
**Risk:** High: broken example
**Draft:** `reviews/choose-handoff-history-scope-2026-12-26-draft.md`

## Proposed changes

- **Code:** router replaced. As published, the order status and return routes never fire. Removed the router `MEMORY` and `GATHER` for `order_id`, the `PASS` lines, and the `order_id IS SET` conditions. Specialists are unchanged.
- **Code:** `CONTEXT` snippet drops `order_id IS SET` and `pass`.
- `count: 0` now sends nothing (was: falls back to `full`).
- A waiting target now receives missed messages (was: `HISTORY` not reapplied).
- The count includes the current message; `none` still delivers the current request.
- Replaced the claim that `none` keeps target output out of the caller.
- Added warnings, `E328`, `E329`, `W326`.
- Replaced verification that asked a completed agent a question. Fixed the literal `{{related}}` heading.
- Deleted: the sentence "Use a positive count…", the "Variable sources" list, two "Common mistakes" rows (`count: 0`, re-entry) and the "Why it happens" column, `E330`/`E331`-only troubleshooting row (widened).

## Fixes after independent review

- Independent initial scores: 3 for examples, workflow/failure modes and self-service; 4 for the other six. Final: pending.
- **Code:** returns agent now completes only with `order_id` and `return_reason`. Reply texts say "noted", not "started" or "logged".
- Verification points to the target's reasoning call, not the extraction call.
- Added: rewording under `none`, tool calls count, no-match and ended conversation, warning codes.
- Not applied: frontmatter; a Studio validate command (none verified).

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Router `GATHER` never fills `order_id` | run: `route_condition` outcome `deterministic_fail`, unresolved `order_id` | Two routes dead |
| `count: 0` gives no messages | compiler.ts `compileHistoryStrategy`; run | Wrong guidance |
| Resume catch-up | routing-executor.ts ~15600; run | Wrong guidance |
| `none` does not block reasoning replies | run | Privacy expectation |
| Bad values warn | agent-based-parser.ts ~9700; compile | New verification step |

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/choose-handoff-history-scope.md`
- `agent-platform/abl/how-to/choose-handoff-history-scope.mdx` (same `{{related}}` defect)
- `agent-platform/drafts/abl-howtos-docs/evidence/choose-handoff-history-scope-2026-12-26-evidence.md`
