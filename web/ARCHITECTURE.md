# Architecture
React + TypeScript + Vite; custom RNDM95 CSS; Zustand for UI state; Dexie/IndexedDB metadata; OPFS optional large assets with fallback; service worker/Workbox; SVG/Canvas/WebGL; workers for heavy work; Tauri later. Candidate libraries: Culori, Fontkit/OpenType.js, HarfBuzz WASM if needed, Konva or Fabric (choose one), pdf-lib, fflate. Verify compatibility/licenses before adoption; do not install all upfront.
## Boundaries
apps/web, apps/desktop; packages/rndm95, shell, engines/{randomness,constraints,language,typography,color,geometry,image-processing,effects}, modules/{brief,type,color,grid,form,word,frame,chaos,board,archive}, storage, renderer, export, datasets. Engines pure where possible, no UI dependencies. Modules use typed services; shell owns windows and commands; storage owns persistence; export owns format adapters. Avoid premature abstraction; shared code when proven reusable.
## Generation
Versioned deterministic PRNG, stable iteration order, per-field seed derivation, compatibility rules, bounded retries, explicit unsatisfiable result. Separate novelty and difficulty. Preserve locks. Store resolved output and inputs, not seed alone. No Math.random in reproducible engines.
## Rendering
SVG for vectors, Canvas for raster, WebGL for heavy effects. Non-destructive effect stacks, worker cancellation and resource cleanup. Fonts: imported and licensed bundled fonts; system access feature-detected; desktop deeper access. Real shaping for complex scripts before promising support. Vector exports outline glyphs only when licensed; raster effects labeled. Color profiles needed for accurate CMYK; otherwise approximate.
## Offline
Precache shell and essential datasets/fonts; no remote runtime dependencies. Atomic updates with migration and unsaved-work protection. Feature detect OPFS and browser APIs. Handle quota/eviction and backup prompts. Tauri permissions least privilege. Vercel deployment optional and requires approval.
