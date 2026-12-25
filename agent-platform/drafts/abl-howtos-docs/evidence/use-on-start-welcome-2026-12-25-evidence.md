# Evidence: use-on-start-welcome (2026-12-25)

Code: hotfix_Artemis_1.11.2 (db320f30555). Verdict: update-needed. Gate applies to the proposed draft.

## Sources inspected

- `apps/runtime/src/services/runtime-executor.ts`, `execution/flow-step-executor.ts`, `execution/on-start-handoff.ts`, `execution/lifecycle-call-condition.ts`
- `apps/runtime/src/channels/channel-behavior-contract.ts`
- `packages/core/src/types/agent-based.ts`, `parser/agent-based-parser.ts`, `parser/on-start-do-block.ts`, `parser/yaml-parser.ts`
- `packages/compiler/src/platform/ir/` on-start diagnostics, branch writers, welcome-first eligibility

## Tests and examples

| Suite | Result | Note |
| --- | --- | --- |
| `packages/core` startup parser tests | 76 of 76 pass | |
| `packages/compiler` startup tests | 119 of 120 pass | `on-start-ir-hash` fails: `examples/travel/tools/sales.tools.abl` yields no document. Not used by these articles. |
| `apps/runtime`, 9 startup suites | 254 of 254 pass | Run with a temporary config that points unbuilt packages to source; removed afterwards. |

Not run: end-to-end and KoreVG voice suites, live sessions. `examples/` searched for `ON_START`: list-form `SET`/`RESPOND` and `TEMPLATE()` found.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| SET then RESPOND | yes | Block 1 | covered |
| BRANCHES with ELSE | yes | Block 2; parser-on-start.test.ts | covered |
| TEMPLATE and list form | yes | Block 3; examples/retail, examples/banknexus | covered |
| Branch DO list | yes | Block 4; parser-on-start-do.test.ts | covered |
| WELCOME_FIRST | yes | Block 5; on-start-welcome-first tests | covered |
| Top-level and branch HANDOFF | yes | on-start-handoff-runtime.test.ts | covered |
| DELEGATE | yes | on-start-delegate-execution.test.ts | covered |
| Language directives | yes | on-start-language-runtime.test.ts | covered |
| YAML `on_start:` | yes | compile check | covered (one line) |
| VOICE, DeepLink, OTP in ON_START | yes | flow-step-executor.ts | scoped out: voice and rich content topics |
| Handoff route WHEN evaluation | yes | on-start-handoff-runtime.test.ts | scoped out: welcome routing HowTo (2.5) |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Code and startup tests | covered | No live session run |
| Required companion resources identified | `Before you build` | covered | Tool binding setup is outside the article. |
| Referenced variables have sources | Article text and session namespace code | covered | none |
| Fallback/failure/ambiguity behavior verified | Code and tests | covered | Tool timeout not re-tested |
| Customer verification path defined | `Verification` section | covered | Trace steps not run live |
| Production readiness checklist included | Article | covered | none |

## Example validation

`parseAgentBasedABL` + `compileABLtoIR` from `packages/*/dist` built 2026-12-20 (before the latest commits).

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1 | full-document | parse + compile | pass | none | kept |
| Block 2 | full-document | parse + compile | pass | none | kept |
| Block 3 | full-document | parse + compile | pass | none | kept |
| Block 4 | full-document | parse + compile | pass | 2x ON_START_BRANCH_DO_ACTIVATED (intended) | kept |
| Block 5 | full-document | parse + compile | pass | 1x ON_START_BRANCH_DO_ACTIVATED (intended) | kept |

## Quality scorecard

Reviewer = an independent AI agent that read only the draft. Author = scored by the writer, who checked the code.

| Criterion | Initial score | Improvements made | Final score | Scored by |
| --- | --- | --- | --- | --- |
| Grounding in the code | 3 | Corrected claims; added tests and examples | 4 | author |
| Depth of conceptual explanation | 4 | Exceptions and concept text revised | 4 | reviewer |
| Readability and usability | 3 | Prerequisites; split dense text | 4 | reviewer |
| Coverage of examples | 3 | Fixed or added examples | 4 | author |
| Search and discovery quality | 3 | Channel names and links added | 4 | reviewer |
| Completeness of workflow and failure modes | 3 | Failure paths added | 4 | reviewer |
| Customer/partner self-service readiness | 3 | Prerequisites and safer guidance | 4 | reviewer |
| Scenario comprehensiveness | 3 | Variant map rebuilt | 4 | author |
| Article completeness | 4 | All template parts present | 4 | reviewer |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Sources and test results above |
| Synonyms and neighboring constructs searched? | pass | ON_START, on_start, DO, HANDOFF, DELEGATE, TEMPLATE, WELCOME_FIRST, session start |
| Every authoring style, alias, default, fallback identified? | pass | Variant map; list and template forms added |
| Optional helpers separated from required configuration? | pass | Yes |
| Free-form reasoning guidance explained where supported? | pass | Not applicable: startup conditions are expressions |
| Preferred pattern presented as the only one? | pass | No: alternatives shown |
| Another code-supported way unmentioned? | pass | Only items scoped out in the variant map |
| Evidence for "are all scenarios considered"? | pass | Variant map, tests, examples search |

**Coverage verdict:** pass

## Persona simulation review

Simulated by an independent AI agent, not by people. Rounds: 2: needs-improvement (all three), then ready.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Order, guards, and trace events | none blocking |
| Senior content writer | ready | Task-led, scannable | none blocking |
| Product manager/customer enablement | ready | Prerequisites, verification, troubleshooting | Tool binding setup is outside the article. |
