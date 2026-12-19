# RNDM — guides

Practical, step-by-step guides for a help or docs section. Each step uses the labels a user actually sees in the app. Commands are verified against the web repo's `README.md` and `package.json`, and the native shell's `README.md` and `scripts/build.ps1`.

---

## 1. Install and start RNDM

RNDM ships as a Windows desktop app. The current build is a per-user installer plus a portable single-file executable. Requirements: 64-bit Windows 10 version 1809 or later and the Microsoft Edge WebView2 Runtime.

**Install for your user**
1. Run the RNDM setup program (`RNDM-Setup-1.0.0.exe` in the current build; download link: `[RNDM_DOWNLOAD_URL]`).
2. Follow the wizard. The installer is per user: no administrator password, installs to `%LOCALAPPDATA%\Programs\RNDM`, adds a Start Menu shortcut, and offers a desktop shortcut.
3. Launch RNDM from the Start menu or the desktop shortcut.
4. If the Microsoft Edge WebView2 Runtime is missing, RNDM shows a message and closes. Install the runtime, then start RNDM again. Windows 11 includes it.
5. To install silently: `RNDM-Setup-1.0.0.exe /VERYSILENT /SUPPRESSMSGBOXES /NORESTART`.

**Portable option**
`release\publish\RNDM.exe` in the `RNDM` shell folder is a self-contained single file. Run it without installation. It still needs the WebView2 Runtime and keeps its data in `%LOCALAPPDATA%\RNDM`.

**Remove the app**
Use Windows Settings → Apps → RNDM. Uninstalling removes the program and the extracted interface cache, and keeps your saved work in `%LOCALAPPDATA%\RNDM`.

**Run from source (development)**
The interface lives in `RNDM_Hermes_Pack`; the Windows shell lives in the sibling `RNDM` folder.

- Web development:
  1. In `RNDM_Hermes_Pack`, install dependencies: `npm ci --ignore-scripts`
  2. Start the dev server: `npm run dev`
  3. Open `http://127.0.0.1:4173/`. The server binds to loopback only. The standalone component gallery is at `http://127.0.0.1:4173/gallery`.
- Browser production preview (needed for the browser offline shell):
  1. `npm run build`
  2. `npm run preview -- --port 4174 --strictPort`
  3. Open `http://127.0.0.1:4174/` once while online so the offline shell installs.
- Native desktop build:
  1. Requirements: Node 22.12 or newer, .NET 9 SDK, Inno Setup 6, and the WebView2 Runtime.
  2. From the `RNDM` folder: `powershell -ExecutionPolicy Bypass -File scripts\build.ps1`
  3. Outputs: `release\publish\RNDM.exe` (portable) and `release\RNDM-Setup-1.0.0.exe` (installer). Options: `-SkipWeb` reuses `web.zip`, `-SkipInstaller` stops after `RNDM.exe`, `-WebRepo <path>` points at a moved web checkout.
- Checks, from `RNDM_Hermes_Pack`:
  - `npm run check` (Biome), `npm run build`, `npm test` (unit tests)
  - Optional browser suites: `npm run test:e2e`, `npm run test:offline`, `npm run test:matrix`
  - Playwright browsers are needed once: `npm exec --no -- playwright install chromium`

**Note:** the Windows app, the dev server (port 4173) and the preview (port 4174) have separate storage. Export a `.rndm` archive or note backup to move work between them.

---

## 2. Save and reopen a Scratchpad

1. Choose **Start → Scratchpad**, or double-click the Scratchpad shortcut on the RNDM desktop.
2. Type your text.
3. **File → Save**. This writes the document. Nothing is saved automatically.
4. Close the window, or quit and restart RNDM. Windows open blank again.
5. **File → Open** and pick the saved document by title and timestamp.
6. To keep a copy before changing the original, use **File → Save as**. It writes a new document.

**If two windows or tabs edited the same note:** the second save is rejected as a revision conflict and your draft stays in the window. Use **File → Save as** to keep the draft as its own document.

**Closing with unsaved text:** RNDM asks first. **Cancel** keeps the window. **Discard** closes it.

---

## 3. Export and back up your work

Each app has its own exports under **File**. Exports write real files to your computer; they are separate from saving inside RNDM.

