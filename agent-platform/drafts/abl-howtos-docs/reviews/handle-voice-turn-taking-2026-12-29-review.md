# HowTo Review: handle-voice-turn-taking

**Date:** 2026-12-29
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/handle-voice-turn-taking.md`
**Topic:** 17.4 - How to handle barge-in, pauses, and unclear audio
**Verdict:** update-needed

Draft: `reviews/handle-voice-turn-taking-2026-12-29-draft.md` (based on the published `.mdx`). Risk: medium. Two existing examples change behavior (independent review).

## Proposed changes

- Add `filler_caller_speech`: concept table row, new subsection, realtime row, checklist, troubleshooting, trace event.
- State that the voice gateway can ignore an acknowledgement without authored phrases, in either listening mode. "Does nothing" becomes "matches nothing".
- State that `on_exhausted: transfer` on an agent or step ends the call.
- Add `SECURE_INPUT` keypad barge-in (`BARGE_IN: dtmf`).
- Add the expected-digit-count hint for turn detection.
- Realtime `disallow`: replace "support for later replies is not confirmed" with the verified behavior.
- Fix `Terms_Reader`: `barge_in: allow` let callers interrupt in `turn_taking`. Now `disallow`. The live page is wrong today.
- Fix `Account_Verifier`: add `mode: background`, because a derived call can leave the disclosure interruptible. The live page has the same gap.
- Correct the `turn_taking` description and the `interrupt` filler coverage.
- Add missed silence behavior: step, `COMPLETE`, and `ESCALATE` targets; pipeline-only routes and hooks; project transfer and handoff; `order`, `play_style`, `barge_in`.

## Evidence

Paths are under `abl-platform` on `hotfix_Artemis_1.11.2`.

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Four filler modes, default `interrupt` | `packages/config/src/constants/filler-caller-speech.ts:10`; `apps/runtime/src/services/execution/conversation-behavior-resolver.ts:358` | New |
| Path support | `filler-caller-speech.ts` `FILLER_CALLER_SPEECH_CAPABILITY` | New |
| Judge required | `apps/runtime/src/services/voice/filler-caller-speech/eligibility.ts` `selectJudge` | New |
| Filler still stops without turn detection | `apps/studio` en messages, `filler_caller_speech_smart_help` (UI text only) | New, weaker proof |
| Gateway acknowledgement verdict | `apps/runtime/src/services/voice/korevg/gateway-backchannel-verdict.ts:1-30`; `korevg-session.ts:40545` | Omitted before |
| `transfer` warns, call ends | `packages/compiler/src/platform/ir/validate-no-input-targets.ts:123-140`; harness | Omitted before |
| Keypad barge-in | `validate-secure-input-field-voice.ts:88`; `secure-input-executor.ts:504`; harness | New |
| Digit-count hint | `apps/runtime/src/services/voice/expected-answer-shape.ts:50`; `execution/gather-presentation.ts:200`; `korevg/turn-detection.ts:188` | New |
| Realtime `disallow` | `korevg-router.ts:13822-13835` (greeting), `:47552`, `:47628` (later reply) | Corrected |
| `turn_taking` + `allow` is interruptible | `korevg-session.ts:12225`; `korevg-listening-barge-in-tt-states.e2e.test.ts` header | Wrong example |
| Derived `background` leaves earlier `disallow` line open | `korevg-listening-barge-in-background.e2e.test.ts` "step disallow on an earlier segment" | Wrong example |
| Silence flow targets; pipeline only | `flow-terminal-target.ts`; `no-input-config.ts:421`; harness | Omitted |
| Project silence actions | `project-runtime-config.ts:1234` | Omitted |

## Drift: `.mdx` vs `articles/`

Format only: frontmatter and Back badge replace the H1; `{{related}}` replaces `## Related HowTos`. No content drift.

## Needs a human

- `agent-platform/abl/reference/behavior-profiles.mdx` example uses `on_exhausted: transfer` on an agent. That warns and ends the call.
- `agent-platform/abl/reference/voice.mdx` does not mention `filler_caller_speech`.
- Gemini greeting protection and the OpenAI per-reply window are channel API options with no Studio control found. The draft omits them. Confirm.
- Confirm that contextual delivery (lab and dev only) stays out of this article.

## Files to update after approval

- `agent-platform/abl/how-to/handle-voice-turn-taking.mdx`
- `agent-platform/drafts/abl-howtos-docs/articles/handle-voice-turn-taking.md`
