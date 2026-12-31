# HowTo Review: silently-extract-values

**Date:** 2026-12-27
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/silently-extract-values.md`
**Topic:** 6.6 - How to silently extract values without asking the user
**Verdict:** update-needed
**Risk:** high. The published article can lead to silently lost values.

## Proposed changes

- Add "Where to declare the field". A top-level silent field in a `FLOW` agent misses the opening message.
- Fix the required-field rule and the error text.
- Add "Let the customer change a value". The first value stays by default.
- Add failure rows. Add one line on `REASONING: true` steps. Fix `{{related}}`.
- Example 1 reply now omits empty filters. It read "Status filter: . Minimum amount: ." Other code blocks are unchanged.
- Define "opening message".

Deleted or replaced:

- "A silent field stays in the extraction scope even when the agent is collecting a different step. A top-level silent field is extracted in every `FLOW` step."
- "A required silent field blocks completion, and the step has no question to ask for it."
- "Please provide the required information to continue." and `missing_extract_only_context`.
- "How the runtime extracts:" label, now the "Extraction settings" heading.

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Top-level silent field is read in every step | Run: opening message not read; later steps read | Value lost |
| Silent field is read while another step collects | Run: false for a step's own field | Value lost |
| Required silent field blocks completion | Run: true for a step's own field; reasoning agent and top-level `FLOW` field complete without it | Wrong expectation |
| Error text is "Please provide..." | Run: "I was unable to complete the response. Please try again." | Search and troubleshooting fail |
| Trace shows `missing_extract_only_context` | Run: trace shows `extract_only_context_missing` | Wrong trace search |
| Later values (not stated) | Run: ignored without `CORRECTIONS` or `inline_gather` | Stale value |

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/silently-extract-values.md`
- `agent-platform/abl/how-to/silently-extract-values.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/silently-extract-values-2026-12-27-evidence.md`
