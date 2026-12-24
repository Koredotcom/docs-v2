# HowTo Review: choose-single-agent-or-specialists

**Date:** 2026-12-24
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/choose-single-agent-or-specialists.md`
**Topic:** 1.2 - How to decide whether to build one agent or multiple specialist agents
**Verdict:** update-needed

**Risk if not applied:** High: wrong human-escalation setup.

## Proposed changes

Deleted content: none. Code blocks: unchanged.

### Change 1: **Wrong today.** `routing` is not required

Before:

````text
Escalation reaches a person only when the project has a human-agent connection and the `ESCALATE` block has a `routing` block with `connection`, `queue`, or `skills`.
````

After:

````text
Escalation creates a task in the agent inbox. A live transfer also needs a human-agent connection, named in `routing` or set as the project default. Voice calls need `routing.voice.call_transfer_type` (`sip` or `pstn`). If a conditional `routing` list has no matching entry, no transfer starts.
````

### Change 2: Default can be overridden

Before:

````text
A quoted value is ignored and the default of 30 seconds applies.
````

After:

````text
A quoted value is ignored and the runtime default applies (30 seconds unless your deployment changes it).
````

### Change 3: **Wrong today**

Before:

````text
`ESCALATE` block, no `routing` block, or no human-agent connection.
````

After:

````text
`ESCALATE` block, no human-agent connection for a live transfer, or a voice call without `call_transfer_type`.
````

### Change 4: **Wrong today**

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
| 1 | **Wrong today.** `routing` is not required | `routing-executor.ts` lines 24958-25000 (HumanTask always created), 25030 and 25673-25750 (project default connection), 25141-25162 (voice refusal) |
| 2 | Default can be overridden | `runtime-executor.ts` line 10727 (`RUNTIME_DELEGATE_TIMEOUT_MS`) |
| 3 | **Wrong today** | `routing-executor.ts` lines 24958-25000 (HumanTask always created), 25030 and 25673-25750 (project default connection), 25141-25162 (voice refusal) |
| 4 | **Wrong today** | `routing-executor.ts` lines 24958-25000 (HumanTask always created), 25030 and 25673-25750 (project default connection), 25141-25162 (voice refusal) |

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/choose-single-agent-or-specialists.md`
- `agent-platform/abl/how-to/choose-single-agent-or-specialists.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/choose-single-agent-or-specialists-2026-12-24-evidence.md`

## Correction, 2026-12-24

The scorecard above was self-assessed and overstated accuracy. See `reviews/section-1-architecture-2026-12-24-audit.md`. The audit findings are fixed. The articles have not been re-scored.
