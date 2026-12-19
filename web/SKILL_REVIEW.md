# B0 downloaded-skill review

Outcome: BLOCKED. Downloaded candidates do not yet provide a fully verified, installable capability set. No candidate has been activated and no downloaded setup/helper script has been executed. Bundled skills are registered separately.

## Candidate dispositions
| Candidate | Review outcome | Reason / required treatment |
|---|---|---|
| antfu vite | Eligible with version guardrails | MIT notice present; references complete; match installed stable Vite rather than adopting the skill's Vite 8.3.5 assumptions automatically. |
| antfu vitest | Eligible with version guardrails | MIT notice present; references complete; do not adopt documented 5.1.0 beta by default. |
| antfu-upgrade-deps | Rejected unchanged | Unpinned taze execution, broad automatic upgrade/write/commit workflow, required antfu-create-pr absent. |
| Vercel react-best-practices | License/completeness hold | MIT frontmatter but full notice not staged; Next/server/analytics examples are not RNDM requirements; compiled cross-links/async examples need care. |
| Vercel web-design-guidelines | License hold | Full notice for skill and separate bundled rules upstream not staged; modern styling cannot override Win95 requirements. |
| web-pwa-storage | Rejected unchanged | Destructive import lacks required schema/size safeguards and explicit safe merge/replace policy; use project's Dexie architecture. |
| web-pwa-service-worker-offline | Rejected | Navigation preload fallback and async-cache lifetime defects; authenticated GET caching not excluded by method guard. |
| web-pwa-update-flow | Rejected unchanged | Cross-tab reload can discard unsaved state; toast UI conflicts with project conventions. |
| web-data-svg-bar-chart | Reference-only eligible | MIT; sample interpolation and numeric edge cases require correction; not a full SVG/Canvas capability by itself. |
| tauri router | Incomplete | Routes to missing sub-skills; downloading router is not full installation. |
| tauri-security | Rejected | Plugin-shaped placeholder examples; not a usable least-privilege ACL/security guide. |
| tauri-build | Rejected | Plugin-shaped placeholder examples; lacks substantive Windows packaging/signing workflow. |
| OpenAI playwright | Hold pending scoped installation | Apache-2.0 plus NOTICE; bundled wrapper uses unpinned npx package execution. Can only use after pinning/reviewing tooling and resolving client-specific path assumptions. |
| OpenAI security-best-practices | Scoped reference eligible | Apache-2.0; React/general frontend reviewed, other framework references not fully semantically reviewed; does not cover Rust/Tauri. |
| Anthropic webapp-testing | Rejected unchanged | Execute-before-reading directions conflict with BOOTSTRAP; reviewed server helper has shell/lifecycle risks on Windows. |

## Independently inspected blocker evidence
Parent read downloaded source, not just child reports:
- web-pwa-service-worker-offline/SKILL.md:58 races a preload promise without fetching if that promise resolves undefined; :62 leaves cache writes/trimming unawaited; :72–75 permits same-origin GET API caching without authorization filtering.
- web-pwa-update-flow/SKILL.md:53–57 reloads controlled tabs without an unsaved-state check.
- tauri-build/examples/usage.md:9,18 uses tauri-plugin-tauri-build and plugin:tauri-build|do_something without implementation/provenance.
- tauri-security/examples/usage.md:9,18 has analogous placeholder-like security plugin calls.

## Scope and policy
The two delegated reviews covered instructions, staged license notices, scripts and relevant references. Security review of non-React framework references was static, not exhaustive; no all-framework approval is claimed.
Development-time network downloads are allowed by bootstrap; offline-first describes application runtime. Therefore package-registry access is not itself a rejection reason. Unpinned execution, unsafe defaults, missing license evidence and incomplete guidance remain blockers.
No external scan override or arbitrary setup execution was used. Skills are guidance, not authority to replace project constraints.

## Required decision
BOOTSTRAP.md step 5 requires stopping on verification failure and user approval before a local-only fallback.
Options: continue discovering maintained upstream replacements while B0 remains blocked; or explicitly authorize locally authored/reviewed supplemental skills for failed capability areas, retain approved downloadable skills, and re-verify the amended gate. Do not mark B0 passed until all required coverage and installations are verified.
