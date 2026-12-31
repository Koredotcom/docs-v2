# HowTo Review: pass-fields-between-agents

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/pass-fields-between-agents.md`
**Topic:** 5.1 - How to pass specific fields between agents
**Verdict:** update-needed
**Risk:** High: the main example never hands off
**Draft:** `reviews/pass-fields-between-agents-2026-12-26-draft.md`

## Proposed changes

- **Code:** replaced the router example with an intake agent. The router version never hands off.
- **Code:** supervisor example now passes the value as a tool argument, with no `IS SET` condition.
- **Code:** block list no longer passes the undefined `incident_type`.
- **Code:** `request` example no longer uses the undefined `Glass_Claims_Agent`.
- Fixed two wrong troubleshooting rows (blank `request`, `SET` error text).
- Removed the `{{related}}` placeholder.
- Answer and snippet moved to the top.
- After independent review: states that history reaches the target by default; `claim_type` is an `enum`; lists `SATISFIED_BY` limits; adds two error rows.

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Supervisor `GATHER` is not collected | Harness run | Published example is broken |
| Supervisor `PASS` is a tool argument | execution/prompt-builder.ts ~6741; run | New pattern |
| Blank value counts as missing | routing-executor.ts ~5731; run | Troubleshooting fix |
| `SET` on route is a parse error | agent-based-parser.ts ~9967; run | Troubleshooting fix |

Independent review: first draft failed (5 of 9). Fixed; rescore pending.

Scores, unverified items and engineering issues: `evidence/pass-fields-between-agents-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/pass-fields-between-agents.md`
- `agent-platform/abl/how-to/pass-fields-between-agents.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/pass-fields-between-agents-2026-12-26-evidence.md`
