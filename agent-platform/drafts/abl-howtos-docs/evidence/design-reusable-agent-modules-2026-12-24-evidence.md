# Evidence: design-reusable-agent-modules

**Date:** 2026-12-24
**Topic:** 1.9 - How to design reusable agents and modules for large projects
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/design-reusable-agent-modules-2026-12-24-review.md`
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/design-reusable-agent-modules.md`, `agent-platform/abl/how-to/design-reusable-agent-modules.mdx`
**Release:** `hotfix_Artemis_1.11.2` (code repo read-only, branch head `db320f30555`)
**Workflow:** Refresh of an existing article. Prior evidence: `evidence/design-reusable-agent-modules-2026-11-01-evidence.md`.

## Validation harness

Compile checks used `validateABL` in vitest over blocks extracted from the article (`zz_ev/compile.test.ts`). History, return, and `W721` behavior ran in the real `RuntimeExecutor` with a scripted model (`zz_mod_runtime`). Contract, diff, peer, publish safety, and import checks called the `project-io` functions directly (`zz_mod_project_io`). No database, so no live publish, import, upgrade, or deployment. An independent agent wrote the tests and the author re-ran them (8/8) and read the outputs. Existing module contract, peer, publish safety, selector, and import preview tests: 209/209. The temporary test files were removed after publishing.

Test IDs: `mod_a` to `mod_h` are the output files written by those tests.

## Source files inspected

Line ranges were generated from the files at `db320f30555` by symbol or pattern match.

