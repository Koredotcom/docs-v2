# Evidence: handle-multiple-intents

**Date:** 2026-12-11
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/handle-multiple-intents.md`
**Topic:** 3.6 - How to handle messages that contain multiple user intents
**Workflow:** Refresh against `hotfix_Artemis_1.11.1` (previous scan: `release_Artemis_1.9.0`, evidence dated 2026-11-01)
**Verdict:** update-needed. Applied on the user's direct request to update this article.

Baseline for the diff: `git diff release_Artemis_1.9.0 HEAD` on the multi-intent paths (58 files, about 14,000 lines). The diff located files. Each claim was re-read in the 1.11.1 source or re-run in the harness.

## Source files inspected

| File | Finding |
| ---- | ------- |
| `packages/core/src/parser/agent-based-parser.ts` (`parseMultiIntentSection`) | New agent key `on_input_overlap`. Governed keys give `E465`. No other new agent key. |
| `packages/core/src/types/agent-based.ts` (`MULTI_INTENT_PROJECT_ONLY_KEYS`) | Six keys, new: `offer_buttons`. |
| `packages/compiler/src/platform/ir/multi-intent-config.ts`, `compiler.ts` | New `on_input_overlap` (`first_match`, `queue`), code `MULTI_INTENT_INVALID_ON_INPUT_OVERLAP`. New defaults `on_goodbye: close`, `closing_agents: []`. |
| `packages/compiler/src/platform/ir/validate-on-input-overlap.ts`, `collect-ir-features.ts` | Warning `SCRIPTED_ON_INPUT_FIRST_MATCH` for a step with two or more conditional branches. IR feature `scripted_on_input_first_match`. |
| `apps/runtime/src/services/execution/scripted-on-input-overlap.ts`, `flow-step-executor.ts` (~26069, `detectMultipleIntents` 13172) | Detection runs only when mode is `queue`. IR published before the marker always queues. |
| `apps/runtime/src/services/execution/request-label-text.ts`, `overflow-notice.ts` | A label made from a step name is never shown. Falls back to `multi_intent_label_other_request`. New message `multi_intent_additional_requests`. |
| `apps/runtime/src/__tests__/execution/ablp-7356-overlapping-on-input-first-match.test.ts` | Confirms first-match default, `queue` rows, authored `handled_intent` label. |
| `packages/shared/src/validation/project-runtime-config.ts` (`multiIntentConfigSchema`, `newProjectMultiIntentSeed`) | New project keys. New projects seed `list_other_requests: true`, `offer_decision: facts`. |
| `apps/runtime/src/services/execution/multi-intent/dispatch-decision.ts` | `producer` and `facts` rules. |
| `apps/runtime/src/services/execution/multi-intent/project-opt-ins.ts`, `list-other-requests.ts` | `review_missed_requests`, `review_repeated_requests`, `refuse_cancelled_requests`, `hold_replies_during_sign_in` are default-off opt-ins. `list_other_requests` gates. |
| `apps/runtime/src/services/execution/multi-intent/goodbye.ts`, `cancel-request.ts`, `cancel-all.ts`, `interrupted-task-resume.ts`, `closing-courtesy.ts` | Goodbye, cancel, side-question, courtesy-line behavior. |
| `apps/runtime/src/services/execution/multi-intent/multi-intent-router.ts` (`pipelinePlanDeferralReason`), `reasoning-executor.ts` (~16018) | Classifier requests below threshold or untargeted outside `primary_queue` go to the supervisor. Trace event added. |
| `apps/runtime/src/services/execution/multi-intent/sequential-acknowledgements.ts` | No diff since 1.9.0. Lead-line claims stand. |
| `packages/compiler/src/platform/constants.ts` | Message defaults unchanged for keys in the article. |
| `packages/shared-kernel/src/constants/trace-event-registry.ts` | New events listed in the article exist. |
| `packages/i18n/locales/en/studio.json`, `RuntimeConfigTab.tsx` | Studio labels and descriptions for project settings. |
| `apps/runtime/src/services/execution/turn-controller/ownership.ts` | Turn controller is lab-only outside production. Not documented. |

## Drift analysis (1.9.0 to 1.11.1)

| Area | Change | Impact on article |
| ---- | ------ | ----------------- |
| Flow `ON_INPUT` overlap (ABLP-7356) | Default is now first match. Queueing needs `on_input_overlap: queue`. Applies after republish. | Flow example rewritten. Property row, warning, mistakes and troubleshooting added. |
| Flow menu labels | Step-name labels never shown. | `SET handled_intent` added to example. New message key rows. |
| New project seed (ABLP-3293) | `list_other_requests: true`, `offer_decision: facts`. | Minimal example outcome split in two. `primary_queue` text corrected. |
| Classifier path | Weak or unrouted requests go to the supervisor. Old text said they are dropped without a trace. | Sources table, How it works, trace list, troubleshooting. |
| Goodbye | `on_goodbye: close` default. | Settings table, verification, checklist. |
| Cancel and side question | Cancel closes a request in every store. Paused request kept and re-asked. | Bullets in How it works. Trace events. |
| Opt-ins (ABLP-8418) | Four default-off project settings. | Settings table. |
| `offer_buttons` | New governed project-only key, `E465` in an agent block. | `E465` text and mistakes row. |
| Courtesy line | Trailing "anything else?" removed before the next request. English only. | Bullet. |
| Sequential lead lines, strategy table, router gate, defaults, expiry | No change in the files read. | None. |
| Governed engine | Still opt-in, default off. | Named only. Out of scope. |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| ------------------- | ---------- | -------- | ---------------- |
| Supervisor `primary_queue` with `offer_decision` `producer` or `facts` | yes | `dispatch-decision.ts` | covered |
| Supervisor `sequential`, `parallel`, `disambiguate`, `auto` | yes | Unchanged resolvers | covered |
| Classifier path with deferral to the supervisor | yes | `pipelinePlanDeferralReason` | covered |
| `list_other_requests` | yes | `isListOtherRequestsActive` | covered (settings table, sources table) |
| Flow agent, `first_match` | yes | `scriptedOnInputOverlapMode` | covered |
| Flow agent, `queue` | yes | `flow-step-executor.ts`, test | covered |
| Flow agent `sequential` or `parallel` | gap | Not run | out of scope |
| `on_goodbye`, `closing_agents` | yes | `goodbye.ts` | covered |
| Cancel, side question | yes | `cancel-request.ts`, `interrupted-task-resume.ts` | covered (bullets) |
| Four opt-ins | yes | `project-opt-ins.ts`, Studio text | covered |
| Governed engine | yes | `task-authority/*` | out of scope: separate topic |
| Turn controller | no | Lab only, not production | not covered |
| `cancel all waiting requests` action | yes | `cancel-all.ts` (structural action id) | out of scope: channel action, not authored |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| ----------- | -------- | ---------------- | ------------- |
| Runtime behavior verified | Source reading and the ABLP-7356 test. No live model run. | covered | Stated below. |
| Companion resources identified | Every example defines its agents. | covered | None. |
| Referenced variables have sources | `handled_intent` is set in each branch. `MESSAGES` variables listed. | covered | None. |
| Failure and ambiguity behavior | Cancel, goodbye, expiry, decline, deferral, first match. | covered | None. |
| Customer verification path | Nine steps and trace events. | covered | None. |
| Production checklist | Extended. | covered | None. |

## Example validation

Harness: `validateABL` from `packages/compiler/src/platform/ir/validate-ir.ts` run with `tsx` over the 1.11.1 source. Scratchpad files under `/private/tmp/claude-504/s/329017438760/scratchpad/mi`, `flow`, `neg`.

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| ------------- | -------------- | ----------------- | ------ | ------------------ | ------ |
| Blocks 1 to 4 (`primary_queue` supervisor and agents) | full-document | `validateABL` together | pass | none | kept |
| Blocks 5 to 7 (`sequential`) | full-document | `validateABL` together | pass | none | kept |
| Blocks 8 to 10 (`parallel`) | full-document | `validateABL` together | pass | none | kept |
| Blocks 11 to 13 (`auto`) | full-document | `validateABL` together | pass | none | kept |
| Block 14 `Support_Scripted_Agent` | full-document | `validateABL` | pass | none | rewritten with `on_input_overlap: queue` and `handled_intent` |
| Block 15 `MESSAGES` (disambiguate) | section-snippet | appended to block 11 | pass | none | kept |
| Block 16 `MESSAGES` (sequential) | section-snippet | appended to block 5 | pass | none | kept |

Controls:

- The old flow example without `on_input_overlap` gives warning `SCRIPTED_ON_INPUT_FIRST_MATCH` on 1.11.1. This is why block 14 changed.
- A supervisor with `strategy: fanout`, `max_intents: 11`, `on_input_overlap: fanout`, `governed_tasks`, and `offer_buttons` gives `MULTI_INTENT_INVALID_STRATEGY`, `MULTI_INTENT_INVALID_MAX_INTENTS`, `MULTI_INTENT_INVALID_ON_INPUT_OVERLAP`, and two `E465`. Keys `on_goodbye`, `closing_agents`, `list_other_requests`, `completion_signal`, and `offer_decision` gave no diagnostic in the same block.
- A flow agent with `MESSAGES: multi_intent_additional_requests` compiles clean.

## Red-team coverage pass

| Question | Result | Evidence or correction |
| -------- | ------ | ---------------------- |
| Parser, types, compiler, runtime, tests, examples inspected? | pass | Source table. |
| Synonyms and neighbors searched? | pass | `on_input_overlap`, `offer_decision`, `list_other_requests`, `goodbye`, `cancel`, `deferred`, `closing_agents`, `opt-in`. |
| Every authoring style, alias, default, fallback found? | pass | Agent key, project keys, new-project seed, publish-time marker. |
| Optional vs required distinguished? | pass | All sections optional. |
| Preferred pattern presented as only pattern? | pass | Both offer rules, both flow modes. |
| Another supported build path missing? | pass | Governed engine named and scoped out. |

**Coverage verdict:** pass

## Persona simulation review

| Persona | Verdict | Strengths | Required improvements |
| ------- | ------- | --------- | --------------------- |
| Senior platform architect | ready | Defaults by project age, republish rule, deferral path, E465 list. | None. |
| Senior content writer | ready | Table-led. Short bullets. Answer first in each section. | None. |
| Product manager/customer enablement | ready | Explains why behavior differs between old and new projects. Verification covers cancel and goodbye. | None. |

## Quality scorecard

| Criterion | Initial score | Improvements made | Final score |
| --------- | ------------- | ----------------- | ----------- |
| Grounding in the code | 3 | Every new claim traced to 1.11.1 source, test, or Studio text. | 5 |
| Depth of conceptual explanation | 4 | Offer rules and flow modes explained. | 4 |
| Readability and usability | 4 | Settings table, short bullets. | 4 |
| Coverage of examples | 3 | Flow example rewritten and validated. | 4 |
| Search and discovery quality | 4 | Studio labels beside key names. | 4 |
| Completeness of workflow and failure modes | 3 | Cancel, goodbye, deferral, first match added. | 4 |
| Customer/partner self-service readiness | 4 | No internal paths. | 4 |
| Scenario comprehensiveness | 3 | Project settings and flow modes covered. | 4 |
| Article completeness | 5 | Template sections kept. | 5 |

**Gate result:** pass (minimum 4)

## Doc discrepancies for human review

1. The article is long (about 450 lines). The org rule asks for one page. The topic has five strategies and many settings. Consider splitting project-level settings into a separate article.
2. The settings table is wide. Check how it renders in the `.mdx`.
3. `offer_decision: facts` text is simplified from `dispatch-decision.ts`. The code offers when `confirm_before_dispatch` is set or the request has no executable target. Studio says "must choose or agree". Confirm the wording with engineering.
4. `completion_signal` Studio text says "Applies to the primary queue and disambiguate strategies". The previous article did not limit it. Confirm.
5. The published `.mdx` at `agent-platform/abl/how-to/handle-multiple-intents.mdx` is not updated. It still describes the 1.9.0 behavior, including the flow example.
6. The `Detect multiple intents` article (7.9) may need the same flow and classifier-deferral changes. Not checked, per the scope request.
7. The Studio setting `review_*`, `refuse_*`, and `hold_replies_during_sign_in` are described from Studio help text and the opt-in module. The agent-block silent-ignore behavior for these keys was inferred from the parser, not run.
8. `closing-courtesy` matches English wording only. Customers in other languages see no trimming.

## Open questions

- No live run with a model. Runtime claims come from source reading and the ABLP-7356 test.
- Flow agents with `sequential` or `parallel` are not run.
- Whether `max_intents` and `confidence_threshold` filter supervisor routing calls. Source says no (`maxIntents: intents.length`).
