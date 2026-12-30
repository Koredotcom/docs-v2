---
title: How to protect sensitive memory paths
sidebarTitle: Protect sensitive memory
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#memory-and-state-management)</Badge>

Add `SENSITIVE: true` to the path, and to the field that collects the value. Then keep the value out of your text.

<Warning>
`SENSITIVE` on a memory path only masks some trace records. It does not encrypt the stored value or hide it from replies, the model, or tools. The agent's model still reads what the customer types.
</Warning>

## Working example

The agent saves an account number for 30 days and never repeats it.

`agents/account-setup.agent.abl`

```yaml expandable=true
AGENT: Account_Setup
GOAL: "Save the customer's account number for later visits."

MEMORY:
  persistent:
    - PATH: user.account_number
      TYPE: string
      SENSITIVE: true
      SENSITIVE_DISPLAY: mask
      MASK_CONFIG:
        show_first: 0
        show_last: 4
        char: "*"
      MODEL_VISIBLE: false
  remember:
    - WHEN: account IS SET
      STORE: account -> user.account_number
      TTL: "30d"

GATHER:
  account:
    PROMPT: "What is your account number?"
    TYPE: string
    REQUIRED: true
    SENSITIVE: true
    SENSITIVE_DISPLAY: mask

COMPLETE:
  - WHEN: account IS SET
    RESPOND: "Saved."
```

| Line | Why |
| ---- | --- |
| `SENSITIVE` on `GATHER` | Masks the number in traces and history as the customer types it. |
| `SENSITIVE` on the path | Masks the loaded value in trace context. |
| `MODEL_VISIBLE: false` | Keeps the path out of this agent's [`{{context}}`](/agent-platform/abl/how-to/inject-recalled-memory). Set it in every agent that can receive the value. |
| `TTL` | Expires the value after 30 days. Expiry does not guarantee deletion. |

## What SENSITIVE covers on a path

| Place | Masked? |
| ----- | ------- |
| Trace context, such as `dsl_prompt` and `dsl_collect` | Yes. |
| Tool inputs in the trace, such as `dsl_call` and `tool_call` | No. See [Hide tool inputs](#hide-tool-inputs-from-traces). |
| A copy made with `SET` | No. |
| Replies and history that use `{{user.account_number}}` | No. |
| The stored value | No. |

## Choose how it looks

| `SENSITIVE_DISPLAY` | `12345678` shows as |
| ------------------- | ------------------- |
| `redact` (default) | `[REDACTED]` |
| `replace` | `[USER.ACCOUNT_NUMBER]` |
| `mask` | `*****678` (last 3) |
| `mask` with `show_last: 4` | `****5678` |

A value no longer than the shown characters is fully masked. In `MASK_CONFIG`, write `show_first` and `show_last`. A path ignores `showFirst` and `showLast` without a warning.

## Avoid silent failures

None of these stops the compile:

| You write | Result |
| --------- | ------ |
| An unknown style, such as `SENSITIVE_DISPLAY: hide` | The full value shows in traces. |
| `SENSITIVE_DISPLAY: mask # last four` | The full value shows in traces. |
| `SENSITIVE: true # personal data` | The flag is off. |
| `showLast: 2` in a path `MASK_CONFIG` | Ignored. The last 4 show. |
| `SENSITIVE_DISPLAY` without `SENSITIVE: true` | Nothing is masked. |
| `SENSITIVE` under `MEMORY.session` | Nothing is masked. Lines below it, such as `TYPE`, are also dropped. |

Put comments on their own line. The comment rows also apply to `GATHER` fields.

## Protect the value itself

- Do not write `{{user.account_number}}` in `RESPOND`, `GOAL`, or prompts.
- Do not copy it to another variable.
- Pass it to a tool only if the tool needs it.
- Turn on [PII protection](/agent-platform/abl/how-to/collect-sensitive-pii-fields#turn-pii-protection-on).
- If this agent never reads it back, add `ACCESS: write`. The value is then not loaded into the conversation.
- Grant it to another agent only if needed. See [memory access](/agent-platform/abl/how-to/grant-memory-access-to-agent).

A save-only path looks like this:

```yaml
MEMORY:
  persistent:
    - PATH: user.account_number
      SENSITIVE: true
      ACCESS: write
```

Add it to an agent that saves the value with `REMEMBER`.

## Hide tool inputs from traces

Set `visibility_trace: false` on the tool parameter:

```yaml
TOOLS:
  check_account(account_number: string) -> {ok: boolean}
    description: "Checks an account"
    confirm: never
    params:
      account_number:
        visibility_trace: false
```

This hides that input from tool call traces only. Replies and `SET` copies still show the value.

## Check it

Use a fake number.

1. Send the number in a test chat. Expect "Saved."
2. In the trace, search for the number. `user_message`, `dsl_collect`, and `agent_response` must not show it. Model and extraction traces can, because this is a [reasoning agent](/agent-platform/abl/how-to/collect-sensitive-pii-fields#reasoning-agent).
3. Start a new conversation and send `hello`. Search its trace for the number. Expect no match.
4. If your agent uses a tool or `SET`, expect matches there. Limit who can read traces.

## Before production

1. Search your agent files for `{{user.` next to sensitive paths.
2. Limit access to traces, analytics, and the database.
3. Set a [TTL](/agent-platform/abl/how-to/expire-memory-with-ttl).
4. Do not store passwords, one-time codes, or card security codes.

## Common problems

| Problem | Cause | Fix |
| ------- | ----- | --- |
| The full value appears in a reply. | A template uses it. | Remove the template. |
| The full value appears in a tool trace. | Path masking does not cover tool inputs. | Set `visibility_trace: false` on the parameter. |
| The typed value appears in traces or history. | The `GATHER` field is not sensitive. | Add `SENSITIVE: true` to the field. |
| The full value shows despite `mask`. | A comment or typo on the line. | Fix the line. |

---

{{related}}

- [Collect sensitive or PII fields safely](/agent-platform/abl/how-to/collect-sensitive-pii-fields)
- [Expire stored facts with TTL](/agent-platform/abl/how-to/expire-memory-with-ttl)
- [Inject recalled memory into the agent context](/agent-platform/abl/how-to/inject-recalled-memory)
- [Persistent variables reference](/agent-platform/abl/reference/memory-and-constraints#persistent-variables)
