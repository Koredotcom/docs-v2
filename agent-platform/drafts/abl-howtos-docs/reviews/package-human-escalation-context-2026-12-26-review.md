# HowTo Review: package-human-escalation-context

**Date:** 2026-12-26
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/package-human-escalation-context.md`
**Topic:** 4.9 - Package human escalation context
**Verdict:** update-needed
**Risk:** High: transfers fail or reach the wrong desk
**Draft:** `reviews/package-human-escalation-context-2026-12-26-draft.md`

## Proposed changes

- `connection` must be a connector name or connection ID.
- A project default connection overrides `routing.connection`.
- New table: what each desk shows.
- Triggers wait for the values the package needs.
- **Replaced:** the `CONNECTOR_ACTION` ticket example with a project tool call.

## Evidence

| Claim | Current evidence | Impact |
| --- | --- | --- |
| Connection is matched by name or ID | execution/routing-executor.ts ~25385-25580 | No transfer |
| Default without connector name matches any | execution/routing-executor.ts ~25405 | Wrong desk |
| `post_agent` default is `end` | matches escalate-to-human | Was wrong |
| `CONNECTOR_ACTION` sends fixed parameters | execution/routing-executor.ts 26331-26440 | No ticket |

Scores, open items and proof: `evidence/package-human-escalation-context-2026-12-26-evidence.md`.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/package-human-escalation-context.md`
- `agent-platform/abl/how-to/package-human-escalation-context.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/package-human-escalation-context-2026-12-26-evidence.md`
