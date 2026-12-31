# HowTo Review: design-channel-specific-welcome

**Date:** 2026-12-25
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/design-channel-specific-welcome.md`
**Topic:** 2.7 - How to design channel-specific welcome experiences
**Verdict:** update-needed
**Risk:** High: the published examples miss KoreVG and other voice channels
**Full proposed text:** `agent-platform/drafts/abl-howtos-docs/reviews/design-channel-specific-welcome-2026-12-25-draft.md`

## Proposed changes

- Match every voice channel type: phone calls can report `voice` or `korevg`.
- Add `amazon_connect_voice`, `amazon_connect`, `mcp`, and `gemini`.
- Correct realtime provider behavior and the Connect greeting description.
- Move channel settings into their own section with tables.
- Add a first-reply greeting for channels without a welcome.
- Remove the launcher example and the separate voice-family example.

## Evidence

See `agent-platform/drafts/abl-howtos-docs/evidence/design-channel-specific-welcome-2026-12-25-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/design-channel-specific-welcome.md`
- `agent-platform/abl/how-to/design-channel-specific-welcome.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/design-channel-specific-welcome-2026-12-25-evidence.md`
