# Skill installation ledger
B0 PARTIAL / USER-AUTHORIZED DEFERRAL. The user explicitly directed implementation to begin and remaining skills to be installed only when needed. Seven verified upstream skills and six bundled skills support current web work. Tauri/Rust gaps remain deferred; no additional scanner override authorized. Hermes v0.23.2 / ae2a81ccc00e, default profile.

Historical blocked-state statements below are retained as audit evidence, not current instructions to stop building.

## Verified external installations (current)
All paths below are under C:/Users/rr126/AppData/Local/hermes/skills/rndm-development/. All source files match reviewed snapshots byte-for-byte; each skill_view resolves available.

| Registered name | Install folder | Source revision | Files matched | Scanner |
|---|---|---|---|---|
| vite | vite | antfu/skills @ 891e3274dce6202665d6ad8bf5c5e629c102f31f | 8 | SAFE |
| vitest | vitest | antfu/skills @ 891e3274dce6202665d6ad8bf5c5e629c102f31f | 21 | CAUTION, explicit user-approved one-time override |
| typescript-advanced-types | typescript-advanced-types | wshobson/agents @ 31c8c6b062bfdd68486c5af0792d050ea0157213 | 2 | SAFE |
| service-worker | service-worker | oakoss/agent-skills @ 85e3a3919d9e0ec7f7302a5143ec4b3e66f5f6ad | 7 | SAFE, scoped reference |
| playwright-cli | playwright-cli | microsoft/playwright-cli @ 57a222af808cdabefb76413a8f4f10f8562e4ca2 | 11 | SAFE |
| vercel-react-best-practices | react-best-practices | vercel-labs/agent-skills @ 5a37a6329fbad3666c3207392a6a7c0110e92efb | 76 | SAFE, client-only scope |
| accessibility | accessibility | addyosmani/web-quality-skills @ afa8da942115f2961fdbfa80807ea0b232ff6c00 | 3 | SAFE, supplementary audit scope |

Skills are verified documentation, not installed application dependencies or passing app tests. No application scaffold or runtime/toolchain upgrades executed.
Earlier discovery/failed-install statements below are historical and superseded by this table where applicable.

## Bundled registration verified
Source: project skills/; local use authorized by user. No redistribution license declared.
All six documents reviewed: instructions only, no executable scripts or network/secrets requests.
Mechanism: `hermes config set skills.external_dirs '["H:/RNDM/RNDM_Hermes_Pack/skills"]'`.
Previous setting empty; readback confirms exact directory; CLI lists all six enabled.
Names: rndm-engine, rndm-engineering, rndm-offline, rndm-render, rndm-ui95, rndm-verify.
Locations: skills/{engine,engineering,offline,render,ui95,verify}/SKILL.md.
Runtime verification: all six skill_view calls resolve original project paths with readiness available. No missing commands, environment variables or credential files reported by those skills.
Local rndm-ui95 guidance amended after actual gate-00 tests: preserve mounted tab panels/drafts; browser-test modal focus wrap/return; check every panel at each scale. This is a project-owned guidance change, not a downloaded package replacement or scanner override.

## External candidates downloaded, NOT installed
Staging: C:/Users/rr126/AppData/Local/hermes/cache/scratch/rndm-skill-review.
Manifest: staging/manifest.json. Fifteen candidates, 189 requested files fetched, zero fetch errors.

| GitHub source | Pinned revision | Candidates |
|---|---|---|
| antfu/skills | 891e3274dce6202665d6ad8bf5c5e629c102f31f | vite; vitest; antfu-upgrade-deps |
| vercel-labs/agent-skills | 5a37a6329fbad3666c3207392a6a7c0110e92efb | react-best-practices; web-design-guidelines |
| therealvandad/claude-web-skills | a0ccbe54f8bebfbd65e2cea7874910c01c3cd2a2 | web-pwa-storage; web-pwa-service-worker-offline; web-pwa-update-flow; web-data-svg-bar-chart |
| full-stack-skills/tauri-skills | 77b57c4913873a0f8cab7db45116038dc18a27f0 | tauri; tauri-security; tauri-build |
| openai/skills | 49f948faa9258a0c61caceaf225e179651397431 | playwright; security-best-practices |
| anthropics/skills | c82f95bc9d46711013adb11f692bcd915f559ce0 | webapp-testing |

