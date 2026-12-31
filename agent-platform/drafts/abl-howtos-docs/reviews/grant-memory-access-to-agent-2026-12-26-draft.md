# Grant another agent access to memory

Add `memory_grants` to a handoff, or `MEMORY_GRANTS` to a delegate, to share a stored value with the target agent. The target model sees it, and the target reads it as `granted_memory.<path>`.

A grant is not a security barrier. A target's templates and conditions can read the caller's current values without a grant. A target that declares the same execution-tree path can overwrite it, even with a `read` grant or no grant. See [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context).

## Concept

A grant has two parts:

- `path` names the caller's memory path.
- `access` is `read` (default) or `readwrite`.

| A grant controls | A grant does not control |
| ---------------- | ------------------------ |
| Whether the value appears in the target model's "Granted Memory" prompt section. | Whether target templates and conditions can read the caller's current values. |
| Whether the target can write through `granted_memory.<path>`. | Whether a target that declares the same execution-tree path can read and overwrite it. |
| | What the conversation history and the forwarded message contain. |

The target model can also see these values without a grant:

- An execution-tree path that the target declares in its own `MEMORY`.
- Values under `user`, such as `user.loyalty_tier`, when the caller holds them.

| Memory kind in the caller | Grant `path` | `readwrite` allowed |
| ------------------------- | ------------ | ------------------- |
| Session memory | The field name, such as `region`. | No. |
| Persistent, `SCOPE: user` or `project` | The declared path, such as `user.loyalty_tier`. | No. |
| Persistent, `SCOPE: execution_tree` | The declared path, such as `workflow.customer_id`. | Yes, unless the declaration is `ACCESS: read`. |

Grant the fewest paths and the lowest access that the target needs. To send values from the conversation, use [`PASS`](/agent-platform/abl/how-to/pass-fields-between-agents).

## Minimal working example

An account router stores a customer ID, and the statement agent's model needs it. The router grants it read-only.

`ON_START` sets a fixed ID as a stand-in. In your project, set it from your sign-in or lookup step.

`agents/account-hub.agent.abl`

```yaml
SUPERVISOR: Account_Hub
GOAL: "Route account requests and share only the stored values a specialist needs"

BEHAVIOR:
  role: router

INTENTS:
  statements: "Statements or transaction history."

MEMORY:
  persistent:
    - PATH: workflow.customer_id
      SCOPE: execution_tree
      ACCESS: readwrite
      TYPE: string

ON_START:
  - SET: workflow.customer_id = "cust-1042"

HANDOFF:
  - TO: Statement_Agent
    WHEN: intent.category == "statements"
    CONTEXT:
      summary: "Customer asks for a statement."
      history: none
      memory_grants:
        - path: workflow.customer_id
          access: read
    RETURN: false
```

`agents/statement-agent.agent.abl`

```yaml
AGENT: Statement_Agent
GOAL: "Send a statement for the verified customer whose ID is in Granted Memory"

GATHER:
  month:
    PROMPT: "Which month do you want?"
    TYPE: string
    REQUIRED: true

COMPLETE:
  - WHEN: month IS SET
    RESPOND: "I will send the {{month}} statement."
```

The target declares no memory. Because of the grant, its model sees this:

```text
## Granted Memory
{
  "workflow.customer_id": "cust-1042"
}
```

`RETURN: false` ends the conversation after the statement agent replies.

## How it works

1. The runtime looks for the value in this order: the execution tree, the caller's current values, the stored user or project value, then the declared `DEFAULT_VALUE`.
2. It attaches the value to the target as `granted_memory.<path>`. This page uses ABL syntax in one project session. YAML-format agents also accept `memory_grants`, and remote (A2A) handoffs also send grants. Test those separately.
3. It adds the value to the target model's "Granted Memory" section.
4. If no value exists, it attaches nothing and reports no error. A template that uses the value shows a blank or the raw placeholder.

When PII protection is on, the runtime tokenizes protectable values first.

The compiler checks these rules for handoffs and delegates:

