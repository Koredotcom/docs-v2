---
title: How to recall memory when a new session starts
sidebarTitle: Recall memory on session start
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#memory-and-state-management)</Badge>

Declare the path under `MEMORY.persistent`. Its stored value loads when the session starts, before `ON_START`. You do not need a `recall` rule.

```yaml
MEMORY:
  persistent:
    - PATH: user.name
      TYPE: string
```

Add `recall` rules to give the model an instruction, load a group of preferences, or reload values later.

User memory needs an identified caller, such as a contact or customer ID from your channel. An anonymous caller gets no saved `user` values.

## Working example

The agent greets a returning caller by name. Another agent, or an earlier session, saves the values with [`remember`](/agent-platform/abl/how-to/remember-facts-after-success).

```yaml
AGENT: Travel_Desk
GOAL: "Help the traveler."

MEMORY:
  persistent:
    - PATH: user.name
      TYPE: string
    - PATH: user.tier
      TYPE: string
      DEFAULT_VALUE: "standard"
    - PATH: preferences.travel.meal
      TYPE: string
  recall:
    - ON: session:start
      ACTION: prompt_llm
      INSTRUCTION: "Offer help with the traveler's next trip."

ON_START:
  RESPOND: "{{#if user.name}}Welcome back, {{user.name}}.{{else}}Welcome.{{/if}}"
```

| Caller | Greeting | `user.tier` |
| ------ | -------- | ----------- |
| Has a stored name `Sam` | `Welcome back, Sam.` | Stored tier, or `standard`. |
| New | `Welcome.` | `standard`. |

Validation warns that these paths have no writer. That is expected when another agent writes them.

In the agent that loads it, a value does not reach the model by itself. See [Inject recalled memory](/agent-platform/abl/how-to/inject-recalled-memory).

## What loads without a rule

| Declaration | At session start |
| ----------- | ---------------- |
| `SCOPE: user` (default) | The caller's value, or `DEFAULT_VALUE`. |
| `SCOPE: project` | The shared value, or `DEFAULT_VALUE`. Anonymous callers get it too. |
| `ACCESS: write` | Not loaded. |

## Recall actions

| Action | Use it to | Needs |
| ------ | --------- | ----- |
| `prompt_llm` | Add fixed text to the model prompt. | `INSTRUCTION`. |
| `load_memory` | Load saved `preferences.<domain>` facts, declared or not. | `DOMAIN`. Without it, all `preferences` facts load, up to the 100 last updated. |
| `inject_context` | Reload declared paths. | `PATHS`, on one line. |

```yaml
MEMORY:
  persistent:
    - PATH: project.promo
      SCOPE: project
      ACCESS: read
  recall:
    - ON: session:start
      ACTION: load_memory
      DOMAIN: travel
    - ON: tool:book_trip:after
      ACTION: inject_context
      PATHS: [project.promo]
```

- Recall rules do not run for a session with no user ID.
- `prompt_llm` does not fill `{{...}}` in its text.
- Keep `INSTRUCTION` on one line. A `|` block sends only the `|` character.
- A `prompt_llm` rule that fires later replaces the earlier instruction. Repeat any rule that must stay.
- An `inject_context` path must be declared and readable, or the compile fails.

## Recall events

| `ON` | Fires | Declare it in |
| ---- | ----- | ------------- |
| `session:start` | When the session starts. | The entry agent. |
| `agent:<name>:before` or `agent:*:before` | Before a handoff or delegate target runs. | The target. |
| `agent:<name>:after` or `agent:*:after` | After it runs. | The caller. |
| `tool:<name>:after` or `tool:*:after` | After a tool call. | The agent that calls it. |
| `entity:<field>:extracted` | After the field is collected. | The collecting agent. |

<Warning>
`session:end`, `step:enter:<name>`, and `step:exit:<name>` compile, but their rules never run.
</Warning>

## Recall in a multi-agent app

A handoff target does not run its `session:start` rules. Its declared paths still load. To give it an instruction, use `agent:*:before` in the target:

```yaml
MEMORY:
  recall:
    - ON: agent:*:before
      ACTION: prompt_llm
      INSTRUCTION: "Offer help with the traveler's next trip."
```

## Verify

1. Save `user.name` for a test caller, for example with [`remember`](/agent-platform/abl/how-to/remember-facts-after-success).
2. Start a new session as that caller. Expect `Welcome back, <name>.`
3. Start a session as a new caller. Expect `Welcome.`
4. In the trace, check for `memory_init`. `memory_recall` lists what a rule loaded.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| No value on a new session | Anonymous or different caller. | Identify the caller the same way each time. |
| No value on a new session | Path not declared, or `ACCESS: write`. | Declare it with read access. |
| Rule does nothing | Misspelled `ACTION`, or `PATHS` as a `-` list. No error appears. | Check the spelling. Use `[a, b]`. |
| Rule missing | Old event name, such as `session_start`. | Use `session:start`. |
| Model ignores the value | The value is not in the prompt. | [Inject it](/agent-platform/abl/how-to/inject-recalled-memory). |

---

{{related}}

- [Remember facts after success](/agent-platform/abl/how-to/remember-facts-after-success)
- [Inject recalled memory](/agent-platform/abl/how-to/inject-recalled-memory)
- [Use persistent memory across conversations](/agent-platform/abl/how-to/use-persistent-memory)
- [Memory scopes](/agent-platform/abl/how-to/use-memory-scopes)
