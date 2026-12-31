# Audit: topics 1.1-1.8, tested by execution

**Date:** 2026-12-24
**Code:** `hotfix_Artemis_1.11.2` (`db320f30555`), rebuilt. Real runtime, scripted model.
**Result before fixes:** Not ready. No article was fully correct.

## Status after fixes (2026-12-24)

- All article findings below are fixed in `articles/` and `abl/how-to/`.
- Run again after the fix: 1.1 option replies, 1.2 failure test step, 1.5 minimal and claim status examples, 1.7 WhatsApp profile, 1.8 minimal example.
- Other corrected sentences rest on the earlier probes. No independent reviewer has re-scored the articles.
- Open: product bugs, items under "Still not proven", and `voice_latency_target` (no reader found).

"Checked" means the output was read or reproduced a second time. "Reviewer" means an independent reviewer's test, which passed on rerun but whose output was not read line by line.

## Live on published pages: fix first

| Topic | Problem | Fix | Proof |
| --- | --- | --- | --- |
| 1.1 | Third example rejects the reply "billing". Quoted `options` keep their quote marks | `options: [billing, technical]` (code change) | Checked |
| 1.2 | Says a quoted delegate `TIMEOUT` is ignored. It works | Delete the claim in three places | Checked |
| 1.3 | A quoted `WHEN` with `NOT` can transfer every conversation. With `contains` it fails to compile | Warn against operator words | Checked |
| 1.2 | `TIMEOUT: 1ms` test does not show `ON_FAILURE` with this example | Change the test steps | Reviewer |
| 1.2 | `ON_FAILURE: escalate` shows an internal error to the customer | Recommend `RESPOND` | Reviewer |
| 1.2, 1.3, 1.4 | Voice transfer also accepts `custom` | Add `custom` | Reviewer |
| 1.2, 1.3 | Traces do not show the history strategy | Remove the check | Reviewer |
| 1.3 | `remainingWaitingFields` and skipped-route trace checks are wrong | Rewrite both steps | Reviewer |
| 1.3 | A single-word `WHEN` transfers without the model. `WHEN: true` is not an automatic default | Say so | Reviewer |
| 1.3 | Refused-route `ON_FAILURE` text is never shown | Remove the line (code change) | Reviewer |
| 1.3 | A missing value is not always false in `ENABLED_WHEN` | Say `IS NOT SET` is true | Reviewer |
| 1.4 | Handoff can happen before `account_id` is collected. `REQUIRE` does not block it | Correct three statements | Reviewer |
| 1.1 | Required `GATHER` fills the value, so the step does no reasoning. First-step pass runs at session start. 4-space header indent gives no `W217`. HTTP GET tools need no `effect` | Correct text | Reviewer |

## Not yet published: add to batch 2

| Topic | Problem | Fix | Proof |
| --- | --- | --- | --- |
| 1.5 | `ELSE` branch never runs. `success: false` goes to `ON_FAIL` | Change example (code change) | Checked |
| 1.5 | Step goal uses bare names, so the model gets no claim data | Use `{{name}}` (code change) | Reviewer |
| 1.5 | `THEN`-only timing, `AVAILABLE_TOOLS: []`, `MAX_ATTEMPTS`, `W217` trigger | Correct text | Reviewer |
| 1.6 | Unfilled variables stay as `{{name}}` in the prompt | Correct one row | Reviewer |
| 1.7 | A higher-priority `VOICE` block replaces the whole block | Correct merge rule | Checked |
| 1.7 | Inline `TOOLS` and `CONSTRAINTS` raise no error and misbehave | Correct two rows | Checked |
| 1.7 | `channel.tags`, extra `WHEN` values, trace and interaction-value timing | Correct text | Reviewer |
| 1.8 | `max_reasoning_iterations` does not limit `FLOW` reasoning steps | Point to `MAX_TURNS` | Checked |
| 1.8 | Bad `temperature` or `max_tokens` raises no error. Thinking is not "off when unset". Flow limit never recovers | Correct text | Reviewer |
| 1.8 | Example queue settings have no effect with `preemptive` | Remove two lines (code change) | Checked |

## Likely product bugs for engineering

1. Quoted `options` values keep their quotes.
2. A quoted `WHEN` phrase with `NOT` transfers without asking the model.
3. Profile `RESPONSE`, `GATHER`, and `FLOW` do nothing.
4. Inline profile `CONSTRAINTS` apply all the time. Inline `TOOLS` are ignored.
5. `ON_FAILURE: escalate` on a delegate does not escalate.
6. `voice_latency_target` appears to have no reader (code search only).

## Still not proven

- How a real model chooses routes and words replies.
- Voice calls, live human transfer, and real channel adapters.
- Studio screens and provider prompt caching.

## Scores from independent reviewers (accuracy, 1-5)

| 1.1 | 1.2 | 1.3 | 1.4 | 1.5 | 1.6 | 1.7 | 1.8 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 2 | 3 | 2 | 3 | 2 | 5 | 2 | 3 |

## Also fix

The drafts for 1.3, 1.4, 1.5, and 1.6 end with a stray four-backtick line. The published `.mdx` pages do not.