| File | Purpose |
| ---- | ---- |
| `packages/core/src/parser/agent-based-parser.ts (9710; 10122)` | `HISTORY` shorthand and block parsing, unsupported-value warning, block `MODE`/`COUNT` errors. |
| `packages/compiler/src/platform/ir/compiler.ts (990; 997)` | `W721` signature drift warning. |
| `packages/project-io/src/module-release/module-contract.ts (154-503)` | Contract: provided agents, tools, profiles; required env vars, auth profiles, connectors, MCP servers, config keys; peer requirements written as `>=version`. |
| `packages/project-io/src/export/env-var-scanner.ts (178-187)` | MCP servers are found only as `MCP_SERVER:` directives. |
| `packages/shared/src/tools/serialize-tool-form-to-dsl.ts (380)` | Project Tools writes MCP tools as `server:`. |
| `packages/project-io/src/module-release/module-publish-safety.ts (125-205)` | Publish gate over agents, profiles, and tools. |
| `packages/project-io/src/module-release/module-publish-safety.ts (210-240)` | Literal `auth_config` values. |
| `packages/project-io/src/module-release/module-publish-safety.ts (242-266)` | Literal auth headers. |
| `packages/project-io/src/module-release/module-publish-safety.ts (268-335)` | Known secret prefixes and encoded strings. |
| `packages/project-io/src/module-release/module-contract-diff.ts (160-232)` | What an upgrade preview compares. |
| `packages/project-io/src/module-release/module-contract-diff.ts (233-287; 315-386; 387-434)` | Severity of agent, tool, and knowledge asset changes. |
| `packages/project-io/src/module-release/module-peer-validator.ts (149-157; 159-165)` | Accepted version constraint forms. |
| `packages/project-io/src/module-release/module-peer-validator.ts (299-410)` | Missing, incompatible, or symbol-lacking peers. |
| `packages/project-io/src/module-release/module-peer-validator.ts (419-433)` | Blocks removing a module another one requires. |
| `packages/project-io/src/module-release/config-overrides-validator.ts (1-113)` | Rejects undeclared, secret, and templated overrides. |
| `packages/project-io/src/module-release/module-selector.ts (54-96)` | Version or environment selection. |
| `packages/project-io/src/module-release/build-module-release.ts (216-610)` | What a release holds. Code reading only. |
| `packages/project-io/src/import/core-import-preview.ts (239-344)` | Preview issues from compile; non-blocking; no cycle check. |
| `packages/project-io/src/import/empty-target-import-preview.ts (90-132)` | Preview for an empty project. |
| `packages/project-io/src/import/import-validator.ts (128-233)` | Separate package validator; reports cycles. |
| `packages/project-io/src/export/manifest-generator.ts (159)` | `project.json` entry agent, agents, `ownerTeam`. Code reading only. |
| `apps/runtime/src/services/modules/deployment-build-service.ts (989; 1044; 1133)` | Deployment blocks on secret overrides and missing prerequisites. Code reading only. |
| `apps/studio/src/app/api/projects/[id]/module-dependencies/route.ts (62-65; 115)` | Alias rules and feature gate. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ---- | ---- | ---- | ---- |
| One specialist shared by several supervisors | yes | compile blocks 1-3; mod_g `RETURN` | covered |
| `HANDOFF` targets must be in the same compilation | yes | mod_a `sup alone` | covered |
| `PASS`, `SUMMARY` | yes | mod_a `ir` | covered |
| `HISTORY` omitted = full | yes | mod_b `(omitted)` | covered |
| `HISTORY: full` | yes | mod_b `full` | covered |
| `HISTORY: summary_only` | yes | mod_b `summary_only` | covered |
| `HISTORY: last_N`, counts messages | yes | mod_b `last_3` | covered (changed) |
| `HISTORY: none` still sends current message and summary | yes | mod_b `none` | covered (changed) |
| `HISTORY: auto` with summary; without (last 5) | yes | mod_b `auto`, `auto-nosummary` | covered |
| Block `MODE`/`COUNT` | yes | mod_a `HISTORY block` | covered |
| Unknown `HISTORY` value | warning, default used | mod_a `HISTORY lastfive` | covered (changed) |
| Unknown block `MODE`, `last_n` without `COUNT` | error | mod_a; reviewer | covered (changed) |
| `last_0` | accepted, `last_n: 0` | mod_a `HISTORY last_0` | not described |
| `RETURN: true` and `ON_RETURN` (action, map) | yes | mod_g; reviewer | covered |
| `RETURN: false` | yes | mod_g | covered by default behavior |
| Remote handoff `LOCATION`, `ENDPOINT`, `PROTOCOL` | yes | mod_a compile; runtime not run | covered |
| Shared behavior profile | yes | mod_e `profile` | covered |
| Missing profile in import | reported, non-blocking | mod_c, mod_e | covered (changed) |
| Missing handoff or delegate target in import | reported, non-blocking | mod_c, mod_e | covered (changed) |
| Handoff cycle in import preview | not reported | mod_e `cycle`; code | covered (changed) |
| `project.json` composition | yes (code) | manifest-generator.ts 159 | covered, not run |
| Project Tools hold implementations; `W721` on drift | yes | mod_g `w721` | covered |
| Removed `FROM ... USE`, `USE TOOL:` | `E720` error | `zz_ev/e720.test.ts` | covered |
| Implementation properties in agent `TOOLS` | `E720` warning; an HTTP tool with no project binding also errors (`TOOL_SCHEMA_HTTP_BINDING_MISSING`) | `zz_ev/e720.test.ts` | warning covered |
| Release contents: agents, tools, profiles | yes | mod_c `contract` | covered (changed) |
| Release contents: workflows, knowledge assets, tables | yes (code) | build-module-release.ts 216-610 | mentioned, not run |
| Contract: env vars, auth profiles, connectors, config keys | yes | mod_c `contract` | covered |
| Contract: MCP server written as `server:` | missed | mod_f | covered (changed) |
| Import without prerequisites; deployment blocked | yes (code) | deployment-build-service.ts 1133 | covered (changed), not run |
| Mounted name `alias__AgentName` | yes | mod_a `alias snippet with stub` | covered |
| Single underscore | error, lists known agents | mod_a `alias single underscore` | covered |
| Alias pattern and reserved prefixes | yes (code) | route.ts 62 | covered (changed) |
| Config override: undeclared, secret, templated | rejected | mod_c `cfg` | covered; templated value not mentioned |
| Peer published as `>=version` with same alias | yes (code) | module-contract.ts 471 | covered (changed) |
| Validator also accepts exact forms; `^` unsupported | yes | mod_c `ver *` | not described (never published) |
| Removing a module another requires | blocked (code) | module-peer-validator.ts 419-433 | omitted |
| Select by version or environment | yes (code) | module-selector.ts 54-96 | covered, not run |
| Environment selector re-resolves at each deployment | yes (code, reviewer) | not verified by the author | omitted |
| Upgrade: removed agent or new env/config requirement is breaking | yes | mod_c `diff agent removed`, `new env`, `new config` | covered |
| Upgrade: added tool parameter, removed workflow or profile, new peer | no changes shown | mod_c `diff *` | covered (changed) |
| Upgrade: changed parameter type | warning | mod_c `diff tool type` | not described |
| Publish: literal `auth_config`, auth headers, secret prefixes | blocked | mod_c `publish *` | covered (changed) |
| Publish: other literal values | can pass | mod_c `publish literal token prop` | covered (changed) |
| Publish: templated OAuth2 with literal `token_url` | blocked | mod_h | covered (changed) |
| Feature gate `reusable_modules` | yes (code) | route.ts 115 | covered (changed) |
| Module limit per project; model configuration not in release | yes (code, reviewer) | not verified by the author | omitted |
| Reuse by `DELEGATE` | yes | routing-executor.ts; compile | covered, not run |
| `ON_RETURN: resume_intent`; remote handoff | yes | validate-coordination-config.ts 268; agent-based-parser.ts 9885-9900; compile | covered, not run |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ---- | ---- | ---- | ---- |
| Runtime behavior verified | mod_b (history), mod_g (return) | covered | Run module mounting and a remote handoff in a real environment. |
| Required companion resources identified | Example names `customer_id`, `locale`, `order_id` sources as assumptions | covered | Declare the sources in the example supervisor. |
| Referenced variables have sources | Article text under the example | partly covered | Not shown in ABL. |
| Fallback/failure/ambiguity behavior verified | mod_c, mod_e (import), mod_c (publish, diff) | partly covered | No fallback route in the example. |
| Customer verification path defined | Article Verification section | covered | No live import walk-through. |
| Production readiness checklist included | Yes | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ---- | ---- | ---- | ---- | ---- | ---- |
| Block 1 `SUPERVISOR: Commerce_Supervisor` | full-document | `validateABL` | pass | none | kept |
| Block 2 `AGENT: Product_Advisor` | full-document | `validateABL` | pass | none | kept |
| Block 3 `AGENT: Order_Status_Agent` | full-document | `validateABL` | pass | none | kept |
| Block 4 `HANDOFF:` | section-snippet (harness) | `validateABL` | pass | none | kept |
| Block 5 `AGENT: Order_Assistant` | full-document | `validateABL` | pass | none | kept |
| Block 6 `AGENT: Order_Lookup_Agent` | full-document | `validateABL` | pass | none | kept |
| Block 7 `HANDOFF:` | section-snippet (harness) | `validateABL` | pass | none | kept |
| Block 8 `TOOLS:` | section-snippet (harness) | `validateABL` | pass | none | kept |
| Block 9 `HANDOFF:` | section-snippet (harness) | `validateABL` | pass | none | kept |

