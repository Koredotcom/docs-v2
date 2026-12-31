# HowTo Review: collect-multiple-fields-naturally

**Date:** 2026-12-27
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/collect-multiple-fields-naturally.md`
**Topic:** 6.4 - How to collect multiple fields across a natural conversation
**Verdict:** update-needed
**Risk:** high. The first example can end the conversation without searching.

## Proposed changes

- Flight example: remove `COMPLETE`.
- Beneficiary example: remove the step `PROMPT`, `retry_prompt`, and `max_retries`. Accept only `yes` or `Yes`. Show country only when captured.
- Beneficiary example: `no` now hands off. State that `MAX_ATTEMPTS` does not limit the confirmation.
- Fix claims on parallel tool calls, `GATHER_INCOMPLETE`, `description` with `inline_gather`, combined questions, and optional fields.

- Add: without `inline_gather`, corrections are ignored.
- Replace the literal `{{related}}` with `## Related HowTos`.

## Deleted content

| Deleted | Why |
| ------- | --- |
| `COMPLETE` block | Ends the conversation with static text, even with no search. |
| Step `PROMPT` with `{{_missingList}}` | Shows field names to customers. |
| `retry_prompt`, `max_retries` | The prompt never showed. `MAX_ATTEMPTS` escalated first. |
| `RESPOND: "Tell me which detail to change."` | Showed above the unchanged confirmation. |
| "Because the field prompts are noun phrases..." | False: `{{_missingList}}` does not use prompts. |
| Mistake row on noun phrases; troubleshooting row "asks one field at a time" | False. Replaced. |
| "in parallel with domain tools"; "It helps the next turn" | False or misleading. |

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Agent searches when fields are complete | Run: `COMPLETE` replied and ended with no search | Broken example |
| Extraction runs in parallel with domain tools | Run: same-response call got `TOOL_NOT_VISIBLE_TO_REASONING_SURFACE` | Wrong |
| Early call returns `GATHER_INCOMPLETE` | Same run | Wrong result code |
| `description` labels the value | Run: `_extract_entities` uses `prompt` | Wrong for `inline_gather` |
| Prompts read well in the combined question | Run: reply listed `beneficiary_name, beneficiary_account` | Wrong |
| `retry_prompt` re-asks | Run: generic line only | Wrong |
| `yes` check saves only on consent | Run: "yes, but the country is France" saved | Unsafe example |

## Open for human review

- Replies such as `nope` can repeat the confirmation without limit. Product fix, or add a counter?

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/collect-multiple-fields-naturally.md`
- `agent-platform/abl/how-to/collect-multiple-fields-naturally.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/collect-multiple-fields-naturally-2026-12-27-evidence.md`
