# HowTo Review: confirm-inferred-values

**Date:** 2026-12-27
**Article:** `agent-platform/drafts/abl-howtos-docs/articles/confirm-inferred-values.md`
**Topic:** 6.8 - How to confirm inferred values before using them
**Verdict:** update-needed
**Risk:** high. In a default project, typed "yes" never confirms.

## Proposed changes

- Add: typed replies need **Enable Pipeline**.
- Fix: "No, Rome" works only with an extraction pattern. Verification step 4 was broken.
- Add: no attempt limit, digressions blocked, entry step never infers, project default can turn confirmation off.
- Add: tested two-step custom confirmation.
- Add: the Decision Models **Confirmations** opt-in can read "no", not "yes" by default.
- Fix: quoted `"true"` reads as `false`; `satisfied_by` rejection re-asks; question shows quotes; button IDs.
- Replace `{{related}}` with `## Related HowTos`.

Deleted: the "No, Rome" rule and verification step; the "action ID starts with" bullet; the "bare no repeats the question" troubleshooting row; the buttons checklist item. All were wrong or replaced.

## Evidence

| Claim | Current evidence | Impact |
| ----- | ---------------- | ------ |
| Typed yes/no is ignored with the pipeline off (default) | run: `unresolved`, `classifier_disabled` | Published flow fails |
| "no, Rome" asks again without a pattern; works with one | run | Published claim wrong |
| Pending wait has no limit and blocks a step digression | run | Customer can be stuck |
| `True`, `yes`, `"true"` read as `false` | run | Silent unconfirmed writes |

## Product bugs

1. Default project: the runtime asks "Does that work?" but cannot read a typed answer.
2. The wait has no limit or escape.
3. `infer_confirm: "true"` or `True` silently means `false`.

## Unverified

- Real classifier accuracy, Studio UI steps, live channel buttons. Scripted model only.

## Files to update after approval

- `agent-platform/drafts/abl-howtos-docs/articles/confirm-inferred-values.md`
- `agent-platform/abl/how-to/confirm-inferred-values.mdx`
