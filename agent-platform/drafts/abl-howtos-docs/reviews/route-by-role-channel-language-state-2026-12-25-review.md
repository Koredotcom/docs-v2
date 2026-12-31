# HowTo Review: route-by-role-channel-language-state

**Date:** 2026-12-25
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/route-by-role-channel-language-state.md`
**Topic:** 3.3 - How to route users by role, channel, language, or session state
**Verdict:** update-needed
**Risk:** High: a browser can set the role the page tells customers to trust
**Full proposed text:** `agent-platform/drafts/abl-howtos-docs/reviews/route-by-role-channel-language-state-2026-12-25-draft.md`

## Proposed changes

- Say that identity tier does not verify a role; send roles from the server.
- Correct voice and web chat channel values; add `amazon_connect_voice`.
- Say that language, locale, and time zone can be empty, and how to send them.
- Add a `Language_Choice_Agent` example.
- Make the admin and language tests runnable.
- Add page links.

## Evidence

See `agent-platform/drafts/abl-howtos-docs/evidence/route-by-role-channel-language-state-2026-12-25-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/route-by-role-channel-language-state.md`
- `agent-platform/abl/how-to/route-by-role-channel-language-state.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/route-by-role-channel-language-state-2026-12-25-evidence.md`
