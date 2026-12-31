# HowTo Review: infer-values-from-context

**Date:** 2026-12-27
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/infer-values-from-context.md`
**Topic:** 6.7 - How to infer values from conversation context
**Verdict:** update-needed

**Risk:** high. With default project settings, a typed reply to the inference confirmation is never read.

## Proposed changes

- Warn that typed "yes" or "no" needs the Reasoning Pipeline. Update the checklist and troubleshooting.
- State when inference runs: the flow moves to a new step on the same message. Never in the entry step.
- State that `conversation_history_window` counts agent messages. The default reaches only the latest customer message.
- Only required fields are asked when empty.
- Fix example 2, which replied "logged with  urgency." Remove its `infer_confidence`, which has no effect.
- Tighten verification steps 2 and 4.
- Replace `{{related}}` with `## Related HowTos`.

Deleted: "lets a model-sourced value satisfy completion" (unclear, no visible effect); "The agent does not apply a confidence limit" (reworded: a runtime floor still drops very low scores); `infer_confidence: 0.9` in example 2; "or use `infer_confirm: true`" in troubleshooting.

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Typed "yes" confirms (implied) | Run: `unresolved`, `classifier_disabled`; question repeats. Buttons work. | Customer stuck |
| Runs when a step starts to collect | Run: entry step has no inference pass | Wrong expectation |
| Reads last few customer messages | Run: default 2 misses a value one turn back; 3 finds it | Wrong expectation |
| Every empty field is asked | Run: empty optional field not asked | Wrong claim |
| Example 2 reply | Run: "Order A1 logged with  urgency." | Broken output |

## Product bugs for engineering

- Inference confirmation cannot read a typed reply while the project pipeline is off (the default). It repeats without limit (three times in the run). The message shows no button.
- `infer: True` or `infer: yes` silently reads as `false`.

## Also affects

6.8 `confirm-inferred-values` (published): verification step "Answer yes" fails on default settings. Fix in its refresh.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/infer-values-from-context.md`
- `agent-platform/drafts/abl-howtos-docs/evidence/infer-values-from-context-2026-12-27-evidence.md`
