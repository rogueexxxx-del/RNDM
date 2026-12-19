# RNDM — FAQ

Seventeen questions, answered from the shipped code and project docs. If an answer is not backed by the project, it says so instead of guessing.

---

**1. What is RNDM?**
A Windows desktop app with six generators (BRIEF, WORD, COLOR, GRID, TYPE, FORM) and two organizers (Scratchpad, Projects) inside a Windows 95 style shell. It installs on your PC, runs offline, and is built to give you starting conditions, not finished work.

**2. What does it cost?**
Not stated. The project contains no pricing, no store and no checkout, and there is no public download page yet. Don't put a price on the site until that decision is made. "Free" is not a verified claim either.

**3. What platforms does it run on?**
64-bit Windows 10 version 1809 or later, with the Microsoft Edge WebView2 Runtime. Windows 11 includes the runtime; on other PCs RNDM shows a message if it is missing. There is a per-user installer and a portable single-file `RNDM.exe`. There is no macOS, Linux or mobile build. The same interface also runs as a browser build for development and preview in Chromium, Firefox and WebKit.

**4. Do I need an account or an internet connection?**
No account. No login. The Windows app works offline from the first launch: its interface is embedded in the app and its data stays on your PC. The browser preview installs its offline shell after one visit while online. Saving, generating and exporting all work offline.

**5. Where is my work stored?**
In the Windows app, in RNDM's local profile at `%LOCALAPPDATA%\RNDM` (the WebView2 profile holds the databases; `settings.json` holds window position and size). Saved documents survive restarts and app updates. Uninstalling removes the program and extracted interface files but keeps that folder; delete it by hand for a full wipe. Nothing is sent to a server. In the browser build, data lives in IndexedDB tied to the address and browser profile, and clearing site data or browser eviction can remove it. Projects → Storage → Storage status shows estimated usage. Export `.rndm` or `.rndm-note.json` backups for anything you care about.

**6. Does RNDM use AI?**
No. There is no model, no API key and no AI service. The generators are deterministic code with local word lists and rule sets. TYPE's Seed Generation turns the phrase you type into a numeric seed using a local FNV-1a hash; it does not understand or interpret the phrase. Several roadmap ideas in the docs mention AI; none are implemented, and nothing AI-related should appear on the site.

**7. Is anything uploaded or tracked?**
No. RNDM makes no network requests of its own at runtime and includes no analytics or telemetry. Local images you sample in COLOR are read inside the app and never uploaded. Links to other sites open in your default browser only when you click them.

**8. Why does it look like Windows 95?**
Because that shell is the chosen design. The windows, menus, buttons, taskbar, dialogs and icons are built with original CSS and pixel assets, not copied from Microsoft and not a Windows emulator. The Windows app carries that interface in its own native window and taskbar icon. It is a deliberate interface, not a theme or a gimmick. Nothing in the artwork is restricted to that palette.

**9. Can I use my own fonts?**
In TYPE, yes. Import TTF, OTF, WOFF or WOFF2 files up to 8 MiB (16 files and 32 MiB per window). Imported fonts stay in that window for the session: saves and exports store font names and metadata, not font bytes, so reimport after reopening. SVG and CSS reference family names without outlines or embedded fonts; PNG and PDF are rasterized and can differ for variable fonts. WOFF and WOFF2 files load but their axes are not read. Font licensing is your responsibility.

**10. How usable are the exports?**
It depends on the format. In the Windows app, file exports open a native Save export dialog; in the browser build they download. Markdown, JSON, TXT, CSV, CSS, design tokens, GPL and `.rndm` archives are text and open in other tools. SVG from COLOR, GRID, TYPE and FORM is vector, though TYPE SVG keeps text as family references rather than outlines. PNGs are raster. Every PDF RNDM produces is rasterized: an image of the document, with no selectable text and no embedded fonts. Long BRIEF exports are capped at 50,000 characters and 20 pages, and a BRIEF PNG card cannot exceed 4096 px tall. ASE export is RGB only, with no ICC profile, and Adobe desktop import has not been verified.

**11. What is the difference between `.rndm` and `.rndm-note.json`?**
`.rndm` is a portable project archive exported from Projects: a ZIP with a manifest, assets, experiments and checksums. `.rndm-note.json` is a Scratchpad note backup, capped at 128 KiB. Both import as a new copy and never overwrite existing work. Either can move work between the Windows app and a browser build, or between PCs.

**12. Can a `.rndm` archive contain anything?**
No. It is an uncompressed ZIP STORE archive with a manifest and checksummed entries. Compressed archives are rejected, and boards, image blobs and font files are not supported, so archives containing them are refused rather than partly imported.

**13. Why can't I find FRAME, CHAOS, BOARD or ARCHIVE?**
They are not available. FRAME and CHAOS exist only as unfinished parameter modules in the repository with no window or interface. BOARD and ARCHIVE have not been built. Projects handles saved snapshots and portable archives; there is no separate Archive app and no board canvas.

**14. Are the generated names safe to use commercially?**
WORD does not check trademarks, domains or availability, and it works in English only. Its syllable count is an estimate. Treat results as starting points and run your own checks before you use a name.

**15. If I press Generate with the same seed, do I get exactly the same result?**
Yes, for the same seed, inputs and engine version. That is what the seed is for. A later engine version may produce different output from the same seed; older saved results stay as they were, and upgrades between versions are explicit. New seeds are readable three-word names, unique within the open window's history rather than worldwide. A seed you type yourself is used exactly as written. A seed derived from a phrase in TYPE also repeats: the same phrase gives the same seed.

**16. Can I move my work to another PC, or between the Windows app and a browser?**
Yes, by exporting it. Save a `.rndm` archive from Projects, or a `.rndm-note.json` backup from Scratchpad, and import it on the other side. Imports land as a new copy. Storage does not sync or move on its own: the Windows app, the development server and the production preview keep separate data.

**17. How do I install or remove RNDM, and what happens to my work?**
Run the per-user RNDM installer. It needs no administrator password, installs under `%LOCALAPPDATA%\Programs\RNDM`, and adds Start Menu and optional desktop shortcuts. The portable `RNDM.exe` needs no installation. To remove the app, use Windows Settings → Apps → RNDM or the uninstaller. Uninstalling removes the program and the extracted interface cache but leaves saved documents and settings in `%LOCALAPPDATA%\RNDM`; delete that folder by hand for a full wipe. Reinstalling keeps your work.
