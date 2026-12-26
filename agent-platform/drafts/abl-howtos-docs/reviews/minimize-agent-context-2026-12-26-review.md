# HowTo Review: minimize-agent-context

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/minimize-agent-context.md`
**Topic:** 5.5 - How to minimize context for privacy and compliance
**Verdict:** update-needed
**Risk:** High: privacy claims wrong, example never routes
**Draft:** `reviews/minimize-agent-context-2026-12-26-draft.md`

## Proposed changes

- **Code:** router block changed. `GATHER` removed; `dispute_id` set in `ON_START`. As published, the handoff never happens.
- Say that `SENSITIVE` does not mask `PASS`, `CONTEXT.set`, or `SUMMARY`, local or remote.
- Say that the routing model's request text can carry earlier data.
- Say that the current message always crosses.
- `MODEL_VISIBLE: false` does not protect a value the target names.
- Correct delegate: it receives a request text and session values.
- Verification: check the specialist's `llm_call`, not the `handoff` event.
- Removed: the "Variable sources" list (merged into text); the read-only dropped-value bullet (narrow); the separate memory-grant variation (kept in the table and links).
- `{{related}}` replaced with a "Related HowTos" heading. The live `.mdx` shows `{{related}}` too.

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Supervisor `GATHER` never stored | run | Example broken |
| Sensitive value raw via `SUMMARY`, `CONTEXT.set` | run | Data leak |
| Sensitive `PASS` raw to local target | run | Data leak |
| Sensitive `PASS` raw to remote | run (projection), code (wire) | Data leak |
| Named hidden value reaches target model | run | Data leak |
| Current message sent with `HISTORY: none` | run | Wrong expectation |

## Independent review

Failed on the first draft. All findings fixed except one: no frontmatter added. Files in `articles/` start with `# Title`; the frontmatter lives in the `.mdx`, which has `title`. ABL blocks are unchanged. Rescore pending.

## Decide before publishing

The article now documents unfixed leaks. Ask engineering and security whether to publish those rows or fix first.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/minimize-agent-context.md`
- `agent-platform/abl/how-to/minimize-agent-context.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/minimize-agent-context-2026-12-26-evidence.md`
