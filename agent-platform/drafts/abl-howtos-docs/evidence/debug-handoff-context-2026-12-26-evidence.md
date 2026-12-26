# Evidence: debug-handoff-context (2026-12-26)

**Decision:** approved and published 2026-12-26. Limit: scripted model only.

Code: hotfix_Artemis_1.11.2 (db320f30555). Old article: cf1f637c7ed. Draft: `reviews/debug-handoff-context-2026-12-26-draft.md`.

## Method

"run" = `RuntimeExecutor` on current runtime source, scripted model, default (standard) trace verbosity, no deployed project. Compiler and core come from dist built 2026-12-20, so compile warnings could differ from current source. Tests: `scratchpad/h/debug-handoff-context/` (`a`-`f.test.ts`); reviewer tests in `scratchpad/h/review-debug-handoff-context/`. "code" = read only. Repo tests were not audited or run. Studio UI was not checked.

## Faults in the published article

| Published claim | Actual | Proof |
| --- | --- | --- |
| Minimal example: broken route fails on the field name, fixed route works | Neither route fires. The supervisor `IS SET` guard blocks both, even when the model passes `policy_number`. | run (`a`) |
| `handoff.context` shows the values the route sent | Empty for a rule route even when `PASS` works. Shows model-supplied arguments. | run (`b`, `c`) |
| `remainingWaitingFields` lists the missing field | Empty for a name mismatch. Lists the field only when `SATISFIED_BY` blocks it. | run (`b`) |
| A `SET` with no value is missing from the applied list | A missing bare name is assigned as its own name (`channel_name`). `UPPER(missing)` assigns empty text. Both are listed. | run (`b`) |
| A resumed child never reruns the route `HISTORY` | It copies missed parent messages under the route's history policy. | code: routing-executor.ts ~15600-15660 |
| Route stage uses `handoff` and `handoff_condition_check` only | A false rule `WHEN` records only `route_condition_unresolved`. | run (`a`) |
| `contextKeys` in `a2a_invocation_envelope` | Path is `invocation.contextKeys`. | code: a2a-invocation-envelope.ts:652 |
| `{{related}}` | Broken placeholder. | published file |

## Scenario and variant map

| Scenario or variant | Change since 1.9.2 article | Evidence | Coverage |
| --- | --- | --- | --- |
| Route blocked: rule `WHEN` | new event | run | covered |
| Route blocked: model-selected | `handoff_completed` (`outcome`, `cause`, `code`, `detail`) | run (old supervisor example) | covered |
| `PASS` name mismatch, rule route and supervisor | corrected | run | covered |
| Target lacks `GATHER` field | corrected | run | covered |
| `SATISFIED_BY` blocks (`user_input`, `authoritative_tool`) | corrected | run | covered |
| Empty caller value | unchanged | code | covered |
| `SET` literal, undefined name, function | corrected | run | covered |
| Current-message `PASS` | unchanged | run (`request`); other names code | covered |
| Read-only value dropped | unchanged | code: routing-executor.ts:3935 | covered |
| Supervisor `INFER` validation rejected | unchanged | code: routing-executor.ts:2942-3019 | covered |
| History `full`, `none`, `summary_only` | `llm_call.messages` check added | run (`d`) | covered |
| `last_n` window | unchanged | code | linked |
| Waiting child resumed | history catch-up added (`catchUpParentRowCount`) | code: routing-executor.ts:15440-15720 | covered |
| Return `MAP` success | unchanged | run | covered |
| Return: nothing mapped, no handler event | new in article | run | covered |
| Return: system-owned target | error code added | run (`MAP`); all-effects rule code ~7666-7715 | covered |
| Return: empty child value (`preservedMappedFields`) | unchanged | code ~7750 | covered |
| Return: unknown `MAP` source | compile error | run | not in article (compiler reports it) |
| Memory grant | unchanged | code: validate-coordination-config.ts:388-421 | linked |
| Remote A2A | path corrected | code | linked |
| Router `message` carries content | added | batch 1 run; not rerun | covered |
| Target error, setup failure | `handoff_completed`, `handoff_failure` | code | not covered: not a context fault |
| Route condition false with all values set: no event | added | run (`f`) | covered |
| `kind: handoff` guardrail block | added (diagnosis only) | run (`f`) | covered |
| Guardrail redacts a passed value | added (diagnosis only) | run (reviewer `l.test.ts`, rerun): pattern set in compiled IR; `seededFields` still lists the field, reply shows `[REDACTED]` | covered |
| Plain ABL `action: redact`, PII redaction off | no change to context | review team | not in article |
| ABL `action: redact`, PII redaction on | not run | code: action-applier.ts:76-85; ABL has no pattern setting (parser search) | unverified |
| Project guardrail policy: `kind: handoff`, pattern redact | not run | code: guardrail-policy.model.ts (`kind`, `action` mixed), policy-resolver.ts:157-170 passes an action object through | unverified end to end |
| `builtin-pii` block on handoff | can false-block on the session ID | review team | article says a block can be a false match |
| Remote target: no seed event | added | code: seed calls sit after the remote branch | covered |
| Target extracts a value from the current message | added | run (`f`) | covered |

