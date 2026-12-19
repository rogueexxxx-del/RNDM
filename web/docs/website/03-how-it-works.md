# RNDM — how it works

Copy for a "How it works" page. It explains the mechanics a user actually meets in the Windows app: seeds, locks, replay, hand-offs, saving, storage and offline. Written to be read in one pass, not skimmed as a feature list.

---

## The idea in one paragraph

RNDM generates starting conditions, not finished answers. A brief, a name, a palette, a grid, a pairing, a form: each one comes from a seed, and the seed decides everything the tool proposes. Change the seed and you get a different proposal. Lock the seed and you get the same one again. Edit a field you like and that field stops moving. The point is to give you something concrete to react to, and to let you keep the parts that are working while everything else keeps changing.

---

## Seeds

Every generator runs on a seed. A seed is a short string, and the same seed with the same inputs and the same engine version produces the same result every time. Nothing is random in the "ask the server" sense: the randomness is a deterministic stream computed locally from the seed.

When you press Generate, RNDM makes a new seed. New seeds are readable three-word names so you can recognise them in a list. If you type your own seed, it is used exactly as written. A seed you type or save is never renamed later.

TYPE has a second way to set a seed. Type a phrase into **Seed Generation** and press **Generate Seed**. RNDM hashes the phrase locally with FNV-1a into a seed written `prompt:<number>` and locks it. It does not use a model or interpret what the phrase means; it only turns the text into a repeatable number. Press Generate to pair the fonts with that seed.

Same inputs plus same seed plus same version equals same output. That is the whole contract. It is also why RNDM stores the result next to the inputs and versions, not the seed alone: a later engine version may produce different wording from the same seed, and RNDM keeps your old result as it was. Upgrades between engine versions are explicit, never silent.

---

## Generate and Lock

The control you will use most:

- **Generate** makes a fresh seed and a new result.
- **Lock seed** repeats the seed that is currently in the box. Typing a seed into the field enables this lock.
- **Field locks** work separately. Edit a field and it locks itself, so the next Generate keeps your text and only moves the unlocked fields. You can also lock a field without editing it.
- **History** lists recent runs in the panel (BRIEF, COLOR and WORD show the latest twenty). Click one to restore it to the editor. It does not pin your next unlocked Generate; if you want to keep it, lock the seed or Save.

An example: you like the audience and the constraints in a brief but not the concept. Lock those two fields, press Generate, and only the rest changes. You keep what you chose and let the generator work on the parts you don't care about yet.

Determinism is per engine version. A COLOR palette from the first generator version always replays under that version; upgrading to the current version is a deliberate step. The same rule applies to BRIEF and GRID stores.

---

## Passing work between apps

Two hand-offs exist:

- **COLOR → BRIEF.** Build or edit a palette, then choose Send to BRIEF. A BRIEF window opens with that palette in its palette field, locked. Generate in BRIEF and the palette stays put while the rest of the brief is generated around it.
- **WORD → BRIEF.** Select or edit a name in WORD, then Send to Brief. A BRIEF window opens with the name locked.

Both hand-offs create a real window of the target app. Nothing is copied through a clipboard, and nothing leaves your machine.

---

## Saving is explicit

RNDM does not autosave documents. File → Save writes the current document as an immutable snapshot in Projects and records the inputs, locks, seed and output with it. Saving again creates a new snapshot; existing snapshots are not overwritten. This is separate from exporting a file.

Two related commands matter:

- **Save as** writes a separate copy with a new ID. It is also the way out of a revision conflict when the same document was saved from two windows or tabs: the conflicting draft is kept and Save as saves it as its own document.
- Closing a window with unsaved edits asks first. Cancel keeps the window and the draft; Discard closes it.

A newly opened window starts empty on purpose. Reopen what you were working on from File → Open in Scratchpad or from Projects.

---

## Projects and snapshots

Projects is the list of everything you saved. A snapshot holds the document and its experiment record: module, engine version, dataset version, seed, inputs, locks, output and parent link. Opening one restores the document in its own app, with its history and locks.

