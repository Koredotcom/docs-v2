# HowTo Review: collect-with-global-gather

**Date:** 2026-12-27
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/collect-with-global-gather.md`
**Topic:** 6.1 - How to collect information with global GATHER
**Verdict:** update-needed

Draft: `reviews/collect-with-global-gather-2026-12-27-draft.md`. Risk: medium. A published example promises behavior that does not happen.

## Proposed changes

- Fix: `retry_prompt` does not reach the model on a default reasoning agent. Format moved into `prompt`.
- Fix: `datetime` drops the time.
- Fix: enum synonyms need a reusable entity. Linked.
- Add: cancel behavior and `SEMANTIC_CONTROLS`.
- Add: `COMPLETE` ends the conversation.
- Fix: the optional `memo` was never captured. Added `strategy: llm`.
- Fix: `retry_prompt` also needs a step without `CORRECTIONS: true`. Escalation needs an agent-level `ON_ERROR`.
- Update verification step 3, checklist, mistakes, and troubleshooting. The reject reason is in `ner_stage_resolution`.

Deleted: the `retry_prompt` line in `Claim_Intake`, and the claim that the model receives it as a hint.

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Model receives `retry_prompt` | Run: absent from every model call. Code: read only by the FLOW executor | Wrong |
| `datetime` becomes an ISO value | Run: `2027-03-03T14:30` stored as `2027-03-03` | Misleading |
| `enum` matches synonyms | Run: matches through `entity_ref` synonyms | Incomplete |
| `memo` is collected | Run: "rent" dropped without `strategy`, stored with it | Data lost |
| Cancel | Run: `gather.cancel` clears values and completes. Typed text: code only | Missing |

## For human review

- Product bug: `retry_prompt` is ignored in top-level `GATHER`.
- Product bug: `datetime` loses the time.
- Product gap: the model sees only `Invalid <field>` for a regex failure.
- Doc bug: `agent-platform/abl/reference/gather.mdx` (top-level `GATHER` paragraph) also says the model receives `retry_prompt`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/collect-with-global-gather.md`
- `agent-platform/abl/how-to/collect-with-global-gather.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/collect-with-global-gather-2026-12-27-evidence.md`
