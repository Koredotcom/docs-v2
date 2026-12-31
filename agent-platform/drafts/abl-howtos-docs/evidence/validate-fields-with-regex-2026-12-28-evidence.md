# Evidence: validate-fields-with-regex

**Date:** 2026-12-28
**Topic:** 8.3 - How to validate fields with regex or custom patterns
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/validate-fields-with-regex-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only).
**Verdict:** update-needed. **Risk:** medium: retry behavior and quoting claims were wrong or missing.

## Method

Independent reviewer ran the article's examples through RuntimeExecutor with mock models. No live model or deployed project.

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `validate:` unanchored | yes | Run | covered |
| Reasoning `GATHER` re-ask | yes, model-worded | Run | stated |
| `FLOW` `validate:` failure | yes | `retry_prompt` verbatim | covered |
| Extraction miss with `strategy: pattern` | not counted as retry | Run | stated |
| Extraction miss, `auto` | model fills the field | Run | stated |
| Single-quoted regex | no, rejects all | Run | stated |
| Unquoted regex | yes | Run | not needed |
| Entity pattern without `validate:` | does not reject | Run | covered |
| `ENTITIES` in top-level `GATHER` | yes | Run | covered |
| Two matches in one message | first wins | Run | not covered (optional) |
| Capture group, out of range | whole match | Run | covered |
| Value over 10,000 characters | rejected by `validate:` | Run | covered |
| Regex on number field | always fails | Run | covered |
| `ON_ERROR` after `max_retries` in `FLOW` | yes | Run | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | RuntimeExecutor with mock model, tools, and local API | covered | No live model. |
| Required companion resources identified | None | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Rejection, outage, retry runs | covered | none |
| Customer verification path defined | Verification section | covered | Run with mock models only. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Full agents and snippets | full-document and labeled snippets | compile and runtime | pass | snippet wrapper warnings | `\b` added to `PATTERN` |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 2 | 4 |
| Depth of conceptual explanation | 3 | 4 |
| Readability and usability | 4 | 4 |
| Coverage of examples | 3 | 4 |
| Search and discovery quality | 4 | 4 |
| Completeness of workflow and failure modes | 3 | 4 |
| Customer/partner self-service readiness | 3 | 4 |
| Scenario comprehensiveness | 3 | 4 |
| Article completeness | 4 | 4 |

**Gate result:** pass

## Red-team coverage pass

Run by the independent reviewer.

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Do Verification rows work as written? | pass | Fixed three rows. |
| Does `max_retries` behave as a reader expects? | pass | Fixed: event only, unless `FLOW` `ON_ERROR`. |
| Can a bad value get through? | pass | Stated: a model can still extract it without `strategy: pattern`. |
| Common quoting variant covered? | pass | Single quotes now stated. |

**Coverage verdict:** pass

## Tests and examples

- Runtime: 8 repo test files, 147 passed. Compiler: 5 files, 68 passed (shared by 8.3 and 8.4). Run with a source-alias config.
- Draft examples compile with no errors. One expected experimental-table warning.
- Verification rows behave as written.
- Not run: live model, Studio, real `collection` data, fuzzy "yes" with the pipeline on, agent-local `headers`, tool timeout, voice.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready, with caveat | Behavior is precise. | Run once with a live model. |
| Senior content writer | ready | Small edits only. | none |
| Product manager/customer enablement | ready | Retry behavior is honest. | none |

Accepted findings (fixed in draft):

- `retry_prompt` is verbatim only in `FLOW`.
- Single quotes break a pattern.
- Corrected Verification rows, trace names, and the `max_retries` advice.

## Known gaps

- The code block change (`\b` in `PATTERN`) needs user approval.
- Studio editor path not checked.
- Suspected bugs: single-quoted patterns reject everything; top-level re-ask omits `retry_prompt`; `validate:` on an `integer` field, `min(18)`, or `email()` compiles but rejects valid values.
