# Evidence: route-users-from-welcome (2026-12-25)

Code: hotfix_Artemis_1.11.2 (db320f30555). Verdict: update-needed. Gate applies to the proposed draft.

## Sources inspected

- `apps/runtime/src/services/runtime-executor.ts`, `execution/flow-step-executor.ts`, `execution/on-start-handoff.ts`, `execution/routing-executor.ts`, `execution/interaction-language-override.ts`
- `apps/runtime/src/services/voice/`, `services/agent-assist/`, `channels/channel-behavior-contract.ts`, `websocket/sdk-handler.ts`
- `packages/core/src/parser/`, `packages/compiler/src/platform/ir/`, `packages/web-sdk/src/core/types.ts`

An independent AI agent fact-checked the published article against this code; findings were applied.

## Tests

`apps/runtime` startup, greeting, and welcome suites: 308 of 308 pass. Handoff-initialization and language-override suites: 21 of 21 pass. Temporary config pointed unbuilt packages to source and was removed. Not run: end-to-end, live sessions.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Branch `DO:` handoff | yes | on-start-handoff-runtime.test.ts | covered |
| Top-level handoff with route `WHEN` | yes | same | covered |
| Menu: `GATHER` plus route `WHEN` | yes | flow-initialization-handoff.test.ts | covered |
| `ENABLED_WHEN` and `ON_FAILURE` | yes | on-start-handoff-runtime.test.ts | covered |
| Lookup `CALL` then handoff | yes | on-start-do-block.ts | covered (one line) |
| Remote (A2A) target at start | no | refused in test | covered as limit |
| Button `ON_ACTION` handoff | yes | test fixtures | scoped out: button-action topic |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Code check and tests | covered | No live session run |
| Required companion resources identified | Article text | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Code and tests | covered | Enum retry wording is verified at compile level only. |
| Customer verification path defined | `Verification` section | covered | Steps not run live |
| Production readiness checklist included | Article | covered | none |

## Example validation

`parseAgentBasedABL` + `compileABLtoIR`, `packages/*/dist` built 2026-12-20. Routing blocks compile together with their target agents.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1 | full-document | parse + compile | pass | informational startup warnings only, where a `DO:` list, handoff, or switch is used | kept |
| Block 2 | full-document | parse + compile | pass | informational startup warnings only, where a `DO:` list, handoff, or switch is used | kept |
| Block 3 | full-document | parse + compile | pass | informational startup warnings only, where a `DO:` list, handoff, or switch is used | kept |
| Block 4 | full-document | parse + compile | pass | informational startup warnings only, where a `DO:` list, handoff, or switch is used | kept |
| Block 5 | full-document | parse + compile | pass | informational startup warnings only, where a `DO:` list, handoff, or switch is used | kept |
| Block 6 | full-document | parse + compile | pass | informational startup warnings only, where a `DO:` list, handoff, or switch is used | kept |
| Block 7 | full-document | parse + compile | pass | informational startup warnings only, where a `DO:` list, handoff, or switch is used | kept |
| Block 8 | full-document | parse + compile | pass | informational startup warnings only, where a `DO:` list, handoff, or switch is used | kept |
| Block 9 | full-document | parse + compile | pass | informational startup warnings only, where a `DO:` list, handoff, or switch is used | kept |

## Quality scorecard

Reviewer = an independent AI agent that read only the draft. Author = scored by the writer, who checked the code.

| Criterion | Initial score | Improvements made | Final score | Scored by |
| --- | --- | --- | --- | --- |
| Grounding in the code | 3 | Code-check findings applied | 4 | author |
| Depth of conceptual explanation | 4 | Text revised | 4 | reviewer |
| Readability and usability | 3 | Lists and tables | 4 | reviewer |
| Coverage of examples | 3 | Fixed or added examples | 4 | author |
| Search and discovery quality | 4 | Names added | 4 | reviewer |
| Completeness of workflow and failure modes | 3 | Failure paths corrected | 4 | reviewer |
| Customer/partner self-service readiness | 3 | Prerequisites and runnable verification | 4 | reviewer |
| Scenario comprehensiveness | 3 | Variant map rebuilt | 4 | author |
| Article completeness | 4 | Template parts present | 4 | reviewer |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Sources and tests above |
| Synonyms and neighboring constructs searched? | pass | ON_START, DO, HANDOFF, greeting, welcome, channel types |
| Every authoring style, alias, default, fallback identified? | pass | Variant map |
| Optional helpers separated from required configuration? | pass | Yes |
| Free-form reasoning guidance explained where supported? | pass | Not applicable: startup conditions are expressions |
| Preferred pattern presented as the only one? | pass | No |
| Another code-supported way unmentioned? | pass | Only items scoped out in the variant map |
| Evidence for "are all scenarios considered"? | pass | Variant map and code check |

**Coverage verdict:** pass

## Persona simulation review

Simulated by an independent AI agent, not by people. Rounds: 2.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Behavior and limits are explicit | none blocking |
| Senior content writer | ready | Scannable tables and lists | none blocking |
| Product manager/customer enablement | ready | Prerequisites and verification | Enum retry wording is verified at compile level only. |

## Follow-up correction, 2026-12-28

- `ON_FAILURE: ESCALATE` reaches no person (runtime tests with mocks). Page corrected, approved, and published. Not re-scored.