| You write | Result |
| --------- | ------ |
| A path the caller does not declare | Error `INVALID_HANDOFF_MEMORY_GRANT`. |
| An empty `path` | Error `INVALID_HANDOFF_MEMORY_GRANT`. |
| `readwrite` on session, user, or project memory, or on a source declared `ACCESS: read` | Error `INVALID_HANDOFF_MEMORY_GRANT_ACCESS`. |
| `grant_memory` inside `CONTEXT` | Error `E322`. Use `memory_grants`. |

These mistakes do not fail the compile:

- A list item that does not start with `- path:`, or an inline list such as `memory_grants: [region]`. The grant is dropped with no message.

- `memory_grants` outside `CONTEXT` on a handoff is ignored with no message. Nothing is granted.
- An `access` value other than `read` or `readwrite`, such as `write`, becomes `read`.
- A path that starts with `execution_tree.` is accepted even if the caller never declares it. Use the declared path instead.

## Common variations

### Grant stored user and session values

One route can mix kinds. `access` defaults to `read`. Merge these sections into the router. The `ON_START` values are stand-ins.

```yaml
INTENTS:
  profile: "Profile or loyalty questions."

MEMORY:
  persistent:
    - PATH: user.loyalty_tier
      SCOPE: user
      TYPE: string
  session:
    - region

ON_START:
  - SET: user.loyalty_tier = "gold"
  - SET: region = "emea"

HANDOFF:
  - TO: Profile_Agent
    WHEN: intent.category == "profile"
    CONTEXT:
      summary: "Customer asks about their profile."
      history: none
      memory_grants:
        - path: user.loyalty_tier
          access: read
        - path: region
    RETURN: false
```

`agents/profile-agent.agent.abl`

```yaml
AGENT: Profile_Agent
GOAL: "Answer profile questions with the values in Granted Memory"
```

### Let the target update shared memory

Use `readwrite` only for execution-tree memory. The target writes to `granted_memory.<path>`.

`agents/verify-agent.agent.abl`

```yaml
AGENT: Verify_Agent
GOAL: "Verify the customer and store the verified ID for the next agent"

FLOW:
  entry_point: verify

  verify:
    REASONING: false
    SET: granted_memory.workflow.customer_id = "cust-2077"
    RESPOND: "Verified customer."
    THEN: COMPLETE
```

Grant the path with `access: readwrite`. This fragment shows only the grant list:

```yaml
      memory_grants:
        - path: workflow.customer_id
          access: readwrite
```

To build the full path, replace the router's `HANDOFF` with this one. `Verify_Agent` writes the ID, then `Statement_Agent` reads it.

```yaml
HANDOFF:
  - TO: Verify_Agent
    WHEN: "Customer asks to verify their identity"
    CONTEXT:
      summary: "Customer asks to verify their identity."
      history: none
      memory_grants:
        - path: workflow.customer_id
          access: readwrite
    RETURN: true
  - TO: Statement_Agent
    WHEN: "Customer asks for a statement"
    CONTEXT:
      summary: "Customer asks for a statement."
      history: none
      memory_grants:
        - path: workflow.customer_id
          access: read
    RETURN: false
```

Replace the `cust-2077` stand-in with the value from your verification step. With `RETURN: true`, write `WHEN` as a quoted description. With `WHEN: intent.category == "..."`, the next message repeats the handoff.

To check it, send "Verify my identity", then "I need my statement." Expect `cust-2077` under "Granted Memory" in the `Statement_Agent` model call.

- A target that uses model reasoning can also update the value. The runtime offers `granted_memory.workflow.customer_id` to its context update tool.
- Read the new value as `granted_memory.workflow.customer_id`. In the same step, `workflow.customer_id` still shows the old value.
- `SET: workflow.customer_id` without the prefix changes only the target's copy. If the target declares that path, it changes the shared value, whatever the grant says.
- A write to `granted_memory.<path>` with a `read` grant is ignored. The flow continues with no error to the customer, and the compiler does not catch it.

### Grant memory to a delegate

A `DELEGATE` entry takes a `MEMORY_GRANTS` list. The caller declares and sets the value.

