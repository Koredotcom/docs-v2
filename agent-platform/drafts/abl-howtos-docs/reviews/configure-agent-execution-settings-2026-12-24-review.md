# HowTo Review: configure-agent-execution-settings

**Date:** 2026-12-24
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/configure-agent-execution-settings.md`
**Topic:** 1.8 - How to configure model, timeout, and execution settings for an agent
**Verdict:** update-needed

**Risk if not applied:** High: model setting precedence is stated backwards.

## Proposed changes

Code blocks: unchanged. An empty "After" means the text is deleted.

### Change 1: **Wrong today**

Before:

````text
| `fallback_model` | Backup model name | Compiled into the agent. See the note below. |
````

After:

````text
| `fallback_model` | Backup model name | Used only with channel recovery. See the note below. |
````

### Change 2: New and changed settings

Before:

````text
| `token_budget` | Cumulative model token budget for one debug session | Optional. |
````

After:

````text
| `token_budget` | Token budget reported for one debug session | Optional. Do not rely on it to stop execution. |
| `conversation_history_window` | Prior conversation that field extraction can read | 2. Whole number from 0 to 10. An invalid value raises a warning and is not applied. |
| `max_flow_steps_per_turn` | Flow steps chained in one turn | 500. Whole number, 1 or more (`E564`). |
| `prompt_version` | Prompt cache layout | `v1` or `v2`. The agent value wins over the project setting. Default `v1`. |
| `prompt_cache_key`, `prompt_cache_retention` | OpenAI prompt cache | Key: `true`, `false`, or a name up to 64 characters. Retention: `in_memory` or `24h`. |
````

### Change 3: **Wrong today**

Before:

````text
`fallback_model` compiles into the agent, but no runtime code in this release switches to it after a model error. Do not rely on it for failover. Plan model failover at the project level and test it.
````

After:

````text
`fallback_model` is used only when the project's channel recovery settings are published and enabled for the session's channel. The runtime tries it after the configured backup models. It does not apply to content safety refusals.

`stop_sequences` apply only to the customer-facing reply when the model is offered no tools. OpenAI and Azure OpenAI accept 4, and Gemini accepts 5. A longer list is not sent. Reasoning models and the OpenAI Responses API do not receive them.
````

### Change 4: **Wrong today: reversed**

Before:

````text
If the Model Config tab sets the same value, such as temperature or maximum tokens, the Model Config value wins.
````

After:

````text
If the Model Config tab sets the same value, such as temperature or maximum tokens, the `EXECUTION` value wins.
````

### Change 5: New feature

Before:

````text
### Agent execution pipeline
````

After:

````text
### Step-level settings

A `REASONING: true` flow step can have its own `EXECUTION` block, for example a different `model`, `temperature`, or `llm_timeout`. Step values override agent values. A tool's own timeout still wins, and so does a deployment model override. Invalid or agent-only keys raise a warning and are ignored.

### Agent execution pipeline
````

### Change 6: **Wrong today**

Before:

````text
- In a project where the agent also has Model Config values, compare the temperature and token limit in the trace with your `EXECUTION` values.
````

After:

````text
- In a project where the agent also has Model Config values, confirm that the trace shows your `EXECUTION` temperature and token limit.
- Check for `CONFIGURATION_UNKNOWN_KEY` warnings. The runtime ignores those keys.
````

### Change 7: **Wrong today**

Before:

````text
- Failover is planned and tested outside `fallback_model`.
````

After:

````text
- Channel recovery is published, enabled, and tested.
````

### Change 8: Row removed: the setting now works

Before:

````text
| Setting `conversation_history_window` | Older examples show it | Remove it. The compiler does not carry it into the compiled agent, so it has no effect. |

````

After:

````text

````

### Change 9: **Wrong today**

Before:

````text
| Relying on `fallback_model` for failover | The name suggests automatic failover | Plan and test failover outside this setting |
````

After:

````text
| Relying on `fallback_model` alone | The name suggests automatic failover | Publish and enable channel recovery, then test it |
````

### Change 10: **Wrong today**

Before:

````text
| Temperature or token limit differs from `EXECUTION` | The agent's Model Config tab sets the same value in a restricted project | Compare both sources and remove one |
````

After:

````text
| Temperature or token limit differs from `EXECUTION` | A step `EXECUTION` block overrides it, or the model does not accept the parameter | Check the step block and the model's supported parameters |
````

## Evidence

| Change | Impact | Current evidence |
| ------ | ------ | ---------------- |
| 1 | **Wrong today** | `llm/model-recovery.ts` lines 346-372; `session-llm-client.ts` line 4821 |
| 2 | New and changed settings | `compile-conversation-history-window.ts`; `flow-step-executor.ts` lines 1329, 21014, 22583; `schema.ts` lines 2220, 2261; `execution-prompt-cache.ts` |
| 3 | **Wrong today** | `llm/model-recovery.ts`; `llm/request-controls-policy.ts` lines 40-200 |
| 4 | **Wrong today: reversed** | `llm/model-resolution.ts` lines 2996-3003, 3766-3775, 5947-5964; test `ABLP-3174` at line 8645 |
| 5 | New feature | `step-execution-block.ts`; `compile-step-execution.ts`; `model-resolution.ts` lines 3720-3750 |
| 6 | **Wrong today** | `model-resolution.ts`; `agent-based-parser.ts` line 12471 |
| 7 | **Wrong today** | `llm/model-recovery.ts` |
| 8 | Row removed: the setting now works | `compile-conversation-history-window.ts` |
| 9 | **Wrong today** | `llm/model-recovery.ts` |
| 10 | **Wrong today** | `llm/model-resolution.ts` lines 2834-2853 |


## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/configure-agent-execution-settings.md`
- `agent-platform/abl/how-to/configure-agent-execution-settings.mdx`
- `agent-platform/drafts/abl-howtos-docs/evidence/configure-agent-execution-settings-2026-12-24-evidence.md`

## Correction, 2026-12-24

The scorecard above was self-assessed and overstated accuracy. See `reviews/section-1-architecture-2026-12-24-audit.md`. The audit findings are fixed. The articles have not been re-scored.