All blocks of the proposed draft: 0 errors, 0 warnings. Delegate, parallel and answer-first examples also run (q8, q10).

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| ---- | ---- | ---- | ---- |
| Grounding in the code | 4 | none | 4 |
| Depth of conceptual explanation | 4 | none | 4 |
| Readability and usability | 4 | none | 4 |
| Coverage of examples | 3 | Added `DELEGATE`, `ON_RETURN`, remote and tool examples; sourced `order_id`; added prerequisites and publish/import steps. | 4 |
| Search and discovery quality | 4 | none | 4 |
| Completeness of workflow and failure modes | 3 | Added `DELEGATE`, `ON_RETURN`, remote and tool examples; sourced `order_id`; added prerequisites and publish/import steps. | 4 |
| Customer/partner self-service readiness | 3 | Added `DELEGATE`, `ON_RETURN`, remote and tool examples; sourced `order_id`; added prerequisites and publish/import steps. | 4 |
| Scenario comprehensiveness | 3 | Added `DELEGATE`, `ON_RETURN`, remote and tool examples; sourced `order_id`; added prerequisites and publish/import steps. | 4 |
| Article completeness | 4 | none | 4 |

**Gate result:** pass. Scored by an independent reviewer (no live run).

## Red-team coverage pass

| Question | Result | Evidence or correction |
| ---- | ---- | ---- |
| Inspected parser, type, compiler, runtime, tests, examples? | pass | Source and scenario tables |
| Searched synonyms and neighboring constructs? | pass | `delegate`, `digression`, lexical fallback |
| Every authoring style, alias, default, fallback? | pass | Keyword fallback covered |
| Optional distinct from required? | pass | Project switch, opt-out, `RETURN` |
| Reasoning use of free-form guidance explained? | pass | Plain-language `WHEN`; warning under the pipeline |
| No preferred pattern presented as the only one? | pass | Handoff, delegate, module |
| Another supported way omitted? | pass | None found |
| What evidence answers "all scenarios?" | pass | Scenario and variant map |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ---- | ---- | ---- | ---- |
| Senior platform architect | ready | Reuse forms, `HISTORY` and module rules are specific. | None blocking. Gap: Module mounting and remote handoff not run in a real environment. |
| Senior content writer | ready | The five-form table lets readers pick fast. | None blocking. Gap: Long module section; `confirm: never` is unexplained. |
| Product manager/customer enablement | ready | Publish, import and upgrade steps are self-service. | None blocking. Gap: The delegate example assumes a lookup tool the reader must add. |