```yaml
MEMORY:
  persistent:
    - PATH: workflow.customer_id
      SCOPE: execution_tree
      ACCESS: readwrite
      TYPE: string

ON_START:
  - SET: workflow.customer_id = "cust-1042"

DELEGATE:
  - TO: Eligibility_Checker
    WHEN: "A refund eligibility check is needed"
    PURPOSE: "Check whether the customer qualifies for a refund"
    MEMORY_GRANTS:
      - path: workflow.customer_id
        access: read
    USE_RESULT: eligibility
```

This is a section snippet. Add it to a caller `AGENT`, with this delegate:

`agents/eligibility-checker.agent.abl`

```yaml
AGENT: Eligibility_Checker
GOAL: "Check refund eligibility for the customer ID in Granted Memory"
```

The delegate's model call shows the ID under "Granted Memory". To send and return fields, see [Delegate and map the result](/agent-platform/abl/how-to/delegate-and-map-result).

## Verification

1. Validate both files from the minimal example. Expect no errors.
2. Send "I need my statement." Expect a handoff to `Statement_Agent` and a question about the month. The model words it.
3. Answer "March". Expect "I will send the March statement."
4. In the trace, open the `Statement_Agent` model call that runs after entity extraction. Expect `workflow.customer_id` under "Granted Memory".
5. Remove `memory_grants` and repeat. Expect no "Granted Memory" section. Restore it.
6. Set the router's path to `ACCESS: read` and the grant to `readwrite`. Expect `INVALID_HANDOFF_MEMORY_GRANT_ACCESS`. Restore both.

## Production readiness checklist

- The caller declares every granted path.
- Each grant uses `read` unless the target must write.
- Each `readwrite` grant has a test that reads the value after the write.
- The target uses `granted_memory.<path>` for every granted read and write.
- No data is protected only by leaving out a grant.
- No target declares and writes a shared path unless it must.
- The target handles a missing value.
- Tests cover a path with a value and a path without one.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Treating a grant as access control. | The name suggests permission. | Keep sensitive values out of memory that a target must not read. |
| Putting `memory_grants` next to `PASS` on the route. | `PASS` works there. | Put it inside `CONTEXT`. |
| Listing paths without `path:`. | `PASS` takes a plain list. | Start each item with `- path:`. |
| Writing to `<path>` instead of `granted_memory.<path>`. | The path is declared under that name. | Add the prefix. |
| Granting a path that another agent declares. | The path exists in the project. | Declare it in the caller's `MEMORY`. |
| Using a grant to send a value the caller just gathered. | A grant looks like `PASS`. | Use `PASS`. |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| `INVALID_HANDOFF_MEMORY_GRANT` | The caller does not declare the path. | The caller `MEMORY`. |
| `INVALID_HANDOFF_MEMORY_GRANT_ACCESS` | `readwrite` on a path that cannot be written. | The source `SCOPE` and `ACCESS`. |
| `E322` | The route uses `grant_memory`. | Rename it to `memory_grants`. |
| No "Granted Memory" section | No value, `memory_grants` is outside `CONTEXT`, or a list item does not start with `- path:`. | The list format, indentation, and `ON_START` assignment. |
| The shared value does not change | The grant is `read`, or the write lacks `granted_memory.`. | The grant `access` and the `SET` path. |
| The shared value changes despite a `read` grant | The target declares the path and writes it directly. | The target `MEMORY` and `SET` lines. |
| The target sees a value you did not grant | Grants do not block templates, conditions, `user` values, or declared execution-tree paths. | What the caller stores. |

## Related HowTos

- [Pass specific fields between agents](/agent-platform/abl/how-to/pass-fields-between-agents)
- [Minimize context for privacy and compliance](/agent-platform/abl/how-to/minimize-agent-context)
- [Map child-agent outputs back to parent-agent variables](/agent-platform/abl/how-to/map-child-agent-outputs)
- [Delegate and map the result](/agent-platform/abl/how-to/delegate-and-map-result)
- [Debug missing or incorrect context after handoff](/agent-platform/abl/how-to/debug-handoff-context)
