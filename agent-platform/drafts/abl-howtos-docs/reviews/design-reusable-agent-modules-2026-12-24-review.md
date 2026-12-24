# HowTo Review: design-reusable-agent-modules

**Date:** 2026-12-24
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/design-reusable-agent-modules.md`
**Topic:** 1.9 - How to design reusable agents and modules for large projects
**Verdict:** update-needed

## Proposed changes

- Add prerequisites, and Studio steps to publish and import a module.
- Add `DELEGATE`, `ON_RETURN`, remote handoff and tool examples.
- Fix claims on `HISTORY`, import checks, module contract, peer versions, upgrades and publish safety.
- First example: the specialist asks for `order_id` (code change).

## Deletions

- "A `HISTORY` value the compiler does not recognize raises no message": false. It raises a warning.
- `order_id` removed from the first example's `PASS`: nothing set it. The specialist now asks.
- "The contract lists every ... MCP server": false. It can omit MCP servers.
- "The version rule is exact or minimum": false. Publishing writes a minimum version.
- "Project import validation reports ... a cycle": false for import preview.

## Evidence

Before and after text for each change: "Impact analysis" in `../evidence/design-reusable-agent-modules-2026-12-24-evidence.md`.

| Claim | Current evidence | Impact |
| ---- | ---- | ---- |
| Concept (line 11) | Editorial | Change 1 |
| Concept (line 16) | DELEGATE: routing-executor.ts; compile | Change 2 |
| Concept (line 20) | Skill: prerequisites; E720 text moved to Shared tool implementations | Change 3 |
| Minimal working example (line 36) | Compile | Change 4 |
| Minimal working example (line 50) | Compile (UNUSED_REQUIRED_GATHER_FIELD cleared) | Change 5 |
| Minimal working example (line 52) | Editorial | Change 6 |
| How it works (line 68) | Run (history probes) | Change 7 |
| How it works (line 72) | Run (history probes) | Change 8 |
| Channel-specific wrapper (line 82) | Compile; ON_RETURN: validate-coordination-config.ts | Change 9 |
| Shared behavior profile (line 88) | Code (import preview); link | Change 10 |
| Project manifest composition (line 94) | Compile; agent-based-parser.ts remote keys | Change 11 |
| Project manifest composition (line 96) | project-io calls; no live import | Change 12 |
| Modules shared across projects (line 102) | Compile; E720 run in earlier batch | Change 13 |
| Modules shared across projects (line 104) | Editorial | Change 14 |
| Modules shared across projects (line 106) | Studio labels; module-contract, peer, publish-safety runs | Change 15 |
| Modules shared across projects (line 115) | Studio components and labels; deployment-build-service.ts; 20-import limit in module-dependencies route. No live publish or import | Change 16 |
| Modules shared across projects (line 125) | Editorial | Change 17 |
| Verification (line 135) | module-contract run | Change 18 |
| Common mistakes (line 157) | Run | Change 19 |
| Troubleshooting (line 176) | project-io publish-safety run | Change 20 |
| Related HowTos (line 180) | Link targets exist | Change 21 |

## Quality scores (final)

Grounding 4, Depth 4, Readability 4, Coverage 4, Search 4, Completeness 4, Self-service 4, Scenario 4, Article 4. Gate: pass. Red-team: pass. Personas: all ready. Scored by an independent reviewer.

## Example validation

All `abl` blocks: 0 errors, 0 warnings. Not tested: live model, Studio, database.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/design-reusable-agent-modules.md`
- `agent-platform/abl/how-to/design-reusable-agent-modules.mdx`

## Proposed article text

`````markdown
# How to design reusable agents and modules for large projects

Use this pattern when a project has many assistants, specialists, tools, and workflows that need to be composed without duplicating responsibilities or creating routing ambiguity.

## Concept

Reusable design in ABL starts with stable agent boundaries. A reusable agent owns a business capability, has a clear goal, accepts a predictable context package, and can be called from more than one supervisor or entry point.

Do not make reuse mean "one giant shared agent." Reuse works best when specialists are small enough to be reliable but broad enough to represent a durable business capability, such as product advice, order status, billing disputes, identity verification, or appointment scheduling.

Reuse takes five forms. Pick the smallest one that solves the problem.

| Level | Reuse what | How |
| ----- | ---------- | --- |
| Inside one project | A specialist agent | Several supervisors hand off to the same agent |
| Inside one project | A specialist that returns a result | The caller uses `DELEGATE` and stays in charge |
| Inside one project | Behavior rules | One standalone behavior profile attached to several agents with `USE BEHAVIOR_PROFILE:` |
| Inside one project | Tool implementations | Project Tools, with signatures declared in each agent |
| Across projects | A set of agents and tools | A module release that other projects import |


## Before you build

- A project with a supervisor and at least one specialist agent.
- For modules only: the reusable modules feature, a module project that holds the shared agents, and a consuming project in the same workspace.
- For module tools: the auth profiles, environment variables, and config keys that the tools use, set up in the consuming project.

## Minimal working example

```abl
SUPERVISOR: Commerce_Supervisor
GOAL: "Route shopping requests to reusable commerce specialists"
PERSONA: "Concise commerce routing supervisor"

