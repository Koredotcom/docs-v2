# HowTo Review: end-conversation-with-complete

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/end-conversation-with-complete.md`
**Topic:** 4.4 - How to end a conversation with COMPLETE
**Verdict:** update-needed
**Risk:** High: consent example
**Draft:** `reviews/end-conversation-with-complete-2026-12-26-draft.md`

## Proposed changes

- **Code:** supervisor example uses `resume_intent`. With `continue`, the customer got no reply in the reviewer run.
- **Code:** refund example puts consent in `WHEN`, with `CLEAR` to re-ask.
- `DELEGATE` target behavior added.
- Constraint hold, completion paths and warnings corrected.

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Hold released after three checks | execution/constraint-checker.ts:863-878 | Consent bypass |
| Flow THEN: COMPLETE not gated | execution/flow-step-executor.ts:11260-11400 | Was wrong |
| Warning/redact/checkpoint rules do not hold | execution/constraint-checker.ts:723-760 | Was overstated |
| Messaging channel session closed | queues/inbound-worker.ts:230-310 | Missing |

Scores, open items and proof: `evidence/end-conversation-with-complete-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/end-conversation-with-complete.md`
- `agent-platform/abl/how-to/end-conversation-with-complete.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/end-conversation-with-complete-2026-12-26-evidence.md`
