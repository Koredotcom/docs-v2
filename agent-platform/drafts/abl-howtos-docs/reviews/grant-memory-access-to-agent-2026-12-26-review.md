# HowTo Review: grant-memory-access-to-agent

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/grant-memory-access-to-agent.md`
**Topic:** 5.6 - How to grant another agent access to memory
**Verdict:** update-needed
**Risk:** High: privacy claim is wrong
**Draft:** `reviews/grant-memory-access-to-agent-2026-12-26-draft.md`

## Proposed changes

- Remove "a target does not see the caller's stored values". State what a grant does and does not control.
- Fix verification: the first target model call is entity extraction.
- Add silent failures: ignored write, `SET` without `granted_memory.`, grant outside `CONTEXT`, `access: write`.
- Fix troubleshooting: the refusal reason is not visible to the user.
- Rename `user.preferred_language` to `user.loyalty_tier` (block 3): language reaches the target without a grant.
- State that a target declaring the same path can overwrite it without `readwrite`.
- Add dropped list forms and the `RETURN: true` repeat handoff.
- Add a full readwrite path; complete the profile and delegate variations.
- Replace broken `{{related}}` with `## Related HowTos`.

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Ungranted values readable by target templates and conditions | run; matches published pass-fields and minimize-context articles | Data exposure |
| `user` values reach target prompt | run | Data exposure |
| Read-only write is ignored silently | run | Hard to debug |
| `memory_grants` outside `CONTEXT` compiles silently | compile | Grant missing |
| `access: write` becomes `read` | compile | Writes lost |
| Declared path overwritten without `readwrite` | run | Data integrity |
| Items without `- path:` dropped | run | Grant missing |
| `intent.category` route repeats with `RETURN: true` | run | Conversation stuck |

Proof and open items: `evidence/grant-memory-access-to-agent-2026-12-26-evidence.md`. First review failed (lowest 2); rescore pending.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/grant-memory-access-to-agent.md`
- `agent-platform/abl/how-to/grant-memory-access-to-agent.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/grant-memory-access-to-agent-2026-12-26-evidence.md`
