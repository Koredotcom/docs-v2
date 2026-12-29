# HowTo Review: write-voice-friendly-responses

**Date:** 2026-12-29
**Article:** `agent-platform/abl/how-to/write-voice-friendly-responses.mdx`
**Topic:** 17.1 - How to write voice-friendly agent responses
**Verdict:** update-needed

## Proposed changes

- Cleanup: it cannot change speech-to-speech provider audio. It leaves raw URLs and some emoji. It removes paired asterisks.
- Profile example: `WHEN` lists all voice channel names.
- New subsection "Add rules without replacing the default": profile `INSTRUCTIONS`, `PRIORITY` rule, per-reply `instructions`.
- Minimal example: the reply shown needs a real tool.
- One code block changed (`WHEN` line). All blocks parse and compile.

## Evidence

Paths are in `abl-platform`, branch `hotfix_Artemis_1.11.2` (`db320f30555`). Full record is in the evidence file.

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Cleanup acts on text only | `services/channel/channel-adapter.ts` | Claim "every voice reply" corrected |
| Emoji and URL gaps, asterisk removal | `stripForVoice` probes | Table and list updated |
| KoreVG calls use `channel.name` `voice` | `services/voice/korevg/korevg-router.ts:8722` | Sentence added |
| Other voice names exist | `channels/manifest.ts` | `WHEN` extended |
| Profile `INSTRUCTIONS` appends | `services/execution/prompt-builder.ts:1564` | Subsection added |
| Higher `PRIORITY` wins | `services/execution/profile-resolver.ts:496` | Sentence added |
| Rule order: profile, agent, default | `services/execution/prompt-voice-response-rules.ts` | None |

## Drift: published page vs `articles/`

Body text is the same. `articles/` has no frontmatter and no Back badge, uses the title "Write voice-friendly agent responses", and has "## Related HowTos" in place of `{{related}}`.

## Files to update after approval

- `agent-platform/abl/how-to/write-voice-friendly-responses.mdx`
- `agent-platform/drafts/abl-howtos-docs/articles/write-voice-friendly-responses.md`
- `agent-platform/drafts/abl-howtos-docs/topics.md` (article cursor)
