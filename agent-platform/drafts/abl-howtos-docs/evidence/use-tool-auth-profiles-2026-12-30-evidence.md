# Evidence: use-tool-auth-profiles (11.8)

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` (read only). Date 2026-12-30.

Harness: `/private/tmp/claude-504/s/717735741784/scratchpad/t-batch3` (vitest on source, real `RuntimeExecutor`, local mock HTTP server, scripted model and extraction). Session files, not kept in the repo.

## Sources

| Source | Used for |
| --- | --- |
| `packages/core/src/parser/tool-file-parser.ts` (~L990), `agent-based-parser.ts` (~L7235) | Tool keys |
| `packages/compiler/src/platform/ir/compiler.ts` (`mergeAgentToolBehavior`, ~L2485, ~L2835) | Lowering, merge |
| `apps/runtime/src/services/auth-profile/auth-profile-tool-middleware.ts`, `resolve-tool-auth.ts`, `token-required-message.ts`, `auth-preflight.ts`, `auth-scope-policy.ts`; `paused-execution-store.ts` | Runtime behavior |
| `apps/runtime/src/services/auth-profile-resolver.ts` | Name, environment, visibility lookup |
| `packages/shared/src/validation/auth-profile.schema.ts` | Usage modes per auth type, project scope |
| `apps/studio` `auth-type-metadata.ts`, `AuthProfileSlideOver.tsx`, `studio.json` | UI labels |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `auth_profile` on project tool | yes | parse probe | covered |
| `auth_profile` on agent tool, overrides | yes | compile probe | covered |
| Templated `{{config.X}}` | yes | compile probe; `resolve-tool-auth.ts` | covered |
| Studio-attached profile wins over name | yes | `resolveProfileByAttachedId` | covered (code only) |
| Preconfigured, JIT, Preflight | yes | schema; middleware probe | covered |
| `user_token` usage mode (`oauth2_token`) | legacy | schema | out of scope: legacy |
| `tls_profile` | yes | parse probe; code | covered |
| `auth_jit`, `consent`, `connection` | yes, fallback | middleware, preflight, resolver | covered |
| Inline `auth` | yes | public tools reference | linked |
| MCP server profile | yes | code | linked to 11.2 |
| Code tool: profile not applied | yes | middleware probe | covered |
| Workflow tool call without a user | rejected | `resolve-tool-auth.ts` | covered |
| Custom-auth routers, 401 refresh | yes | middleware | out of scope: custom auth authoring |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | middleware probe with injected dependencies | covered | No real OAuth or profile store |
| Companion resources identified | `itsm_oauth` profile, project tool, agent | covered | none |
| Variables have sources | `subject` from GATHER, `ticket` from CALL AS | covered | none |
| Failure and fallback behavior verified | middleware probe | covered | Cancel and pause limit: code only |
| Verification path defined | Verification section | covered | Auth rows not run end to end |
| Production checklist included | Usage Mode and visibility guidance | covered | none |

## Example validation

Command: `sh run.sh v.probe` (`parseAgentBasedABL` and `compileToResolvedAgent`, with the article's tool file as project tools). Snippets wrapped in a minimal `AGENT:`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Tool file | full-document | extract as project tool; run without `auth_profile` | pass | none | kept |
| `Ticket_Desk` | full-document | parse, compile, run | pass | `MISSING_PARAM_DESCRIPTION` (advisory) | kept |
| `auth_profile: "{{config...}}"` | illustrative-fragment | templated form compiled in agent probe | pass | none | kept |
| Agent `TOOLS` override | section-snippet | wrapped compile | pass | `SIDE_EFFECT_TOOL_WITHOUT_CONFIRMATION` (snippet only) | kept |
| `tls_profile` | illustrative-fragment | key read by parse probe | pass | none | kept |

Not run: the credential path with a real auth profile (the run removed `auth_profile`), real OAuth, Studio UI, voice, HTTP chat API end to end, MCP, session-start preflight, environment variants, mTLS, live model.

## Issues found

Security (report to engineering):

1. **A call goes out without the profile credential.** Preconfigured profile with no usable token: the middleware calls `next(ctx)` on the unpatched tool. `apps/runtime/src/services/auth-profile/auth-profile-tool-middleware.ts` ~L791-810. Repro: run the middleware with a resolver that reports no grant for a Preconfigured OAuth profile; `next` is called once and no prompt appears (`e4.probe.test.ts`, confirmed with injected dependencies). Effect: the request body reaches the endpoint without the profile credential. A code comment marks this as intentional.
2. **A private profile may serve other users (code read, not run).** A profile attached to a tool by id is resolved without the visibility filter. `resolve-tool-auth.ts` ~L565-590 (`resolveProfileByAttachedId`). Repro to run: create a personal, not shared, Preconfigured profile; select it on a tool; call the tool from another user's session.

Other:

- `tools.mdx` presents `consent` as choosing when consent is obtained. The profile's Usage Mode decides; `consent` and `auth_jit` are fallbacks.
- A misspelled `auth_profil` only raises `HTTP_TOOL_UNKNOWN_PROPERTY` (warning).
- In the probe, a `FLOW` `CALL` to a `POST` tool with `confirm: when_side_effects` ran without asking. Not traced to code. Check against 11.7.

## Quality scorecard

Rescored after fixes by a separate AI agent that did not write or review the draft. Code `6bd99450cb5`, spot-checked by reading only. No probes rerun.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Missing-authorization results and profile precedence were run or marked from code. The `FLOW` confirm sentence is now correct. |
| Depth of conceptual explanation | 4 | Usage Mode decides who and when. |
| Readability and usability | 4 | Steps, then example, then tables. |
| Coverage of examples | 4 | Tool file and agent were run with a profile. OAuth, mTLS and MCP were not. |
| Search and discovery quality | 4 | Error codes and symptoms are searchable. |
| Completeness of workflow and failure modes | 4 | Missing, cancelled and unsupported-channel paths are covered. Cancel is from code. |
| Customer/partner self-service readiness | 4 | No internal paths. |
| Scenario comprehensiveness | 4 | Legacy and custom-auth variants are scoped out. |
| Article completeness | 4 | Has verification, production list and troubleshooting. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

Not verified by the scorer: live platform, Studio UI behavior, live model.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | partial | Tests and `examples/` not inspected |
| Synonyms searched? | pass | `auth`, `jit`, `consent`, `connection`, `preflight`, `tls_profile` |
| Every authoring style? | pass | Project tool, agent tool, Studio attach, templated name |
| Optional vs required? | pass | Optional tool keys |
| One pattern presented as the only one? | pass | Inline auth linked |

**Coverage verdict:** pass, with the limits listed under Not run.

## Persona simulation review

Simulated by the independent scorer from the draft, not by real readers.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | States the credential-less call and the `FLOW` confirm gap. | None. |
| Senior content writer | ready | Clear order. | None. |
| Product manager/customer enablement | ready | Missing-authorization table. | None. |

## Independent review

Probes: `/private/tmp/claude-504/s/717735741784/scratchpad/t-review3` (session files, not kept). Real `RuntimeExecutor`, local mock servers, local in-memory MongoDB, scripted model. No live model, OAuth provider, or Studio UI.

| Finding | Severity | Fix |
| --- | --- | --- |
| "The agent's `auth_profile` replaces the name in the project tool" is false once the tool is saved. The saved profile id wins. | High | Section rewritten: change the project tool. Troubleshooting row added. |
| "Without **Visible to project members**, a lookup by name finds the profile only for you" implied other users cannot use it. A saved tool uses it for all users. | High | Now: keep it on; never name a personal profile in a tool. |
| "Studio-selected profile" wording: the link is made on every tool save from the `auth_profile` name, not by a separate selection. | Medium | Reworded. Added "save the tool again" after recreating a profile (code only). |
| The evidence example run removed `auth_profile`. | Medium | Run with it: API key applied, missing profile, preconfigured with no token, JIT and Preflight with no delivery all matched the article. |

Security findings:

1. Call sent without the profile credential (Preconfigured OAuth, no token): **confirmed**, end to end with the real resolver. Mock received no `Authorization` header. `auth-profile-tool-middleware.ts` L791-810. Intentional per code comment.
2. Personal profile used for other users: **confirmed**. `packages/shared/src/repos/project-tool-repo.ts` L117-154 binds `authProfileId` by name with no visibility or owner filter. `resolve-tool-auth.ts` L413-472 uses it unfiltered. Repro: user `alice` owns a personal API key profile `alice_key`; save a tool with `auth_profile: alice_key`; resolve as user `bob`: header `X-Key` holds Alice's key. Control with no saved tool: `AUTH_PROFILE_NOT_FOUND`. By code, any author can save a tool that names another user's personal profile (that variant not run).
3. **New: agent-level `auth_profile` override is ignored.** Same code, lookup by tool name (`resolve-tool-auth.ts` L572-585). Repro: project tool `auth_profile: itsm_prod`, saved; agent tool `auth_profile: itsm_sandbox_oauth`; the call sends the `itsm_prod` key. Control with the tool not saved: the sandbox key. Effect: a test agent can use production credentials. No warning.

Not verified: real OAuth, the authorization prompt, cancel, HTTP chat API, voice, workflow calls, MCP, mTLS, environment variants, session-start preflight.

## Fixes after scoring

- The sentence under the example now says a `FLOW` `CALL` never asks and to add an ask step.
- Renamed "Keys you can leave out" to "Optional tool keys". No ABL changed.
