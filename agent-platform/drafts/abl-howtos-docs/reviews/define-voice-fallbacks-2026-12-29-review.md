# HowTo Review: define-voice-fallbacks

**Date:** 2026-12-29
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/define-voice-fallbacks.md`
**Topic:** 17.8 - How to define fallback behavior for voice failures
**Verdict:** update-needed

## Proposed changes

- Fix: `ON_ERROR` `THEN: ESCALATE` now runs a real escalation (concept table row, common mistake, troubleshooting).
- Fix: `fallback_model` is now used, as a last backup, when channel recovery is on.
- Fix: rename **Channel recovery and graceful failure** to **Backup models and channel recovery**; update its settings (backup purposes, attempts, messages). **Sequential model fallback** no longer exists.
- Add: realtime voice backup (KoreVG realtime), with what the caller hears.
- Add: `ESCALATE` and project handoff/transfer do not run on realtime voice or Twilio; the call ends.
- Add: `COMPLETE` as an `on_exhausted` target; Code Tool errors are not retried.
- Fix: in `Error_Voice_Delivery`, indent `VOICE` under `RESPOND`. As published, the block is ignored.
- Fix: the scripted card agent no longer claims its `llm_error` line plays on a model failure.
- Add: the hold hook needs **When the limit is reached** set to run the hook.
- Add: realtime call starts on the backup; `fallback_model` attempt limit; validation escalation.
- Only one code block changed (indentation in `Error_Voice_Delivery`).

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| `VOICE` level with `RESPOND` is dropped | `parseErrorHandler`; IR probes | Live page is wrong. |
| Scripted flow makes no reply model call | `runV2Extraction` stores stage errors | Live page is wrong (code reading). |
| New projects end the call at the hold limit | `newProjectCallerHoldSeed` | Live page omits the setting. |
| `ON_ERROR` escalates | `authored-escalation.ts`; `flow-step-executor.ts` `escalateFlowCallErrorHandler`; `reasoning-executor.ts` ~27871 | Live page is wrong. |
| `fallback_model` used with recovery | `llm/model-recovery.ts` `planModelRecovery` (`agentFallbackModel`) | Live page is wrong. |
| Attempts 0-4, default 1 | `channel-recovery.ts` `maxAttempts` | New. |
| Studio labels | `studio.json` `channel_recovery_*` | Live labels are stale. |
| Realtime backup | `korevg/realtime-backup/opt-in.ts`, `realtime-failover-router-ports.ts`, `channel-recovery.ts` schema | New feature. |
| Routes off KoreVG pipeline act as `custom` | `no-input-config.ts` ~421 | Live page lists only hook and step. |

## Open items for the user

- Not run on a live call: error escalation on voice, hold-hook transfer, realtime backup switch and lines.
- Product issue: a misplaced `VOICE` in `ON_ERROR` is dropped with no warning.
- `design-low-latency-voice-flows.mdx` (line 151) still uses the old section and toggle names. Not edited.

## Files to update after approval

- `agent-platform/abl/how-to/define-voice-fallbacks.mdx`
- `agent-platform/drafts/abl-howtos-docs/articles/define-voice-fallbacks.md`
- `agent-platform/drafts/abl-howtos-docs/topics.md`
