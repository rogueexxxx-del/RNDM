# Window focus and caption targets

## Window focus restoration
1. Keep window DOM order stable and express stacking with z-index. Keep minimized content mounted so its editor state survives.
2. On focus capture, remember actual document controls. Exclude native dialog descendants, titlebar buttons and menu/menubar controls; otherwise Cancel or Minimize can replace the editor's saved focus target with transient chrome.
3. On window activation or restore, do nothing if a modal dialog is open or focus is already inside the active window. Otherwise try the remembered control, the document's initial-focus element, then the system-menu button.
4. Before focusing a candidate, require that it is connected, belongs to this window, has visible layout, is not disabled and is not beneath hidden/inert content or a closed native dialog. A mounted closed-dialog input can remain connected indefinitely.
5. Exercise the sequence in a real browser: type in the editor, open Save, Cancel, activate another window, restore through the taskbar, and verify that the editor is focused. Also verify system-menu Move/Size, arrow-key geometry changes, Enter commit and Escape rollback.

## Classic caption accessibility
Keep original glyphs, bevels and face dimensions when spacing alone can resolve target-size findings. For an adjacent 16x14 caption group, a shell-scoped 8px flex gap was sufficient in the tested layout; preserve any existing close-button separation and inspect the resulting titlebar.

Run the full unfiltered WCAG-tagged axe check at the rendered size. Audit the integrated shell rather than only a close-only dialog, because neighboring caption buttons change the target-spacing calculation. Do not hide controls from accessibility APIs or filter findings to obtain a pass. Document intentional spacing changes; audit results are not a full conformance claim or automatic fidelity approval.

## Desktop shortcut activation
When pointer single-click selects an icon and double-click launches it, retain a launch path for native keyboard and assistive-technology button activation. A click event with detail 0 can distinguish keyboard/programmatic activation from pointer selection. If an explicit Enter handler launches the app, prevent its default click to avoid double launch. Ordinary buttons should rely on native Enter/Space behavior instead of adding duplicate key handlers. Test Space separately; testing only Enter misses a common regression.
