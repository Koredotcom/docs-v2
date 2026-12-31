# HowTo Review: write-agent-goals-personas-instructions

**Date:** 2026-12-24
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/write-agent-goals-personas-instructions.md`
**Topic:** 1.6 - How to write effective agent goals, personas, instructions, and limitations
**Verdict:** update-needed

**Risk if not applied:** Medium: implies custom `SYSTEM_PROMPT` applies to FLOW reasoning steps.

## Proposed changes

Code blocks: unchanged. An empty "After" means the text is deleted.

### Change 1: Missing consumer

Before:

````text
They guide the model. They do not block actions.
````

After:

````text
They guide the model. They do not block actions. If the project enables the pipeline (off by default), its classifier also reads the goal and limitations. It can decline an out-of-scope request with a fixed message.
````

### Change 2: Missing condition; step profiles are new

Before:

````text
Use the step `GOAL` for step-specific wording.
````

After:

````text
A step `GOAL` replaces the agent goal, including `INSTRUCTIONS`, in that step's prompt. Put rules the step needs in the step `GOAL`. For step-specific behavior, add `USE BEHAVIOR_PROFILE` to a text `FLOW` step.
````

### Change 3: Validation trap

Before:

````text
`order_id` and `customer_id` are project-local assumptions.
````

After:

````text
Add both agents to the same project. The first agent alone fails validation because `Billing_Specialist` is missing. `order_id` and `customer_id` are project-local assumptions.
````

### Change 4: **Incomplete and misleading**

Before:

````text
A `SYSTEM_PROMPT` section replaces the standard prompt.
````

After:

````text
A `SYSTEM_PROMPT` section replaces the standard prompt. `REASONING: true` steps in a `FLOW` do not use it. They build their own prompt from persona, limitations, behavior profiles, and the step goal.
````

## Evidence

| Change | Impact | Current evidence |
| ------ | ------ | ---------------- |
| 1 | Missing consumer | `pipeline/classifier.ts` lines 304-309; `pipeline/types.ts` lines 104-124 |
| 2 | Missing condition; step profiles are new | `flow-reasoning-surface.ts` lines 266, 317; `agent-based-parser.ts` line 2256 |
| 3 | Validation trap | Harness: block 1 alone fails `INVALID_HANDOFF_TARGET`; blocks 1 and 2 pass |
| 4 | **Incomplete and misleading** | `flow-reasoning-surface.ts` lines 314-325; `prompt-builder.ts` line 5324 |


## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/write-agent-goals-personas-instructions.md`
- `agent-platform/abl/how-to/write-agent-goals-personas-instructions.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/write-agent-goals-personas-instructions-2026-12-24-evidence.md`

## Correction, 2026-12-24

The scorecard above was self-assessed and overstated accuracy. See `reviews/section-1-architecture-2026-12-24-audit.md`. The audit findings are fixed. The articles have not been re-scored.
