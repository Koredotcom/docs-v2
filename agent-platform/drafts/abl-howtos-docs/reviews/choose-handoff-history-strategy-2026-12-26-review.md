# HowTo Review: choose-handoff-history-strategy

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/choose-handoff-history-strategy.md`
**Topic:** 5.4 - How to choose the right history strategy for handoff
**Verdict:** update-needed
**Risk:** High: broken example and a privacy claim that is wrong
**Draft:** `reviews/choose-handoff-history-strategy-2026-12-26-draft.md`

## Proposed changes

- **Code:** router is now `AGENT: Care_Hub` without `BEHAVIOR: role: router`. As published, `customer_ref` is never collected, so Fraud, Loan, and Address never route.
- `none` and `summary_only` do not hide the current request. A model-written message can replace it and repeat earlier details.
- A `SUMMARY` is sent with every strategy, including `none`.
- A misspelled `HISTORY` value means `full`.
- `last_N` counts messages, including the current one, tool calls, and tool results.
- Removed the project-level default. No product setting for it was found.
- Return trip kept and made specific, after independent review.
- Added: a completed `RETURN: false` specialist ends the conversation.
- Delegate input: restored session values, added model-added fields.
- Restored the "tests with exactly the history" checklist line and the "`full` to avoid design work" mistake.
- Decision steps merged into one table (same content). Verification now uses the trace.

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| `SUPERVISOR` router does not collect `GATHER` | run | Published example fails |
| Target gets the current request under `none` | run | Data exposure |
| Model `message` replaces the request | run | Data exposure |
| `SUMMARY` sent with `none` | run; routing-executor.ts ~14413 | Wrong choice guidance |
| `HISTORY: last5` resolves to `full` | run | Data exposure |

Independent review of the first draft: FAIL (3 of 9 below 4). Findings are fixed. The first rescore also failed (4 of 9 below 4): verification pointed at the extraction call, and the return rule was wrong for `none` and `auto`. Both are fixed. Final independent scores are pending.

Scores and proof: `evidence/choose-handoff-history-strategy-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/choose-handoff-history-strategy.md`
- `agent-platform/abl/how-to/choose-handoff-history-strategy.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/choose-handoff-history-strategy-2026-12-26-evidence.md`