## Known gaps and notes

- No live publish, import, upgrade or deployment.
- Remote handoff and `DELEGATE` examples are compile-checked only.
- Product bugs for engineering: MCP servers can be missing from the module contract; publish blocks templated OAuth2.

## Impact analysis: proposed changes with proof

21 changes against the current article.

### Change 1: Concept, line 11

Now:

> Reuse happens at four levels. Pick the smallest level that solves the problem.

Proposed:

> Reuse takes five forms. Pick the smallest one that solves the problem.

- **Proof:** Editorial.

### Change 2: Concept, line 16

Now:

> (nothing)

Proposed:

> | Inside one project | A specialist that returns a result | The caller uses `DELEGATE` and stays in charge |

- **Proof:** DELEGATE: routing-executor.ts; compile.

### Change 3: Concept, line 20

Now:

> For tools, validation rejects the removed `FROM ... USE` and `USE TOOL:` syntax in agent files with error `E720`. Keep agent files focused on agent behavior. Declare tool signatures in the agent and manage tool implementations in Project Tools.

Proposed:

> ## Before you build
> 
> - A project with a supervisor and at least one specialist agent.
> - For modules only: the reusable modules feature, a module project that holds the shared agents, and a consuming project in the same workspace.
> - For module tools: the auth profiles, environment variables, and config keys that the tools use, set up in the consuming project.

- **Proof:** Skill: prerequisites; E720 text moved to Shared tool implementations.

### Change 4: Minimal working example, line 36

Now:

>     PASS: [customer_id, order_id]

Proposed:

>     PASS: [customer_id]

- **Proof:** Compile.

### Change 5: Minimal working example, line 50

Now:

> (nothing)

Proposed:

> GATHER:
>   order_id:
>     prompt: "What is your order number?"
>     type: string
>     required: true
> COMPLETE:
>   - WHEN: order_id IS SET
>     RESPOND: "I have your order number."

- **Proof:** Compile (UNUSED_REQUIRED_GATHER_FIELD cleared).

### Change 6: Minimal working example, line 52

Now:

> This example assumes that your project sets `customer_id` and `locale` in the session before the handoff and gathers `order_id` earlier in the conversation. The example does not declare those sources, so add them to your supervisor.

Proposed:

> This example assumes that your application sets `customer_id` and `locale` on the session. `Order_Status_Agent` asks for `order_id` itself.

