# Evidence: route-to-fallback-agent (2026-12-25)

Code: hotfix_Artemis_1.11.2 (db320f30555). Verdict: update-needed. Gate applies to the proposed draft.

## Sources inspected

- `packages/core/src/parser/`, `packages/compiler/src/platform/ir/`, `constructs/`
- `apps/runtime/src/services/`: `runtime-executor.ts`, `execution/`, `pipeline/`, `voice/`, `channel/`
- `apps/runtime/src/routes/` (chat, SDK bootstrap), `websocket/`

An independent AI agent fact-checked the published article by reading code; findings were applied.

## Tests

`apps/runtime` routing suites, run for batch 1 on the same code: 3617 passed, 5 failed, 1 skipped, 2 todo. Temporary tests with a scripted model checked the failed-lookup and out-of-scope routes, then were removed. Unbuilt packages were pointed to source with a temporary config, then removed. Failures are in caller-inventory, select-goldens, fan-out metrics, and routing-conditions (file load error from a built package older than the source). Code was not changed; causes of the other failures were not confirmed. No live sessions.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Quoted fallback with resume | yes | routing-executor.ts | covered |
| `WHEN: true` fallback | yes | lifecycle-dispatcher.ts, routing-resolver.ts | covered |
| Explain and return | yes | temporary runtime test | covered |
| `MAP` return | yes | routing-executor.ts | covered |
| Human handoff | yes | `ESCALATE` | linked reference |
| `default_agent` | no | not used by the runtime | not documented |
| Confidence-based fallback | gap | not tested | not documented |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Code check and tests | covered | No live session run |
| Required companion resources identified | Article text | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Code | covered | Human-agent connection setup is left to the ESCALATE reference. |
| Customer verification path defined | `Verification` section | covered | Steps not run live |
| Production readiness checklist included | Article | covered | none |

## Example validation

`parseAgentBasedABL` + `compileABLtoIR`, built packages of 2026-12-20. Agent blocks compiled together; snippets wrapped in a test supervisor with stub targets.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1 | full-document or section-snippet | parse + compile | pass | stub-harness warnings only (unused GATHER, all ENABLED_WHEN, undefined variable) where any | kept |
| Block 2 | full-document or section-snippet | parse + compile | pass | stub-harness warnings only (unused GATHER, all ENABLED_WHEN, undefined variable) where any | kept |
| Block 3 | full-document or section-snippet | parse + compile | pass | stub-harness warnings only (unused GATHER, all ENABLED_WHEN, undefined variable) where any | kept |
| Block 4 | full-document or section-snippet | parse + compile | pass | stub-harness warnings only (unused GATHER, all ENABLED_WHEN, undefined variable) where any | kept |
| Block 5 | full-document or section-snippet | parse + compile | pass | stub-harness warnings only (unused GATHER, all ENABLED_WHEN, undefined variable) where any | kept |
| Block 6 | full-document or section-snippet | parse + compile | pass | stub-harness warnings only (unused GATHER, all ENABLED_WHEN, undefined variable) where any | kept |
| Block 7 | full-document or section-snippet | parse + compile | pass | stub-harness warnings only (unused GATHER, all ENABLED_WHEN, undefined variable) where any | kept |
| Block 8 | full-document or section-snippet | parse + compile | pass | stub-harness warnings only (unused GATHER, all ENABLED_WHEN, undefined variable) where any | kept |
| Block 9 | full-document or section-snippet | parse + compile | pass | stub-harness warnings only (unused GATHER, all ENABLED_WHEN, undefined variable) where any | kept |

## Quality scorecard

Reviewer = an independent AI agent that read only the draft. Author = scored by the writer, who checked the code.

| Criterion | Initial score | Improvements made | Final score | Scored by |
| --- | --- | --- | --- | --- |
| Grounding in the code | 3 | Code-check findings applied | 4 | author |
| Depth of conceptual explanation | 4 | Text revised | 4 | reviewer |
| Readability and usability | 3 | Structure and wording fixed | 4 | reviewer |
| Coverage of examples | 3 | Examples corrected or added | 4 | author |
| Search and discovery quality | 4 | Links and names added | 4 | reviewer |
| Completeness of workflow and failure modes | 3 | Failure paths added | 4 | reviewer |
| Customer/partner self-service readiness | 2 | How-to-do-it steps added | 4 | reviewer |
| Scenario comprehensiveness | 3 | Variant map rebuilt | 4 | author |
| Article completeness | 3 | Gaps closed | 4 | reviewer |

**Gate result:** pass

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Parser, type, compiler, runtime, tests, examples inspected? | pass | Sources and tests above |
| Synonyms and neighboring constructs searched? | pass | HANDOFF, ROUTING, intent, handoff_to_, delegate, pipeline |
| Every authoring style, alias, default, fallback identified? | pass | Variant map |
| Optional helpers separated from required configuration? | pass | Yes |
| Free-form reasoning guidance explained where supported? | pass | Quoted WHEN phrases covered |
| Preferred pattern presented as the only one? | pass | No |
| Another code-supported way unmentioned? | pass | Only items scoped out in the variant map |
| Evidence for "are all scenarios considered"? | pass | Variant map and code check |

**Coverage verdict:** pass

## Persona simulation review

Simulated by an independent AI agent, not by people. Rounds: 3.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Behavior and limits are explicit | none blocking |
| Senior content writer | ready | Scannable | none blocking |
| Product manager/customer enablement | ready | Runnable steps | Human-agent connection setup is left to the ESCALATE reference. |
