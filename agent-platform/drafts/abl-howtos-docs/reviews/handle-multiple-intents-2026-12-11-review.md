# HowTo Review: handle-multiple-intents

**Date:** 2026-12-11
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/handle-multiple-intents.md`
**Topic:** 3.6 - How to handle messages that contain multiple user intents
**Verdict:** update-needed

## Proposed changes

- Rewrite the flow agent example: first match is the default. Add `on_input_overlap: queue` and `handled_intent`.
- Add the `on_input_overlap` property, its error code, and the `SCRIPTED_ON_INPUT_FIRST_MATCH` warning.
- Expand project-level settings: `list_other_requests`, `offer_decision`, `completion_signal`, `on_goodbye`, `closing_agents`, and four opt-ins. Note the new-project seed.
- Split the minimal example outcome by `offer_decision`.
- Correct the classifier source: weak or unrouted requests go to the supervisor.
- Add cancel, side question, goodbye, and courtesy-line behavior.
- Add message keys, trace events, checklist items, mistakes, and troubleshooting rows.

## Evidence

See `evidence/handle-multiple-intents-2026-12-11-evidence.md`.

## Files updated

- `agent-platform/drafts/abl-howtos-docs/articles/handle-multiple-intents.md` (applied on the user's direct request)
- `agent-platform/drafts/abl-howtos-docs/evidence/handle-multiple-intents-2026-12-11-evidence.md`
