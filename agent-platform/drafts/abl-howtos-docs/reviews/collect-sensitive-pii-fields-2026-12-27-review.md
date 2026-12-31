# HowTo Review: collect-sensitive-pii-fields

**Date:** 2026-12-27
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/collect-sensitive-pii-fields.md`
**Topic:** 6.9 - How to collect sensitive or PII fields safely
**Verdict:** update-needed. **Risk: high** (privacy claims are false).

## Proposed changes

- Open with what is not protected. Add a "Where the raw value goes" table.
- Replace both examples with one `FLOW` example that always calls the tool and ends on failure.
- Correct the model, history, trace, reply, mask, `transient`, and passcode claims.
- Add failure paths: rejected input, failed check, looping back, tool errors.
- State new-project PII defaults and the map form of top-level `GATHER`.

## Deleted content

| Deleted | Why |
| ------- | --- |
| Protection table and six-step runtime list | Several rows were false. Replaced by the destination table. |
| Reasoning `IdentityVerifier` example | It can finish without calling the tool. Its `transient` had no effect. |
| `PinVerification` example | A wrong PIN left the flow stuck and saved raw. |
| "Already collected" example | Folded into "Reasoning agent". |
| `SECURE_INPUT` privacy claims | Not run (needs a live voice call). |
| "Validation and lookup error messages never quote the value" | Default validation message checked only. Lookup not run. The retry case stays in Verification. |
| Child-agent history claim and handoff step | General claim not verified beyond one `FLOW` run. |
| Checklist items on `sensitive_display`, pattern name, unused fields, tests | Covered by the property, troubleshooting, and Verification sections. |
| Mistake rows: `mask_config` without `mask`, `mask` on lists, `transient` in `FLOW` | Covered by the property table, or replaced by "do not rely on `transient`". |

## Evidence

| Claim in published article | Current evidence (run) | Impact |
| -------------------------- | ---------------------- | ------ |
| Value must not appear in model prompts; model sees a token | Protection on: extraction model got the raw PIN; reasoning model got it too | False |
| Reply to a sensitive question is always a token or `[redacted]` | Rejected and looped-back replies stay raw | False |
| Traces always masked | `dsl_call` raw with protection off; `llm_call` raw with it on | False |
| Replies have the value replaced | Protection off: streamed chunk, history, trace, event got the raw value | False |
| `transient` removes the value | Value still stored after completion | Broken example |
| `PinVerification` retries | After a failed check it never calls the tool again | Broken example |
| Protection is off by default in development | New projects: PII Detection on, every built-in pattern off | Wrong |
| (missing) list-form top-level `GATHER` | Compiles silently with no fields | Unprotected values |
| (missing) tool error quoting a value | Raw in stored traces, protection on | Leak |
| `passcode` without `sensitive` gets no trace masking | Traces were redacted; value stored raw | Wrong |

## Please decide

- Publish as written, or hold until engineering reviews the product bugs listed in the evidence file.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/collect-sensitive-pii-fields.md`
- `agent-platform/abl/how-to/collect-sensitive-pii-fields.mdx` (published copy)
- `agent-platform/drafts/abl-howtos-docs/evidence/collect-sensitive-pii-fields-2026-12-27-evidence.md`
