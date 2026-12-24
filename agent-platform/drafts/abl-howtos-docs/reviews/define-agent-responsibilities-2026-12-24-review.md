# HowTo Review: define-agent-responsibilities

**Date:** 2026-12-24
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/define-agent-responsibilities.md`
**Topic:** 1.4 - How to define clear responsibilities for each enterprise agent
**Verdict:** update-needed

**Risk if not applied:** High: wrong escalation setup and wrong `!=` routing behavior.

## Proposed changes

Deleted content: none. Code blocks: unchanged.

### Change 1: List was incomplete

Before:

````text
Three other prompts also carry it: a custom `SYSTEM_PROMPT`, a FLOW step that uses reasoning, and a direct answer that Knowledge Base search planning produces.
````

After:

````text
Other prompts also carry it: a custom `SYSTEM_PROMPT`, a FLOW step that uses reasoning, a direct answer that Knowledge Base search planning produces, and the intent classifier when the intent pipeline runs.
````

### Change 2: **Wrong today.** `routing` is not required

Before:

````text
Escalation reaches a person only when the project has a human-agent connection and the `ESCALATE` block has a `routing` block with `connection`, `queue`, or `skills`.
````

After:

````text
Escalation creates a task in the agent inbox. A live transfer also needs a human-agent connection, named in `routing` or set as the project default. Voice calls need `routing.voice.call_transfer_type` (`sip` or `pstn`). If a conditional `routing` list has no matching entry, no transfer starts.
````

### Change 3: **Wrong today** for `!=`

Before:

````text
If a condition reads a field that has no value, the comparison evaluates to false. The handoff does not fire and no error occurs.
````

After:

````text
If a condition reads a field that has no value, an `==` comparison is false and a `!=` comparison is true. No error occurs.
````

### Change 4: **Wrong today**

Before:

````text
A human-agent connection and an `ESCALATE` routing target exist for each channel.
````

After:

````text
Each channel has a tested human path: agent inbox, chat transfer, or voice transfer.
````

### Change 5: **Wrong today**

Before:

````text
`ESCALATE` block, no `routing` block, or no human-agent connection.
````

After:

````text
`ESCALATE` block, no human-agent connection for a live transfer, or a voice call without `call_transfer_type`.
````

### Change 6: **Wrong today**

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
| 1 | List was incomplete | `pipeline/classifier.ts` lines 304-308; `reasoning-executor.ts` line 16700 |
| 2 | **Wrong today.** `routing` is not required | `routing-executor.ts` lines 24958-25000 (HumanTask always created), 25030 and 25673-25750 (project default connection), 25141-25162 (voice refusal) |
| 3 | **Wrong today** for `!=` | `pipeline/null-safe-eval.ts` lines 243-266 |
| 4 | **Wrong today** | `routing-executor.ts` lines 24958-25000 (HumanTask always created), 25030 and 25673-25750 (project default connection), 25141-25162 (voice refusal) |
| 5 | **Wrong today** | `routing-executor.ts` lines 24958-25000 (HumanTask always created), 25030 and 25673-25750 (project default connection), 25141-25162 (voice refusal) |
| 6 | **Wrong today** | `routing-executor.ts` lines 24958-25000 (HumanTask always created), 25030 and 25673-25750 (project default connection), 25141-25162 (voice refusal) |

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/define-agent-responsibilities.md`
- `agent-platform/abl/how-to/define-agent-responsibilities.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/define-agent-responsibilities-2026-12-24-evidence.md`

## Correction, 2026-12-24

The scorecard above was self-assessed and overstated accuracy. See `reviews/section-1-architecture-2026-12-24-audit.md`. The audit findings are fixed. The articles have not been re-scored.
