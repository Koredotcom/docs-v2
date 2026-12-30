---
title: How to use auth profiles and just-in-time authentication for tools
sidebarTitle: Tool auth profiles
---

<Badge icon="arrow-left" color="gray">[Back to how-to guides](/agent-platform/abl/how-to/overview#tools-and-external-system-integration)</Badge>

Create an auth profile in Studio, then name it in the tool with `auth_profile`. The profile's **Usage Mode** decides whether an admin or each user authorizes, and when.

The ABL file holds only the profile name. The secret stays in the profile.

## Create the profile

1. Go to **Project** > **Settings** > **Integrations** > **Auth Profiles**.
2. Click **New Profile**.
3. Select the auth type and enter the credentials.
4. Select the **Usage Mode**.
5. Keep **Visible to project members** on. Never name a personal profile in a tool.

| Usage Mode | Who authorizes | When | Auth types |
| ---------- | -------------- | ---- | ---------- |
| **Preconfigured** | An admin, once. | At setup. | Most types, such as API key, bearer, and OAuth client credentials. |
| **JIT (Just-in-Time)** | Each user. | When a tool first needs it. | OAuth 2.0 app. |
| **Preflight** | Each user. | At session start. | OAuth 2.0 app. |

JIT and Preflight need a project profile, not a workspace profile.

## Working example

Add this project tool, such as in a [tool file](/agent-platform/abl/how-to/define-shared-tool-files). It needs a profile named `itsm_oauth`.

`tools/itsm.tools.abl`

```yaml
TOOLS:
  create_ticket(subject: string) -> {ticket_id: string}
    description: "Create a support ticket"
    type: http
    endpoint: "https://itsm.example.com/api/tickets"
    method: POST
    auth_profile: itsm_oauth
```

The agent declares the same tool and handles the failure path.

`agents/ticket-desk.agent.abl`

```yaml
AGENT: Ticket_Desk
GOAL: "Open a support ticket."

TOOLS:
  create_ticket(subject: string) -> {ticket_id: string}
    description: "Create a support ticket"
    confirm: never

FLOW:
  entry_point: ask

  steps:
    - ask
    - create
    - failed

  ask:
    REASONING: false
    GATHER:
      - subject: required
        prompt: "What is the problem?"
    THEN: create

  create:
    REASONING: false
    CALL: create_ticket
      WITH:
        subject: subject
      AS: ticket
    ON_SUCCESS:
      RESPOND: "Ticket {{ticket.ticket_id}} is open."
      THEN: COMPLETE
    ON_FAILURE:
      THEN: failed

  failed:
    REASONING: false
    RESPOND: "I could not open the ticket. Please contact the service desk."
    THEN: COMPLETE
```

`confirm: never` keeps the example short. A `FLOW` `CALL` never asks, even with `confirm: always`. For real tickets, add an [ask step](/agent-platform/abl/how-to/require-tool-confirmation#confirm-in-a-flow) before the call.

## What happens when authorization is missing

| Situation | Result |
| --------- | ------ |
| JIT or Preflight, in chat that can show the authorization prompt (Web SDK or Studio) | The call pauses. After the user authorizes, the same call runs. By default the pause has no time limit. |
| The user cancels | The call fails with `AUTH_CANCELLED`. |
| JIT or Preflight, through the HTTP chat API | The response carries an authorization requirement. The tool does not run yet. |
| A channel that cannot show a link, such as voice | The call fails with `JIT_AUTH_NOT_SUPPORTED` or `AUTH_PREFLIGHT_UNSUPPORTED`. |
| Preconfigured, with no valid token | The call **is still sent, without the profile credential**. Your API must reject it. |
| The profile name does not exist | The call fails with `AUTH_PROFILE_NOT_FOUND`. |

A Preflight profile asks at session start but does not block the chat. To hold messages until the user authorizes, turn on **Block until authorized** in the profile.

Handle these failures with `ON_FAILURE`. An HTTP 401 reply also goes there, not to `ON_ERROR`. See [Handle tool failures](/agent-platform/abl/how-to/handle-tool-failures).

## Variations

### Use a different profile per environment

Give the profiles one name and set each profile's **Environment**. To switch by name instead, use a config variable:

```yaml
auth_profile: "{{config.ITSM_PROFILE}}"
```

### Change the profile a tool uses

Change `auth_profile` in the **project tool**. The saved tool keeps a link to its profile, so a different name in the agent's `TOOLS` entry does not replace it. After you delete and recreate a profile, save the tool again.

The agent can add a profile only when the project tool names none:

```yaml
TOOLS:
  create_ticket(subject: string) -> {ticket_id: string}
    description: "Create a support ticket"
    auth_profile: itsm_oauth
```

### Add mutual TLS

`tls_profile` names a certificate profile. It works with or without `auth_profile`, and needs an `https` endpoint.

```yaml
auth_profile: itsm_oauth
tls_profile: partner_mtls
```

### Other tool types

| Tool | Behavior |
| ---- | -------- |
| MCP | Set the profile on the MCP server. See [Connect MCP tools](/agent-platform/abl/how-to/connect-mcp-tools). |
| Code (sandbox) tool | The profile is **not applied**. The tool runs without it. See [Lambda and sandbox tools](/agent-platform/abl/how-to/use-lambda-and-sandbox-tools). |
| Tool called by a workflow with no signed-in user | Per-user, JIT, and Preflight profiles are rejected. |

## Optional tool keys

The profile settings control these. Set the profile, not the tool.

| Tool key | What it does |
| -------- | ------------ |
| `auth_jit: true` | A fallback when the runtime cannot read the profile's Usage Mode. |
| `consent: preflight` or `inline` | A legacy hint. It does not override Usage Mode. |
| `connection: per_user` or `shared` | Overrides the profile's scope for token lookup. A wrong value can miss a valid token. |

`consent` is not the same as [tool confirmation](/agent-platform/abl/how-to/require-tool-confirmation).

For keys sent without a profile, see [`auth` and `auth_config`](/agent-platform/abl/reference/tools#auth). `auth_profile` takes priority over them. Do not set both.

## Verification

| Test | Expected |
| ---- | -------- |
| Authorized user | The ticket number. |
| New user, JIT, in Web SDK chat | An authorization prompt, then the ticket number. |
| Cancel the prompt | The failure message. |
| Voice, not authorized | The failure message. |
| Wrong profile name | `AUTH_PROFILE_NOT_FOUND` in the [trace](/agent-platform/abl/how-to/inspect-tool-traces). |

Before production:

- Every environment has the profile, shared with project members.
- Each OAuth profile asks only for the scopes the tool needs.
- Your API rejects requests with no credential.
- Every call has an `ON_FAILURE` path.

## Troubleshooting

| Symptom | Likely cause | Fix |
| ------- | ------------ | --- |
| The user is never asked to authorize | The profile is **Preconfigured**. | Select **JIT** or **Preflight**. |
| It works for you and fails for others | The profile is private. | Turn on **Visible to project members**. |
| 401 from your API, with no prompt | A Preconfigured profile has no valid token. | Authorize the profile again. |
| The profile key has no effect | A misspelled key, such as `auth_profil`. | Fix the `HTTP_TOOL_UNKNOWN_PROPERTY` warning. |
| Calls ignore the agent's profile name | The project tool already names a profile. | Change the project tool. |

---

{{related}}

- [Connect an agent to an HTTP API tool](/agent-platform/abl/how-to/connect-http-api-tool)
- [Require confirmation before side-effecting tools](/agent-platform/abl/how-to/require-tool-confirmation)
- [Run an authentication or profile lookup during welcome](/agent-platform/abl/how-to/run-auth-profile-lookup-on-start)
- [Auth profiles in the tools reference](/agent-platform/abl/reference/tools#auth-profiles-jit-consent-and-connections)
