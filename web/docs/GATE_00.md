# Gate 00 — RNDM95 controls

Status: PASSED. Engineering evidence is recorded below. User explicitly approved the current styling and requested continuation: "i approve it, continue". The disclosed 24px details density is accepted; Gate 01 is now authorized.

## Implemented and exercised
- npm workspaces: web app + independent RNDM95 component package.
- Native semantic buttons: raised/default/pressed/disabled; dotted keyboard focus.
- Keyboard-operated tabs: arrows, Home/End, roving tab stop, linked panels; panel-local draft state retained while switching.
- Native modal: inert background, explicit Tab/Shift+Tab wrap, Escape, close/OK and opener focus restoration.
- MenuBar95: keyboard and pointer menus, nested submenus, radio/checkbox commands, disabled items, separators and viewport-aware popup placement. Gallery commands actually reset settings, change scale/grid and open About.
- ContextMenu95 reuses the same menu engine. Preview right-click/Shift+F10 commands change grid/orientation or reset only preview settings, preserving document fields. Portals use the nearest native dialog when applicable and compensate for host/interface zoom. Disabled-only popups remain keyboard dismissible; outside clicks do not steal focus.
- TitleBar95 provides original pixel caption icons, active/inactive styling, optional system menu and caller-owned minimize/maximize/restore/close callbacks. Unwired buttons are omitted. Gallery title and About dialog use it; About Close/system-menu actions are functional. The current onMaximize callback toggles maximize/restore; real window management remains gate 01.
- Minimal default copy: no decorative slash captions, repeated branding, build badges, slogans or instructional paragraphs. Help/About contains brief version/author information; no unnecessary Information tab.
- Text, multiline, numeric, read-only and disabled fields; validation and status feedback.
- ComboBox95 replaces the browser-native scale dropdown: owned square popup, active-descendant keyboard navigation, disabled-item skipping, typeahead, commit/cancel and focus behavior. Disabling an open combo cancels it rather than reviving the popup when enabled again.
- SpinBox95 replaces browser-native spinner chrome while retaining a real number input, browser range/step semantics and custom arrow buttons. Empty drafts remain empty instead of being coerced to zero; invalid typed values remain editable until validation.
- Tabs95 supports controlled selection. Applying invalid settings from another panel reveals General before focusing the invalid field, without unmounting drafts.
- ListBox95 replaces native visible-list chrome. Single selection drives the actual shape preview; one tab stop, active-descendant semantics, pointer/arrow/Home/End selection, disabled-item skipping and repeated-letter/multi-character typeahead. Navigation resets the search prefix; empty/disabled lists emit no selection changes.
- TreeView95 adds expandable branches, original folder/leaf marks, dotted connectors, roving focus, keyboard navigation/typeahead and controlled selection. Focusable rows own child groups explicitly so their visible labels stay scoped to the node, not its entire subtree.
- ListView95 adds semantic native-table details, classic raised sortable headers, stable numeric/string sorting without mutating input, row selection and sorted keyboard navigation. Headers and row actions use a 24px minimum to pass pointer-target checks; exact period-density approval remains pending.
- SplitPane95 adds controlled, bounded first-pane percentage sizing, keyboard arrows/Home/End, pointer capture/drag and disabled behavior. Views uses vertical division on desktop and horizontal division on small scaled screens. Pane ratio and tree expansion survive tab switches.
- Views is a real catalog of the existing Blocks/Stripes/Steps preview primitives: tree filtering and table selection update the General preview. It does not fabricate a saved-file list or claim ARCHIVE/storage exists.
- Checkbox, radio, slider, visible list selection, grid/shape preview driven by real input.
- Palette tokens, system Arial fallback, original 16/32-pixel SVG monogram.
- Responsive desktop/small layout and 100/125/150/200-percent interface scaling without horizontal page overflow across both panels; nested menus fit the small viewport at 200 percent.
- Local runtime assets only; controls remain usable after the network is disabled.
- ScrollArea95 replaces tree/details native scroll chrome with real wheel/touch scroll viewports, square arrows, draggable thumbs, track paging and keyboard ranges. Scrollbar track is the range widget; arrow buttons are siblings, avoiding nested interactive controls. Real overflow, keyboard/drag and open-scrollbar axe checks pass.
- Toolbar95 uses roving native buttons, original pixel SVG icons, separators and pressed/disabled states. Owned pale-yellow Tooltip95 supports focus/hover/Escape, preserves refs/descriptions and compensates host/interface zoom.
- ProgressBar95 uses clipped navy segments and real FileReader byte progress in System. FileDialog95 passes an actual user-selected File; Open/Cancel, stale-selection reset and focus restoration work. The gallery reads locally in memory with a 32 MiB specimen limit and does not upload or import a project.
- Taskbar95/Start execute actual panel commands, show pressed tasks and open the Start menu upward. They are gallery primitives, not a window manager. StatusBar95 supports separately updated recessed cells with one live message. Dialog95 accepts a custom action footer rather than forcing an unrelated OK action.
- The System panel integrates these controls; default panels remain free of slogans and instructional clutter. System/file-dialog/tooltips fit 100/125/150/200% at 390px. No new dependencies or remote runtime assets were added.