- **Proof:** Editorial.

### Change 7: How it works, line 68

Now:

> | `last_N`, for example `last_5` | A bounded slice of the most recent history, sized by N. |
> | `none` | No history. |

Proposed:

> | `last_N`, for example `last_5` | The last N messages, counting the current one. N counts messages, not turns. |
> | `none` | No earlier messages. The current message and the `SUMMARY` still arrive. |

- **Proof:** Run (history probes).

### Change 8: How it works, line 72

Now:

> You can also write `HISTORY` as a block with `MODE:` and `COUNT:`. Use `MODE: last_n` with `COUNT: 3` for the same result as `last_3`. A `HISTORY` value that the compiler does not recognize, such as `lastfive`, raises no message. The handoff then uses the default `full`. Check the value against the table.

Proposed:

> You can also write `HISTORY` as a block with `MODE:` and `COUNT:`. Use `MODE: last_n` with `COUNT: 3` for the same result as `last_3`. A `HISTORY` value that the compiler does not recognize, such as `lastfive`, raises a warning, and the handoff uses the default `full`. In the block form, an unknown `MODE`, or `last_n` without `COUNT`, is an error.

- **Proof:** Run (history probes).

### Change 9: Channel-specific wrapper, line 82

Now:

> (nothing)

Proposed:

> ```abl
> HANDOFF:
>   - TO: Order_Status_Agent
>     WHEN: "The user asks about an existing order, delivery, or return status"
>     SUMMARY: "User needs order status help"
>     RETURN: true
>     ON_RETURN: resume_intent
> ```
> 
> ### Specialist that returns a result
> 
> Use `DELEGATE` when the calling agent must stay in charge and only needs a result.
> 
> ```abl
> AGENT: Order_Assistant
> GOAL: "Answer order questions"
> PERSONA: "Order assistant"
> GATHER:
>   order_id:
>     prompt: "What is your order number?"
>     type: string
>     required: true
> DELEGATE:
>   - AGENT: Order_Lookup_Agent
>     WHEN: order_id IS SET
>     PURPOSE: "Look up the order status"
>     INPUT: {order_id: order_id}
>     RETURNS: {}
> ```
> 
> ```abl
> AGENT: Order_Lookup_Agent
> GOAL: "Report the status of the order in order_id"
> PERSONA: "Order lookup specialist"
> ```
> 
> This example assumes that `Order_Lookup_Agent` has an order lookup tool, such as `get_order_status`.

- **Proof:** Compile; ON_RETURN: validate-coordination-config.ts.

### Change 10: Shared behavior profile, line 88

Now:

> Use a standalone behavior profile when several agents share the same channel or customer-context rule. Attach it with `USE BEHAVIOR_PROFILE:` in each agent, at the agent level and not inside a flow step. Changing the profile changes every agent that uses it. Project import validation reports a used profile that the archive does not contain. See the behavior profiles article for the details.

Proposed:

> Use a standalone behavior profile when several agents share the same channel or customer-context rule. Attach it with `USE BEHAVIOR_PROFILE:` in each agent, at the agent level and not inside a flow step. Changing the profile changes every agent that uses it. Project import validation reports a used profile that the archive does not contain. See [How to use behavior profiles](/agent-platform/abl/how-to/use-behavior-profiles-by-context).

- **Proof:** Code (import preview); link.

### Change 11: Project manifest composition, line 94

Now:

> (nothing)

Proposed:

> ```abl
> HANDOFF:
>   - TO: Fraud_Specialist
>     WHEN: "The user reports fraud"
>     LOCATION: REMOTE
>     ENDPOINT: "https://partner.example.com/a2a"
>     PROTOCOL: A2A
>     SUMMARY: "Fraud report"
> ```

- **Proof:** Compile; agent-based-parser.ts remote keys.

### Change 12: Project manifest composition, line 96

Now:

