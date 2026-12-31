# HowTo Review: design-supervisor-routing-agent

**Date:** 2026-12-24
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/design-supervisor-routing-agent.md`
**Topic:** 1.3 - How to design a supervisor that routes users to specialist agents
**Verdict:** update-needed

**Risk if not applied:** High: wrong human-escalation setup.

## Proposed changes

Deleted content: none. Code blocks: unchanged.

### Change 1: New behavior

Before:

````text
A `WHEN` written as plain language is guidance for the model.
````

After:

````text
A `WHEN` written as plain language is guidance for the model. For `intent.category` routes, the model also sees the matching `INTENTS:` description, so write descriptions that separate the routes.
````

### Change 2: **Wrong today.** `routing` is not required

Before:

````text
Escalation reaches a person only when the project has a human-agent connection and the `ESCALATE` block has a `routing` block with `connection`, `queue`, or `skills`.
````

After:

````text
Escalation creates a task in the agent inbox. A live transfer also needs a human-agent connection, named in `routing` or set as the project default. Voice calls need `routing.voice.call_transfer_type` (`sip` or `pstn`).
````

### Change 3: New option

Before:

````text
`RETURN: false` on order status and live agent means the target keeps ownership.
````

After:

````text
`RETURN: false` on order status and live agent means the target keeps ownership. On a returning route to a local agent, `ON_RETURN` with `child_history: full` also copies the customer's messages to the specialist into the supervisor's history.
````

### Change 4: **Wrong today**

Before:

````text
`ESCALATE` block, no `routing` block, or no human-agent connection.
````

After:

````text
`ESCALATE` block, no human-agent connection for a live transfer, or a voice call without `call_transfer_type`.
````

### Change 5: **Wrong today**

Before:

````text
Check the `ESCALATE` block, its `routing` entries, and the human-agent connection.
````

After:

````text
Check the agent inbox, the `ESCALATE` routing, and the project default connection.
````

## Evidence

| Change | Impact | Current evidence |
| ------ | ------ | ---------------- |
| 1 | New behavior | `prompt-builder.ts` lines 6672-6735 |
| 2 | **Wrong today.** `routing` is not required | `routing-executor.ts` lines 24958-25000 (HumanTask always created), 25030 and 25673-25750 (project default connection), 25141-25162 (voice refusal) |
| 3 | New option | `agent-based-parser.ts` line 1622; `schema.ts` line 3929; `routing-executor.ts` line 5788 |
| 4 | **Wrong today** | `routing-executor.ts` lines 24958-25000 (HumanTask always created), 25030 and 25673-25750 (project default connection), 25141-25162 (voice refusal) |
| 5 | **Wrong today** | `routing-executor.ts` lines 24958-25000 (HumanTask always created), 25030 and 25673-25750 (project default connection), 25141-25162 (voice refusal) |

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/design-supervisor-routing-agent.md`
- `agent-platform/abl/how-to/design-supervisor-routing-agent.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/design-supervisor-routing-agent-2026-12-24-evidence.md`

## Correction, 2026-12-24

The scorecard above was self-assessed and overstated accuracy. See `reviews/section-1-architecture-2026-12-24-audit.md`. The audit findings are fixed. The articles have not been re-scored.
