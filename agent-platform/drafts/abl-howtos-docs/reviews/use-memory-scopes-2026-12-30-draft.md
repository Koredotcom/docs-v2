---
title: How to store user-scoped and project-scoped memory
sidebarTitle: Use memory scopes
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#memory-and-state-management)</Badge>

Set `SCOPE` on each persistent path. It decides who shares the value.

| `SCOPE` | Who shares it | How long | Use for |
| ------- | ------------- | -------- | ------- |
| `user` (default) | One known user, across conversations. | Until it expires. | Preferences. |
| `project` | Every user of the project. | Until it expires. | Support hours, rates. |
| `execution_tree` | The agents in one conversation's handoffs. | The conversation. | A case ID. |

The path name does not set the scope. `project.rates` without `SCOPE: project` is a user path.

## User and project scope

The agent reads shared support hours and saves each user's language.

`agents/help-desk.agent.abl`

```yaml expandable=true
AGENT: Help_Desk
GOAL: "Show support hours and remember the customer's language."

MEMORY:
  persistent:
    - PATH: user.preferred_language
      SCOPE: user
      TYPE: string
    - PATH: project.support_hours
      SCOPE: project
      ACCESS: read
      TYPE: string
      DEFAULT_VALUE: "09:00-17:00"
  remember:
    - WHEN: language IS SET
      STORE: language -> user.preferred_language

FLOW:
  entry_point: show

  steps:
    - show
    - ask_language
    - confirm

  show:
    REASONING: false
    SET:
      saved = COALESCE(user.preferred_language, "none")
    RESPOND: "Support hours: {{project.support_hours}}. Saved language: {{saved}}."
    THEN: ask_language

  ask_language:
    REASONING: false
    GATHER:
      - language:
          type: string
          prompt: "Which language do you prefer?"
    THEN: confirm

  confirm:
    REASONING: false
    RESPOND: "Saved {{language}}."
    THEN: COMPLETE
```

In the next conversation, expect:

| Who | Support hours | Saved language |
| --- | ------------- | -------------- |
| User A, after choosing French | Shared value. | French. |
| User B, after choosing German | Shared value. | German. |
| Anonymous visitor | Shared value. | none. |

The validator warns `INERT_PERSISTENT_MEMORY_DECLARATION` and `MISSING_VARIABLE_PRODUCER_WARNING` for `project.support_hours`. The path still loads.

## Fill a project value

The example shows `09:00-17:00` until something saves a value. To save one from a workflow Function node, use the full path as the key:

```javascript
memory.project.set("project.support_hours", "24/7");
```

The key `support_hours` would not match. Saved values expire after 90 days by default. See [Expire stored facts](/agent-platform/abl/how-to/expire-memory-with-ttl).

## Protect project values

An agent can also save project values with `REMEMBER`. Any user's conversation then changes what everyone sees.

- Declare shared values `ACCESS: read` in every agent that only reads them.
- Never save one user's data to a project path.

## Execution-tree scope

Use it when one agent sets a value and another agent in the same conversation needs it. Declare the same path in each agent that sets or reads it.

`agents/case-desk.agent.abl`

```yaml expandable=true
SUPERVISOR: Case_Desk
GOAL: "Route case requests"

INTENTS:
  open: "Open a case"
  status: "Status of a case"

HANDOFF:
  - TO: Case_Opener
    WHEN: "Customer wants to open a case"
    CONTEXT:
      summary: "Open a case."
      history: none
    RETURN: true
  - TO: Status_Agent
    WHEN: "Customer asks for case status"
    CONTEXT:
      summary: "Customer asks for status."
      history: none
    RETURN: true
```

`agents/case-opener.agent.abl`

```yaml
AGENT: Case_Opener
GOAL: "Open a case"

MEMORY:
  persistent:
    - PATH: workflow.case_id
      SCOPE: execution_tree
      TYPE: string

FLOW:
  entry_point: open

  steps:
    - open

  open:
    REASONING: false
    SET:
      workflow.case_id = "C-204"
    RESPOND: "Case opened."
    THEN: COMPLETE
```

`agents/status-agent.agent.abl`

```yaml
AGENT: Status_Agent
GOAL: "Report the status of the case"

MEMORY:
  persistent:
    - PATH: workflow.case_id
      SCOPE: execution_tree
      TYPE: string

FLOW:
  entry_point: report

  steps:
    - report

  report:
    REASONING: false
    RESPOND: "Case {{workflow.case_id}} is open."
    THEN: COMPLETE
```

Send "Open a case", then "What is my case status?". Expect `Case C-204 is open.` `C-204` is a stand-in for your case system.

A plain session variable set by `Case_Opener` does not reach `Status_Agent` this way. The validator warns `INERT_PERSISTENT_MEMORY_DECLARATION` for `Status_Agent`, which only reads.

Despite the `persistent` heading, this value is not kept for the next conversation. To control what another agent can read or write, [grant access](/agent-platform/abl/how-to/grant-memory-access-to-agent).

## Check your scopes

1. Test two users and one anonymous visitor.
2. Save a project value. Confirm both users see it.
3. Check the spelling: `user`, `project`, or `execution_tree`.

## Common problems

| Problem | Cause | Fix |
| ------- | ----- | --- |
| Each user sees a different "shared" value. | `SCOPE: project` is missing. | Add it. |
| Warning `MEMORY_INVALID_SCOPE` | A wrong value, such as `global`, falls back to `user`. With strict validation on, it is an error. | Fix the spelling. |
| The project value never changes from the default. | The key does not match the declared path. | Use the full path. |
| A user value is missing. | The user is anonymous or has another identity. | See [who gets memory](/agent-platform/abl/how-to/use-persistent-memory#know-who-gets-memory). |

---

{{related}}

- [Use persistent memory across conversations](/agent-platform/abl/how-to/use-persistent-memory)
- [Grant another agent access to memory](/agent-platform/abl/how-to/grant-memory-access-to-agent)
- [Protect sensitive memory paths](/agent-platform/abl/how-to/protect-sensitive-memory)
- [Scoping rules reference](/agent-platform/abl/reference/memory-and-constraints#scoping-rules)
