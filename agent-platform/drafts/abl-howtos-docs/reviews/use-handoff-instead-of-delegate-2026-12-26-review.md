# HowTo Review: use-handoff-instead-of-delegate

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/use-handoff-instead-of-delegate.md`
**Topic:** 4.1 - When to use HANDOFF instead of DELEGATE
**Verdict:** update-needed
**Risk:** Low
**Draft:** `reviews/use-handoff-instead-of-delegate-2026-12-26-draft.md`

## Proposed changes

- **Code:** claims example fixed. As published, its routes stay blocked. The hub now routes on intent only.
- Silent handoff mode: the target is heard only by default.
- The target also receives some caller session values.
- `RETURN` must be lowercase `true`. `EXPECT_RETURN` alias.
- Router handling of unmatched requests; `handoff_condition_check` can be absent; `PASS` names are not checked.
- Scope paragraph, claims check step.

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| `RETURN` parsing is case-sensitive | packages/core/src/parser/agent-based-parser.ts (value === 'true') | Silent permanent handoff |
| Router turns without a route are repaired, not answered | execution/reasoning-executor.ts:21912; prompt-builder.ts:5996 | Wrong expectation |
| Condition event only on evaluated routes | routing-executor.ts checkDeterministicRouting | Troubleshooting |

Scores, open items and proof: `evidence/use-handoff-instead-of-delegate-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/use-handoff-instead-of-delegate.md`
- `agent-platform/abl/how-to/use-handoff-instead-of-delegate.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/use-handoff-instead-of-delegate-2026-12-26-evidence.md`
