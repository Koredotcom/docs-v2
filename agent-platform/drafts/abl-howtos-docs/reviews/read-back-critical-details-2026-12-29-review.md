# HowTo Review: read-back-critical-details

**Date:** 2026-12-29
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/read-back-critical-details.md`
**Topic:** 17.5 - How to read back numbers, codes, and critical details
**Verdict:** update-needed

## Proposed changes

- Fix `Card_Payment`: add `SPEECH_AS: text`, accept "Yes." in the regex. A spoken "yes" fails on the live page.
- Fix `Card_Payment`: add `SUCCESS_WHEN`. On the live page, a declined card (HTTP 200) says the payment is complete.
- Fix `Card_Payment`: do not invite a retry on `ON_FAIL`. Accept only a plain "yes". Add `CANCEL`. Rename `hand_to_agent` to `payment_timed_out`.
- Move each read-back into the `GATHER` prompt. A `RESPOND` on a `GATHER` step plays again after the answer.
- Note that `120 dollars` can fail a `currency` field, and that `SECURE_INPUT` fails on realtime and chat.
- Fix `Reservation_Lookup`: count rejections. The live "no" loop never ends. Add an attempt limit to the confirm step.
- Add "Block an early yes" (`REQUIRE_GATHER_PROMPT_PLAYBACK`), with a realtime row and troubleshooting.
- Corrections acknowledgement: state that the default is English only.
- Fix the decline message: it asked for another card, then ended the call.
- Say that the minimal example has no retry limit.

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Spoken secure values are read as digits unless `SPEECH_AS: text`. | `secure-speech-normalize.ts` `settleSpokenSecureValue`: "Yes" gives `''` (run). `secure-input-executor.ts:559`; `flow.mdx` SPEECH_AS row. | Live example bug. |
| The live regex rejects "Yes" and "Yes.". | `secure-validators.ts` `runRegex` uses `new RegExp(arg)` with no flags. Run: old false, new true. | Live example bug. |
| A successful answer resets `MAX_ATTEMPTS`; a "no" is successful. | `flow-step-executor.ts` `recordFailedFlowStepAttempt` (only on failures), `resetFlowStepAttemptCount` on gather complete (~31648) and on a move to another step (~11576). `flow.mdx`: "A successful exit clears". | Live "stops after three tries" is false. |
| Playback-guarded GATHER is supported. | `validate-preflight.ts:88-106`; `korevg-session.ts` `failProtectedGatherReadback`; `korevg-router.ts` ~15630 (`runtime_guarded`, OpenAI/Nova); `streaming-only-tts-delivery.ts`; `tts-streaming-capability.ts:114`; `flow.mdx` 788-796. | New section. |
| Any 2xx is success without `SUCCESS_WHEN`. | `flow.mdx` SECURE_INPUT "Success"; `executeSecureInput` run. | Live payment bug. |
| `RESPOND` on a `GATHER` step repeats after the answer. | `flow-step-executor.ts`; runtime run. | Live behavior bug in both confirm examples. |
| Corrections default is omitted for non-English. | `flow.mdx` CORRECTIONS. | Clarification. |

## Flagged, not changed

- Product question: is the replay of `RESPOND` on a `GATHER` step intended?
- `how-to` pages with `RESPOND` plus `GATHER` in one step may have the same replay. Not checked.
- Mirror drift: `articles/` copy has an H1, no frontmatter or Back badge, and "Related HowTos". Body matches.
- `flow.mdx` says guarded replay ends the call after bounded retries; not live tested.

## Files to update after approval

- `agent-platform/abl/how-to/read-back-critical-details.mdx`
- `agent-platform/drafts/abl-howtos-docs/articles/read-back-critical-details.md`
- `agent-platform/drafts/abl-howtos-docs/evidence/read-back-critical-details-2026-12-29-evidence.md`
