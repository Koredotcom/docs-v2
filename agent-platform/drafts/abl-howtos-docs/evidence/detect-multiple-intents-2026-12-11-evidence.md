# Evidence: detect-multiple-intents

**Date:** 2026-12-11
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/detect-multiple-intents.md`
**Published copy:** `agent-platform/abl/how-to/detect-multiple-intents.mdx`
**Topic:** 7.9 - How to detect multiple intents in one user message
**Workflow:** Targeted refresh against `hotfix_Artemis_1.11.1` (previous scan: `hotfix_Artemis_1.9.2`, evidence 2026-11-08). Scope: flow detection and the classifier path, as a follow-up to the `handle-multiple-intents` refresh of the same date. Not a full refresh.
**Verdict:** update-needed. Applied on the user's request.

## Drift found

| Area | Evidence | Change in article |
| ---- | -------- | ----------------- |
| Flow detection runs only with `on_input_overlap: queue` | `flow-step-executor.ts` (~26069), `scripted-on-input-overlap.ts` | Paths table, flow section, troubleshooting, mistakes. |
| Flow confidence and relationship no longer come from English wording | `detectMultipleIntents` (fixed confidence 0.8), `scripted-multi-intent-metadata.ts` (relationship from `unknown_relationship_strategy`) | Wording table removed. Threshold limit changed from 0.92 to 0.8. |
| Flow label | `resolveScriptedOnInputIntentMetadata`, `request-label-text.ts` | Label bullet. |
| Classifier request below threshold, or unrouted outside `primary_queue`, goes to the supervisor | `pipelinePlanDeferralReason`, `reasoning-executor.ts` ~16018 | Threshold table row, new section, verification, mistakes, troubleshooting. Old text said the drop is silent. |
| Model failover for the classifier call | `classifier.ts` resilient generation seam (ABLP-7521) | One sentence in the failure section. Source comment only. Behavior not run. |
| Leftover `{{related}}` placeholder before the related links | Draft and `.mdx` | Replaced with `## Related HowTos`. |

## Re-checked, unchanged

Classifier context of 4 messages (`MAX_CLASSIFIER_CONTEXT_MESSAGES`), unknown categories dropped, parse failure gives one null intent at confidence 0, relationship fallback (`intent-bridge.ts`), circuit breaker (3 failures, 60 seconds), defaults `shortCircuit.confidenceThreshold` 0.85 and `guidedThreshold` 0.5.

## Example validation

Harness: `validateABL` over the 1.11.1 source with `tsx` (same as the `handle-multiple-intents` evidence).

| Article block | Classification | Result | Warnings or errors |
| ------------- | -------------- | ------ | ------------------ |
| Blocks 1 to 3 (`Service_Desk`, `Billing_Agent`, `Shipping_Agent`) | full-document, validated together | pass | none |

## Open items

- No live run with a model.
- Not re-checked in this pass: `intent.intent_count` availability in routes, and the `pipeline_*` trace event names.
- Failover wording rests on a source comment.
