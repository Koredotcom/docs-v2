# HowTo Review: collect-with-flow-gather

**Date:** 2026-12-27
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/collect-with-flow-gather.md`
**Topic:** 6.2 - How to collect information inside a FLOW step
**Verdict:** update-needed
**Risk:** high. Published examples lose optional data and cannot reopen collection.

## Proposed changes

- Optional fields: add `strategy: llm` to `phone` and `notes`; correct "extracts required and optional".
- Card example: add `ON_ERROR`, `ESCALATE`, and `MAX_ATTEMPTS: 5` with `ON_EXHAUSTED: ESCALATE`; reword the confirmation; match `yes` exactly.
- Correct `retry_prompt`, `max_retries`, `MAX_ATTEMPTS`, `_missing`, trace steps, and one warning cause.
- Add three rows: optional capture, `RESPOND` repeat, `retry_prompt`/compile errors.

Deleted:

- `retry_prompt: "Enter exactly four digits."` in the card example. It never shows with `CORRECTIONS: true`.
- `RESPOND: "Okay, let us update the details."` It printed before every repeat, glued to the next message.
- `or {{_missing}}`. It renders as a JSON array.
- "ask for it in a separate prompt" (optional-field row). Not verified.

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Step extracts optional fields | Run: `notes` never requested without `strategy` | Data lost |
| "no" returns to collection | Run: same confirmation repeats | Example broken |
| `contains("yes")` confirms | Run: "yes but ship to 9 Oak Ave" submits old address | Wrong shipment |
| Re-ask uses `retry_prompt` | Run: ignored with `CORRECTIONS: true` | Wrong claim |
| `max_retries` follows `ON_ERROR` | Run: only agent-level; card example had none | Endless retries |
| `MAX_ATTEMPTS` counts failures | Run: turns with progress count too | Early exit |
| `dsl_collect` has mode `gather` | Trace output: no such mode | Wrong step |

## Product bugs (for engineering)

- `CORRECTIONS: true` suppresses the authored `retry_prompt`.
- A step-level `ON_ERROR` for `max_retries_exceeded` compiles and never runs.
- A step `RESPOND` with `GATHER` is sent again after collection.
- With `CORRECTIONS: true`, the `max_retries` handler runs one reply late.
- `{{_missing}}` renders as JSON.

## Open for your review

- The card step limit of 5 attempts is a suggested value.
- The `genesys` transfer was not run against a real connection.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/collect-with-flow-gather.md`
- `agent-platform/abl/how-to/collect-with-flow-gather.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/collect-with-flow-gather-2026-12-27-evidence.md`