## Exclusions / remaining evidence
- chwezi pwa-offline-first: reported Snyk fail and external doctrine dependencies; not downloaded/installed; reviewing alternatives.
- tauri router is incomplete without sub-skills; prefer direct build/security guides.
- Reviews complete with scoped limitations; see SKILL_REVIEW.md. B0 BLOCKED: unsafe/incomplete PWA/Tauri candidates and unresolved Vercel license evidence. No external candidate installed.
- Eligible with scope/version guards: vite, vitest; SVG/security references only conditional. Other candidates rejected or held.
- All six bundled runtime loads verified available. Pending: user decision under BOOTSTRAP step 5; replacement selection, external installation, exact-byte hashes and complete capability mapping.
- No modern UI kits, cloud/account dependencies, or arbitrary setup scripts executed.
- Architecture findings recorded in ARCHITECTURE_REVIEW.md. B0 remains pending.

## Replacement search / scanner result
User chose continued upstream search, not local fallback.
Second-stage staging: C:/Users/rr126/AppData/Local/hermes/cache/scratch/rndm-skill-review-2/manifest.json.
Downloaded replacements: tauri-v2, accessibility, typescript-advanced-types, playwright-best-practices, service-worker, dexiejs. None activated. Four under review; service-worker declares MIT in frontmatter only, Dexie candidate has no license declaration verified yet.
Attempt: `hermes skills install antfu/skills/skills/vitest --category rndm-development --yes` returned exit 1, quarantined, not installed.
Installer source revision matches reviewed 891e3274dce6202665d6ad8bf5c5e629c102f31f.
Scanner skills-guard-v16: CAUTION; inline_shell_exec at core-expect.md:200 and features-test-tags.md:92.
Scan hash: 24585f24cb87bf313df2bac3c30dcd50dda33a16eff72d05bb73e38a81fec8bd.
Parent inspected the flagged upstream lines: TypeScript assertion comment with backticks, and tag-filter operator documentation. No executable shell substitution in those contexts. This finding does not prove all content risk-free.
Direct quarantine access is blocked by tool policy; it was not bypassed.
User explicitly approved one-time --force for this Vitest revision only. Installer succeeded with cached identical scan hash and exact reviewed upstream revision.
Installed: C:/Users/rr126/AppData/Local/hermes/skills/rndm-development/vitest.
Verified: skill_view('vitest') readiness available; all 21 source files byte-identical to reviewed staging, zero mismatches; upstream MIT notice preserved as UPSTREAM_LICENSE.md.
SKILL.md SHA-256: 01c2da913702dcc3f944b93fe92cdc67d594c9126a6c919653d3fb353a5b8e48.
Skill version 2026.10.23; documents Vitest 5.1.0-beta.1. Guidance only: no beta adoption or command execution authorized.
Vite installation succeeded: SAFE, scanner skills-guard-v16, scan hash a09e4efc26609bbc844a58c9d152aad43e2390290dd05ce8cf3bf68c67b62aa1; revision 891e3274dce6202665d6ad8bf5c5e629c102f31f.
Installed path: C:/Users/rr126/AppData/Local/hermes/skills/rndm-development/vite; all 8 source files match staging; MIT notice preserved; skill_view available. SKILL.md SHA-256 311367ff6b95605d668bd6eb6a2914356d048fd66bd02699e5fedb4332e2a191.
TypeScript installation succeeded: SAFE; source wshobson/agents/plugins/javascript-typescript/skills/typescript-advanced-types, revision 31c8c6b062bfdd68486c5af0792d050ea0157213, scan hash 5d2ee766b713cabe09919c901c75d309073452fbbb6ae07b616e2f2286deaa4d.
Installed path: C:/Users/rr126/AppData/Local/hermes/skills/rndm-development/typescript-advanced-types; both source files match staging; MIT notice preserved; skill_view available. SKILL.md SHA-256 c32101c65134d94ef1a3305ef486020b57be6408f97ed952c9c560e3fe04188d. Illustrative type snippets are not passing production tests; full typecheck remains mandatory.
Currents Playwright install FAILED: DANGEROUS / 24 findings; scan hash a2a737df68c331de7adc019730b5d88e75bc5e27936ee61154e9a986d543c6ff. Not installed. Tool explicitly forbids --force for this verdict; no override or alternate registration attempted. Searching Microsoft upstream instead.
Review rejected tauri-v2 at 35e7f7deae689e12b94f9c242b8f59efe0f66476: custom command ACL misinformation and mixed-version distribution/config examples. Accessibility at afa8da942115f2961fdbfa80807ea0b232ff6c00 is supplementary only, with an incorrect large-text contrast threshold (px vs pt); not yet installed.
Mindrally Tauri candidate rejected: mandatory Tailwind/ShadCN plus older APIs. dchuk Tauri docs have no verified license/README; held. Microsoft Playwright CLI and Apollo Rust reviews running.
Service-worker installed for narrow app-shell/lifecycle reference use, not drop-in example adoption: oakoss/agent-skills/skills/service-worker at 85e3a3919d9e0ec7f7302a5143ec4b3e66f5f6ad, version 1.0; C:/Users/rr126/AppData/Local/hermes/skills/rndm-development/service-worker. SAFE scan debff848df19f27e145345613aa4154d26c50d736ade2685f9e3cf33af804fcc. Two medium obfuscation flags inspected: ordinary VAPID base64 conversion, no hidden script; push remains out of scope.
All 7 source files byte-identical; skill_view available. SKILL.md SHA-256 44f4b06583c3172bb52efb1e84ff62a26fdf5b9b50a9041472c293d25f1607f2.
License: MIT explicitly declared by author oakoss in frontmatter; no full root notice supplied upstream, declaration/provenance retained; no independent legal clearance claimed.
Mandatory project scope: local app-shell precaching/offline navigation only; no CDN imports/cloud sync/push/automatic sibling-skill installs. Do not copy immediate reload, broad cache cleanup, manual queue/retry, or unhashed revision:null examples. Existing RNDM requirements prevail: dirty/save-failure blocks activation, coordinate tabs, wait for controlling before reload, namespace caches, preserve old-client assets and user data, test update/offline failure paths. This is scoped use of downloaded guidance, not a local replacement skill.
GitHub discovery API hit its anonymous rate limit; used public Git transport, no credentials. Extra Tauri source reviews: bobmatnyc framework guide mixes v1/v2 and asynchronous listener teardown races; Hamza guide mandates Rust persistence contrary to RNDM web-first boundary and holds a std mutex across await. Neither activated.
Earlier candidate reviews are complete with dispositions above. Dexie candidate lacks verified license. GitHub React container skill rejected for mandatory modern-library preferences; React migration skill has substantive incorrect class-default advice and is not accepted.
Vercel license hold resolved for local reference installation: pinned upstream README explicitly states MIT, matching skill frontmatter; no full standalone copyright notice supplied upstream, existing notices retained. README SHA-256 9429e781e3fb2f005e619b96fe18cdc59f8db38b619a4c98f0c46c86357e56a0.
React skill version 1.0.0, SKILL.md SHA-256 71ed7794962fa6e803ee83030517b5b93a9f70fbfeb431ec4535c5480a8d8355. SAFE scan 06c92a29e848b85ceb9b0367d4384f67c51c20b0013dd29679a3d5163e8a34b7. Scope: framework-neutral client React/JS rules only; no Next/server/analytics/SWR/component-kit recommendations, automatic async cancellation claims or compiled broken cross-links adopted. Prefer individual source rules; validate against installed React types.
Accessibility version 2.0, MIT notice preserved, SKILL.md SHA-256 267fb2a0707d6142f2871f22688203a42ba21291a2aa200fb740936e41362b5d. SAFE scan e636ffa40656ed9255d2514d98431400b005a359c4dde97aaee577bacf952be0. Use evidence-led semantic/keyboard audits only; source's px/pt contrast threshold is wrong. Use W3C normative criteria, not that table. Native dialog behavior must be tested including focus return; preserve RNDM dotted focus and avoid modern styling/blanket 44px sizing. No global axe installation executed.
Microsoft Playwright CLI: Apache-2.0 license preserved; SKILL.md SHA-256 1c4c34000f6102ee71fe91bf25351a221f7da37f48f2d556e1756f66e17d356f. SAFE scan 617614c55b5cef4bb5915cb3d634fbc210731413cc336ef73ae94eb155da6a63. Use isolated localhost sessions only; no user-profile attachment, credential extraction, broad browser cleanup, GitHub artifact publishing, or global/latest installs. Pin local test dependencies later. Frontmatter allowed-tools is not an approval grant.
Apollo Rust install blocked CAUTION at 02e1fc572a830921a7109d34b566289d05117389; scan hash afa80c73690c7817f7773adcd1c551e88db50d9c6bff22ab2d6674c1cf978312. Parent inspected flagged lines in chapters 04/05: Rust macro documentation/backticks, not shell execution; allowed-tools metadata grants no permissions here. No override applied; separate explicit approval required. Version 1.1.2, MIT; technical snippets remain advisory and must compile before use.
Tauri search: Epicenter source 55580b1df27a4f28a68d5a2a779f9ccf2d43b2ec is AGPL-3.0 and requires a sibling verification reference; not installed. Hypercore source 8455a663d036fa26e36762b6fdb3e5a33e4efec9 renamed its narrow skill to a broad multi-stack architecture suite; not installed as unrelated/overbroad. Tauri-specific coverage remains blocked.
