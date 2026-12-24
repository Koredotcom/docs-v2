# HowTo Review: use-behavior-profiles-by-context

**Date:** 2026-12-24
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/use-behavior-profiles-by-context.md`
**Topic:** 1.7 - How to use behavior profiles to change agent behavior by context
**Verdict:** update-needed

**Risk if not applied:** High: promises `RESPONSE`, `GATHER`, and `FLOW` profile behavior that does not happen.

## Proposed changes

Code blocks: unchanged. An empty "After" means the text is deleted.

### Change 1: **Wrong today**

Before:

````text
changes style, constraints, tools, gathering behavior, or channel handling
````

After:

````text
changes style, constraints, tools, voice, or channel handling
````

### Change 2: **Wrong today**

Before:

````text
or when the profile changes voice, response limits, tools, gathering, or flow.
````

After:

````text
or when the profile changes voice, tools, or constraints.
````

### Change 3: **Wrong today**

Before:

````text
| `RESPONSE`, `VOICE` | The higher priority profile wins for each field. |
````

After:

````text
| `VOICE` | The higher priority profile wins for each field. |
````

### Change 4: Row removed: no effect at runtime

Before:

````text
| `GATHER` | Field overrides stack. The higher priority wins on the same property. |

````

After:

````text

````

### Change 5: Row removed: no effect at runtime

Before:

````text
| `FLOW` | Skipped steps accumulate. The higher priority wins on step overrides. |

````

After:

````text

````

### Change 6: **Wrong today**

Before:

````text
A flow step has no profile slot of its own. `USE BEHAVIOR_PROFILE:` on a step is ignored and raises warning `W498`. Attach the profile to the agent.
````

After:

````text
You can also attach a standalone profile to one `FLOW` step. See [Step profiles](#step-profiles).

`RESPONSE`, `GATHER`, and `FLOW` sections compile but do not change replies or the flow in this release.
````

### Change 7: New option

Before:

````text
Attach it to each agent that needs it with `USE BEHAVIOR_PROFILE:`.
````

After:

````text
Attach it to each agent that needs it with `USE BEHAVIOR_PROFILE:`, or add `APPLIES_TO: all_agents` to the profile to attach it to every agent. Its priority must not match another profile on any agent.
````

### Change 8: New value

Before:

````text
| `session.is_new`, `session.language`, `session.turn_count` |
````

After:

````text
| `session.is_new`, `session.language`, `session.turn_count`, `session.pending_requests` |
````

### Change 9: New section

Before:

````text
### Response limits and hidden tools
````

After:

````text
### Step profiles

Add `USE BEHAVIOR_PROFILE: name` inside a `FLOW` step. The profile applies only while that step is active and its `WHEN` is true.

- `INSTRUCTIONS`, `CONSTRAINTS`, `CONVERSATION`, `VOICE`, and `TOOLS` apply. Instructions reach only `REASONING: true` steps.
- `RESPONSE`, `GATHER`, and `FLOW` are ignored.
- Step `VOICE` overrides agent-profile `VOICE`, whatever the priority.
- An unknown profile name raises the warning `STEP_PROFILE_NOT_FOUND`.

### Constraints and hidden tools
````

### Change 10: **Wrong today**

Before:

````text
can add constraints, limit response size, and hide tools.
````

After:

````text
can add constraints and hide tools.
````

### Change 11: **Wrong today**

Before:

````text
wins on `RESPONSE` and `VOICE` fields.
````

After:

````text
wins on `VOICE` fields.
````

### Change 12: Row removed: step profiles are valid

Before:

````text
| Writing `USE BEHAVIOR_PROFILE:` on a flow step | A step looks like a place for step-level behavior | Attach the profile to the agent |

````

After:

````text

````

### Change 13: **Wrong today**

Before:

````text
for a response or voice field
````

After:

````text
for a voice field
````

### Change 14: Row removed: step profiles are valid

Before:

````text
| `W498` on a flow step | `USE BEHAVIOR_PROFILE:` sits inside a step | Move the line to the agent level |

````

After:

````text

````

## Evidence

| Change | Impact | Current evidence |
| ------ | ------ | ---------------- |
| 1 | **Wrong today** | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) |
| 2 | **Wrong today** | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) |
| 3 | **Wrong today** | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) |
| 4 | Row removed: no effect at runtime | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) |
| 5 | Row removed: no effect at runtime | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) |
| 6 | **Wrong today** | `compile-behavior-profile.ts` lines 391-520; `profile-resolver.ts` lines 558-600, 716-750; `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) |
| 7 | New option | `compiler.ts` lines 756-825 |
| 8 | New value | `profile-resolver.ts` lines 85, 433 |
| 9 | New section | `compile-behavior-profile.ts` lines 391-520; `profile-resolver.ts` lines 558-600, 716-750 |
| 10 | **Wrong today** | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) |
| 11 | **Wrong today** | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) |
| 12 | Row removed: step profiles are valid | `compile-behavior-profile.ts` lines 391-520; `profile-resolver.ts` lines 558-600, 716-750 |
| 13 | **Wrong today** | `profile-resolver.ts` lines 624-800 merge these; the only readers are trace flags (`reasoning-executor.ts` line 17084, `runtime-executor.ts` line 11955) |
| 14 | Row removed: step profiles are valid | `compile-behavior-profile.ts` lines 391-520; `profile-resolver.ts` lines 558-600, 716-750 |

## Needs your permission

The third example contains `RESPONSE:`, `max_buttons: 3`, and `max_response_length: 500`. These lines compile but have no effect. Project rules forbid editing code blocks without permission. Proposal: delete the three lines.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/use-behavior-profiles-by-context.md`
- `agent-platform/abl/how-to/use-behavior-profiles-by-context.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/use-behavior-profiles-by-context-2026-12-24-evidence.md`

## Correction, 2026-12-24

The scorecard above was self-assessed and overstated accuracy. See `reviews/section-1-architecture-2026-12-24-audit.md`. The audit findings are fixed. The articles have not been re-scored.
