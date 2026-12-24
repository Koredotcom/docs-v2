# HowTo Review: choose-reasoning-agent-or-flow

**Date:** 2026-12-24
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/choose-reasoning-agent-or-flow.md`
**Topic:** 1.1 - How to choose between a reasoning agent and a FLOW-based agent
**Verdict:** update-needed

**Risk if not applied:** Medium: tells customers step profiles do not work.

## Proposed changes

Deleted content: none. Code blocks: unchanged.

### Change 1: New decision row

Before:

````text
| Durable approval, polling, callback, scheduled follow-up |
````

After:

````text
| Several independent read-only lookups at once            | `FLOW` `REASONING: false` step with `PARALLEL` | One step runs the tools together. Each tool needs `effect: read_only`.            |
| Durable approval, polling, callback, scheduled follow-up |
````

### Change 2: Missing condition

Before:

````text
A `REASONING: true` step runs until one of these events happens.
````

After:

````text
A `REASONING: true` step runs until one of these events happens. A step with required `GATHER` fields asks for them first, and the model does not reason until they are filled.
````

### Change 3: Unquoted case added

Before:

````text
Do not write a plain-language phrase. The runtime does not judge phrases, and a quoted phrase counts as true, so the step exits after its first pass.
````

After:

````text
Do not write a plain-language phrase. The runtime does not judge phrases. A quoted phrase counts as true, so the step exits after its first pass. An unquoted phrase never becomes true and compiles with `UNDEFINED_CONDITION_VAR` warnings.
````

### Change 4: **Wrong today.** Step profiles now work

Before:

````text
Every reasoning step also uses the agent `PERSONA`, `LIMITATIONS`, and matched behavior profiles. Do not write `PERSONA` or `USE BEHAVIOR_PROFILE` inside a step. The compiler ignores them and reports warning `W498`.
````

After:

````text
Every reasoning step also uses the agent `PERSONA`, `LIMITATIONS`, and matched behavior profiles. A `FLOW` step can add a profile with `USE BEHAVIOR_PROFILE: name`. An unknown name gives `STEP_PROFILE_NOT_FOUND`. Step-level `PERSONA` is ignored and gives warning `W498`. A `REASONING: true` step can also set its own `EXECUTION:` block, for example a different `model`.
````

### Change 5: **Wrong today**

Before:

````text
Writing `PERSONA` or `USE BEHAVIOR_PROFILE` inside a step | Builders expect a different persona per step.
````

After:

````text
Writing `PERSONA` inside a step | Builders expect a different persona per step.
````

### Change 6: **Wrong today**

Before:

````text
Set persona and profiles at agent level. Use step `GOAL` or `STEP_CONSTRAINTS` for step-specific instructions.
````

After:

````text
Set `PERSONA` at agent level. Use step `GOAL`, `STEP_CONSTRAINTS`, or a step behavior profile.
````

### Change 7: **Wrong today**

Before:

````text
A step has `PERSONA` or `USE BEHAVIOR_PROFILE`.
````

After:

````text
A step has `PERSONA`.
````

## Evidence

| Change | Impact | Current evidence |
| ------ | ------ | ---------------- |
| 1 | New decision row | `validate-parallel.ts` lines 147-168 (`PARALLEL_TOOL_NOT_READ_ONLY`; no `REASONING: true`, `CALL`, or `GATHER`) |
| 2 | Missing condition | `flow-step-executor.ts` `resolveStepGatherReasoningGate` (line 5698) and line 30020: `shouldSkipReasoning: !gatherState.complete` |
| 3 | Unquoted case added | Harness run, 2026-12-24 |
| 4 | **Wrong today.** Step profiles now work | `agent-based-parser.ts` line 2810; `registry.data.ts` W498 (line 6327); `compile-behavior-profile.ts`; `compile-step-execution.ts`. Harness: `STEP_PROFILE_NOT_FOUND` |
| 5 | **Wrong today** | W498 |
| 6 | **Wrong today** | W498 |
| 7 | **Wrong today** | W498 |

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/choose-reasoning-agent-or-flow.md`
- `agent-platform/abl/how-to/choose-reasoning-agent-or-flow.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/choose-reasoning-agent-or-flow-2026-12-24-evidence.md`

## Correction, 2026-12-24

The scorecard above was self-assessed and overstated accuracy. See `reviews/section-1-architecture-2026-12-24-audit.md`. The audit findings are fixed. The articles have not been re-scored.
