---
title: How to inject recalled memory into the agent context
sidebarTitle: Inject recalled memory
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#memory-and-state-management)</Badge>

Reference the value with `{{path}}` in `GOAL`, `PERSONA`, or `INSTRUCTIONS`. In the agent that loads it, a value does not reach the model until your agent text asks for it. [Handoffs differ](#in-a-handoff).

```yaml
PERSONA: |
  {{#if user.name}}The traveler is {{user.name}}.{{else}}The traveler is new.{{/if}}
```

`inject_context` does not change this. Despite its name, it loads values into the session, not into the prompt.

## Working example

```yaml
AGENT: Travel_Advisor
GOAL: "Suggest a flight."

PERSONA: |
  {{#if user.name}}The traveler is {{user.name}}.{{else}}The traveler is new.{{/if}}
  {{#if user.seat}}Preferred seat: {{user.seat}}.{{/if}}

MEMORY:
  persistent:
    - PATH: user.name
      TYPE: string
      ACCESS: read
    - PATH: user.seat
      TYPE: string
      ACCESS: read
```

Store the values first. This example assumes you add this writer agent to the same project. See [Remember facts after success](/agent-platform/abl/how-to/remember-facts-after-success).

```yaml expandable=true
AGENT: Traveler_Profile
GOAL: "Save the traveler's name and seat."

MEMORY:
  persistent:
    - PATH: user.name
      TYPE: string
    - PATH: user.seat
      TYPE: string
  remember:
    - WHEN: traveler_name IS SET
      STORE: traveler_name -> user.name
    - WHEN: traveler_seat IS SET
      STORE: traveler_seat -> user.seat

GATHER:
  traveler_name:
    PROMPT: "What is your name?"
    TYPE: string
    REQUIRED: true
  traveler_seat:
    PROMPT: "Aisle or window?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: traveler_name IS SET AND traveler_seat IS SET
    RESPOND: "Saved."
```

Give `Traveler_Profile` the values `Sam` and `aisle` as a test caller. When the same caller then uses `Travel_Advisor`, the model sees:

```text
The traveler is Sam.
Preferred seat: aisle.
```

Validation warns that these read-only paths are not referenced by a `recall` rule or grant. That is expected here.

[Persistent values load at session start](/agent-platform/abl/how-to/recall-memory-on-session-start) for an identified caller.

## Choose how the value is used

| Goal | Use | Model sees it |
| ---- | --- | ------------- |
| Put chosen values in the prompt | `{{user.seat}}` in `GOAL`, `PERSONA`, `INSTRUCTIONS`, or a reasoning step `GOAL`. | Yes. |
| Give the model every loaded value | `{{context}}` in `GOAL`, `PERSONA`, or `INSTRUCTIONS`. | Yes, all except hidden ones. |
| Add a fixed instruction | `recall` with `prompt_llm`. | The text only. `{{...}}` is not filled. |
| Show it to the user | `{{user.name}}` in `RESPOND`. | Only as conversation history. |
| Send it to a tool | `seat: user.seat` under `CALL ... WITH`. | Not through the prompt. |
| Share it with another agent | [Memory grants](/agent-platform/abl/how-to/grant-memory-access-to-agent). | Yes, in the target. |

Prefer chosen values over `{{context}}`. It sends more data than the model needs.

## Handle missing values

| Where | A missing `{{user.name}}` shows as |
| ----- | ---------------------------------- |
| `GOAL`, `PERSONA`, step `GOAL` | The raw text `{{user.name}}`. |
| `RESPOND` | Empty. |

Wrap optional values in `{{#if}}...{{/if}}`, or declare a `DEFAULT_VALUE`.

## Values loaded with load_memory

Reference them by their full path:

```yaml
GOAL: "Suggest a flight. {{#if preferences.travel.meal}}Meal: {{preferences.travel.meal}}.{{/if}}"

MEMORY:
  recall:
    - ON: session:start
      ACTION: load_memory
      DOMAIN: travel
```

## In a handoff

The caller's references and `session:start` rules do not carry over. To use a value in the target, declare the path in its `MEMORY`, then add `{{path}}` to its text.

The target model can also see the caller's `user.*` values without a reference. To hide one, declare it in the target with `MODEL_VISIBLE: false`.

## Keep values from the model

```yaml
MEMORY:
  persistent:
    - PATH: user.internal_id
      TYPE: string
      MODEL_VISIBLE: false
```

`MODEL_VISIBLE: false` removes the value from that agent's automatic context, such as `{{context}}`. Set it in every agent that can receive the value. A direct `{{user.internal_id}}` can still send it. For personal data, see [Protect sensitive memory](/agent-platform/abl/how-to/protect-sensitive-memory).

## Verify

1. Store values with `Traveler_Profile` as a test caller, then start a new `Travel_Advisor` session as that caller.
2. Send a message. In the trace, open the model call and find the value in the system prompt.
3. Repeat with a new caller. Check that no raw `{{...}}` appears.
4. Check that hidden values are absent.

## Production checklist

- Every optional value has `{{#if}}` or `DEFAULT_VALUE`.
- The prompt references only values the model needs.
- Tests cover a returning caller and a new caller.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| The model does not know the value | No `{{path}}` reference. | Add one. |
| The model does not know the value | Anonymous caller, or nothing stored. | [Check recall](/agent-platform/abl/how-to/recall-memory-on-session-start). |
| `{{user.name}}` appears in the prompt | No stored value. | Use `{{#if}}` or `DEFAULT_VALUE`. |
| `[REDACTED]` appears instead of the value | The path name looks like a credential, such as `user.api_token`. | Do not send credentials to the model. Give other data a neutral name. |
| `{{user.name}}` appears in a `prompt_llm` rule | `INSTRUCTION` is not filled. | Move the reference to `PERSONA`. |

---

{{related}}

- [Recall memory on session start](/agent-platform/abl/how-to/recall-memory-on-session-start)
- [Remember facts after success](/agent-platform/abl/how-to/remember-facts-after-success)
- [Grant memory access to an agent](/agent-platform/abl/how-to/grant-memory-access-to-agent)
- [Protect sensitive memory](/agent-platform/abl/how-to/protect-sensitive-memory)
