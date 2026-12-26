# HowTo Review: debug-handoff-context

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/debug-handoff-context.md`
**Topic:** 5.9 - How to debug missing or incorrect context after handoff
**Verdict:** update-needed
**Risk:** High: broken example
**Draft:** `reviews/debug-handoff-context-2026-12-26-draft.md`

## Proposed changes

- **Code:** both old snippets replaced. Neither route fires. The draft gives two runnable agents and a one-line fix.
- `handoff.context` is no longer presented as the list of sent values.
- Corrected `SET`, `remainingWaitingFields`, and resumed-child history.
- Added `route_condition_unresolved`, `handoff_completed`, and `llm_call.messages`.
- The example uses three messages, and the reply "can" be blank.
- Added handoff guardrail blocks and redaction, remote targets, and the false-`WHEN`-with-no-event case.
- Removed `{{related}}`. Removed "Trace output is on in test environments" and "The team knows who reviews traces" (replaced by one access rule).
- Cut the seven-stage numbering to six. `SET` and current-message `PASS` share a stage.

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Supervisor `IS SET` route never fires | run | Old example unusable |
| `PASS` typo compiles with no warning | run | Silent data loss |
| Undefined `SET` name is assigned as text | run | Wrong data |
| Resume copies missed messages | routing-executor.ts ~15600 (code) | More history than documented |

Full proof: `evidence/debug-handoff-context-2026-12-26-evidence.md`.

## Not included

- Guardrails as a recommended way to change context.
- Unverified: whether a customer can set up handoff redaction. ABL `action: redact` needs PII redaction on (not run). Project guardrail policy accepts `kind: handoff` (code only).

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/debug-handoff-context.md`
- `agent-platform/abl/how-to/debug-handoff-context.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/debug-handoff-context-2026-12-26-evidence.md`