> The project manifest (`project.json`) lists the agents, the entry agent, the tools, and the behavior profiles. For each agent it can record the file path, `owner`, `ownerTeam`, description, and version. It also records the handoff and delegate references between agents. Keep agent names stable, because handoff targets depend on them. Project import validation reports a missing handoff or delegate target, a missing behavior profile, and a cycle of handoffs or delegates.

Proposed:

> The project manifest (`project.json`) lists the agents, the entry agent, the tools, and the behavior profiles. For each agent it can record the file path, `owner`, `ownerTeam`, description, and version. It also records the handoff and delegate references between agents. Keep agent names stable, because handoff targets depend on them. Project import preview reports a missing handoff or delegate target and a missing behavior profile. These errors do not block the import, so fix them before you apply it. The preview does not check for cycles.

- **Proof:** project-io calls; no live import.

### Change 13: Modules shared across projects, line 102

Now:

> (nothing)

Proposed:

> Keep agent files focused on agent behavior. Declare tool signatures in the agent and manage implementations in Project Tools. Validation rejects the removed `FROM ... USE` and `USE TOOL:` syntax with error `E720`.
> 
> ```abl
> TOOLS:
>   get_order_status(order_id: string) -> {status: string}
>     description: "Look up the status of an order"
>     parameters:
>       order_id:
>         description: "The order number"
>     confirm: never
> ```

- **Proof:** Compile; E720 run in earlier batch.

### Change 14: Modules shared across projects, line 104

Now:

> Use a module when another project needs your agents or tools. One project publishes a module release. Other projects import a release under an alias.

Proposed:

> Use a module when another project needs your agents or tools. One project publishes a release. Other projects import it under an alias.

- **Proof:** Editorial.

### Change 15: Modules shared across projects, line 106

Now:

> - What a release provides. The release contains agents and tools, and it can carry workflows and knowledge assets. Its contract lists them. The workflow and knowledge articles cover those assets.
> - What a release requires. The contract lists every environment variable (`{{env.KEY}}`), auth profile, connector, MCP server, and config key (`{{config.KEY}}`) that the agents and tools use. The importing project must supply them.
> - Mounted names. The importing project refers to a module agent as `alias__AgentName`. Use a double underscore. For example, an import with the alias `orders` exposes `orders__Order_Status_Agent`.
> - Config values. The importing project sets non-secret config keys that the contract declares. A key that the contract does not declare cannot be set. Secret keys cannot be set as overrides.
> - Peer modules. A module can require other modules without bundling them. The importing project must import each required module at a compatible version that provides the symbols the module uses. The version rule is exact (`3` or `=3`) or minimum (`>=2`). Import is blocked until the peers are present.
> - Release selection. The importing project selects a release by version or by environment.
> - Upgrades. An upgrade preview compares contracts. Removed agents or tools and new required prerequisites count as breaking changes. Added agents and tools, and removed prerequisites, do not.
> - Publish safety. Publishing blocks HTTP tools that use literal credentials. Use an auth profile or a `{{env.KEY}}` or `{{config.KEY}}` template instead.

Proposed:

> #### Publish a release

- **Proof:** Studio labels; module-contract, peer, publish-safety runs.

### Change 16: Modules shared across projects, line 115

Now:

> A supervisor in the importing project hands off to a module agent by its mounted name:

Proposed:

