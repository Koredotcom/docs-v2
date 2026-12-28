# Evidence: normalize-user-language

**Date:** 2026-12-28
**Topic:** 7.5 - How to normalize user language into canonical values
**Draft:** `agent-platform/drafts/abl-howtos-docs/reviews/normalize-user-language-2026-12-28-draft.md`
**Release:** `hotfix_Artemis_1.11.2` (`db320f30555`, code read-only). Previous: `hotfix_Artemis_1.9.2` (`cf1f637c7ed`).
**Verdict:** update-needed. **Risk:** medium: behavior claims and example code changed.

## Method

Author probes plus independent review on current source with tsx. The 7.5 reviewer also ran the runtime executor with a mock model. No real model or deployed project. Targeted repo tests were run (see Tests and examples). The reviewer findings below supersede the author's claim table where they differ.

## Proposed changes

- Fuzzy example was wrong: "Germnay" scores 0.71, below the threshold. Now "Germny" (0.86).
- Added threshold defaults (0.85 agent, 0.8 project).
- Removed "about" from a test phrase.

## Scenario and variant map

Changes against the 2026-11-08 map. No variant was removed.

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| Fuzzy threshold and scores | yes | `resolveInlineLookup` probe; compiler and project config defaults (changed) | covered |
| Conversion in FLOW step only | yes | only callers are in `flow-step-executor.ts` (pass) | covered |
| Unit and currency list | yes | `unit-conversion.ts` (pass) | covered |
| Lookup trace event names exist | yes | source search (pass) | covered |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Runtime behavior verified | Function probes | covered | No live conversation. |
| Required companion resources identified | Article text | covered | none |
| Referenced variables have sources | Article text | covered | none |
| Fallback/failure/ambiguity behavior verified | Probes above | covered | none |
| Customer verification path defined | Verification section | covered | Steps not run live. |
| Production readiness checklist included | Article | covered | none |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| Block 1 | full-document | parse + compile from source | pass | none | kept |
| Block 2 | section-snippet | not rerun; unchanged since 2026-11-08 harness pass | pass (earlier) | none | kept |

## Quality scorecard

Scored by an independent agent, not the author.

| Criterion | First review | Final review |
| --- | --- | --- |
| Grounding in the code | 2 | 4 |
| Depth of conceptual explanation | 3 | 4 |
| Readability and usability | 4 | 4 |
| Coverage of examples | 2 | 4 |
| Search and discovery quality | 4 | 4 |
| Completeness of workflow and failure modes | 2 | 4 |
| Customer/partner self-service readiness | 2 | 4 |
| Scenario comprehensiveness | 3 | 4 |
| Article completeness | 4 | 4 |

**Gate result:** pass

## Red-team coverage pass

Run by the independent reviewer.

| Question | Result | Evidence or correction |
| --- | --- | --- |
| Inspected parser, type, compiler, runtime, tests, and examples? | pass | Source read, 26 test files run, lookup fixture agent compiled. |
| Searched synonyms and neighboring constructs? | pass | `convert_to`, lookup, fuzzy, spoken numbers, pipeline and confirmation code, reasoning lookup validation. |
| Every authoring style, shorthand, alias, default, and fallback? | pass | Project and agent tables; inline, collection, and API sources; FLOW and reasoning. Map-form tables and legacy `source` aliases not probed. |
| Optional helpers separated from required configuration? | pass | `fuzzy_match` needs Enable Pipeline. Agent-local table is optional and experimental. |
| Reasoning-layer free-form guidance explained? | pass | Outside FLOW a near match is rejected. Code read only. |
| Preferred pattern not presented as the only one? | pass | Project and agent-local tables both covered. |
| Another code-supported way not mentioned? | pass | Collection and API tables use the same `semantics.lookup`. `SOURCE: lookup()` sets a tool parameter default, so it is out of scope. |
| Evidence for "all scenarios considered"? | pass | Probes of one message, two turns, lookup miss, fuzzy reply, spoken numbers. No real model. Typed "yes" with Enable Pipeline on works with a mock classifier. |

**Coverage verdict:** pass

## Tests and examples

Run by the independent reviewer. 727 passed, 2 failed, 545 skipped by name filter (26 files).

- The 2 failures are queued second-request cases in `interaction-coverage-gaps`, not lookup confirmation. Cause not found.
- Examples: the weather lookup fixture agent compiles. No `examples/` agent uses `convert_to`, `LOOKUP_TABLES`, or `semantics`.
- No test seen for unit conversion across turns.
- Not run: `lookup-security`, `sensitive-lookup-*`, lookup policy and route tests.

## Persona simulation review

Simulated by the independent reviewer, not people.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Example runs end to end and converts correctly. Limits stated. | Run once with a real model. |
| Senior content writer | ready | Layer table scans well. | none |
| Product manager/customer enablement | ready | Checklist and troubleshooting cover likely failures. | Optional: say how to create a project lookup table in Studio. |

Accepted findings (fixed in draft):

- Named the three table sources and the default-only limit on typed replies.
- Weight is collected in its own step.
- A typed "yes" needs Enable Pipeline.
- Currency rates are fixed and built in.
- Validation runs before lookup and conversion.
- Added duplicate table name warning and corrected the naming rule.
- Removed the false casing row.
- "Did you mean" is FLOW only.
- Spoken numbers depend on the fields being collected.
- Rewrote verification steps 2-6.
- `W480` applies to agent tables only.

## Known gaps

- Typed "yes" with Enable Pipeline on: verified with a mock classifier only. No real model, or live collection or API lookups.