HANDOFF:
  - TO: Product_Advisor
    WHEN: "The user asks for product recommendations, comparisons, or availability"
    PASS: [customer_id, locale]
    SUMMARY: "User needs shopping advice"
  - TO: Order_Status_Agent
    WHEN: "The user asks about an existing order, delivery, or return status"
    PASS: [customer_id]
    SUMMARY: "User needs order status help"
```

```abl
AGENT: Product_Advisor
GOAL: "Help customers compare products and choose the best option"
PERSONA: "Practical shopping advisor"
```

```abl
AGENT: Order_Status_Agent
GOAL: "Help customers understand order, delivery, and return status"
PERSONA: "Precise order support specialist"
GATHER:
  order_id:
    prompt: "What is your order number?"
    type: string
    required: true
COMPLETE:
  - WHEN: order_id IS SET
    RESPOND: "I have your order number."
```

This example assumes that your application sets `customer_id` and `locale` on the session. `Order_Status_Agent` asks for `order_id` itself.

Each handoff target must exist in the same compilation. Validate the three files together. The supervisor alone fails with `INVALID_HANDOFF_TARGET`.

## How it works

The supervisor is reusable because it routes to stable capability agents. The specialist agents are reusable because they describe their responsibility without depending on one specific entry point. The `PASS` fields are the integration contract between the supervisor and specialists.

In a large project, keep the reusable boundary visible in three places: the agent goal, the routing condition, and the context package. If those three disagree, reuse becomes fragile.

When a handoff omits `HISTORY`, the specialist receives the full conversation history. This is the platform default. Set `HISTORY` to change it:

| Value | Specialist receives |
| ----- | ------------------- |
| `full` | The full conversation history (default). |
| `summary_only` | The handoff `SUMMARY` and no raw history. Use it only when the summary carries what the specialist needs. |
| `last_N`, for example `last_5` | The last N messages, counting the current one. N counts messages, not turns. |
| `none` | No earlier messages. The current message and the `SUMMARY` still arrive. |
| `auto` | The handoff `SUMMARY` when the handoff declares one. Otherwise the last 5 messages. |

You can also write `HISTORY` as a block with `MODE:` and `COUNT:`. Use `MODE: last_n` with `COUNT: 3` for the same result as `last_3`. A `HISTORY` value that the compiler does not recognize, such as `lastfive`, raises a warning, and the handoff uses the default `full`. In the block form, an unknown `MODE`, or `last_n` without `COUNT`, is an error.

## Common variations

### Shared specialist agent

Use one specialist from several supervisors when the business capability is truly the same. For example, `Order_Status_Agent` can serve commerce chat, WhatsApp, and voice entry points if the required context is consistent.

A supervisor can set `RETURN: true` on the handoff so control comes back after the specialist finishes. `ON_RETURN` sets how the supervisor resumes. It accepts a built-in action or a named return handler, and it can map child fields to parent fields. Each supervisor that shares the specialist sets its own `ON_RETURN`.

```abl
HANDOFF:
  - TO: Order_Status_Agent
    WHEN: "The user asks about an existing order, delivery, or return status"
    SUMMARY: "User needs order status help"
    RETURN: true
    ON_RETURN: resume_intent
```

### Specialist that returns a result

Use `DELEGATE` when the calling agent must stay in charge and only needs a result.

```abl
AGENT: Order_Assistant
GOAL: "Answer order questions"
PERSONA: "Order assistant"
GATHER:
  order_id:
    prompt: "What is your order number?"
    type: string
    required: true
DELEGATE:
  - AGENT: Order_Lookup_Agent
    WHEN: order_id IS SET
    PURPOSE: "Look up the order status"
    INPUT: {order_id: order_id}
    RETURNS: {}