Projects also takes a **New project** action, which saves the current Scratchpad text as a note snapshot. That is the simplest way to get a note into the project list.

New snapshots get new identifiers; nothing is silently overwritten or pruned. Large libraries are bounded, and the app tells you when a limit is reached rather than dropping records.

---

## Portable archives: `.rndm`

Any project in Projects can be exported as a `.rndm` file. It is a ZIP archive containing a manifest, the project record, its assets and its experiments, with CRC-32 and SHA-256 checksums.

On import, RNDM validates the archive before writing anything: schema, file paths, sizes, MIME types, checksums and references, including protection against path traversal and archive bombs. It imports into staging and commits only if everything checks out. Valid imports become a new copy with fresh IDs, so an import can never overwrite a project you already have.

An important limit: the format is ZIP STORE, uncompressed. Compressed ZIP variants are rejected with an error, and boards, image blobs and font files are not part of the archive. Those are refused explicitly rather than skipped.

Use `.rndm` files to move saved work between PCs, between the Windows app and a browser build, and as backups independent of local app storage.

---

## Note backups: `.rndm-note.json`

Scratchpad has its own, smaller backup format. File → Export backup saves the clean saved note as a `.rndm-note.json` file (in the Windows app, through the native Save export dialog). File → Import backup validates that file and creates a new document with its own ID, never overwriting the original.

Note backups are capped at 128 KiB, and export requires a clean, saved document. This is separate from the `.rndm` project archive.

---

## Local-only storage

All documents live on your PC. In the Windows app they sit in RNDM's local profile at `%LOCALAPPDATA%\RNDM`: the WebView2 profile holds the databases and cache, and `settings.json` holds the window position and size. Nothing is sent anywhere: RNDM makes no network requests of its own at runtime, and there is no server, no account system, no telemetry and no AI service. Links to other sites open in your default browser only when you click them.

Restarts and app updates keep the profile. The Windows uninstaller removes the program and the extracted interface cache but deliberately leaves `%LOCALAPPDATA%\RNDM`; delete that folder by hand for a full wipe. Keep exported backups as the reliable copy: disk cleanup or manual deletion removes data, and RNDM cannot guarantee storage. Projects → Storage → Storage status shows estimated usage and quota.

Scratchpads and the project store are separate databases on the same local origin, `https://rndm.local`. The browser build keeps the same data in IndexedDB for its own address and profile; clearing site data, using a different profile, or browser eviction can remove it.

---

## Offline in the Windows app and the browser preview

RNDM never needs a connection to generate, save or export. How the files reach you differs by build.

**Windows app.** The interface bundle is embedded in `RNDM.exe`, unpacked into `%LOCALAPPDATA%\RNDM\web`, and served from the private local address `https://rndm.local`. There is no service worker and no first visit online. It works offline from the first launch. Because the address never changes, saved work and window layout survive app updates. New versions arrive as a new installer or portable `RNDM.exe`; run it over the old build.

**Browser preview.** The production build is a web app with an offline shell. A service worker precaches the app shell, the bundled code and the datasets. Visit the production preview once while online and the shell installs. After that, fresh pages can open with no connection and saved work reopens normally. Updates install in the background but wait until every RNDM tab is closed before taking over; nothing reloads under your unsaved work. A failed install leaves the existing shell and caches intact. Only the production preview registers the service worker, not the development server, and development and preview are different addresses with separate storage.

The Windows app and browser builds do not share storage. Export a `.rndm` archive or note backup to move work between them.

---

## No accounts, no AI

There is no sign-up, no login, no sync and no cloud. There is also no AI: no model, no API key, no AI service. TYPE's Seed Generation is a local hash of the text you type, not a model that understands it. The generators are deterministic code plus curated local word lists and rules. That is why the app works offline, and why the same seed gives the same result.

If a later version adds anything that needs the network, it will be optional and clearly separated from the core.
