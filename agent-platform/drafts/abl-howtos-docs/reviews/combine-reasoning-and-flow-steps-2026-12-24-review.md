# HowTo Review: combine-reasoning-and-flow-steps

**Date:** 2026-12-24
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/combine-reasoning-and-flow-steps.md`
**Topic:** 1.5 - How to combine reasoning steps with deterministic FLOW steps
**Verdict:** update-needed

**Risk if not applied:** Medium: says step profiles do not work.

## Proposed changes

Code blocks: unchanged. An empty "After" means the text is deleted.

### Change 1: New construct

Before:

````text
`ON_INPUT`, `ON_RESULT`, and `THEN`.
````

After:

````text
`ON_INPUT`, `ON_RESULT`, and `THEN`. It can also run read-only tool calls together with `PARALLEL`.
````

### Change 2: **Wrong today**

Before:

````text
`PERSONA` and behavior profiles apply to the whole agent. A step has no persona setting. A `PERSONA` line inside a step causes warning `W498` and the runtime ignores it.
````

After:

````text
`PERSONA` applies to the whole agent. A `PERSONA` line inside a step causes warning `W498` and the runtime ignores it. A `FLOW` step can add its own behavior profile with `USE BEHAVIOR_PROFILE: <name>`.
````

### Change 3: **Wrong today**

Before:

````text
A step has a `PERSONA` or `USE BEHAVIOR_PROFILE` line. The runtime ignores it.
````

After:

````text
A step has a `PERSONA` line. The runtime ignores it.
````

### Change 4: **Wrong today**

Before:

````text
A step has a `PERSONA` or `USE BEHAVIOR_PROFILE` line. | Move it to agent level.
````

After:

````text
A step has a `PERSONA` line. | Move it to agent level.
````

### Change 5: Step profiles added

Before:

````text
Text from the agent behavior profiles whose `WHEN` condition matches.
````

After:

````text
Text from the agent and step behavior profiles whose `WHEN` condition matches.
````

### Change 6: Missing condition

Before:

````text
A reasoning step runs as soon as the flow reaches it, when the step has a `GOAL`. The model speaks first.
````

After:

````text
A reasoning step runs as soon as the flow reaches it, when the step has a `GOAL`. The model speaks first. If the step has a `GATHER` with missing required fields, the step asks for them first and the model does not run.
````

### Change 7: **Wrong today**

Before:

````text
Look for `reasoning_zone_enter` and `reasoning_zone_exit` events to see where the model ran and why the step exited.
````

After:

````text
Look for `reasoning_zone_enter` events to see where the model ran. A `reasoning_zone_exit` event appears only when `EXIT_WHEN` is met.
````

### Change 8: New step setting

Before:

````text
| `MAX_TURNS` |
````

After:

````text
| `EXECUTION` | Model settings for this step only, such as `model`, `reasoning_effort`, or `temperature`. It has no effect on a `REASONING: false` step. |
| `MAX_TURNS` |
````

## Evidence

| Change | Impact | Current evidence |
| ------ | ------ | ---------------- |
| 1 | New construct | `agent-based-parser.ts` line 3525; `validate-parallel.ts` lines 147-168 |
| 2 | **Wrong today** | `agent-based-parser.ts` line 2810; `registry.data.ts` W498 (line 6327) |
| 3 | **Wrong today** | `agent-based-parser.ts` line 2810; `registry.data.ts` W498 (line 6327) |
| 4 | **Wrong today** | `agent-based-parser.ts` line 2810; `registry.data.ts` W498 (line 6327) |
| 5 | Step profiles added | `prompt-builder.ts` lines 1771-1830 |
| 6 | Missing condition | `flow-step-executor.ts` lines 29934-29950 and 30016-30160 |
| 7 | **Wrong today** | `flow-step-executor.ts` lines 22234, 29885, 30754, 31007 |
| 8 | New step setting | `compile-step-execution.ts`; harness `STEP_EXECUTION_NON_REASONING_STEP` |


## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/combine-reasoning-and-flow-steps.md`
- `agent-platform/abl/how-to/combine-reasoning-and-flow-steps.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/combine-reasoning-and-flow-steps-2026-12-24-evidence.md`

## Correction, 2026-12-24

The scorecard above was self-assessed and overstated accuracy. See `reviews/section-1-architecture-2026-12-24-audit.md`. The audit findings are fixed. The articles have not been re-scored.