```

```abl
AGENT: Order_Lookup_Agent
GOAL: "Report the status of the order in order_id"
PERSONA: "Order lookup specialist"
```

This example assumes that `Order_Lookup_Agent` has an order lookup tool, such as `get_order_status`.

### Channel-specific wrapper

Use a thin channel-specific supervisor when routing or welcome behavior differs by channel, while the underlying specialists remain shared.

### Shared behavior profile

Use a standalone behavior profile when several agents share the same channel or customer-context rule. Attach it with `USE BEHAVIOR_PROFILE:` in each agent, at the agent level and not inside a flow step. Changing the profile changes every agent that uses it. Project import validation reports a used profile that the archive does not contain. See [How to use behavior profiles](/agent-platform/abl/how-to/use-behavior-profiles-by-context).

### Remote specialist

A handoff can target an agent that runs outside the project. Add `LOCATION: REMOTE`, an `ENDPOINT`, and a `PROTOCOL` to the `HANDOFF` entry. Use this when another team or system owns the specialist.

```abl
HANDOFF:
  - TO: Fraud_Specialist
    WHEN: "The user reports fraud"
    LOCATION: REMOTE
    ENDPOINT: "https://partner.example.com/a2a"
    PROTOCOL: A2A
    SUMMARY: "Fraud report"
```

### Project manifest composition

The project manifest (`project.json`) lists the agents, the entry agent, the tools, and the behavior profiles. For each agent it can record the file path, `owner`, `ownerTeam`, description, and version. It also records the handoff and delegate references between agents. Keep agent names stable, because handoff targets depend on them. Project import preview reports a missing handoff or delegate target and a missing behavior profile. These errors do not block the import, so fix them before you apply it. The preview does not check for cycles.

### Shared tool implementations

Manage reusable tool implementations in Project Tools. The agent declares only the tool signature. The Project Tool is the authority for the implementation. If an agent signature differs from the Project Tool, compilation raises warning `W721` with the changed fields. Implementation properties inside an agent `TOOLS` section raise an `E720` warning.

Keep agent files focused on agent behavior. Declare tool signatures in the agent and manage implementations in Project Tools. Validation rejects the removed `FROM ... USE` and `USE TOOL:` syntax with error `E720`.

```abl
TOOLS:
  get_order_status(order_id: string) -> {status: string}
    description: "Look up the status of an order"
    parameters:
      order_id:
        description: "The order number"
    confirm: never
```

### Modules shared across projects

Use a module when another project needs your agents or tools. One project publishes a release. Other projects import it under an alias.

#### Publish a release

1. In the module project, go to **Settings** > **Module Publishing**.
2. Click **Enable as Reusable Module**.
3. Set **Module Visibility**. **Private** limits imports to projects you are a member of. **Tenant** allows every project in the workspace.
4. Click **Publish Release**.
5. Enter a version in `X.Y.Z` format and release notes.
6. Optional: under **Promote to Release Channel**, select Development, Staging, or Production.
7. Click **Publish Release** in the dialog.

#### Import a release

1. In the consuming project, go to **Settings** > **Imported Modules**.
2. Click **Import Module** and select the module.
3. Under **Version or Release Channel**, select one.
4. Enter an **Import Alias**.
5. Click **Preview Import**. Fix collisions, missing peer modules, and missing prerequisites.
6. Click **Import**.
7. Deploy the project.

A version pin is fixed. A release channel resolves each time you deploy, so deploy again to pick up a newly promoted release. A project can import up to 20 modules.

#### What a release contains

| Part | Detail |
| ---- | ------ |
| Contents | Agents, tools, and behavior profiles. It can also carry workflows and knowledge assets, which the workflow and knowledge articles cover. |
| Prerequisites | Environment variables (`{{env.KEY}}`), auth profiles, connectors, and config keys (`{{config.KEY}}`) that the release uses. The list can omit MCP servers, so check the module's MCP tools yourself. |
| Missing prerequisites | Import still succeeds. Deployment is blocked until the listed ones exist. |
| Peer modules | A module can require other modules without bundling them. Each requirement is a minimum version. Import each peer under the same alias the publisher used. Import is blocked until the peers are present. |

#### Names, config, and upgrades

- Mounted names. Refer to a module agent as `alias__AgentName`, with a double underscore. With the alias `orders`, use `orders__Order_Status_Agent`.
- Alias rules. Use 2 to 25 lowercase letters, digits, or underscores. Start with a letter. Do not use a double underscore, or start with `system_`, `internal_`, or `test_`.
- Config values. Override only non-secret keys that the release declares. Set secret keys as project config variables.
- Upgrades. The upgrade preview marks removed agents, tools, or knowledge assets and new required prerequisites as breaking. Added agents and tools, and removed prerequisites, are not breaking. It also does not mark added tool parameters, removed workflows or behavior profiles, or new peer requirements. Check the release notes and test these.
- Publish safety. Publishing blocks common literal credentials, but not all of them. Use an auth profile or a `{{env.KEY}}` or `{{config.KEY}}` template for every secret.

#### Hand off to a module agent

A supervisor in the consuming project hands off to the mounted name:

```abl
HANDOFF:
  - TO: orders__Order_Status_Agent
    WHEN: "The user asks about an existing order, delivery, or return status"
    PASS: [customer_id, order_id]
    SUMMARY: "User needs order status help"
