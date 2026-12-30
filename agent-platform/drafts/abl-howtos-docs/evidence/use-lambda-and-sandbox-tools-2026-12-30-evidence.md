# Evidence: Run custom code or call AWS Lambda

Code: `abl-platform`, branch `hotfix_Artemis_1.11.2` at `6bd99450cb5` (read only). Date 2026-12-30.
Harness: `/private/tmp/claude-504/s/717735741784/scratchpad/t-batch1/` (scratchpad, may be cleared). Probes p1 to p8 use the real parser, project tool resolver, compiler, executors and `RuntimeExecutor`, with a scripted model and local mock servers.
Limits: no live model, Studio UI (labels read from code), database, or external network. `examples/` was not searched. Executor unit tests were not reviewed.

## Sources

| Source | Used for |
| --- | --- |
| `packages/compiler/src/platform/ir/compiler.ts:2394` | Lambda rejected |
| `packages/compiler/src/platform/constructs/executors/tool-binding-executor.ts:1790` | Lambda not implemented at runtime |
| `packages/compiler/src/platform/constructs/executors/sandbox-tool-executor.ts:192` | Disabled workspace |
| `services/codetool-sandbox/runtime_js/utils.js`, Python runtime | Allowed modules |
| `apps/studio/src/components/tools/SandboxConfigForm.tsx:42-118` | Limits: 256 KB, memory 128-512, timeout 100-60000 |
| `packages/database/src/models/project-tool.model.ts:18-26` | No Lambda tool type |

## Scenario and variant map

| Scenario or variant | Supported? | Evidence | Article coverage |
| --- | --- | --- | --- |
| `type: lambda` | No | p1, p5 compile error | Warning |
| Lambda through HTTP with API key | Yes | p8 against mock | Call AWS Lambda |
| Lambda with IAM signing (SigV4) | Code exists | Not verified | Omitted |
| JavaScript and Python code tools | Yes | p4, p5 through real runner and copies of the real workers | Create a code tool |
| `main()` template style | Yes | p4 | Omitted; `return` rule covers it |
| No `return`, blocked module, raise, timeout, disabled | Yes | p4 | Write the code, common problems |
| Secrets and config values in code | No | p4, p5: not substituted | Write the code, table |
| `memory` object in code | Platform flag | Not verified | Omitted |
| Tool effect setting | Yes | UI code only | Omitted |
| `async_webhook` | No project tool type | Code | Omitted |

## Operational readiness map

| Requirement | Evidence | Article coverage | Gap or action |
| --- | --- | --- | --- |
| Setup | UI and code | Create a code tool | Admin toggle not run |
| Configuration and secrets | p4, p5 | Write the code, Lambda | None |
| Failure handling | p4 | Common problems | Error text shown to the model not confirmed |
| Security | p4 blocked modules | Libraries row | Sandbox isolation and network egress not tested |
| Testing | UI code | Check it | Test tab not run |
| Limits | Code | Limits table | Not load tested |

## Example validation

| Article block | Classification | Validation method | Result | Warnings or errors | Action |
| --- | --- | --- | --- | --- | --- |
| JavaScript tool | Full tool definition | Validate, compile, run | Pass | Parameters have no description (warning) | None |
| Python tool | Full tool definition | Validate, compile, run | Pass | Same | None |
| `Shipping_Quote` agent | Full | Parse, compile, run with both tools | Pass | Same | None |
| Lambda HTTP tool | Full tool definition | Validate, compile, execute against mock | Pass | Same | None |

## Quality scorecard

Rescored after fixes by a separate AI agent that did not write or review the draft. Code `6bd99450cb5`, spot-checked by reading only. No probes rerun.

| Criterion | Score | Reason |
| --- | --- | --- |
| Grounding in the code | 4 | Code and Lambda failure rules are backed by runs against local stand-ins, as recorded below. Python error text is from code. AWS behavior was not run. |
| Depth of conceptual explanation | 4 | Gives a clear choice table. |
| Readability and usability | 4 | Answer first, tabs and tables. |
| Coverage of examples | 4 | Both runtimes and the Lambda HTTP tool were run. |
| Search and discovery quality | 4 | Error texts and status codes are searchable. |
| Completeness of workflow and failure modes | 4 | Code and Lambda failure paths are both covered. |
| Customer/partner self-service readiness | 4 | Studio steps are complete. Not clicked through. |
| Scenario comprehensiveness | 4 | IAM signing and `memory` in code are scoped out in evidence. |
| Article completeness | 4 | Has a check section, production checklist and common problems. |

