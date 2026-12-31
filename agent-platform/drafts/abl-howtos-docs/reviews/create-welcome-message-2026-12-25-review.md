# HowTo Review: create-welcome-message

**Date:** 2026-12-25
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/create-welcome-message.md`
**Topic:** 2.1 - How to create a welcome message for a new conversation
**Verdict:** update-needed
**Risk:** Low
**Full proposed text:** `agent-platform/drafts/abl-howtos-docs/reviews/create-welcome-message-2026-12-25-draft.md`

## Proposed changes

- Add `amazon_connect_voice` to the allowed channels, and `amazon_connect`, `gemini`, `mcp` to the suppressed ones.
- Add `Before you build`.
- Name the main suppressed channels in text, and explain the Agent Assist welcome event.
- State that a lazy-start message reaches the `FLOW` entry step.
- Add trace events for suppressed and lazy starts.
- Link the branch, template, and channel-specific HowTos.
- Small wording fixes: buttons are clicked; entry-step troubleshooting.

## Evidence

See `agent-platform/drafts/abl-howtos-docs/evidence/create-welcome-message-2026-12-25-evidence.md`.

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Add `amazon_connect_voice` to the allowed channels, and `amazon_connect`, `gemini`, `mcp` to the suppressed ones. | Scenario map and sources in evidence | Published text changes |
| Add `Before you build`. | Scenario map and sources in evidence | Published text changes |
| Name the main suppressed channels in text, and explain the Agent Assist welcome event. | Scenario map and sources in evidence | Published text changes |

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/create-welcome-message.md`
- `agent-platform/abl/how-to/create-welcome-message.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/create-welcome-message-2026-12-25-evidence.md`
