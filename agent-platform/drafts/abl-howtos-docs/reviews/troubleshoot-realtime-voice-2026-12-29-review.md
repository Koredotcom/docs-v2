# HowTo Review: troubleshoot-realtime-voice

**Date:** 2026-12-29
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/troubleshoot-realtime-voice.md`
**Topic:** 17.9 - How to observe and troubleshoot realtime voice behavior
**Verdict:** update-needed

Draft: `reviews/troubleshoot-realtime-voice-2026-12-29-draft.md` (based on the live page).

## Proposed changes

- Fix: past sessions have a **Voice quality** view, not a **Voice Metrics** tab.
- Fix: button is **Load more**, not **Continue reading**.
- Fix: the `silence` exit tag works on pipeline voice only.
- Fix: pipeline voice also writes `voice_barge_in`.
- Fix: realtime records time to first audio and turn time, not the pipeline end-to-end measure.
- Add: how to filter sessions by `_meta` value (**More filters** > **Metadata**).
- Add: **Call details**, **Containment**, **Recorded turn latency**, transcript **Export**, three trace events.
- Fix: the example now waits for an answer. Before, the call completed at start, so silence and hold could not happen.
- Fix: **Network Quality (MOS)**, **TTS Quality**, **Call Termination**, and **Call details** contents.
- Fix: KoreVG realtime provider errors are `error` events (`realtime_provider_error`). Removed `voice_realtime_turn_start` and `_end`.
- Add: trace **Search scope**, **Minimum STT confidence**, silent-call filter test.
- Add: **Caller hold** must be on for the hold hook. **Play from this turn** needs a recording.

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Session opens the investigation page | `AppShell.tsx` `case 'sessions'` renders `SessionInvestigationPage`; `SessionDetailPage` has no importer | Navigation steps changed |
| View label is Voice quality | `sessions.investigation.page.voice` | Same |
| Load more | `BoundedVoiceQualityView.tsx` `t(retryFrom ? 'load_more' : 'retry')`; `continue` key removed | Label fix |
| Hooks do not run on realtime | `korevg-router.ts` `voice_no_input_route_unsupported`; published 17.7 article | Scope note |
| Barge-in event in both modes | `korevg-session.ts` `emitVoiceTraceEvent('voice_barge_in'`; the class serves pipeline and realtime | Wording fix |
| Metadata filter reads custom dimensions | `packages/analytics-clickhouse/src/session-metadata-reader.ts` header; `custom-dimensions.ts` lists `SET _meta.*` as a source | New step |
| Containment derived from outcome and errors | `VoiceMetricsTab.tsx` `deriveVoiceContainment` | New row |
| Silence not split without processing time | `attributeSilence`; `call_activity.attribution_not_recorded` | New caution |
| Export | `SessionsListPage.tsx` `exportVisible`; `TRANSCRIPT_EXPORT_ENABLED` default `true`; `dialog_description` | New paragraph |
| Entry step runs at call start | `runtime-executor.ts` `initializeSession`, `runInitialFlowStep` | Example changed |
| Card contents | `VoiceMetricsTab.tsx` | Panel table changed |
| Realtime events by channel | `korevg-router.ts`, `realtime-voice-executor.ts`, `voice-trace.ts` | Events table changed |

## Files to update after approval

- `agent-platform/abl/how-to/troubleshoot-realtime-voice.mdx`
- `agent-platform/drafts/abl-howtos-docs/articles/troubleshoot-realtime-voice.md`
- `agent-platform/drafts/abl-howtos-docs/evidence/troubleshoot-realtime-voice-2026-12-29-evidence.md`
