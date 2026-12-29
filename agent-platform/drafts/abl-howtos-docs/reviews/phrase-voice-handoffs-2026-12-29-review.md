# HowTo Review: phrase-voice-handoffs

**Date:** 2026-12-29
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/phrase-voice-handoffs.md`
**Topic:** 17.6 - How to phrase handoffs in a voice conversation
**Verdict:** update-needed

## Proposed changes

- Filler: it plays only on a slow handoff, not on every handoff.
- Add Amazon Connect Voice to the channels with their own voice escalation path.
- Say that constraint `ON_FAIL: ESCALATE` and handoff or delegate `ON_FAILURE: escalate` only mark the session. Amazon Connect differs.
- Add which voice channels can transfer a call.
- Correct announcement waits: 12 seconds for a `RESPOND` (streaming speech synthesis only), 12 to 45 seconds for `message`.
- Add `routing.voice.sip_transfer_id` and `remote_handoff_message_voice`.
- Say that a guardrail message or `ON_ERROR` `RESPOND` replaces the escalation line.
- Realtime: name the providers that receive the transition line. Azure OpenAI is not confirmed.

No example changed.

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Filler waits for a delay. | `filler/config.ts` `resolveFillerConfig`; `shared-kernel/voice-wait-presets.ts` (`voiceDelayMs: 300`); `runtime-executor.ts` `traceToFillerOperation` | Live page implies a filler on every handoff. |
| Amazon Connect Voice has its own path. | `korevg-session.ts` (~52285, `amazon_connect_voice`); `CreateInstanceDialog.tsx` (~1282) | New in 1.11.2. |
| Constraint and `ON_FAILURE` escalate only mark the session. | `escalate-to-human.mdx` construct table (docs commit `9f31e108f`); `multi-agent-and-supervisor.mdx` line 1053 | Live page omits it. |
| Authored line replaces the confirmation. | `routing-executor.ts` (~24580-24598); `reasoning-executor.ts` (~27876) | Live order was incomplete. |
| Without `brief`, realtime keeps the model quiet about the switch. | `korevg-router.ts` (~46632, ~46826) | Live row was incomplete. |
| Realtime line goes to OpenAI, Gemini, Grok, Nova Sonic. | `routing-executor.ts` (~8465, ~16405) | Live page claims all providers. |
| Transfer support differs by voice channel. | `voice-feature-capabilities.ts` | Missing from live page. |
| `RESPOND` before a transfer waits 12 seconds, streaming only. | `korevg-session.ts` `playPendingSpeechBeforeTransfer` | Live page is wrong (12 to 45 seconds). |

## Files to update after approval

- `agent-platform/abl/how-to/phrase-voice-handoffs.mdx`
- `agent-platform/drafts/abl-howtos-docs/articles/phrase-voice-handoffs.md`
- `agent-platform/drafts/abl-howtos-docs/evidence/phrase-voice-handoffs-2026-12-29-evidence.md`

## Needs a human

- Mirror drift, format only: the mirror has an H1 instead of frontmatter and Back badge, `## Related HowTos` instead of `{{related}}`, and no backticks in the default escalation line.
- `escalate-to-human.mdx` names Genesys Audio Connector as the only exception. Amazon Connect Voice also uses that path.
- `escalate-to-human.mdx` does not say that LiveKit and browser voice cannot transfer a call.
- `reference/voice.mdx` omits `routing.voice.sip_transfer_id` from its destination order.
- No live call or SIP trunk test.
