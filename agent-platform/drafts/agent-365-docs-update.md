# Docs update: Microsoft Agent 365 channel

Page: `agent-platform/channels/ms-agents` Source: ABLP-3902 bug fixes ABLP-6185, 6186, 6188, 6190, 6191 and 6192 (V1.11.0). Checked against `develop` on 8 December 2026.

## What is wrong on the page today

| Section | Page says | Product does |
| - | - | - |
| Important considerations, Verify, Troubleshoot | Banner reads "Configured, awaiting first activity". | That text is gone. See [Readiness states](#readiness-states). |
| Artemis channel configuration | Dialog has **Provider Verification Strength** (default **Weak**). | The field is not shown for Agent 365. Remove it. |
| Verify, step 2 | The banner changes after the hire. | The banner reads **Active** with "Installed in Microsoft 365 since …". |
| Verify, step 4 | Remove the agent to see the closing message. | Correct. Also: only that user's installation is removed. Other users keep working. |
| Manage the channel connection | "Pause stops traffic." | Pause asks for confirmation. Requests sent during a pause are lost, not replayed. |
| Not on the page |  | Uninstall behaviour, re-hire, duplicate blueprint errors, connections paused by the old uninstall behaviour. |


## Changes

### 1. Important considerations

Replace:

> The banner reads "Configured, awaiting first activity" until Microsoft reports an installation.

With:

> The **Configuration** tab shows **Waiting for the agent to be installed in** **Microsoft 365** until Microsoft 365 activity reaches the connection.

Add:

> One blueprint can have only one active connection.

### 2. Artemis channel configuration

Remove the **Provider Verification Strength** field from the field list.

### 3. Verify the connection

Replace the steps with:

1. Before the first installation, the **Configuration** tab shows **Waiting** **for the agent to be installed in Microsoft 365**.

2. Hire the agent in Teams. Confirm the **Greeting message** arrives.

3. Confirm the status changes to **Active**, with "Installed in Microsoft 365 since …".

4. Send a unique message. Confirm one reply from the intended environment.

5. If a **Closing message** is set, remove the agent. Confirm the closing message arrives.

### 4. New section: Readiness states

The **Configuration** tab shows the connection state.

| State | Meaning |
| - | - |
| Credentials incomplete | The Agent (Entra) Tenant ID, Blueprint (Agent) ID or client secret is missing. |
| Waiting for the agent to be installed in Microsoft 365 | Credentials are saved, but no Microsoft 365 activity has reached the connection. The panel lists the steps left to do. |
| Active | An installation is recorded, or Microsoft 365 traffic is arriving. Shows the install time and the last activity. Last activity updates every few minutes. |
| Uninstalled from Microsoft 365 | Every installation was removed. The connection stays active. If someone hires the agent again, it returns to **Active** within about 5 minutes. |
| Paused | An operator paused the connection. Microsoft 365 requests are rejected. |


### 5. New section: Uninstall and re-hire

- An uninstall affects only that user's installation.

- That user gets the **Closing message**.

- The connection stays active. Other users keep working.

- If the user hires the agent again, they get the **Greeting message** again. No change in Artemis is necessary.

### 6. Manage the channel connection: Pause

Replace "Pause stops traffic." with:

> **Pause** is an emergency stop. Studio asks you to confirm.

> While the connection is paused:

> - Microsoft 365 gets an error for every request.

> - Messages, installs and uninstalls are not processed.

> - They are not replayed when you select **Resume**.

> - Users get no reply and no closing message.

> The connection badge reads **Paused**.


### 7. Troubleshoot connection issues

Replace the first row and add three rows:

| Symptom | Fix |
| - | - |
| Status stays on **Waiting for the agent to be installed in Microsoft 365** | Confirm the blueprint messaging endpoint holds the full Webhook URL. Then hire and approve the agent. |
| "Endpoint unreachable from Microsoft" on the **Configuration** tab | The Webhook URL uses `localhost` or plain HTTP. Microsoft 365 needs a public HTTPS URL. Use a deployed environment. |
| "This Agent 365 blueprint is already connected in this project by …" | Another connection in this project uses the blueprint. Pause or delete it first. |
| "This Agent 365 blueprint is already connected in another project." | Only one active connection per blueprint is allowed. Pause or delete the other connection. |


