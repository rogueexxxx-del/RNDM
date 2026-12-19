# RNDM95 period-fidelity review

## Primary period references
Microsoft **Windows 95 Reviewers Guide**, chapter 3, preserved by dFPUG. Inspected the original screenshots, not modern recreation libraries:

```text
https://dfpug.de/loseblattsammlung/migration/whitepapers/Win95UI.htm
Figure 5 — Start menu: Win95UId.GIF
Figure 9 — Recycle Bin details: Win95UIh.GIF
Figure 14 — Explorer: Win95UIm.GIF
Figure 19 — Display Properties: Win95UIs.GIF
```

The images are reference material only. No Microsoft screenshot, icon or font asset is bundled with RNDM.

## Comparison
The gallery follows the references' flat navy captions, gray button face, square light/dark bevels, recessed white workspaces, compact menu rows, dotted focus/branch connectors, plus/minus branch boxes, raised column headers and simple status cells. There are no rounded cards, glass, modern component libraries or decorative transitions. New control screenshots must be checked against these same conventions before the engineering batch closes.

## Explicit differences and boundaries
- Arial is the specification's permitted fallback; no unlicensed MS Sans Serif font is copied.
- Details header/row actions have a **24px minimum**, rather than reproducing the reference's denser spacing exactly. This meets automated pointer-target checks without suppressing rules. The user explicitly accepted the disclosed density and current styling.
- Small screens stack the same classic tree/details panes instead of substituting a contemporary mobile interface.
- The file chooser may access only user-selected local files. It must not pretend to browse arbitrary drives. The operating system's native picker remains outside the web application's styling control.
- Taskbar/Start controls in the component gallery navigate actual gallery panels. Multiple windows, desktop session management and persistence belong to later gates.
- Original RNDM SVG/CSS marks replace Microsoft artwork.

## Sign-off
Engineering checks are complete: final build/lint, 50 unit tests and 31 Chromium tests passed. The System, local-file dialog, completed progress and upward Start menu screenshots were inspected; the final comparison run did not regenerate them.

The earlier unanswered styling form is superseded by the user's explicit approval: "i approve it, continue". The disclosed 24px details-density choice and current Win95 styling are accepted. Manual screen-reader/wider browser review remains separate from automated axe results.