In the Windows app, file exports open a native **Save export** dialog and write where you choose. In the browser build, exports download to the browser's downloads folder.

**Scratchpad**
- **File → Export backup** saves `<title>.rndm-note.json` from the last saved version.
- **File → Import backup** validates the file and creates a new document.

**BRIEF**
- **Export Markdown**, **Export JSON**, **Export PNG** (challenge card), **Export PDF (rasterized)**, or **Print**.
- If a brief is too long for a PNG card, RNDM rejects the PNG and tells you to use PDF. Your text stays in the editor.

**WORD**
- **Export TXT**, **Export CSV**, **Export JSON**, or **Edit → Copy results**.
- CSV cells that start with a formula character are prefixed so spreadsheets do not execute them.

**COLOR**
- **Export JSON**, **CSS**, **SVG**, **PNG**, **GPL** or **ASE**.

**GRID**
- **Export SVG**, **PNG**, **PDF**, **CSS** or **JSON**. The CSS includes the responsive option when it is enabled.

**TYPE**
- **Export SVG**, **PNG**, **PDF**, **CSS**, **tokens** (JSON) or **JSON**. Fonts are referenced by family name, never embedded.

**FORM**
- **Export SVG**, **PNG**, **PDF** or **JSON**.

**What "rasterized" means:** PDFs from RNDM are images of the document. They look right and print at page size, but the text cannot be selected or searched and no fonts are embedded. Keep Markdown or JSON when you need editable text.

---

## 4. Manage projects and portable archives

1. Choose **Start → Projects**, or double-click the Projects shortcut on the RNDM desktop. The list shows every saved snapshot.
2. **New project** saves the current Scratchpad text as a note snapshot.
3. **Open** on a row reopens that snapshot in its own app. Edits are not written back to the snapshot; saving makes a new one.
4. **Export** saves the snapshot as `<title>.rndm`. In the Windows app, choose where to save it; in the browser build it downloads.
5. **File → Import project** and choose a `.rndm` file. RNDM validates it and imports it as a new copy with new IDs.
6. **Storage → Storage status** shows estimated usage and quota and offers a persistent-storage request.
7. **File → Refresh** rereads the list.

**If an import fails:** the error is shown and nothing is written. Common causes are a compressed archive, an archive containing boards, image blobs or fonts, or a corrupt file. RNDM does not skip unsupported parts silently.

**If storage is full:** the save fails with an error and your open draft is kept. Export what you have, then remove what you no longer need.

---

## 5. Use seeds and locks to iterate

1. Open any generator (BRIEF, WORD, COLOR, GRID, TYPE, FORM) from the RNDM desktop or the Start menu.
2. Press **Generate** once. A fresh seed is created each time.
3. Find a part you like and edit it, or tick its **Lock** box. Edited fields lock themselves.
4. Press **Generate** again. Locked fields stay; the rest change.
5. To repeat an exact result, tick **Lock seed**. To reuse a specific seed, type it into the Seed box; typing enables the lock.
6. Click an entry in **History** to put that run back in the editor. BRIEF, COLOR and WORD show the latest twenty runs.
7. **File → Save** when a run is worth keeping. Saving makes a new snapshot.

**TYPE: derive a seed from a phrase**
1. In TYPE, type up to 200 characters into the **Seed Generation** box.
2. Press **Generate Seed**. RNDM hashes the phrase locally into a seed written `prompt:<number>`, fills the Seed box and locks it.
3. Press **Generate** to pair the fonts with that seed.
The same phrase always produces the same seed. This is a local hash, not AI; the phrase is not sent anywhere or interpreted.

**Reading a seed:** new seeds look like three words. They are unique within the open window's history, not across the world. A seed you type is kept exactly as typed; a seed derived from a phrase starts with `prompt:`.

---

## 6. Move a COLOR palette into BRIEF

1. Open **COLOR** from the RNDM desktop or the Start menu and generate or edit a palette.
2. Lock any swatches you want to keep.
3. Choose **Send to BRIEF**.
4. A BRIEF window opens with the palette filled in and locked.
5. Choose a mode and discipline, press **Generate**. The palette stays; the rest of the brief generates around it.
6. To change the palette later, edit it in COLOR and send again, or unlock the palette field in BRIEF.

