# Evidence: improve-intent-matching

**Date:** 2026-12-28
**Topic:** 7.10 - How to improve intent matching with domain glossary and embeddings
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/improve-intent-matching-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** medium: the title names two features with no runtime effect.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Intent descriptions read by classifier and supervisor model | yes | Captured classifier prompt and tool schema | covered |
| Goal and limitations read by classifier | yes | `buildClassifierPrompt`; goal seen in prompt | covered |
| Domain tool names and descriptions read by classifier | yes | `buildToolContextBlock`, code read | covered |
| Keyword patterns route when pipeline off | yes | Runtime run | covered |
| Patterns when pipeline on or classifier fails | no direct route | Runtime run | covered |
| Agent `pipeline` block inert when project off | yes | `resolvePipelineConfig`; runtime run | covered |
| `shortCircuit.confidenceThreshold` | yes | Runtime runs at 0.6, 0.85, 0.95 | covered |
| `guidedThreshold` hides other route tools | yes | `pipeline_tiered_action` in runs | covered |
| Below guided threshold: autonomous | yes | Runtime run | covered by default row |
| `programmaticThreshold` for out-of-scope decline | yes | `tiered-resolver.ts` read | covered |
| Keyword veto | yes | Runtime run; `checkKeywordVeto` | covered |
| Route `intent.confidence` gate | unreliable | Runtime runs | covered |
| `>=` gate compile warning | yes | Compile probe | covered |
| camelCase keys; snake_case silently dropped | yes | Compile probe | covered |
| `LEXICAL_FALLBACK: never` | yes | Runtime run | covered |
| `NLU` embeddings, glossary, intents | no runtime effect | No reader in `git grep` | covered |
| Top-level `GLOSSARY:` | error `E105` | Compile probe | covered |
| Entity synonyms, hints, extraction mode, threshold 0.5 | yes | Project config schema; entity article checks, not rerun | covered |
| Few-shot, embedding index, classifier prompt, per-language classifier | no | Pipeline schema has none; code search | covered |
| Decision-model tier before classifier | yes | Code read only | covered (one line) |
| FLOW supervisors | yes | Code read only | out of scope (stated) |
| Intent accuracy test surface | none found | Code search | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Runtime runs with mock models | covered | No live model. |
| Required companion resources identified | Example supervisor and specialists; project pipeline setting | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Threshold, veto, classifier failure runs | covered | none |
| Customer verification path defined | Verification section | covered | Not run live. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Full agent YAML blocks | full-document | compiled together from source | pass | none | route condition changed: confidence gate removed |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 1 | 4 |
| Depth of conceptual explanation | 2 | 4 |
| Readability and usability | 4 | 4 |
| Coverage of examples | 2 | 4 |
| Search and discovery quality | 4 | 4 |
| Completeness of workflow and failure modes | 2 | 4 |
| Customer/partner self-service readiness | 2 | 4 |
| Scenario comprehensiveness | 2 | 4 |
| Article completeness | 4 | 4 |

**Gate result:** pass

## Red-team coverage pass

Run by the independent reviewer.

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Inspected parser, type, compiler, runtime, tests, and examples? | pass | Probes, executor runs with a mock model, 310 tests in 10 files, 11 example projects compiled. |
| Searched synonyms and neighboring constructs? | pass | Only `nlu.categories` has a runtime reader. |
| Every authoring style, alias, default, and fallback? | pass | Variant map. |
| Optional helpers separated from required configuration? | pass | Agent `pipeline` block marked as needing the project setting. |
| Reasoning-layer behavior explained? | pass | Concept section. |
| Preferred pattern not presented as the only one? | pass | Both pipeline states covered. |
| Another code-supported way not mentioned? | pass | Decision-model tier noted. FLOW out of scope. |
| Evidence for "all scenarios considered"? | pass | Variant map. No real model was used. |

**Coverage verdict:** pass

## Tests and examples

- 10 repo test files: 310 passed (shared with 7.6).
- 11 example projects compiled.
- Current article example compiles with 1 `STANDARD_EXPRESSION_SEMANTICS_CHANGED` warning. Draft blocks compile with 0 errors and 0 warnings.
- Not run: live model, Studio, FLOW supervisor paths, decision-model tier.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Example routes its own phrases. Gate risk stated. | Run once with a real model. |
| Senior content writer | ready | Lever table and troubleshooting scan well. | none |
| Product manager/customer enablement | ready | Says which settings do nothing. | The title still promises glossary and embeddings. |

Accepted findings (fixed in draft):

- Route condition is now `intent.category == "billing_help"`.
- States that `NLU` glossary and embeddings have no runtime effect.
- Levers depend on **Enable Pipeline**, except the route condition.
- Keyword patterns are limited to requests that exact words identify.

## Known gaps

- The title promises glossary and embeddings. It comes from `topics.md`; a person must decide.
- The code block change (confidence gate removed) needs user approval.
- Suspected bugs: mistyped pipeline keys are silent; invalid `INTENTS` entries fail open.
