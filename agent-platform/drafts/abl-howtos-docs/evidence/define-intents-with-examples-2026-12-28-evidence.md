# Evidence: define-intents-with-examples

**Date:** 2026-12-28
**Topic:** 7.6 - How to define intents with examples and keyword patterns
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/define-intents-with-examples-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** medium: routing and confidence claims changed.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `name: "description"`, single or double quotes, bare name, dash list | yes | Parser and compile probe | covered |
| Unquoted, hyphenated, or commented entry | no: `W463`, dropped | Parser probe | covered |
| Block form with `DESCRIPTION:`, `EXAMPLES:`, `KEYWORDS:` | no: `W463`; `DESCRIPTION` becomes a category | Parser probe | covered |
| `LEXICAL_FALLBACK` values; invalid value | yes; `W460` | Parser probe; runtime `never` | covered |
| Duplicate category; two `INTENTS:` sections | first wins `W462`; merge | Parser probe | covered |
| All entries invalid, or no `INTENTS`/`NLU` | yes: inferred mode | Compile probe | covered |
| Undeclared category in `WHEN` | warning | Compile probe | covered |
| `NLU` categories: one-line uppercase `PATTERNS` | yes | Compile probe | covered |
| Lowercase keys, multi-line list, trailing comment, comma in pattern | broken as described | Compile probe | covered |
| Patterns become the description when there is none | yes | Compile probe | covered |
| `NLU` `intents:`, `EXAMPLES` | parsed, unused | No runtime reader in `git grep` | covered |
| Project pipeline off (default): keyword routes directly | yes | Runtime run | covered |
| Pipeline off, no match: supervisor model picks handoff | yes | Runtime run | covered |
| Agent `pipeline.enabled: false` with project on: keyword path | yes | Runtime run | not stated |
| Pipeline on: classifier, direct route at 0.85 or higher | yes | Runtime run | covered |
| Pipeline on, below threshold: model chooses with guidance | yes | Runtime run | partly: link to pipeline article |
| Pipeline on, classifier fails: no direct keyword route | yes | Runtime run with throwing model | covered |
| Unknown category from classifier | dropped | Runtime run | covered |
| `shortCircuit.enabled: false` turns keywords off | yes | Runtime run (project setting) | covered |
| Keyword case, whole words, no plurals, ordering | yes | Code; plural and two-category runs | covered |
| Second request in one message on keyword route | dropped | Runtime run | covered |
| Confidence gate behavior | unreliable | Runtime runs | covered |
| `intent.category` supplied on handoff call | yes | Tool schema captured in run | covered |
| FLOW supervisor digression and gather paths | yes | Code read only | out of scope (stated) |
| Decision-model tier | project only | Code read only | linked topic, not covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Runtime runs with mock models | covered | No live model. |
| Required companion resources identified | Supervisor and specialist examples | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Classifier failure, unknown category, overlap runs | covered | none |
| Customer verification path defined | Verification section | covered | Not run live. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Full agent YAML blocks | full-document | compiled together from source | pass | none | kept |
| `INTENTS:` snippet | fragment, labeled | read against the parser | does not compile alone | as expected | kept |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 2 | 4 |
| Depth of conceptual explanation | 3 | 4 |
| Readability and usability | 4 | 4 |
| Coverage of examples | 4 | 4 |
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
| Searched synonyms and neighboring constructs? | pass | `INTENTS`, `NLU`, lexical, classifier, short-circuit, handoff guard. |
| Every authoring style, alias, default, and fallback? | pass | Variant map. |
| Optional helpers separated from required configuration? | pass | Enable Pipeline gate and `NLU` patterns stated. |
| Reasoning-layer behavior explained? | pass | Supervisor model reads descriptions and names the category. |
| Preferred pattern not presented as the only one? | pass | Keywords, model choice, classifier, and inferred mode covered. |
| Another code-supported way not mentioned? | pass | FLOW paths are out of scope and stated. |
| Evidence for "all scenarios considered"? | pass | Variant map with pipeline on, off, and failure runs. |

**Coverage verdict:** pass

## Tests and examples

- 10 repo test files: 310 passed (shared with 7.10).
- 11 example projects compiled.
- Draft blocks compile with 0 errors and 0 warnings, rechecked by the author.
- Not run: live model, Studio, FLOW supervisor paths, decision-model tier.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Separates the two pipeline paths and states keyword limits. | Run once with a real model. |
| Senior content writer | ready | Answer first, tables scan well. | none |
| Product manager/customer enablement | ready | Names the setting that changes behavior. | none |

Accepted findings (fixed in draft):

- Keyword and classifier paths now depend on **Enable Pipeline**.
- Confidence gates are no longer recommended.
- Corrected syntax, `NLU` pattern, and matching claims.
- Keyword matching now comes before the classifier steps.

## Known gaps

- Confirm that removing the confidence gate advice is intended.
- Suspected bugs stated as current behavior: a model-chosen handoff can bypass a confidence gate; a gate blocks a 0.5 keyword match; no keyword routing when the classifier fails with the pipeline on.
- Agent `pipeline.enabled: false` with the project pipeline on is not stated.
