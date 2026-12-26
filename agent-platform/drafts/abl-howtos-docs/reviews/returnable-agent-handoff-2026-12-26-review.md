# HowTo Review: returnable-agent-handoff

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/returnable-agent-handoff.md`
**Topic:** 4.5 - Returnable agent handoff
**Verdict:** update-needed
**Risk:** Medium: wrong behavior claims
**Draft:** `reviews/returnable-agent-handoff-2026-12-26-draft.md`

## Proposed changes

- Fixed claims: replay routing, `action: continue`, four return paths, values without `MAP`.
- Added `HAND_BACK: when_finished`, `CALL`, `child_history`.
- **New code:** a working topic-change example replaces the `parentReturn` block.
- **Deleted:** two `siblingIntentMs` sentences (internal detail) and the old `parentReturn` text.

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Replay skips `WHEN` checks | apps/runtime/src/services/runtime-executor.ts ~35863 | Was wrong |
| `continue` runs the parent at once | execution/routing-executor.ts ~8560 | Was wrong |
| Without `MAP`, gathered values arrive under child names | execution/routing-executor.ts ~17129 | Was wrong |
| `answerFirst` default depends on project seed | pipeline/config.ts | Was wrong |

Scores, open items and proof: `evidence/returnable-agent-handoff-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/returnable-agent-handoff.md`
- `agent-platform/abl/how-to/returnable-agent-handoff.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/returnable-agent-handoff-2026-12-26-evidence.md`
