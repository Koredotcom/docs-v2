# Evidence: build-account-servicing-agent

**Date:** 2026-12-20
**Topic:** 23.2 - How to build an authenticated account-servicing agent
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/build-account-servicing-agent-2026-12-20-draft.md`
**Code:** `hotfix_Artemis_1.11.2` (read-only checkout `/Users/Prabhat.Singh/Documents/GitHub/artimus-bitbucket-src/abl-platform/`)

## Validation harness

- `node scratchpad/h/v.mjs` (parse + `validateABL`, all files as one project). Test files: `scratchpad/a232/`. Blocks re-extracted from the draft to `scratchpad/a232/ext/b1-b6.abl` and re-validated, so validated text equals article text.
- IR check: `scratchpad/a232/ir.mjs` (parse + `compileABLtoIR`). Confirmed `readonly: true`, `model_visible: false`, `on_return.map`, and `on_start.set` expressions.
- No live runtime session. Runtime behavior rests on code reading and the tests named below.

## Source files inspected

| File | Purpose |
| ---- | ------- |
| `examples/banknexus/agents/*.abl`, `README.md` | Supervisor bootstrap of customer context, `memory_grants`, `summary_only` history, `ESCALATE`. |
| `examples/ai4h-payer/agents/authentication_agent.agent.abl`, `welcome_agent.agent.abl` | In-conversation auth agent, returnable gate handoff, lockout after 3 attempts. |
| `apps/runtime/src/services/runtime-executor.ts` (11640-11700) | `session` namespace built from caller data, then `CallerContext` (`customerId`, `identityTier`, `verificationMethod`), then platform fields. |
| `apps/runtime/src/services/execution/profile-resolver.ts` (395-440) | `caller.identity_tier`, `caller.is_authenticated` (true for tier above 0), `caller.customer_id`. |
| `apps/runtime/src/services/execution/flow-step-executor.ts` (18630-18700) | `ON_START` `SET` runs first, resolved against the session, with `dsl_set` trace. |
| `apps/runtime/src/services/execution/readonly-session-fields.ts` | `READONLY`, `MODEL_WRITERS`, gate facts, runtime-private identity keys. Authored writes still work. |
| `apps/runtime/src/services/execution/routing-availability.ts`, `__tests__/route-admission/*` | `ENABLED_WHEN` evaluation, fail-closed behavior. |
| `apps/runtime/src/services/execution/tool-authority.ts` | Runtime tool authority checks on `identityTier`. Not authorable in ABL. |
| `packages/compiler/src/platform/constructs/executors/identity-tier-gate-middleware.ts`, `__tests__/identity-tier-gate-*.test.ts`, `compiler-identity-tier.test.ts` | Tool tier gate exists. Test header says the DSL parser does not parse `identityTierRequired`. |
| `packages/core/src/parser/agent-based-parser.ts` (7262-7268) | Tool property parsing: `piiAccess`, `authProfile`, `authJit`, `connection`. No identity tier key. |
| Reference docs: `tools.mdx`, `memory-and-constraints.mdx`, `expressions-and-functions.mdx`, `multi-agent-and-supervisor.mdx` | Cross-check. |
| Existing HowTos: `block-tool-calls-with-constraints`, `returnable-agent-handoff`, `map-child-agent-outputs`, `run-auth-profile-lookup-on-start`, `escalate-to-human` | Style and link targets. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Channel-verified identity (`session.identityTier == 2`, `session.customerId`) in `ON_START` `SET` | yes | `runtime-executor.ts` 11652; `flow-step-executor.ts` 18637; IR `on_start.set` | covered |
| In-conversation verification: returnable handoff, flow `CALL`, tool-side compare | yes | harness b1-b4; `ai4h-payer` example | covered (main) |
| In-ABL compare with `MATCHES` against a stored record | yes | harness b5; `expressions-and-functions.mdx` | covered (variation) |
| `READONLY` identity facts; authored `SET`/`MAP`/`PASS` writes | yes | IR `readonly: true`; `readonly-session-fields.ts` | covered |
| Hidden runtime-bound tool parameter | yes | `tools.mdx` 148-190; b3, b4 compile clean | covered |
| `REQUIRE ... BEFORE calling` constraint | yes | existing HowTo; harness | covered |
| `ENABLED_WHEN: session.identityTier == 2` on a route | yes | `multi-agent-and-supervisor.mdx` 1004; `routing-availability.ts`; b6 | covered (variation) |
| Escalation: flow `THEN: ESCALATE`, supervisor trigger, route `ON_FAILURE: ESCALATE` | yes | harness; `escalate-to-human` | covered |
| Behavior profile on `caller.identity_tier` | yes | `profile-resolver.ts` 406-425 | out of scope (tone, not authorization) |
| Tool-level `identity_tier_required` in ABL | no | probe `gap_tier.abl`: compiles silently, absent from IR | covered as a trap |
| Tool `auth_profile`, `connection: per_user` | yes | parser lines 7264-7268 | out of scope: integration credentials, not customer verification |
| `memory_grants` as an alternative to `PASS` | yes | banknexus supervisor | linked via `grant-memory-access-to-agent` |
| Refresh of `session.identityTier` after mid-session channel verification | gap | `server.ts` ~6005 writes the session record; no evidence found of an in-memory `session.*` refresh | not claimed |
| Persistent verified flag | no (advised against) | design | covered as a mistake |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Code reading; no live run | covered | Run the six verification sessions before publish. |
| Required companion resources identified | Four tools, `contact_center`, `account_servicing` marked project-local | covered | none |
| Referenced variables have sources | `identity_verified`, `customer_id`: `ON_START` or verify agent; `request_done`: model; gather fields | covered | none |
| Fallback/failure/ambiguity behavior verified | Lockout, `ON_FAILURE`, constraint `ON_FAIL`, `ENABLED_WHEN` fail-closed | covered | Verification tool timeout not separately verified. |
| Customer verification path defined | Six-session table | covered | none |
| Production readiness checklist included | yes | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Block 1 supervisor | full-document | `v.mjs b1 b2 b3 b4` | pass | none own | kept |
| Block 2 verify | full-document | same | pass | `STANDARD_EXPRESSION_SEMANTICS_CHANGED` on `verify_attempts >= 2` | kept; migration notice, `INITIAL: 0` defines the value |
| Block 3 info | full-document | same | pass | `W801` on `request_done`, `identity_verified`, `customer_id` | kept; filled by model write and by `PASS` |
| Block 4 update | full-document | same | pass | `W801` same three | kept; same reason |
| Block 5 verify (MATCHES) | full-document | `v.mjs b1 b5 b3 b4` | pass | same notice | kept |
| Block 6 route | section-snippet | spliced into block 1; `v.mjs b6full b2 b3 b4` | pass | same notice | kept |

Totals: 6 blocks, 6 pass, 0 fail.

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Dropped unsupported tier-gate claim; added probe | 4 |
| Depth of conceptual explanation | 4 | Identity-source table, enforce-twice rationale | 4 |
| Readability and usability | 4 | Answer first, tables | 4 |
| Coverage of examples | 4 | Two variations, one trap | 4 |
| Search and discovery quality | 4 | Customer terms in headings | 4 |
| Completeness of workflow and failure modes | 3 | Lockout, misroute, timeout notes | 4 |
| Customer/partner self-service readiness | 4 | Project-local assumptions stated | 4 |
| Scenario comprehensiveness | 4 | Variant map | 4 |
| Article completeness | 4 | All template sections | 4 |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Inspected parser, types, compiler, runtime, tests, examples? | pass | See sources. |
| Searched synonyms and neighbors? | pass | `identityTier`, `is_authenticated`, `READONLY`, `MODEL_WRITERS`, `ENABLED_WHEN`, `memory_grants`, `authority`, `auth_profile`. |
| Other authoring styles? | pass | `memory_grants`, `MODEL_WRITERS: []` named in variant map; linked, not shown. |
| Optional vs required distinguished? | pass | Verification and `ENABLED_WHEN` optional; constraint advised. |
| Preferred pattern sounds like the only one? | pass | Three identity sources, two verification styles. |
| Other code-supported builds missed? | pass | Remaining ones are scoped out above. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Read-only facts, hidden `customer_id`, double enforcement, honest trap | Live-run the six sessions. |
| Senior content writer | ready | Answer-first, tables, short steps | Long; consider splitting variations later. |
| Product manager/customer enablement | ready | Identity-source decision table, checklist | Add an OTP variant when an OTP HowTo exists. |

## Known gaps and doc bugs

1. `identity_tier_required` on a tool is silently ignored in ABL source. Compiler and runtime support it, but the parser has no key and gives no warning. Product decision needed.
2. Mid-session refresh of `session.identityTier` after channel verification is not confirmed. The article does not claim it.
3. `caller.is_authenticated` in behavior profiles is true for tier 1 (asserted). `behavior-profiles.mdx` does not say so. Easy to misuse as a verification flag.
4. `ESCALATE` routing (`contact_center`, queue) not validated against a real connection.
5. The compiler warns `W801` for variables filled only by `PASS` or `MAP`. Noisy for this pattern.

## Follow-up correction, 2026-12-28

- Escalation fix: added the missing trigger or replaced `ON_FAILURE: ESCALATE` (runtime tests with mocks). Approved and published. Not re-scored.