**Gate result:** pass (independent score by an AI agent; no live-platform verification)

Not verified by the scorer: live platform, Studio UI behavior, live model.

## Red-team coverage pass

- The fake sandbox pod is not gVisor. Isolation claims are not made.
- Python ran through `execute_python_wrapper`; the memory client was not exercised.
- Control: the same code without `return` returned `null` as success.
- Lambda IAM signing and function payload format are not claimed.

**Coverage verdict:** pass

## Persona simulation review

Simulated by the independent scorer from the draft, not by real readers.

| Persona | Verdict | Strengths | Required improvements |
| --- | --- | --- | --- |
| Senior platform architect | ready | Lambda failure and timeout behavior are stated. | None. |
| Senior content writer | ready | Decision table up front. | None. |
| Product manager/customer enablement | ready | Clear choice and go-live checklist. | None. |

## Discrepancies and open items

- **Doc:** `reference/tools.mdx` lists `lambda` as supported with a full property table; the compiler rejects it. It also lists `async_webhook`, which is not a project tool type.
- **Doc gap:** `reference/tools.mdx` has no code (sandbox) tool section.
- **UI/validator mismatch:** memory maximum is 512 MB in Studio (`SandboxConfigForm.tsx:43`) and 4096 MB in `project-tool-validator.ts:120`.
- **Behavior to review:** a code tool with no `return` counts as success with `null`.

## Independent review

Separate AI agent, 2026-12-30, same code commit. Own probes in `/private/tmp/claude-504/s/717735741784/scratchpad/t-review1/` (real parser, resolver, compiler, executors, `RuntimeExecutor`, scripted model, local mocks). Not run: Studio UI (read from code), a live model, a real sandbox pod. Where this section conflicts with the text above, this section is correct.

| Finding | Severity | Fix |
| --- | --- | --- |
| The 5000 ms default does not apply. Studio does not save it (`form-adapters.ts:678-681`); a 7 s script succeeded with no `timeout`, and failed with `tool_timeout: 500` | High | Explained under limits |
| Lambda `auth: api_key` cannot be entered on a new Studio tool, and new tools send no body | High | Header with secret reference, `body_mode: auto`, run against mock |
| `Import of module 'os' is blocked` is not what the caller sees | Medium | Now `Python Code Tools cannot import "os"` (from code, preflight not run) |
| Test tab is the **Testing** section | Low | Fixed |

The first probe's fake pod answered HTTP 200 to errors. The real service answers 500 with a diagnostic header (`execute_script.py:900-958`). With that behavior, JavaScript errors give `TOOL_CODE_ERROR` and include `weight_kg is not defined`. Python blocked-import and blocked-function messages depend on a preflight header that the probe did not emulate.

| Claim | Status | Evidence |
| --- | --- | --- |
| Reference lists `lambda` as supported; compiler rejects it | Compiler rejection confirmed by run. Reference not rechecked | probe `LAMBDA` |
| Reference has no code tool section | Unconfirmed, not rechecked | None |
| Memory 512 MB in Studio vs 4096 in validator | Confirmed (validator accepted 1024) | `SandboxConfigForm.tsx:43`, `project-tool-validator.ts` |
| No `return` succeeds with `null` | Confirmed, both runtimes | probe `noreturn` |
| Code gets no config values | Confirmed: `{{config.NAME}}` stayed literal | probe `js cfg`, `py cfg` |
| Studio default timeouts are not saved (new) | Confirmed for code (5000) and HTTP (30000) | `form-adapters.ts:647-681`, `sandbox-tool-executor.ts:241` |

## Fixes after scoring

- Added Lambda failure behavior, two Lambda rows in Common problems, and a production checklist. Said to keep `confirm: never` only for a function that changes nothing.
- Probe `scratchpad/fix11/f.probe.test.ts` (test `lambda`): the article's HTTP tool and agent against a local mock. 502, 403, 504 returned `statusCode`, `body`, `is_error: true`. A hung reply threw `TOOL_TIMEOUT`. One request each. A `FLOW` `CALL` took `ON_FAILURE` for 502, 403, and the timeout.
- Not run: a real Lambda, function URL, or API Gateway. That a function error reaches the tool as 4xx or 5xx depends on AWS behavior.