## Review findings

| Finding | Result | Proof |
| --- | --- | --- |
| 1. Broken example can succeed | fixed: three turns; "can show blank" | run (`f`): blank with rule route and plain message; correct reply when the model puts the number in `message` |
| 2. False `WHEN` can record nothing | fixed | run (`f`) |
| 3. Guardrails missing | fixed for blocks and redaction. "Remove a value" not added: not run | block: run (`f`). Redact: run (`l`, pattern set in compiled IR) |
| Rescore: read `cause` too | fixed | code: handoff-completion-record.ts |
| 4. Remote has no seed event | fixed | code |
| 5. Verification step 4 | fixed | run (`e`): "This conversation has been completed." |
| 6. Step 5 ambiguous | fixed: `operationType: response_gen` | run (`f`) |
| 7. Dropped content | restored all three | unnamed gathered field: run (`b`); refresh: code ~15470; memory grant: code ~4095-4135 |
| Persona: label the example broken; guardrail and remote symptoms | fixed | article |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Harness runs | covered | No real model run |
| Companion resources identified | Both agent files given | covered | none |
| Variables have sources | `GATHER` fields in the caller | covered | none |
| Failure behavior verified | Broken route, blocked route, guardrail block, `SATISFIED_BY`, return error | covered | none |
| Customer verification path | Verification section | covered | Studio trace view not checked |
| Production checklist | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| 1: Claims_Intake (broken on purpose) | full-document | parse + compile + run, three turns, three model behaviors | `seededFields` empty. Reply blank, unless the model writes the number into `message` | none | kept; messages changed |
| 2: Auto_Claims_Agent | full-document | parse + compile + run | pass | none | kept |
| 3: `PASS: [policy_number]` | section-snippet | swapped into block 1; compile + run | pass in all three behaviors | none | kept |

A scripted model that calls the handoff on turn 1 is blocked (`condition_false`) until both values exist. A scripted model cannot show how a live model chooses.

## Quality scorecard

Initial: independent AI reviewer, first draft (FAIL). Final: independent rescore of the fixed draft (PASS).

| Criterion | Initial score | Improvements made | Final score |
| --- | --- | --- | --- |
| Grounding in the code | 3 | False claims fixed | 4 |
| Depth of conceptual explanation | 3 | Added guardrail stage and self-extraction | 4 |
| Readability and usability | 4 | Tables for step 1 | 4 |
| Coverage of examples | 2 | Example reproduces in three turns | 4 |
| Search and discovery quality | 4 | Added rejected and remote rows | 4 |
| Completeness of workflow and failure modes | 3 | Guardrail block, rejected outcome, remote | 4 |
| Customer/partner self-service readiness | 3 | Turns and expected result corrected | 4 |
| Scenario comprehensiveness | 3 | Guardrails; false `WHEN` with values set | 4 |
| Article completeness | 4 | No gap reported | 4 |

**Gate result:** pass. Final scores are from an independent AI reviewer; no must-fix remains.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Did I inspect parser, type, compiler, runtime, tests, and examples? | pass, limited | Runtime read and run; parser and compiler run. Repo tests only searched by event name (not run). No `kind: handoff` guardrail found in `examples/`. |
| Did I search for synonyms and neighboring constructs? | pass | `PASS`, `SET`, `HISTORY`, resume, return, memory grant, A2A, `kind: handoff`, event names. |
| Did I identify every authoring style, shorthand, alias, default, and fallback? | pass | Route shorthand and `CONTEXT` form; rule and supervisor routes. Other variants are linked. |
| Did I distinguish optional helpers from required configuration? | pass | `SET`, grants, guardrails and return are separate. |
| Did I explain how the reasoning layer uses free-form guidance? | pass | The routing model writes `message` and arguments; the target can extract from it. Natural-language `WHEN` authoring is out of scope. |
| Did I avoid making a preferred pattern sound like the only one? | pass | Rule, model and supervisor routes. |
| Could a customer build this another way the article omits? | pass | `DELEGATE` is not a handoff. Remote targets now covered. |
| What evidence shows all scenarios were considered? | pass | Variant map, review findings, tests `a`-`f`. |

**Coverage verdict:** pass

## Persona simulation review

Run by an independent AI reviewer on the fixed draft. Simulated, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Trace guidance verified | None |
| Senior content writer | ready | Answer first, scannable | None |
| Product manager/customer enablement | ready | Self-service as written | None |
