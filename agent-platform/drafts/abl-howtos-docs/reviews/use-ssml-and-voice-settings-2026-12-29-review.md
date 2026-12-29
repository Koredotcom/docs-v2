# HowTo Review: use-ssml-and-voice-settings

**Date:** 2026-12-29
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/use-ssml-and-voice-settings.md`
**Topic:** 17.2 - How to use SSML and voice-specific response settings
**Verdict:** update-needed

Full proposed page: `use-ssml-and-voice-settings-2026-12-29-draft.md` (based on the published `.mdx`). No code block changed. An independent reviewer checked it.

## Proposed changes

- Fix: only an unsupported provider drops all per-reply settings. An unsupported speed or temperature drops only that setting.
- Scope SSML, per-reply settings, and `EXECUTION.voice` to KoreVG phone calls. Add the Twilio and LiveKit troubleshooting row.
- Complete the `VOICE:` placement list (`ON_INPUT`, `ON_ERROR`, `GATHER` field).
- Add: unknown keys are ignored; exact provider ID; entry agent and profile priority; `voice_id` with a new `provider`.
- Add: ElevenLabs v3 and v4 `speed` behavior; Cartesia, Sarvam AI, and RimeLabs streaming effects.
- Fix the `plain_text` transcript cell, verification steps, the channel table, and the markup troubleshooting row.

## Evidence

Paths are in `abl-platform`, branch `hotfix_Artemis_1.11.2`.

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Unsupported speed keeps the voice change | `voice/voice-config-normalization.ts` `resolveTurnTtsOverride`; executed | Published page is wrong |
| Settings apply on KoreVG only | `resolveVoiceConfig`, `resolveTurnTtsOverride`, SSML engine key: callers only under `voice/korevg/` | Missing limit |
| Unknown key is silent | executed: `SPEEED` compiles with no message | Missing |
| v3/v4 do not apply `speed` when streaming | `packages/config/src/constants/tts-streaming-capability.ts` | New since 1.10.3 |
| Speed or temperature can turn streaming off | same file; `korevg-session.ts` `forceNonStreamingForTtsCompatibility` | Missing |
| Transcript stores reply text | `korevg-filler-boundary.ts` `composeVoiceTurnFinalTexts` | Correction |

## Files to update after approval

- `agent-platform/abl/how-to/use-ssml-and-voice-settings.mdx`
- `agent-platform/drafts/abl-howtos-docs/articles/use-ssml-and-voice-settings.md`

## Drift between published page and `articles/`

Format only: the `.mdx` has frontmatter, the Back badge, and `{{related}}`; the `.md` has an H1 and a "Related HowTos" heading. Body text is the same.

## Needs a human

- Reference (`voice.mdx`, `rich-content.mdx`) says per-reply `instructions` applies to OpenAI Realtime and Gemini Live. Consumer not verified.
- Not verified: per-reply (buffered) `speed` on ElevenLabs v3 or v4. Confirm with engineering.

## Scores and risk

Independent review: lowest score 3 before, 4 after (see evidence). Risk: low. No live call was made. Prettier was not run.