## Verified output
- `npm run check`: Biome passes without warnings/errors.
- `npm run build`: strict TypeScript check + production Vite build pass.
- `npm test`: 50 tests pass in 19 files, including all new primitive modules and custom modal/status action contracts.
- `npm run test:e2e`: 31 Chromium tests pass. Includes actual local-file reading/byte progress, Open/Cancel/focus, upward Start menu navigation, real custom-scrollbar keyboard/thumb movement, open-scrollbar axe, every System/file-dialog/tooltip scale, existing control interactions and non-updating visual comparisons.
- `npm audit --omit=dev`: zero reported vulnerabilities in the current production dependency tree; not a comprehensive security guarantee.
- Automated axe checks returned no A/AA violations on current panels, open combo/menubar/context/system popups and modal; manual screen-reader/conformance review is not complete.
- Desktop and small baselines were created, inspected and then re-tested without updating them. These are regression references, not proof of period-fidelity approval.
- Regressions caught and fixed: mobile scaled tab overflow; native-dialog Tab wrap; tab-switch draft loss.
- Further regressions caught and fixed: empty numeric drafts becoming zero, disabled combos reopening unexpectedly, and invalid fields staying hidden behind another tab.
- Initial jsdom 31 required newer Node than the host; pinned compatible jsdom 27.4.0 instead. No machine-wide Node update performed.

## Baselines
`tests/e2e/verification.spec.ts-snapshots/gallery-desktop-chromium-win32.png`
`tests/e2e/verification.spec.ts-snapshots/gallery-small-chromium-win32.png`
`tests/e2e/verification.spec.ts-snapshots/gallery-menu-chromium-win32.png`
`tests/e2e/verification.spec.ts-snapshots/gallery-combo-chromium-win32.png`
`tests/e2e/verification.spec.ts-snapshots/gallery-context-chromium-win32.png`
`tests/e2e/verification.spec.ts-snapshots/gallery-titlebar-chromium-win32.png`
`tests/e2e/views.spec.ts-snapshots/primitive-views-desktop-chromium-win32.png`
`tests/e2e/views.spec.ts-snapshots/primitive-views-small-chromium-win32.png`
`tests/e2e/gate00.spec.ts-snapshots/system-controls-desktop-chromium-win32.png`
`tests/e2e/gate00.spec.ts-snapshots/system-controls-small-chromium-win32.png`
`tests/e2e/gate00.spec.ts-snapshots/local-file-dialog-chromium-win32.png`
`tests/e2e/gate00.spec.ts-snapshots/loaded-progress-start-chromium-win32.png`
Baselines reflect the requested copy cleanup and custom control chrome. Desktop/small/menu baselines were updated for the custom list, inspected and then passed a non-updating comparison run; the combo baseline remains unchanged.
Only regenerate baselines for reviewed intentional visual changes, not to conceal regressions.
Context/titlebar baselines were added and inspected, then passed non-updating comparisons. Existing baselines were not regenerated for this batch.
The subsequent Views batch adds desktop/small specimens and intentionally updates visible tab chrome in older images. Views images were inspected and the final full-suite comparison passed without regeneration.

## Gate exit

- All named Gate 00 primitive categories are implemented and exercised. The final strict build, lint, unit suite and browser suite pass; snapshots were compared without regeneration in the final run.
- Original Microsoft Windows 95 Reviewers Guide figures 5/9/14/19 were visually inspected. Sources, comparisons and explicit differences are in `docs/PERIOD_FIDELITY.md`; no reference artwork was bundled.
- **Visual acceptance granted:** after inspecting instructions and the review preview, the user explicitly approved the current styling and continuation. This supersedes the earlier unanswered form and includes the disclosed 24px details-row spacing.
- Wider browser/screen-reader/forced-colors review remains separate; browser matrix/performance budgets are due by gate 02. Automated axe is not full conformance certification.

## Boundaries
This is a live component specimen, not a random-generation engine, desktop shell or saved project editor. Settings are session state only. Network-disabled interaction was tested AFTER page load; cold offline reload/service-worker installation remains gate 02. Do not claim those features implemented. Arial is the explicitly permitted fallback, not a bundled bitmap font. No proprietary Microsoft assets are included.
Tree/details overflow uses the custom ScrollArea95. Details selection is single-item, columns are fixed-width and there is no virtualization; do not claim a complete Explorer/ARCHIVE implementation. Task switching in this gate is gallery-panel navigation. No shell, saved projects or cold offline reload are implied by Gate 00. The disclosed visual density is user-approved.