If the harmony you chose in COLOR cannot satisfy your locked swatches, COLOR reports the conflict before you send. Fix it there first.

---

## 7. Use WORD names in BRIEF

1. Open **WORD** from the RNDM desktop or the Start menu and generate a list in one of the nine modes.
2. Filter by length, syllables, include, exclude or tone if the list is too broad.
3. Edit a result you like. It locks in place.
4. Click **Send to Brief** next to the name you want.
5. A BRIEF window opens with that name in the name field, locked. Press **Generate** to fill the rest of the brief.

Send to Brief uses the selected or edited name. If you can't find the button, select a result in the list first.

---

## 8. Work offline

**Windows app**
1. Install and open RNDM. It does not need a connection: the interface is embedded in the app and your work is stored on your PC.
2. Turn off Wi-Fi or unplug the network. Generation, saving, Projects and exports all continue to work.
3. Updates come with a newer build: run the new installer or replace the portable `RNDM.exe`. Your saved work stays in `%LOCALAPPDATA%\RNDM`.

**Browser preview**
1. Build and start the production preview (guide 1). Offline install does not work on the development server.
2. Visit `http://127.0.0.1:4174/` while online. The status line reports that the app shell is available offline.
3. Turn off the network and reload. RNDM boots and your saved documents open.
4. Keep working: generation, saving, Projects and exports all run locally.
5. When an update is waiting, RNDM says so. Save your work and close every RNDM tab; the update applies next time you open it.

**Remember:** storage is separate for the Windows app, the dev server and the preview. Export a `.rndm` or `.rndm-note.json` if you need to move work between them.

---

## 9. Keyboard and accessibility basics

- **Move through controls** with Tab and Shift+Tab. Focus is shown with a dotted outline.
- **Menus** open with Enter or Space, arrow keys move through items, Escape closes them and returns focus.
- **Lists and combo boxes** take arrow keys, Home and End, and typeahead. Enter or Tab commits a value; Escape cancels.
- **Dialogs** keep focus inside until you close them, then return focus to the control that opened them.
- **Context menus** open with Shift+F10 as well as right-click where they exist.
- **Unsaved-work dialogs** need a clear choice: Cancel keeps the draft, Discard closes, and focus returns correctly either way.
- **Small screens:** on narrow viewports in the browser build windows open maximized and keep the same controls. The Windows app has a minimum window size of 720 × 520.
- **Windows app:** browser shortcuts such as F5 and zoom are disabled. Use the in-app View menu for scale. Links to other sites open in your default browser.
- **Screen readers:** controls carry roles and labels, and the interface is checked with automated WCAG A/AA audits in Chromium, Firefox and WebKit. That is not a full manual conformance certification; report anything that blocks you.

---

## 10. Reopen a saved creative document

1. Open **Projects** from the RNDM desktop or Start menu.
2. Find the snapshot by title and time.
3. Press **Open**. The module opens with the saved inputs, locks, seed and output.
4. Generate again if you want to vary it. The snapshot itself does not change.
5. Press **File → Save** to store the new version as another snapshot.

For TYPE, imported fonts are not stored. Reimport the font file after reopening; the document keeps the family name and marks the font as missing until you do.

---

## 11. RNDM on the Windows desktop

- **Shortcuts inside RNDM:** the RNDM desktop has shortcuts for Scratchpad, Projects, BRIEF, WORD, COLOR, GRID, TYPE and FORM. Double-click one, or select it and press Enter. The Start menu lists the same apps.
- **One running copy:** launching `RNDM.exe` again brings the existing RNDM window forward instead of opening a second copy. Inside that window, up to twenty document windows can be open at once.
- **Window memory:** RNDM remembers its size, position and whether it was maximized between launches.
- **File dialogs:** exports and backups open a native **Save export** dialog. Choose a folder and file name; if the file cannot be written, RNDM shows the reason.
- **Links:** web links open in your default browser and cannot navigate the app frame away from RNDM.
- **Updates:** there is no auto-update. Install a newer build over the old one. Uninstalling keeps your saved work in `%LOCALAPPDATA%\RNDM`.
