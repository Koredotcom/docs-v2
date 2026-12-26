# HowTo Review: preserve-context-for-remote-agents

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/preserve-context-for-remote-agents.md`
**Topic:** 5.8 - How to preserve context when calling remote agents
**Verdict:** update-needed
**Risk:** High: the main example never calls the partner; `ON_FAILURE` is skipped for streaming partners
**Draft:** `reviews/preserve-context-for-remote-agents-2026-12-26-draft.md`

## Proposed changes

- **Code:** the example is now an `AGENT`. `SUPERVISOR` ignores `GATHER`. Same change to the variation snippets.
- **Code:** added a `review_done` guard. Without it, every later message calls the partner again.
- **Code:** `ON_FAILURE` text now says to send another message, which matches the retry behavior.
- Corrected: message text, context keys, registered endpoint precedence, verification steps.
- Added: `input-required`, 30-second limit, `SENSITIVE`, async result limits, `GATHER` pitfall.
- After independent review: added call timing, failure by mode, handoff guardrail limits, model-added values, async results; removed the unguarded opening snippet.
- Removed: "How it works" trace and SSRF detail now in Verification and Troubleshooting; long `MAP` and `HISTORY` snippets shortened to the changed lines; "partner asks for data you passed" and "`GATHER` fields" rows (covered in Concept).

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Published example sends nothing | run | Customers cannot build it |
| Route refires each message | run | Repeated data export |
| `_handoff_summary` is sent | run | Published said `_` keys are not sent |
| Registry endpoint replaces `ENDPOINT` | routing-executor.ts `enrichWithRegistryAuth`; run | Data can go to another URL |
| `ON_FAILURE` skipped: streaming failure, async submit failure | run; `handleStreamingRemoteHandoff`, `handleAsyncRemoteHandoff` | Customer sees generic error |
| Async failed/timeout runs `ON_RETURN` | run with stubbed resume | No retry |
| Async callback drops `returnValues` | resumption-service.ts ~933-972 | `MAP` empty; code only |

Variant map and runs: `evidence/preserve-context-for-remote-agents-2026-12-26-evidence.md`. Reviewer initial scores in evidence; final pending re-review.

## For engineering

- Streaming and async-submit failures skip `ON_FAILURE` (run).
- Failed or timed-out async tasks run `ON_RETURN`, not `ON_FAILURE` (run, stubbed). Callback passes text only; it may show raw JSON (code).
- A handoff guardrail check that errors fails open; `redact` leaves the context unchanged (run).
- `SUPERVISOR` accepts and ignores `GATHER`, with no warning (run).
- A handoff `TIMEOUT` without `ASYNC` is ignored, though a parser comment says it applies (run).

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/preserve-context-for-remote-agents.md`
- `agent-platform/abl/how-to/preserve-context-for-remote-agents.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/preserve-context-for-remote-agents-2026-12-26-evidence.md`
