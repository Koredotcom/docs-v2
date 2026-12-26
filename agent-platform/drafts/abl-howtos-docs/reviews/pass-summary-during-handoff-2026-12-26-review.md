# HowTo Review: pass-summary-during-handoff

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/pass-summary-during-handoff.md`
**Topic:** 5.2 - How to pass a conversation summary during handoff
**Verdict:** update-needed
**Risk:** High: the main example never hands off
**Draft:** `reviews/pass-summary-during-handoff-2026-12-26-draft.md`

## Proposed changes

- **Code:** router changes from `SUPERVISOR` to `AGENT`; `BEHAVIOR` removed.
- **Code:** `disputed_amount` becomes `REQUIRED: false`.
- Add failure cases: missing value, no match, specialist error, escalation link.
- Correct: the specialist gets the router's forwarded request, which it can reword. `auto` count is a default.
- **Code:** dispute `WHEN` adds `disputed_amount IS SET` (hub and `last_5` snippet). New two-line snippet in the opening.
- Warn: `SUMMARY: |` sends only `|`; `SENSITIVE` values arrive unmasked.
- Correct "the target receives nothing": `PASS` fields and the current message still arrive.
- Replace the literal `{{related}}` with a "Related HowTos" heading.
- Removed: duplicate troubleshooting rows ("target ignores the briefing", compile warning, repeated `auto` causes).

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| `SUPERVISOR` does not collect `GATHER` by default | run | Published example fails |
| Partial `WHEN` leaves a gap | run | Broken summary |
| `SUMMARY: \|` yields `\|` | run; parser 9865 | Silent data loss |
| `SENSITIVE` value in summary is raw | run, scripted model, no project PII settings | Privacy |

Independent review: failed (two criteria at 3). Fixes applied; rescore pending.

Scores and proof: `evidence/pass-summary-during-handoff-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/pass-summary-during-handoff.md`
- `agent-platform/abl/how-to/pass-summary-during-handoff.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/pass-summary-during-handoff-2026-12-26-evidence.md`