> 1. In the module project, go to **Settings** > **Module Publishing**.
> 2. Click **Enable as Reusable Module**.
> 3. Set **Module Visibility**. **Private** limits imports to projects you are a member of. **Tenant** allows every project in the workspace.
> 4. Click **Publish Release**.
> 5. Enter a version in `X.Y.Z` format and release notes.
> 6. Optional: under **Promote to Release Channel**, select Development, Staging, or Production.
> 7. Click **Publish Release** in the dialog.
> 
> #### Import a release
> 
> 1. In the consuming project, go to **Settings** > **Imported Modules**.
> 2. Click **Import Module** and select the module.
> 3. Under **Version or Release Channel**, select one.
> 4. Enter an **Import Alias**.
> 5. Click **Preview Import**. Fix collisions, missing peer modules, and missing prerequisites.
> 6. Click **Import**.
> 7. Deploy the project.
> 
> A version pin is fixed. A release channel resolves each time you deploy, so deploy again to pick up a newly promoted release. A project can import up to 20 modules.
> 
> #### What a release contains
> 
> | Part | Detail |
> | ---- | ------ |
> | Contents | Agents, tools, and behavior profiles. It can also carry workflows and knowledge assets, which the workflow and knowledge articles cover. |
> | Prerequisites | Environment variables (`{{env.KEY}}`), auth profiles, connectors, and config keys (`{{config.KEY}}`) that the release uses. The list can omit MCP servers, so check the module's MCP tools yourself. |
> | Missing prerequisites | Import still succeeds. Deployment is blocked until the listed ones exist. |
> | Peer modules | A module can require other modules without bundling them. Each requirement is a minimum version. Import each peer under the same alias the publisher used. Import is blocked until the peers are present. |
> 
> #### Names, config, and upgrades
> 
> - Mounted names. Refer to a module agent as `alias__AgentName`, with a double underscore. With the alias `orders`, use `orders__Order_Status_Agent`.
> - Alias rules. Use 2 to 25 lowercase letters, digits, or underscores. Start with a letter. Do not use a double underscore, or start with `system_`, `internal_`, or `test_`.
> - Config values. Override only non-secret keys that the release declares. Set secret keys as project config variables.
> - Upgrades. The upgrade preview marks removed agents, tools, or knowledge assets and new required prerequisites as breaking. Added agents and tools, and removed prerequisites, are not breaking. It also does not mark added tool parameters, removed workflows or behavior profiles, or new peer requirements. Check the release notes and test these.
> - Publish safety. Publishing blocks common literal credentials, but not all of them. Use an auth profile or a `{{env.KEY}}` or `{{config.KEY}}` template for every secret.
> 
> #### Hand off to a module agent
> 
> A supervisor in the consuming project hands off to the mounted name:

- **Proof:** Studio components and labels; deployment-build-service.ts; 20-import limit in module-dependencies route. No live publish or import.

### Change 17: Modules shared across projects, line 125

Now:

> This snippet assumes that the project imported a module under the alias `orders` and that the module release provides `Order_Status_Agent`.

Proposed:

> This snippet assumes that the project imported a module under the alias `orders` and that the release provides `Order_Status_Agent`.

- **Proof:** Editorial.

### Change 18: Verification, line 135

Now:

> - For a module import, confirm that every required environment variable, auth profile, connector, MCP server, config key, and peer module exists in the importing project.

Proposed:

> - For a module import, confirm that every required environment variable, auth profile, connector, MCP server, config key, and peer module exists in the importing project. Check MCP servers by hand.

- **Proof:** module-contract run.

### Change 19: Common mistakes, line 157

Now:

> | Misspelling a `HISTORY` value | The compiler ignores unknown values without a message | Use `full`, `summary_only`, `last_N`, `none`, or `auto` |

Proposed:

> | Misspelling a `HISTORY` value | The handoff still works, with full history | Fix the compile warning |

- **Proof:** Run.

### Change 20: Troubleshooting, line 176

Now:

> | Module publish is blocked | A tool uses a literal credential | Switch to an auth profile or a template |

Proposed:

> | Module publish is blocked | A literal credential. OAuth2 tools can be blocked even with a templated ID and secret. | Switch to an auth profile |

- **Proof:** project-io publish-safety run.

### Change 21: Related HowTos, line 180

Now:

> - How to decide whether to build one agent or multiple specialist agents
> - How to design a supervisor that routes users to specialist agents
> - How to use behavior profiles to change agent behavior by context

Proposed:

> - [How to decide whether to build one agent or multiple specialist agents](/agent-platform/abl/how-to/choose-single-agent-or-specialists)
> - [How to design a supervisor that routes users to specialist agents](/agent-platform/abl/how-to/design-supervisor-routing-agent)
> - [How to use behavior profiles to change agent behavior by context](/agent-platform/abl/how-to/use-behavior-profiles-by-context)

- **Proof:** Link targets exist.
