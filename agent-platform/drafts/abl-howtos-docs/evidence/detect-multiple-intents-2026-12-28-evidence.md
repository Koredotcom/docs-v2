# Evidence: detect-multiple-intents

**Date:** 2026-12-28
**Topic:** 7.9 - How to detect multiple intents in one user message
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/detect-multiple-intents-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only). Previous: 2026-12-11 targeted refresh.
**Verdict:** update-needed. **Risk:** medium: several behavior claims changed.

## Method

Independent reviewer ran the article's three agents through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Flow detection only on messages that arrive before the step waits | yes | flow runs, `ablp-7356` row E (changed) | covered |
| `auto` runs independent requests in sequence; `parallel` needs `strategy: parallel` | yes | runtime scenarios A, G, R (changed) | covered |
| `ambiguous` shows a menu with the pipeline on; fallback leaves it to the model | yes | scenarios F, W, Y (changed) | covered |
| `confidence_threshold` defers to the supervisor; first dependent request unchecked | yes | scenarios C, V (changed) | covered |
| Circuit breaker does not apply to a `MULTI_INTENT` supervisor with two or more targets | yes | scenarios K, S (changed) | covered |
| `enabled: false` can lose the second request | yes | scenario T2 (changed) | covered |
| Fallback enabled by agent or project; explicit pipeline off stops it | yes | scenarios P, X (changed) | covered |
| `max_intents: 1` drops matches without a message | yes | flow run H (changed) | covered |
| Pipeline classifier returns a list with a relationship | yes | scenarios A, B, E | covered |
| Classifier input: last 4 messages, intent descriptions, domain tools, goal | yes | `runtime-contract.ts`, `classifier.ts`, prompt dump | covered |
| Unknown category dropped; unreadable reply gives one empty intent | yes | `classifier.ts` `parseClassifierResponse`, scenario O | covered |
| Missing relationship is filled in | yes | `intent-bridge.ts`, scenario M | covered |
| `max_intents` does not cap `parallel` or `sequential` plans | yes | scenarios L, N | covered |
| Unrouted request defers to the supervisor | yes | scenario H | covered |
| Supervisor routing calls | yes | not rerun for detection | covered by link to the handling article |
| Flow confidence, relationship, order, and labels | yes | flow runs F3-F5, G2; `SET intent` from code only | covered |
| Flow default is first match, with a compile warning | yes | flow run F2, compile check | covered |
| Route reads only `intent.category` and `intent.confidence` | yes | `routing-resolver.ts` (code read) | covered |
| Pipeline keys are camelCase; snake_case is dropped | yes | compile check | covered |
| Invalid `confidence_threshold` fails compilation | yes | compile check | covered |
| Detection with embeddings | no | `setEmbeddingIntentIndex` has no caller | covered as unsupported |
| Detection model set per agent | no | compiler drops `modelSource` | covered as unsupported |
| Model failover for the classifier call | gap | source only, not run | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Runtime scenarios A-Z and flow runs | covered | No live model. |
| Required companion resources identified | Three example agents | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Scenarios C, F, K, S, T2, Y | covered | none |
| Customer verification path defined | Verification section | covered | Not run live. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Three YAML blocks | full-document | compiled together from source | pass | none | kept |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 2 | 4 |
| Depth of conceptual explanation | 3 | 4 |
| Readability and usability | 4 | 4 |
| Coverage of examples | 3 | 4 |
| Search and discovery quality | 4 | 5 |
| Completeness of workflow and failure modes | 2 | 4 |
| Customer/partner self-service readiness | 3 | 4 |
| Scenario comprehensiveness | 3 | 4 |
| Article completeness | 4 | 5 |

**Gate result:** pass

## Red-team coverage pass

Run by the independent reviewer.

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Inspected parser, type, compiler, runtime, tests, and examples? | pass | Code read, runtime scenarios A-Z and flow runs, targeted repo tests. |
| Searched synonyms and neighboring constructs? | pass | Classifier, pipeline, bridge, router, strategy, overlap, breaker, overflow. |
| Every authoring style, alias, default, and fallback? | pass | Agent and project enable, explicit pipeline off, `auto` and `parallel`, camelCase keys. |
| Optional helpers separated from required configuration? | pass | Project pipeline gate and `on_input_overlap: queue` are stated. |
| Reasoning-layer behavior explained? | pass | Deferral, disabled detection, and fallback `ambiguous` handling. |
| Preferred pattern not presented as the only one? | pass | Four detection paths listed. |
| Another code-supported way not mentioned? | pass | Handling and fan-out articles are linked. |
| Evidence for "all scenarios considered"? | pass | Variant map and scenario runs. |

**Coverage verdict:** pass

## Tests and examples

- 29 repo test files: 377 passed, 5 failed, 28 skipped. Failures are in `resolver-group-*-recovery.integration` and `pipeline-config.e2e`; logs show MongoDB timeouts.
- `a2a-demo` and `unified` examples compile. Several other multi-intent examples have compile errors; not all were checked.
- Not run: live model, failover backup path, `intent.intent_count` route, `SET intent` label.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Flow limit, breaker exception, and lost-request cases are stated. | none |
| Senior content writer | ready | Symptom-led troubleshooting; short additions. | none |
| Product manager/customer enablement | ready | Verification matches real traces; silent losses called out. | none |

Accepted findings (fixed in draft):

- Flow replies to a step prompt are never split.
- `auto` never runs requests in parallel; `ambiguous` shows a menu.
- `confidence_threshold` defers instead of dropping.
- Corrected circuit breaker, detection-off, fallback, overflow, and verification claims.

## Known gaps

- The draft states the circuit breaker bypass as current behavior. Remove it if engineering fixes the bug.
- The draft also states two suspected bugs as current behavior: the first `dependent` request skips `confidence_threshold`, and `max_intents: 1` drops flow matches silently.
