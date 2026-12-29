# Review: configure-voice-speaking-style

**Date:** 2026-12-29
**Topic:** 17.3
**Verdict:** update-needed
**Code:** `hotfix_Artemis_1.11.2` (was 1.10.3)
**Draft:** `reviews/configure-voice-speaking-style-2026-12-29-draft.md`
**Lowest quality score:** 4 of 5 (independent review; 3 before fixes)

## Proposed changes

| # | Section | Change | Reason |
| - | ------- | ------ | ------ |
| 1 | What the model is told, Concept | Underscore rule limited to three keys. Corrected which keys the compiler checks. | Fix. |
| 2 | How it works | Profile `delivery` and `VOICE` `instructions` replace the agent values. | Fix. |
| 3 | Voice-only profile | `WHEN` lists all voice channel types. | Twilio, LiveKit, and others were missed. |
| 4 | Control the reply language | Correct the `interaction_context` line. Add `SET_INTERACTION_LANGUAGE`. | Fix and missing scenario. |
| 5 | Guard realtime delivery | Limit the condition to `ownership` and `acknowledge`. Add the GPT-Live failure. | Calls fail to start. |
| 6 | New: Keep contextual delivery off | Warning only, no enable steps. | Code allows it. Product policy says lab and dev only. |
| 7 | Keys that have no effect | Add `delivery.guidance`, `delivery.reflect.echo`. | No runtime reader. |

## Needs a human

- Confirm the `contextual` warning. Source: `ABL_SPEC.md` ("Lab and dev only until increment 3"). The runtime does not enforce it.
- The article is about 2,600 words. Decide if it must be shorter.
- Public reference: `behavior-profiles.mdx` lists `speaking.variety`, which the compiler rejects (open from 2026-11-29).
- `articles/` copy differs from the `.mdx` in format only.
- `{{related}}` kept as is.

## Not verified

No live call or Studio session.

## Evidence

`evidence/configure-voice-speaking-style-2026-12-29-evidence.md`

## Files to update after approval

- `agent-platform/abl/how-to/configure-voice-speaking-style.mdx`
- `agent-platform/drafts/abl-howtos-docs/articles/configure-voice-speaking-style.md`
- `agent-platform/drafts/abl-howtos-docs/topics.md`

## Publication decision (2026-12-29)

The user approved publication with all `contextual` content removed, because the setting is for lab and development projects only. This replaces any coverage of `contextual` recorded above.