```

This snippet assumes that the project imported a module under the alias `orders` and that the release provides `Order_Status_Agent`.

## Verification

- Validate the full project group, not only one agent file.
- Confirm every handoff target exists in the same project or in an imported module.
- Test each reusable specialist from every entry point that can route to it.
- Confirm every `PASS` field has a source before handoff.
- Check the history each specialist receives. Ask a question that depends on an earlier message and confirm the answer matches your `HISTORY` setting.
- Inspect traces to prove the active agent changes to the intended specialist.
- For a module import, confirm that every required environment variable, auth profile, connector, MCP server, config key, and peer module exists in the importing project. Check MCP servers by hand.
- Before you upgrade a module release, read the contract diff. Fix every breaking change first.

## Production readiness checklist

- Agent names are stable and unique.
- Each reusable agent has one durable business capability.
- Handoff context is minimal, explicit, and privacy-reviewed.
- Each handoff sets `HISTORY` on purpose when the specialist should not see the full history.
- Shared specialists have tests from each supervisor or channel entry point.
- Tool signatures match Project Tools. No `W721` warnings remain.
- Tool bindings and permissions are configured in Project Tools.
- Ownership is clear for shared modules so one team does not break another team's entry point.
- Module releases use auth profiles or templates, never literal credentials.
- Consumers of a module release pin a version, or use an environment selector that you control.

## Common mistakes

| Mistake | Why it happens | How to avoid it |
| ------- | -------------- | --------------- |
| Reusing an agent with a vague goal | It feels flexible | Define a durable business capability |
| Passing too much context | Teams want reuse to be easy | Pass only fields the specialist needs |
| Misspelling a `HISTORY` value | The handoff still works, with full history | Fix the compile warning |
| Depending on removed tool import syntax | Older examples may still show it | Use Project Tools and declare signatures in the agent |
| Sharing specialists without shared tests | The first entry point works | Test every supervisor and channel that can call the specialist |
| Removing a module agent in a new release | The agent looks unused | Check the contract diff. A removed agent is a breaking change. |
| Writing the module alias with one underscore | The separator looks optional | Use `alias__AgentName` with two underscores |
| Hard-coding credentials in a module tool | It works in the author's project | Use an auth profile or a template |

## Troubleshooting

| Symptom | Likely cause | What to check |
| ------- | ------------ | ------------- |
| `INVALID_HANDOFF_TARGET`: target does not exist in this compilation | Agent name mismatch, missing project asset, or a file validated alone | Compare `TO:` targets with project agent names. Validate all agents together. |
| Handoff to `alias__Agent` fails validation | The module is not imported, or the alias differs | Compare the alias with the import. The message lists the known agents. |
| Specialist receives more or less history than expected | A `HISTORY` value is misspelled and the handoff uses `full` | Compare the value with the `HISTORY` table |
| Specialist gives entry-point-specific answers | Its goal or persona includes one channel or journey | Rewrite it around the reusable capability |
| A shared change breaks another flow | No owner or compatibility test for the module | Add cross-entry tests before changing shared specialists |
| `E720` on a tool line | Removed import syntax or implementation properties in the agent | Move the implementation to Project Tools |
| `W721` signature differs from project tool | The agent signature changed after the tool was set up | Update the agent signature or the Project Tool |
| Module import is blocked | A required peer module is missing, at an incompatible version, or lacks a symbol the module uses. A config override names an undeclared or secret key. | Read the peer requirements and the contract config keys, then fix the import |
| Module publish is blocked | A literal credential. OAuth2 tools can be blocked even with a templated ID and secret. | Switch to an auth profile |

## Related HowTos

- [How to decide whether to build one agent or multiple specialist agents](/agent-platform/abl/how-to/choose-single-agent-or-specialists)
- [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
- [How to use behavior profiles to change agent behavior by context](/agent-platform/abl/how-to/use-behavior-profiles-by-context)
`````
