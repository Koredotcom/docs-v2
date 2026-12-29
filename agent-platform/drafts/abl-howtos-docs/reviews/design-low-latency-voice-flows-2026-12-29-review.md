# HowTo Review: design-low-latency-voice-flows

**Date:** 2026-12-29
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/design-low-latency-voice-flows.md`
**Topic:** 17.7 - How to design low-latency voice flows
**Verdict:** update-needed

## Proposed changes

- Filler defaults table: first filler 300 ms (was 500 ms without the profile). Add follow-up gap (3,000 ms) and answer pause (650 ms). Add the realtime first-filler wait.
- Troubleshooting: the answer pause default is 650 ms, not 0.
- Channel recovery: use the current Studio labels.
- Add **Switch to Natural** and **Start-up fillers**.
- Link caller speech during fillers, and the `speed`/`temperature` streaming limit.
- Rename **Voice Metrics** to **Voice quality** for past sessions.
- Say that replies play buffered when **Barge-in** is off with no listening mode set.
- Block 2: add `CLEAR: [order_id]`. Without it, a failed lookup retries without asking.
- Block 3: `ON_PARTIAL` now replies and ends, so no empty value is spoken.
- Limit realtime hold phrases to Gemini Live and GPT-Live. Add **Connect greeting**.
- Fix the filler key lookup order. Remove the barge-in cancel claim for `PARALLEL`.
- Remove the "generation budget (2,000 ms)" detail. It is replaced by "If a generated line is not ready in time".

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Pipeline defaults 300 / 3,000 / 650 ms | `packages/shared-kernel/src/voice-wait-presets.ts` (`FILLER_PIPELINE_TIMING_DEFAULTS`); `filler/types.ts` `DEFAULT_VOICE_PIPELINE_FILLER_CONFIG`; `filler/config.ts` `resolveFillerConfig` | Live page is wrong. |
| Realtime 500 ms, 300 ms with profile | `FILLER_REALTIME_VOICE_DELAY_MS`; `VOICE_PROFILE_FILLER_DEFAULTS.nativeTurnDelayMs` | Added. |
| Studio labels for hedging | `en/studio.json` `channel_recovery_title`, `channel_recovery_hedging`, `_description`; `RuntimeConfigTab.tsx` ~5123 | Live labels no longer exist. |
| Natural preset | `NATURAL_WAIT_PRESET`; `VoiceWaitExperience.tsx`; `shouldOfferNatural` | New. |
| Start-up fillers | `korevg-startup-wait-feedback.ts`; `korevg-session.ts` `beginStartupWaitFeedback` | New. |
| Past sessions show **Voice quality** | `AppShell.tsx` `SessionInvestigationPage`; `BoundedVoiceQualityView.tsx` | Live page is wrong. |
| Barge-in off buffers replies | `korevg-session.ts` `applyListeningModeStreamingCell` | Missing on live page. |
| Retry loop in scripted example | `getUnsetStepGatherFieldNames` | Live example is wrong. |
| Caller speech modes | `filler-caller-speech/`; sibling 17.4 article | Link only. |

## Mirror drift

`articles/design-low-latency-voice-flows.md` differs from the live page only in the wrapper: H1 instead of frontmatter and Back badge, and "Related HowTos" instead of `{{related}}`.

## Files to update after approval

- `agent-platform/abl/how-to/design-low-latency-voice-flows.mdx`
- `agent-platform/drafts/abl-howtos-docs/articles/design-low-latency-voice-flows.md`
