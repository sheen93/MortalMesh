# Mortal Mesh — Project Progress, Architecture & Video Time-Machine Guide

**Last Updated:** 2026-12-11  
**Current Status:** Phase 31 Complete (`main` — Spatial On-Screen DOM/3D Tutorial Spotlight, 45° CAD Leader Lines, Pure-SVG Gesture Ghosts & Editorial `STUDIO MANUAL` Field Manual Overhaul)  
**Latest Code Commit:** Phase 31 (`main`, parent `a70abd4`)  
**Local Server:** Stopped cleanly (start production preview via `rm -rf .next && npm run build && npm run start`, or dev via `npm run dev`)

---

## 1. Project Overview, Current State & Engineering Guardrails

**Mortal Mesh** is an offline-first, 3-tier 3D & 2D figure-posing, atelier sketching, interactive curriculum, and anatomical reference platform built with Next.js App Router, React Three Fiber, Drei, HTML5 Canvas 2D, and local client-side AI:

1. **Tier 1 — `Studio` (3D CAD Atelier + Spatial `TutorialCoachOverlay` & Editorial `STUDIO MANUAL`):** Up to `6` isolated multi-rigged figures grouped into **`Figures`** (`Classic Male`, upcoming disabled `Classic Female · Soon`), **`Mannequins`** (`Male 1 · Slim`, `Male 2 · Athletic`, `Female 1`), and **`Anatomy`** (`Skeleton`, **`Écorché 6-Layer`**) cloned via `SkeletonUtils.clone`, full **`52`-bone** calibrated FK rotation (`JointArcGizmo`) + `Core`-mode 12-gesture hand presets across all `6` models (including repaired 52-bone `z-anatomy-unified.glb` with straightened finger/thumb calibration!), `7-Point IK` (`pelvis`, `chest`, `head`, `hand_l/r`, `foot_l/r` with `IKMoveGizmo`, swivel, and `Lock Body`), toggleable joint-space gravity + ground collision, up to `12` geometric Studio Props, 26-zone CSS-3D ViewCube + curvilinear `Fisheye` dome lens, Rembrandt 3-point lighting + `2-Value Shadow (Notan)`, GPU `Athletic/Soft/Slender` body-mass morphs, non-destructive `6.5H/7.5H/8.5H` proportion morphs + relocated Asaro `Planar Head` inside `Proportions & Head`, **conditional auto-pop-down 6-Layer `Anatomy Layers` deck** (hidden completely `null` on non-Écorché figures, automatically popping down beneath `Scene Figures` the instant **`Écorché 6-Layer`** is selected), procedural Loomis/Bridgman `Constructive Overlay`, real-time `Blue-Pencil`/`Planar`/`Comic Ink`/`Skeleton Sheet` Sobel NPR shaders, client-side MediaPipe `Photo → Pose` AI extraction, bespoke Dieter Rams **Editorial `STUDIO MANUAL` Modal** (`Interactive Tour` w/ `4` tracks, `10` wireframe CAD schematic modules & monochrome command strip + `Shortcuts & Gestures` launched from bottom `StudioDock` Drafting Compass icon / `?` and `?` hotkey), **live spatial `TutorialCoachOverlay`** (pass-through SVG spotlight cutout on live DOM buttons & zero-draw screen-projected 3D joints, `45°` Drafting Amber CAD leader lines, pure-SVG animated gesture ghosts, smart 4-quadrant auto-dodging callout `<= 12` words, zero cheat buttons), and PNG/Layered SVG/Scene JSON/URL sharing (including `?from=codex-carnis` & live `CODEX_CARNIS_BEAM` return sync).
2. **Tier 2 — `Pad` (Atelier Study Pad 2.0):** Stylus-first (`perfect-freehand`, S-Pen coalesced events, palm rejection, barrel eraser) 3-layer (`Construction`, `Ink`, `Value`) HTML5 Canvas 2D engine operating strictly at `0` idle WebGL draw calls, featuring textured pencil tooth grain, open/closed `Lasso` transforms, animated `Floating Layer Pill`, 2nd-tap Brush/Paper grid popover, fixed `360px` bottom bar, `50/50 Split` + Phone `Vellum Overlay` / `Stacked` layouts, `75%–300%` perspective-invariant **1:1 Optically Synced Vellum Zoom**, `X-Ray Slide Check` (with live 25% `z-anatomy` muscle ghosting & exact 6-layer restore), quantitative `Spatial Eye Scoring` (`Silhouette`, `Proportion`, `Axis Tilts`), IndexedDB sketchbook autosave, and offline client exports (`.PSD` via lazy `ag-psd`, `.PNG`, Layered `.SVG`, `.WEBP`, `.WEBM` timelapse).
3. **Tier 3 — `Codex` (`Chapters | Gesture Gym | Studies` + `Desk Deck` + Pure-3D `Codex Carnis` `/codex-carnis`):** Unified navigation hub combining:
   - **`Chapters`** (*The Living Machine*): Lazy-loaded `15`-chapter (`75`-step) interactive anatomy curriculum paired with `15` synced inline SVG schematics, `74`-entry tap-to-define 3D visual glossary (`219` tokens), `11` Studio Sheets, `5` procedural Pad Lab engines, `77`-card Pocket Desk Deck, and stateless HMAC `/api/codex/activate`;
   - **`Gesture Gym`** *(100% Free & Offline)*: Distraction-free Pad-integrated & 3D-only Timed Gesture Gym (`30s | 1m | 2m | 5m | Class` + post-timer `Orbit & X-Ray Check`) with non-destructive WIP sandboxing;
   - **`Studies`** *(100% Free & Local IndexedDB)*: Saved sketchbook & Gym study gallery with `Spatial Eye` badges, 1-tap `Open in Pad`, `.PNG`/`.PSD`/`.SVG`/`.WEBM` exports, and 2-tap delete confirmation;
   - **Unified Pure-3D `Codex Carnis v2`** (`/codex-carnis`): Full-bleed `UnifiedVitruvian3DStage`, `Aged Parchment` / `Indigo Plate` / `Warm Graphite` paper themes, draggable `Study Light` brass puck, turntable orbit, all `12` zoomed 52-bone articulated joint studies, GPU stencil-clipped `Aether Goggles`, smart in-browser vs installed-PWA breakout launcher, and 1-tap `Beam to Mortal Mesh` back to `/`.

### Current Verified Asset & Content Inventory (Phase 30)

| Surface / Asset Domain | Verified Count / Footprint | Key Implementation & Notes |
| --- | --- | --- |
| **3D Rigged Models (`public/models/`)** | `6` models (`4.7 MB` total) | `anatomy.glb` (`604K`, `Male 1 · Slim`), `mannequin-2.glb` (`172K`, `Male 2 · Athletic`), `mannequin-3.glb` (`1.7M`, `Classic Male`), `mannequin-female.glb` (`190K`, `Female 1`), `skeleton-rig.glb` (`1.6M`, `Skeleton`), repaired `z-anatomy-unified.glb` (`452K`, 52-bone skeletal pivots, **9/9 Blender PASS / `0` spikes >3.5x**) |
| **Local AI Runtime (`public/ai/`)** | `4` files / **`31 MB`** (lazy) | `vision_wasm_internal.wasm` (`14M`), `vision_wasm_internal.js` (`329K`), `pose_landmarker_full.task` (`9.0M`), `hand_landmarker.task` (`7.5M`) in `mortal-mesh-ai-v1` |
| **Calibrated Poses & Hand Presets** | `50` poses + `12×2` hands | `Foundation (5)`, `Classical (10)`, `Action (10)`, `Combat (8)`, `Dance (8)`, `Gesture (9)`; full 52-bone support across all `6` models; `0` ROM violations |
| **Sculpted 6-Layer Écorché** | `6`-mesh 52-bone GLB | `layer_skeleton` + `muscle_flexor` (`Rectus abdominis`), `muscle_extensor`, `muscle_stabilizer`, `muscle_spiral` (`External abdominal oblique`), `muscle_tendon` (`CC BY-SA 4.0`, `vertexColors: false`), conditional auto-pop-down UI |
| **Spatial Interactive Tour & `STUDIO MANUAL`** | `4` tracks / `10` modules (`32` atomic substeps) | `src/data/appTutorialCurriculum.ts`, `TutorialCoachOverlay.tsx`, `TutorialSchematicIcon.tsx`, `ShortcutsModal.tsx` (`mortal-mesh:tutorial:v1`) w/ `[data-tour]` anchor registry |
| **Living Machine Codex, Gym, Studies & Codex Carnis** | `15` chapters (`75` steps), `15` SVGs, `11` Studio Sheets, `74` glossary entries (`219` tokens), `77` Desk Deck cards, `9` AAOS ROM entries + Free `Gesture Gym` / `Studies` + `12`-joint pure-3D `/codex-carnis` | Zero bleed into `/` bundle (`/` First Load JS **`568 kB`**); `.codex-carnis-root` CSS isolation; `Codex Carnis` (`375 kB` First Load JS), 0 legacy 2D plates |
| **Static Build & SEO** | `75/75` routes built; `67` sitemap URLs | `/` **`266 kB`** (`568 kB` First Load JS); `/codex-carnis` (`57.8 kB` / `375 kB`), `/codex-carnis/studio-editor` (`1.65 kB` / `105 kB`); `/poses`, `/hands`, `/gesture-timer`, `/anatomy-school`, `/sitemap.xml`, `/robots.txt` |
| **PWA Precache (`public/sw-precache.json`)** | `version=8f64937ec929` | `45` core URLs (`/` + `anatomy.glb` + `mannequin-female.glb` + `/draco/` + core chunks), `4` optional models, `6` lazy `optionalPackUrls` (`/codex-carnis` + chunks + `/packs/*/manifest.json`), `4` lazy AI URLs |

### Core Design & Engineering Guardrails
- **Demand-Driven WebGL Discipline (`frameloop="demand"`):** Idle Studio scenes, Gesture Gym `1 Hz` countdowns, Codex quick-checks, Spotlight CSS rings, and `2D` Pad sketching strictly emit **`0` idle WebGL draw calls** after transitions settle.
- **6-Model 52-Bone Rig Normalization (`RigAdapter`):** Each unique GLB is fetched once via `DRACOLoader('/draco/')`, normalized to `2.0m` height (`frustumCulled = false`), conjugated into canonical `'YZX'`/`'XYZ'` bone frames across all **52** bones (including full 30-bone finger rigs + automatic `55% lowerarm / 45% hand` knuckle-vector pronation on `z-anatomy`), and cloned cleanly per scene figure.
- **Strict Conditional `Anatomy Layers` & Lock Immunity:** Locking a figure zeroes/sleeps its gravity solver, hides hitboxes/IK reticles, and detaches gizmos; `Anatomy Layers` returns `null` on non-Écorché models (`Planar Head` lives inside `Proportions & Head`) and automatically pops open directly beneath `Scene Figures` when `Écorché 6-Layer` is selected.
- **Zero-Leak Offline & Chunk Isolation:** `@mediapipe/tasks-vision`, `ag-psd`, Codex curriculum/glossary/schematics, `DeskDeckPanel`, and `/codex-carnis` (`.codex-carnis-root` styles, procedural parchment plates, 2-layer 3D stage, `/packs/`) stay isolated in async/route chunks; Service Worker navigation caches routes under `url.pathname` cleanly without overwriting `'/'`.
- **Mandatory Historical Documentation Rule:** Update `progress.md` cleanly at the completion of every milestone/phase, keeping every phase separated and adding exact commit hashes and visual signatures for future video recreation.

---

## 2. Tech Stack, Scripts, Architecture Map & Vercel Environment Variables

### Pinned Dependencies (`package.json`)
- **Framework & Language:** `next` `14.2.18` (App Router), `react` `^18.3.1`, `react-dom` `^18.3.1`, `typescript` `^5.6.3`
- **3D & Camera Engine:** `three` `^0.169.0` (`@types/three` `^0.169.0`), `@react-three/fiber` `^8.17.10`, `@react-three/drei` `^9.117.3`, `camera-controls` `^2.9.0`
- **2D Pad, Export & AI:** `perfect-freehand` `^1.2.3`, `ag-psd` `^34.2.3`, `@mediapipe/tasks-vision` `^1.2.3`
- **Styling:** `tailwindcss` `^3.4.15`, `postcss` `^8.4.49`, `autoprefixer` `^10.4.20` (`Inter` + `JetBrains Mono`)

### NPM Scripts (`package.json`)
- `npm run dev` — Local development server
- `npm run build` — `next build && node scripts/generatePrecache.mjs` (must be preceded by `rm -rf .next` for clean hash verification)
- `npm run start` — Production SSR/SSG server
- `npm run lint` — ESLint check
- `npm run icons` — Regenerates `public/icons/*` (`scripts/generatePwaIcons.mjs`)
- `npm run sync:ai` — Syncs self-hosted MediaPipe WASM/task weights (`scripts/syncAiAssets.mjs`)

### Repository Architecture Map
- `src/app/` — Main workspace client root (`src/app/page.tsx`, `6,248` lines), `src/app/layout.tsx`, `src/app/globals.css`, isolated **Codex Carnis** route (`src/app/codex-carnis/{layout.tsx,codex-carnis.css,page.tsx,studio-editor/page.tsx}`), stateless commerce API (`api/codex/activate/route.ts`), and 66 SEO landing routes (`poses/`, `hands/`, `gesture-timer/`, `anatomy-school/`, `sitemap.ts`, `robots.ts`).
- `src/components/` — `75` files spanning Core Studio (`StudioCanvas.tsx`, `AnatomyModel.tsx`, `FloatingSidebar.tsx`, `StudioRightRail.tsx`, `StudioDock.tsx`, `CodexCarnisLaunchButton.tsx`, etc.), `pad/`, `school/`, `codex/`, and isolated `codex-carnis/` (`DraftingTable.tsx`, `AnatomyStage.tsx`, `Anatomy3DStage.tsx`, `MasterLoupe.tsx`, `BrassLamp.tsx`, `TechniquePill.tsx`, `TechniqueTutorialModal.tsx`, `JointControlsOverlay.tsx`, `CrimsonPencilOverlay.tsx`, `BrassPaperclipTray.tsx`, `CodexCarnisWorkspace.tsx`, `HybridAnatomyStage.tsx`, `HybridWebGLCanvas.tsx`, `PwaBreakoutBar.tsx`, `CodexIcons.tsx`, etc.).
- `src/data/` — Calibrated poses (`poses.ts`), hand gestures (`handGestures.ts`), ROM (`jointLimits.ts`), themes (`studioThemes.ts`), lighting (`lightingPresets.ts`), proportions (`proportions.ts`), grouped model catalog (`modelCatalog.ts` w/ `'z-anatomy-unified'` alias + disabled `Classic Female · Soon` stub), School curriculum (`appTutorialCurriculum.ts`, `kineticCurriculum.ts`), SEO (`seoContent.ts`), Codex (`livingMachine/chapters.ts`, `lessonContent.ts`, `glossary.ts`, `referenceDeck.ts`, `aaosRomData.ts`), and `codex-carnis/` (`packRegistry.ts`, `shoulderArmPack.ts`, `fullBodySkeletonPack.ts`, `techniqueTutorials.ts`).
- `src/rig/` & `src/physics/` — `canonicalReference.ts`, `rigAdapter.ts` (`52`-bone parity across all 6 models + finger/thumb Z-Anatomy T-Pose alignment), `bodyMassMorphs.ts`, `kineticCoupling.ts`, `gravitySolver.ts`, `runtimeIK.ts`.
- `src/ai/`, `src/hooks/`, `src/types/`, `src/lib/codex-carnis/`, `src/utils/` — On-device MediaPipe engine & pose retargeter, viewport/shortcut hooks, typed scene/pose/pad/codex/codexCarnis contracts, concentric 6-layer Z-Anatomy shader/material controller (`zAnatomyMaterials.ts`), `codex-carnis` procedural plates/foley/rig helpers, `codexCarnisLauncher.ts` (browser vs PWA breakout), SVG/PSD/PNG/WEBM exporters, Spatial Eye scorer, URL codec (`/?p=` with lossless compact `za6` encoding), and IndexedDB persistence.
- `public/`, `ATTRIBUTIONS.md` & `scripts/` — `6` `.glb` models, `public/packs/` (`shoulder-arm/`, `full-body-skeleton/`), `ATTRIBUTIONS.md` (`CC BY-SA` attribution), `draco/` decoders, `ai/` WASM + task models, PWA icons, manifest, `sw.js`, `sw-precache.json`, plus `solvePoses.mjs`, `validatePoses.mjs`, `generatePrecache.mjs`, `generatePwaIcons.mjs`, and `syncAiAssets.mjs`.

### Vercel Environment Variables (Codex Commerce, Licensing & Optional Alias)
- `NEXT_PUBLIC_CODEX_CARNIS_ORIGIN` *(Optional, defaults unset = current `window.location.origin`)* — Secondary Vercel origin alias pointing to the same deployment for OS-guaranteed external browser breakout from standalone installed PWAs.
- `NEXT_PUBLIC_CODEX_CHECKOUT_URL` — Public LemonSqueezy / Stripe hosted checkout URL (`Buy & Unlock ($29 Lifetime)`).
- `NEXT_PUBLIC_ENABLE_ECORCHE_PAYWALL` *(Optional, defaults unset = free open access)* — Set `'true'` later to gate the `6-Layer Anatomy Deck` on Codex entitlement (`hasEcorcheAccess()`).
- `LEMONSQUEEZY_API_KEY` *(Server-only)* — API token enabling live license verification at `POST /api/codex/activate`.
- `LEMONSQUEEZY_STORE_ID` *(Server-only, optional)* — Restricts activations to the configured LemonSqueezy store ID.
- `LEMONSQUEEZY_PRODUCT_ID` *(Server-only, optional)* — Restricts activations to The Living Machine Codex product ID.
- `CODEX_TOKEN_SECRET` *(Server-only)* — High-entropy secret for signing stateless HMAC-SHA256 offline entitlement tokens.
- `CODEX_FOUNDER_KEYS` *(Server-only, optional)* — Comma-separated override keys for founder/early-access testing without LemonSqueezy env vars.

---

## 3. Progress Video Time-Machine Blueprint & Historical Recreation Guide

Because the Git repository was initialized at **Phase 8 (`450b33a`)**, Phases 8–25 are 100% snapshot-reproducible in seconds using `git worktree` checkouts of exact commit SHAs, while Phases 1–7 predate `git init` and are documented with an exact **Visual Reconstruction Recipe** so your final progress video can showcase authentic app instances cleanly from Genesis (`Phase 1/2`) through Finale (`Phase 25+`).

### 3.1 Master Phase & Git Commit Index (Phases 1–31)

| Phase | Milestones / Gates | Date | Git Commit SHA | Visual & UI Milestone Signature | Video Recreation Path |
| --- | --- | --- | --- | --- | --- |
| **Phase 1** | M1–M3 (Gates 1–3) | 2026-11-17 | *Pre-Git* | `#808080` void, static ZBrush `anatomy.glb`, monochrome left sidebar (`Skeleton`/`Muscle` + `1-PT/2-PT/3-PT`) | Pre-Git Recipe (Sec. 3.2 Era 1) |
| **Phase 2** | M4–M5 (Gates 4–5) | 2026-11-24 | *Pre-Git* | `604K` Quaternius rigged mannequin, dark monochrome FK hitbox spheres, stock `<TransformControls mode="rotate"/>`, `UNAVAILABLE` layer badges | Pre-Git Recipe (Sec. 3.2 Era 1) |
| **Phase 3** | M6–M8 (Gates 6–8) | 2026-11-24 | *Pre-Git* | Plinth at `y=0`, ROM joint sliders, aerial Elevation (`Y`) / Move Body toggle, initial 7 pose presets | Compare M8 vs Phase 8 baseline |
| **Phase 4** | M9 (Gate 9) | 2026-11-24 | *Pre-Git* | Articulated joint-space Gravity solver (`Soft / Natural / Heavy`), joint pinning, 4-frame sleep | Documented physics evolution |
| **Phase 5** | M10–M12 (Gates 11–12) | 2026-11-24 | *Pre-Git* | Infinite CAD `<Grid>` floor, `White / Gray / Dark` frosted UI, 6-face ViewCube, bottom `StudioDock`, `Ground: ON/OFF` | Closest live snapshot: `450b33a` |
| **Phase 6** | M13–M14 (Gates 13–14) | 2026-11-24 | *Pre-Git* | 50-step Undo/Redo, `Mirror L↔R`, Pose `.json` I/O, Transparent PNG Snapshot, Key-Light orbiting, `ShortcutsModal` | Closest live snapshot: `450b33a` |
| **Phase 7** | M15–M16 (Gates 15–16) | 2026-11-24 | *Pre-Git* | Up to `6` cloned mannequins, `Classic/Slate/Ivory/Clay`, Figure Lock, 50-Pose Library & `PoseLibraryModal` | Closest live snapshot: `450b33a` |
| **Phase 8** | M17–M20 | 2026-11-25 | `450b33a` | Live 5-pt IK (`<TransformControls>`), `12` Studio Props, Scene `.json` + 8 Camera Bookmarks, responsive touch drawer, Offline PWA | `git worktree` @ **`450b33a`** (Era 2) |
| **Phase 9** | M21–M23 + Thumb Fix | 2026-11-25 | `a7dc479` → `a6fb759` | `4-PT` & `5-PT` curvilinear perspective + guides, 26-zone ViewCube, `Core`-mode `HandGesturePopover` (`12` mirrored thumb-fixed gestures) | `git worktree` @ `a6fb759` |
| **Phase 10** | M24–M26 + Dual-Pass | 2026-11-25 | `fe9c12f` → `fd47b21` | Unified foveated `Fisheye` dome lens, Zero-Duplication **5-Zone HUD** (`StudioRightRail` + compact `StudioDock` + `JointControlPopover`) | `git worktree` @ `fd47b21` |
| **Phase 11** | M27–M29 | 2026-11-25 | `0e47817` | **5 Rigged Models** (`Classic | M2 | M3 | Female | Skeleton`, `4.2M`), `RigAdapter`, functional Skeleton Mode, `Offline Ready (5/5 Models)` | `git worktree` @ **`0e47817`** (Era 3) |
| **Phase 12** | M12-UX Refresh | 2026-11-26 | `d12df7a` | GLSL SDF precision **pin-rings**, custom 3-axis **`JointArcGizmo`**, Tap-to-Minimize **Zen Mode**, mobile Bottom Control Tray + camera pill | `git worktree` @ `d12df7a` |
| **Phase 13** | M13-IK Refresh | 2026-11-26 | `c5cf880` | GLSL **IK reticles**, custom 3-axis/**XZ** `IKMoveGizmo`, 1-gesture drag, Elbow/Knee swivel, Pelvis Squat + planted foot leveling | `git worktree` @ `c5cf880` |
| **Phase 14** | M30–M32 | 2026-11-26 | `3fa001a` | **Classical Atelier Boot** (`Gray`, `Ivory Female`, `Contrapposto`), Rembrandt lighting + **Notan** shader, `6.5H/7.5H/8.5H` Proportions + Head Ruler, `Guides & Ref` | `git worktree` @ `3fa001a` |
| **Phase 15** | M33–M35 | 2026-11-26 | `9865136` | Procedural Loomis/Bridgman **`Constructive Overlay`**, live `Blue-Pencil`/`Planar`/`Comic Ink`/`Skeleton Sheet` shaders, Layered **`.SVG`** export | `git worktree` @ **`9865136`** (Era 4) |
| **Phase 16** | M36–M38 | 2026-11-26 | `06b0941` | Lazy on-device AI **Photo → 3D Pose & Hand** (`@mediapipe/tasks-vision`, up to 4 people, `Extract 3D Pose`, `mortal-mesh-ai-v1`) | `git worktree` @ `06b0941` |
| **Phase 17** | M39–M41 | 2026-11-26 | `60e9d14` | Initial 6-module **Anatomy Academy**, distraction-free **3D Timed Gesture Gym**, `/?p=` share URLs, `66` SEO routes | `git worktree` @ `60e9d14` |
| **Phase 18** | M42–M44 | 2026-11-27 | `f5a85b9` | **3-Tier Workspace** (`Studio | Pad | School`), Stylus HTML5 Canvas 2D **Study Pad**, `50/50 Split` & `Vellum`, `X-Ray Check`, `.PSD`/`.SVG`/`.WEBM` | `git worktree` @ **`f5a85b9`** (Era 5) |
| **Phase 19** | M45–M47 + Overlay Fix | 2026-11-27 | `1f9f563` → `9357fab` | 8-module **KINETIC-5** School, `LandmarkPinOverlay`, `Draw on Pad` Gesture Gym, `My Studies`, `67` SEO routes + responsive HUD polish (`9357fab`) | `git worktree` @ `9357fab` |
| **Phase 20** | M48–M50 | 2026-11-29 | `efd3944` | **`Spatial Eye Scoring`**, GPU `Athletic/Soft/Slender` Body-Mass Morphs, Asaro **`Planar Head`**, **18-Group Écorché Muscles** (`35` bellies) | `git worktree` @ `efd3944` |
| **Phase 21** | M51–M53 | 2026-11-29 | `1db4a86` | **7-Point IK** (`Chest`/`Head` + `Lock Body`), **Study Pad 2.0** (pencil tooth, Lasso, Floating Layers, 2nd-tap popup, **1:1 Synced Vellum Zoom**), 4-tab bar + School Tutorial | `git worktree` @ **`1db4a86`** (Era 6) |
| **Phase 22** | M54–M56 | 2026-11-29 | `05d4d24` | **`Codex` (*The Living Machine*)**: 15 Chapters, `2:1` shoulder coupling, 28 GPS pins, Coin-Stack, 5 procedural Pad Labs, Desk Deck, offline license | `git worktree` @ `05d4d24` |
| **Phase 23** | M57–M59 | 2026-12-02 | `4d46083` | **`Learn → Practice Lab`** 5-step player, **15 live inline SVG biomechanical schematics**, tissue state cards, 3D Forensic `Trap vs Fix` | `git worktree` @ `4d46083` |
| **Phase 24** | M60–M62 | 2026-12-02 | `3af0bb5` | **Plain-English** rewrite + `Plain | Pro Terms`, **74-entry Tap-to-Define 3D Visual Glossary**, playful X-Ray Peel/Quick Check/XP/Streak mechanics | `git worktree` @ `3af0bb5` |
| **Phase 25** | M63–M65 | 2026-12-02 | `9b7c1bb` | Full **Tri-Perspective Audit** (Artist, Eng, AI) & 3-batch active QA remediation (dynamic Écorché rotation, Vellum Spatial Eye alignment, `sw.js` cache fix, 7-VP/Airplane Mode proof) | `git worktree` / `main` @ **`9b7c1bb`** (Era 7) |
| **Phase 26** | M66–M68 | 2026-12-07 | `3faa319` → `045405d` | **22-Bone Sculpted Z-Anatomy 2-Layer Écorché**, concentric functional 6-color & terracotta Clay shading, X-Ray 0–100% peeling, Codex Step 3 + Pad Écorché, `6/6 Models` Offline PWA | `git worktree` @ **`3faa319`** (Era 8) |
| **Phase 27** | M69–M71 | 2026-12-08 | `117bd65` | **Model Catalog Rebrand (`Figures / Mannequins / Anatomy`)**, `Planar Head` relocated to `Proportions & Head`, **Strict Exclusive 6-Layer `Anatomy Layers` Deck & Lock**, Full **52-Bone Z-Anatomy Finger Rig**, Regional Codex Step 3, Pad X-Ray Exact Restore | `git worktree` @ `117bd65` (Era 9) |
| **Phase 28** | M72–M75 | 2026-12-08 | `8913581` *(series)* | **9/9 Blender PASS Repaired 52-Bone Écorché** (`452K`, unobscured terracotta abs & ochre obliques, `0` spikes >3.5x), **Auto-Pop-Down `ANATOMY LAYERS` UI**, **Single-Repo `/codex-carnis`** w/ PWA Breakout & 2-Layer 3D Live Écorché | `git worktree` @ `8913581` (Era 10) |
| **Phase 29** | CC1+CC2 Fusion | 2026-12-09 | `40be8ba` → `9675c4f` | **Codex Carnis v2 Pure-3D Unified Rebuild**: 12 zoomed 52-bone joint studies, dual-pass GPU stencil `Aether Goggles`, 3 paper themes (`Parchment/Indigo/Graphite`), CSS Google Fonts Vercel build fix (`9675c4f`) | `git worktree` @ `9675c4f` |
| **Phase 30** | Nav Consolidation | 2026-12-11 | `a70abd4` | **3-Tab Top Bar (`Studio \| Pad \| Codex`)**, Unified Bottom-Dock **`Tutorial + Shortcuts`** Modal, Free Integrated **`Chapters \| Gesture Gym \| Studies`** inside `Codex` (w/ `.PNG` Study export & legacy deep links) | `git worktree` @ `a70abd4` |
| **Phase 31** | Spatial Tutorial + Field Manual | 2026-12-11 | *Phase 31 Commit (`main`)* | **Live Spatial `TutorialCoachOverlay`** (DOM + 3D bone SVG spotlight, `45°` CAD leader lines, pure-SVG gesture ghosts, smart 4-quadrant auto-dodging callout, `0` idle WebGL draws) & **Editorial `STUDIO MANUAL`** (`White/Gray/Dark` + Drafting Amber `#E5A93C`/`#B45309`, 10 custom wireframe CAD schematics) | `git worktree` / `main` @ **`HEAD`** |

---

### 3.2 Recommended 10 Historical Instances ("Eras") for the Progress Video *(Exceeds ≥5 Target)*

Each Era is chosen to showcase a dramatic visual leap in UI architecture, rendering quality, ergonomics, and studio capabilities:

1. **Era 1 — Humble Monochrome Genesis (`Phase 1–2`, `2026-11-17` → `2026-11-24`, *Pre-Git Reconstructed Instance*):**
   - **What viewers see:** Stark `#808080` void with ZERO infinite grid floor, NO ViewCube, NO bottom dock, NO themes—just a monochrome `#FFFFFF/#000000` left floating drawer with `1-PT / 2-PT / 3-PT` camera buttons, disabled `Skeleton / Muscle` toggles (`UNAVAILABLE`), dark sphere FK hitboxes over the `Classic` Quaternius mannequin, stock Red/Green/Blue Three.js `TransformControls` rotate rings, and `Reset Pose`.
   - **Exact Recreation Recipe (branch off a temporary `git worktree` at `450b33a`):** Because Phases 1–7 predate `git init`, recreate Era 1 cleanly on a disposable `/tmp/mm-era-1` worktree from `450b33a` by: (a) locking scene theme to monochrome `#808080` (`background: #808080`, removing `<InfiniteStudioFloor>` Grid lines), (b) hiding `ViewportGizmo`, `StudioDock` bottom pill bar, multi-figure Scene list, Studio Props, IK toggle, and Pose Library search/gallery, leaving only a stark black/white sidebar card (`1-Point / 2-Point / 3-Point`, `Skeleton (UNAVAILABLE)`, `Muscle (UNAVAILABLE)`, joint X/Y/Z readout, `Reset to T-Pose`), and (c) rendering plain dark hitbox spheres + stock `<TransformControls mode="rotate" />` (never touch `main`).
2. **Era 2 — Classic Grey CAD Studio, 50 Poses, IK & Props (`Phase 8`, commit `450b33a`, `2026-11-25`):**
   - **What viewers see:** Infinite CAD `<Grid>`, interactive 6-face CSS-3D ViewCube, frosted `White | Gray | Dark` accordion sidebar, `StudioDock` pill bar, multi-mannequin staging (up to `6` cloned Classic figures in `Classic/Slate/Ivory/Clay`), **50 Famous Poses Library** modal (`Contrapposto`, `Laocoön`, `Superhero Landing`), stock 5-pt IK + geometric Props (`Stool`, `Staff`), and Offline PWA badge.
3. **Era 3 — Zero-Duplication 5-Zone HUD, Fisheye Dome & 5 Rigged Models (`Phase 11`, commit `0e47817`, `2026-11-25`):**
   - **What viewers see:** The major UI decluttering leap (`StudioRightRail` 4-icon strip replacing right clutter inside sidebar + safe-distance contextual popover), `26`-zone edge/corner ViewCube, exaggerated foveated **Fisheye Dome** perspective warping with concentric guides, and instant switching across all **`5` rigged models** (`Classic`, `M2`, `M3`, `Female`, `Skeleton`) + `Skeleton Mode` toggle.
4. **Era 4 — Classical Atelier, Custom Gizmos & Real-Time Ink/Blueprint (`Phase 15`, commit `9865136`, `2026-11-26`):**
   - **What viewers see:** Signature Atelier default (`Gray` backdrop, matte `Ivory` `Female` in `Contrapposto`, Rembrandt 3-pt lighting + hard-step **2-Value Notan**), custom GLSL pin-rings & `JointArcGizmo` / `IKMoveGizmo`, `6.5H–8.5H` Proportion Morphs + Head Ruler, Reference `Backdrop`/`PiP`, **Loomis/Bridgman Constructive Breakdown (`Ghost`/`Only`)**, real-time **Blue-Pencil / Planar / Comic Ink / Skeleton Sheet** shaders + Layered `.SVG` export.
5. **Era 5 — On-Device AI Photo→Pose & Stylus Atelier 2D Study Pad (`Phase 18`, commit `f5a85b9`, `2026-11-27`):**
   - **What viewers see:** Top **`Studio | Pad | School`** switcher, local WASM `Photo → Pose` AI skeleton overlay extracting full poses from photos, `50/50 Split` desktop/tablet sketchpad + phone `Vellum Overlay`, `Col-Erase`/`Charcoal`/`Fineliner` strokes, **`X-Ray Slide Check`**, and `.PSD` (`8BPS`) / `.SVG` / `.WEBM` timelapse exports.
6. **Era 6 — Kinetic Écorché, GPU Body-Mass Morphs, 7-Point IK & Study Pad 2.0 (`Phase 21`, commit `1db4a86`, `2026-11-29`):**
   - **What viewers see:** **`Athletic | Soft | Slender`** GPU morphs, faceted Asaro **`Planar Head`**, **18-group (`35` muscle belly) Kinetic Écorché**, **7-Point IK** (`Chest`, `Head` + `Lock Body`), textured pencil paper-tooth grain, Lasso transforms, animated **`Floating Layer Pill`**, **1:1 Synced Vellum Zoom**, quantitative **`Spatial Eye Scoring`**, and Sectioned Interactive Tutorial (`4-tab WorkspaceModeBar`).
7. **Era 7 — Complete 4-Tier Living Anatomy Platform (`Phase 25`, commit `9b7c1bb`, `2026-12-02`):**
   - **What viewers see:** Full production-polished release featuring ***The Living Machine* `Codex`** (`15` chapters × `5` interactive steps, synced inline biomechanics SVGs, conversational `Plain | Pro Terms` rewrite, `74`-entry tap-to-define **3D Visual Glossary** with spotlight callouts, `X-Ray Layer Peel`, `Spot & Fix` 3D forensics, XP/Streaks, `77`-card Pocket Desk Deck), calibrated `89%+` Vellum Spatial Eye alignment, dynamically twisting Écorché muscles, and spotless `360px`–`1440px` offline UX.
8. **Era 8 — Sculpted 22-Bone Z-Anatomy 2-Layer Écorché (`Phase 26`, commit `3faa319`, `2026-12-07`):**
   - **What viewers see:** The first sculpted **Z-Anatomy Écorché** (`Écorché` pill next to `Skeleton`) with **`Bones Only (0%)` | `X-Ray (55%)` | `Solid (100%)`**, `Functional 6-Color | Studio Clay` shading, Codex Step 3 upgrade, Pad 2.0 X-Ray Écorché, and **`Offline Ready (6/6 Models)`**.
9. **Era 9 — Rebranded Catalog, Strict 6-Layer `Anatomy Layers` Deck & Full 52-Bone Z-Anatomy Finger Rig (`Phase 27`, commit `117bd65`, `2026-12-08`):**
   - **What viewers see:** Grouped model catalog (`Classic Male`, disabled `Classic Female · Soon`, `Male 1 · Slim`, `Male 2 · Athletic`, `Female 1`, `Skeleton`, `Écorché 6-Layer`), `Planar Head` relocated cleanly under `Proportions & Head`, locked `Anatomy Layers` card on standard figures transitioning in 1 tap (`Switch to Écorché (6-Layer)`) into the **6-Layer Anatomy Deck**, **52-bone hand gestures** (`Peace`, `Fist`, `Pinch`), regional Codex Step 3 `Chapter Focus | All 6 · 100%`, and Pad X-Ray live 25% ghost.
10. **Era 10 — Repaired 9/9 Blender PASS 52-Bone Écorché, Auto-Pop-Down `ANATOMY LAYERS` UI & Integrated `/codex-carnis` Parchment Atelier (`Phase 28`, `main`, `2026-12-08`):**
    - **What viewers see:** Clean `Rectus abdominis` terracotta six-pack framed by ochre-amber `External abdominal oblique`, stripped skull-cap/pelvic-floor clutter, flawless `T-Pose` / `Arms Crossed Confident` / `Victory Arms Raised` / `Heroic Power Stance` (`0` poke-through), **`ANATOMY LAYERS`** auto-popping open smoothly beneath `Scene Figures` ONLY when `Écorché 6-Layer` is active (`null` on all other models), smart `Open Codex Carnis` launcher in the `Codex` header, and the full **Codex Carnis** `#EFE5CE`/`#1C1714` parchment drafting table (`/codex-carnis`) switching seamlessly between `2.5D Plate` (`MasterLoupe`, `BrassLamp`, `TechniquePill`, `CrimsonPencil`, `Arm Elevation`) and strict 2-layer `3D Écorché` before clicking `Beam to Mortal Mesh` straight back into posed Studio `Écorché 6-Layer`.

---

### 3.3 Non-Destructive Side-by-Side Recreation Runbook (`git worktree`)

Use Git worktrees so every historical instance builds and runs in isolation on its own port without ever touching `main`:

```bash
# 1. Mount any past phase into an isolated directory (e.g., Era 2 = 450b33a, Era 5 = f5a85b9)
git worktree add /tmp/mm-era-2 450b33a
cd /tmp/mm-era-2

# 2. Install exact packages for that snapshot
npm ci

# 3. For Phase 16+ snapshots (06b0941 and newer), copy self-hosted MediaPipe AI assets if gitignored or run sync
npm run sync:ai

# 4. Build & run cleanly on a dedicated port (e.g. 3012)
rm -rf .next && npm run build && npx next start -p 3012

# 5. Record screen footage in a fresh Incognito/isolated browser profile so localStorage/IDB keys match that era cleanly!

# 6. Clean up when done filming
cd <repo-root>
git worktree remove --force /tmp/mm-era-2
```

*Important Recording Hygiene Notes:*
- Open each Era URL (`http://127.0.0.1:3012`, `3013`, ...) in a fresh Incognito window or dedicated `--user-data-dir` Chrome profile so modern Phase 25 `localStorage` (`mortal-mesh:autosave:v1`, `mortal-mesh:eye-stats:v1`) and IndexedDB Service Workers don't pollute older schema parsers.
- Remember to test offline or unregister old Service Workers (`Application -> Service Workers -> Unregister`) when reusing `localhost` across different historical commits on the same port.

---

### 3.4 Permanent Governance Protocol for Future Phases (Phase 26+)

Every future Phase (`Phase 26`, `Phase 27`, ...) **MUST** update `progress.md` before final commit & push by completing all 5 checks:
1. Update the **Top Header** (`Last Updated`, `Current Status`, and `Latest Code Commit`).
2. Update **Section 1** inventory metrics & guardrails and **Section 2** deps/scripts/file-map if new packages, models, routes, or directories were added.
3. Append a new row to **Section 3.1 Master Phase & Git Commit Index** (include exact `Phase`, `Milestones`, `Date`, 7-char `Git Commit SHA`, `Visual & UI Milestone Signature`, and `Recreation Path`), and add a new Era to **Section 3.2** whenever the UI or visual capabilities evolve meaningfully for progress video comparisons.
4. Append a new **`### Phase N`** section under **Section 4** using this exact structure:
   - **Metadata Line:** Date, Milestones, Git Commit SHA, Parent Commit, Visual & UI Signature.
   - **Implemented Architecture & Files:** Exact file paths (`src/...`, `public/...`, `scripts/...`) grouped by Milestone.
   - **Final Verification Outputs:** Exact exit codes, `validatePoses.mjs`, bundle/chunk/precache metrics, browser/offline QA results, and viewport coverage.
   - **Video Recreation Notes:** Exact visual state/settings/poses that best demonstrate this phase on camera.
5. Never overwrite, merge, or collapse earlier Phase subsections — keep every phase strictly separate from Phase 1 onward.

---

## 4. Complete Phase-by-Phase Chronological History (Phases 1–28 Separate)

### Phase 1 — Foundation Engine, Static Mesh Discovery & Layer Wiring
- **Date:** `2026-11-17` | **Milestones:** `1–3` (**Gates 1–3 Approved**) | **Origin:** *Pre-Git (`2026-11-17` initial workspace)*
- **Visual & UI Signature:** Endless monochrome `#808080` void (no floor grid, no ViewCube, no bottom dock) framing a `2.0m` static muscle/bone sculpture, controlled via a crisp `#FFFFFF`/`#000000` collapsible left sidebar with `Skeleton`/`Muscle` visibility toggles and `1-Point`/`2-Point`/`3-Point` perspective camera snaps.
- **Delivered Systems:**
  - **Milestone 1 (Engine & UI Shell):** Initialized Next.js `14.2.18` App Router + TypeScript + Tailwind CSS + React Three Fiber v8 `<Canvas frameloop="demand" />`, Drei v9, and `camera-controls` in `StudioCanvas.tsx` with `[0, 1, 6]` framing; built collapsible monochrome `FloatingSidebar.tsx`.
  - **Milestone 2 (Mesh Discovery & Draco Loader):** Configured local Draco decoders (`public/draco/draco_decoder.js`, `draco_decoder.wasm`, `draco_wasm_wrapper.js`) and normalized the tiny `~0.0269` world-scale ZBrush `anatomy.glb` (`Sketchfab_model_0`) to `2.0` units tall centered at `[0, 1, 0]`, cataloging `Object_8`, `Object_10`, `Object_12`, `Object_14` (Muscle `material_0`) and `Object_17`, `Object_20` (Skeleton `material_1`/`2`).
  - **Milestone 3 (Layer Wiring):** Mapped `SKELETON_MESH_NAMES` and `MUSCLE_MESH_NAMES` in `src/types/anatomy.ts` and wired reactive visibility state with `invalidate()`.

### Phase 2 — Rigged Quaternius Mannequin, 52-Bone Extraction & FK Posing
- **Date:** `2026-11-24` | **Milestones:** `4–5` (**Gates 4–5 Approved**) | **Origin:** *Pre-Git*
- **Visual & UI Signature:** Replaced static ZBrush sculpture with the clean `604 KB` pre-rigged Quaternius wooden-style mannequin (`public/models/anatomy.glb`); sidebar displays `Skeleton / Muscle UNAVAILABLE` pills; `52` monochrome hitbox spheres sync around bones and spawn stock Red/Green/Blue Three.js `<TransformControls mode="rotate" />` rings on click.
- **Delivered Systems:**
  - **Milestone 4 (Mannequin Loader & Audit):** Replaced static mesh hierarchy with `604 KB` pre-rigged Quaternius glTF 2.0 mannequin (`frustumCulled = false`), added monochrome loading indicator, and cleanly disabled deferred layer toggles (`UNAVAILABLE`).
  - **Milestone 5 (Full-DOF FK Posing):** Collected the `52` weighted poseable `THREE.Bone` nodes (excluding `root` and `12` `*_leaf_*` bones via `isPoseableBoneName`), snapshotted rest quaternions (`restQuaternions`), added world-synced hitbox spheres (`0.032m` body / `0.011m` fingers), locked camera orbit while dragging `TransformControls`, and added **Reset to T-Pose**.

### Phase 3 — Bone-Axis Calibration, ROM Limits, Floor Grounding & 7 Preset Poses
- **Date:** `2026-11-24` | **Milestones:** `6–8` (**Gates 6–8 Approved**) | **Origin:** *Pre-Git*
- **Visual & UI Signature:** Introduced anatomical rotation clamping, numeric joint angle inspector sliders in the sidebar, dynamic ground plinth feet-snapping (`y = 0.0`), `Move Body` translation gizmo, and the initial 7-pose preset list (`Mid-Air Jump` elevated in air).
- **Delivered Systems:**
  - **Milestone 6 (Rig Calibration & ROM Limits):** Matrix-calibrated exact Quaternius bone axes (`+X` Left, `+Y` Up, `+Z` Forward, `pelvis` Euler `'YZX'` vs `'XYZ'` across all other bones) in `src/data/jointLimits.ts` (`clampJointAngles`), adding clean Euler joint sliders alongside gizmo sync.
  - **Milestone 7 (Skinned Floor Gravity & Aerial Positioning):** Added `computeSkinnedMinY()` (`skinnedMesh.computeBoundingBox()` in world space) + `recomputeGroundOffset(targetElevationY)` so feet remain flush at `y = 0.0` when grounded, plus aerial `Elevation (Y)` slider and `Move Body` world gizmo.
  - **Milestone 8 (Initial 7-Pose Library):** Authored `T-Pose`, `A-Pose`, `Contrapposto`, `Seated`, `Action Lunge`, `Crouch`, and `Mid-Air Jump` (`groundSnap: false, elevationY: 0.65`) in `src/data/poses.ts`; fixed `.next` dev/build port-collision race during Gate 8 verification.

### Phase 4 — Articulated Joint-Space Gravity Physics Engine
- **Date:** `2026-11-24` | **Milestone:** `9` (**Gate 9 Approved**; *M10 shipped with Phase 5 M11*) | **Origin:** *Pre-Git*
- **Visual & UI Signature:** Live natural limb settling under gravity (`Soft`, `Natural`, `Heavy` damping presets), clickable joint pins holding upstream limbs steady while downstream chains react smoothly and auto-sleep in 4 frames (`0` idle draws).
- **Delivered Systems (`src/physics/gravitySolver.ts`, `src/types/anatomy.ts`, `src/components/AnatomyModel.tsx`):**
  - Defined `SEGMENT_PHYSICS` (normalized 75 kg adult mass fractions summing to `1.000`, segment lengths, COM ratios, `MIN_INERTIA = 0.015`, excluding the 30 finger phalanges).
  - Built `JointSpaceGravitySolver` computing cumulative subtree mass/COM/inertia and projecting gravitational torque `tau_w = r x (0, -m_sub * 9.81, 0)` onto exact `'XYZ'`/`'YZX'` Euler axes clamped by `jointLimits.ts`, waking downstream chains on drag release (`getDownstreamReactingBones`) while keeping pinned joints and `selectedBone` immune.

### Phase 5 — Infinite CAD Studio Floor, Theme Suite (`White / Gray / Dark`), ViewCube & Dock UI Overhaul
- **Date:** `2026-11-24` | **Milestones:** `10–12` (**Gates 11–12 Approved**) | **Origin:** *Pre-Git*
- **Visual & UI Signature:** Removed circular plinth; launched **Infinite CAD Studio** with Drei `<Grid infiniteGrid>`, soft shadows (`2048×2048`), frosted glass `White | Gray (default) | Dark` UI (`backdrop-blur-xl`), bottom `StudioDock`, collapsible sidebar accordions, `Inter` + `JetBrains Mono` typography, and interactive 6-face CSS-3D `ViewportGizmo`.
- **Delivered Systems (`src/data/studioThemes.ts`, `src/components/StudioCanvas.tsx`, `src/components/StudioDock.tsx`, `src/components/StudioPrimitives.tsx`, `src/components/ViewportGizmo.tsx`, `tailwind.config.ts`):**
  - **Milestone 10 & 11 (`Ground: ON/OFF` & Infinite CAD Studio):** Built toggleable physical floor collision boundary + `<InfiniteStudioFloor>` (`Grid`, `<shadowMaterial>`, fog, origin crosshair) + `StudioLighting` across `light` (`White`), `gray` (`Gray`), and `dark` (`Dark`).
  - **Milestone 12 & Theme Bug Fix:** Fixed missing `./src/data/**/*` Tailwind `content` glob in `tailwind.config.ts` that had purged theme frosted utilities on `White`; designed `StudioPrimitives.tsx`, `ViewportGizmo`, and bottom `StudioDock`.

### Phase 6 — Artist Workflow Tools (Undo/Redo, Mirror, Pose `.json`, Transparent PNG, Key-Light & Hotkeys)
- **Date:** `2026-11-24` | **Milestones:** `13–14` (**Gates 13–14 Approved**) | **Origin:** *Pre-Git*
- **Visual & UI Signature:** Complete single-figure posing utility belt: `50`-step Undo/Redo, bilateral `Mirror L↔R`, Key-Light azimuth/elevation/intensity orbit, high-DPI Transparent/Studio PNG Snapshots (cleanly hiding hitboxes/gizmos), and keyboard shortcuts card (`?`).
- **Delivered Systems:**
  - **Milestone 13:** `poseHistory.ts` (`50`-step discrete snapshots + double-cover equality check), `mirrorPose.ts`, `poseSerialization.ts` (`MortalMeshPoseFile` `app: 'mortal-mesh', version: 1`), `Undo`/`Redo`/`Ctrl+Z`/`R`/`H`/`G`.
  - **Milestone 14:** Synchronous `SnapshotExporter` (`StudioCanvas.tsx`, `captureSnapshot({ transparent, scale })` hiding `mortal-mesh-hitboxes`, `mortal-mesh-gizmo`, and floor on alpha=0 cutouts up to `2x HD`), Key-Light controls (`DEFAULT_KEY_LIGHT`), and `ShortcutsModal.tsx`.

### Phase 7 — Multi-Mannequin Staging, Complete Figure Lock & 50 Famous Poses Library
- **Date:** `2026-11-24` | **Milestones:** `15–16` + 50-Pose IK Realism Overhaul (**Gates 15–16 Approved**) | **Origin:** *Pre-Git*
- **Visual & UI Signature:** Up to `6` isolated mannequins side-by-side on the CAD stage (`Classic`, `Slate`, `Ivory`, `Clay`), Lock icons isolating frozen figures from gravity/edits, searchable sidebar **50 Pose Presets** with `AIR` badges + 3-column frosted `PoseLibraryModal`.
- **Delivered Systems:**
  - **Milestone 15 (`src/types/scene.ts`, `src/components/AnatomyModel.tsx`):** `SkeletonUtils.clone` template caching, per-figure isolated materials/histories/`restQuaternions`/solvers, `MAX_MANNEQUINS = 6`, X/Z staging preservation, and complete gravity/edit Figure Lock.
  - **Milestone 16 + Realism Overhaul (`scripts/solvePoses.mjs`, `scripts/validatePoses.mjs`, `src/data/poses.ts`, `src/components/PoseLibraryModal.tsx`):** Authored analytical 3D two-bone IK script regenerating all **50 poses** across 6 categories (`0` ROM violations), built `PoseLibraryModal`, fixed stale filter state bugs across category transitions, and verified `0` console errors and `0` `console.log`s (`/` `289 kB` / `376 kB`).

---

### Phase 8 — Live Two-Bone IK, Scalable Props, Scene Save/Load, Touch/Tablet UI & Offline PWA
- **Date:** `2026-11-25` | **Milestones:** `17–20` | **Git Commit:** `450b33a` (`450b33ae0f89c70538866c807989473a2c8e88f4`, Initial Repository Commit)
- **Visual & UI Signature:** Desktop/Tablet/Phone `Tools` drawer with `FK | IK` mode toggle, 5 octahedron/torus IK handles driven by stock `<TransformControls>`, geometric studio props (`Box`, `Stool`, `Cylinder`, `Sphere`, `Staff`), `Camera Views` bookmark popover (`0/8..8/8`), and `Offline Ready` / `Install App` footer.
- **Delivered Systems:**
  - **Milestone 17 (`src/physics/runtimeIK.ts`, `src/types/props.ts`, `src/components/StudioProps.tsx`):** Browser two-bone `solveLimbIK` + 5-handle IK (`hand_l/r`, `foot_l/r`, `pelvis`) + up to `12` geometric props with `Move | Rotate | Scale` and floor clamping.
  - **Milestone 18 (`src/types/sceneIO.ts`, `src/utils/sceneSerialization.ts`, `ViewportGizmo.tsx`, `page.tsx`):** Versioned `mortal-mesh-scene` `.json` full Scene Save/Load, `8` camera bookmarks, and `600ms` `localStorage` autosave (`mortal-mesh:autosave:v1`).
  - **Milestone 19 (`src/hooks/useViewportProfile.ts`, `layout.tsx`, `globals.css`):** Responsive desktop/tablet/mobile breakpoints, `env(safe-area-inset-*)`, coarse-pointer colliders, 1/2/3-finger touch orbit/dolly/truck, and compact phone drawers.
  - **Milestone 20 (`public/sw.js`, `scripts/generatePrecache.mjs`, `scripts/generatePwaIcons.mjs`, `PwaManager.tsx`, `next.config.mjs`, `vercel.json`, `DEPLOY_AND_OFFLINE_GUIDE.md`):** Native Service Worker offline PWA (`version=c4371b89135a`, `27` core URLs) verified under `offline: true` in Chrome (`/` `303 kB` / `390 kB`).
- **Video Recreation Notes:** **Recommended Era 2 (`450b33a`).** Great contrast showing the classic accordion UI before right-rail decluttering, classic mannequin props, octahedron IK handles, and offline PWA reload.

---

### Phase 9 — Curvilinear Perspective (`4-PT` & `5-PT`), 26-Zone ViewCube & `Core` Hand Gestures
- **Date:** `2026-11-25` | **Milestones:** `21–23` + Anatomical Thumb Calibration | **Git Commits:** `a7dc479`, `a6fb759`
- **Visual & UI Signature:** Camera bar expanded to `1-PT | 2-PT | 3-PT | 4-PT | 5-PT` with curved grid-dome guides, ViewCube subdivided into `3×3` cells per face highlighting all `26` zones (`FRONT · TOP · RIGHT` badge), and floating `12`-preset Hand Gesture popover opening next to clicked Core-mode wrists.
- **Delivered Systems:**
  - **Milestone 21 (`src/utils/lensWarp.ts`, `src/components/CurvilinearLens.tsx`, `src/components/PerspectiveGuides.tsx`):** Analytical `4-PT` cylindrical + `5-PT` fisheye shader post-pass with alpha-preserving Transparent PNG cutout mode, inverse `setEvents` raycasting warp, and SVG curvilinear guide arcs.
  - **Milestone 22 (`src/components/ViewportGizmo.tsx`):** `26`-zone CSS-3D ViewCube (`6` faces, `12` edges, `8` corners) with non-shifting readout pill.
  - **Milestone 23 (`src/data/handGestures.ts`, `HandGesturePopover.tsx`) & Thumb Fix (`a6fb759`):** 12 calibrated gestures (`relaxed..pinch`) + wrist L↔R mirror; `a6fb759` recalibrated true Quaternius `+X` thumb flexion across `thumb_01/02/03` (`jointLimits.ts`, `handGestures.ts`, `solvePoses.mjs`, `validatePoses.mjs`).
- **Verification (`/` `310 kB` / `397 kB`, `sw-precache` `1af0de89e4c8`, `27` URLs):** `0` ROM violations across `50` poses + `12×2` hands, `54`-cell ViewCube audit, close-up visual hand verification, and `2880×1800` `5-PT` Transparent PNG export (`cornerAlpha: 0`).

---

### Phase 10 — Exaggerated Fisheye Dome Lens, Safe-Distance Popovers & Zero-Duplication 5-Zone Studio HUD
- **Date:** `2026-11-25` | **Milestones:** `24–26` + Foveated Dual-Pass Fisheye | **Git Commits:** `fe9c12f`, `fd47b21`
- **Visual & UI Signature:** Major UI overhaul! Replaced `4-PT`/`5-PT` with unified high-drama **`Fisheye`** dome lens, moved Physics/Lighting/Theme off the left sidebar & bottom dock into the **4-icon vertical `StudioRightRail`** on the right edge, replaced `HandGesturePopover` with unified **`JointControlPopover`** (`Gestures | Wrist` tabs), and sharpened center lens clarity with dual-pass foveated rendering.
- **Delivered Systems:**
  - **Milestone 24 (`Fisheye`):** `getFisheyeOptics` (`56°–122°` FOV + `0.30–1.35 rad` dome + reference distance compensation); legacy `'4-point'`/`'5-point'` scene JSON auto-migrates cleanly.
  - **Milestone 25 (`JointControlPopover.tsx`, deleted `HandGesturePopover.tsx`):** `cameraRestSeq` stationary positioning (`136px` desktop / `104px` mobile safe clearance).
  - **Milestone 26 (`StudioRightRail.tsx` *(new)*, `FloatingSidebar.tsx`, `StudioDock.tsx`):** Clean 5-zone non-duplicating CAD workspace + inline Lock only on inactive Scene Figures.
  - **Foveated Fisheye Clarity (`fd47b21` in `CurvilinearLens.tsx`):** Added dual-pass center zoom (`<= 3.15x`) + 5-tap Catmull-Rom reconstruction + 4-tap RGSS outer antialiasing (`idleGlDrawCallsIn1500ms: 0`).
- **Verification (`/` `314 kB` / `401 kB`, `sw-precache` `f552bca7f115`, `27` URLs):** `verify_fisheye_hq.mjs` + `verify_phase10_cdp.mjs` passed with `0` console/WebGL errors across `5` viewports + offline reload.

---

### Phase 11 — 5-Model Pipeline, Universal `RigAdapter`, Skeleton Mode & Multi-Model Offline PWA
- **Date:** `2026-11-25` | **Milestones:** `27–29` | **Git Commit:** `0e47817` (`0e478175a515217fd371010748c6609f9391abb5`)
- **Visual & UI Signature:** Per-figure **Model** pills (`Classic | M2 | M3 | Female | Skeleton`), detailed anatomical **`Skeleton`** rig with bone texture (`Finish: Bone`), stylized **`Female`** & **`M2`/`M3`** block-ins sharing all 50 poses seamlessly, working `#anatomy-skeleton-mode-toggle`, and **`Offline Ready (5/5 Models)`** footer.
- **5-Model Staged Asset Matrix (`public/models/` — `4.2 MB` total):**
  - `classic` (`anatomy.glb`, `604K`, `13,743` tris, `65` bones / `52` mapped)
  - `mannequin-2` (`mannequin-2.glb`, `172K`, `41,004` tris, `55` `Bip001` bones / `51/52` mapped + spine fold; compressed from `2.51 MB`)
  - `mannequin-3` (`mannequin-3.glb`, `1.7M`, `28,880` tris, `66` Mixamo bones / `52/52` mapped; compressed from `3.35 MB`)
  - `female` (`mannequin-female.glb`, `190K`, `30,350` tris, `53` Mixamo bones / `52/52` mapped; compressed from `1.49 MB`)
  - `skeleton` (`skeleton-rig.glb`, `1.6M`, `93,575` tris, `238` bones / `52/52` mapped across vertebral chains; decimated `0.35` + Draco compressed from `14.56 MB`)
- **Delivered Systems (`src/rig/canonicalReference.ts`, `src/rig/rigAdapter.ts`, `src/data/modelCatalog.ts`, `AnatomyModel.tsx`, `PwaManager.tsx`, `sw.js`):** Canonical rest conjugation (`alignQuat = W_m^-1 * W_c`), A-Pose→T-Pose arm calibration, non-blocking per-model load badge, and background SW warming (`WARM_ALL_MODELS`).
- **Verification (`/` `321 kB` / `408 kB`, `sw-precache` `17c5c6062f0a`, `27` core + `4` optional):** `verify_phase11_cdp.mjs` passed 5×4 pose matrix visually and switched models under `offline: true` with `0` errors.
- **Video Recreation Notes:** **Recommended Era 3 (`0e47817`).** Ideal moment to demonstrate the 5-Zone HUD + switching one pose live across `Classic`, `Female`, `M2`, `M3`, and `Skeleton`.

---

### Phase 12 — Clean Mobile UI, Tap-to-Minimize Zen Mode, GLSL Pin-Rings & Custom `JointArcGizmo`
- **Date:** `2026-11-26` | **Git Commit:** `d12df7a` (`d12df7ab97d5ddc463fc09b3068500326ed5fa50`)
- **Visual & UI Signature:** Replaced bulky spheres with delicate translucent hollow **GLSL pin-rings** (`JointRingMarkers.tsx`) + bespoke muted 3-axis radial **`JointArcGizmo`** (swept angle wedge + ROM tick + live degree badge replacing stock Three.js gizmos), empty-canvas tap **Zen Mode** fading out all chrome into a tiny `"Controls"` pill, and docked phone Bottom Control Tray (`79%` clear canvas).
- **Delivered Systems (`JointRingMarkers.tsx`, `JointArcGizmo.tsx`, `ViewportGizmo.tsx`, `JointControlPopover.tsx`, `StudioDock.tsx`, `page.tsx`):** Intrinsic Euler frame computation (`angles[a]`-only edits eliminating ±180° flips), `isDragging` synchronous `CameraControls` lock, compact phone camera pill (`Fisheye · 70%`), and `>5px`/`220ms` empty-studio Zen toggle.
- **Verification (`/` `327 kB` / `415 kB`, `sw-precache` `fdc898936541`):** `verify_phase12_cdp.mjs` verified `upperarm_l` arc drag (`Twist -32° -> -52°`, `0` cross-axis drift, `0` idle draws), Desktop & Mobile Zen Mode, and `412×915` tray layout.

---

### Phase 13 — IK Reticles, Custom `IKMoveGizmo`, Direct 1-Gesture Drag, Limb Swivel & Pelvis Squat
- **Date:** `2026-11-26` | **Git Commit:** `c5cf880` (`c5cf8800a2a6fab1b026b8bb20348f0a031c5af7`)
- **Visual & UI Signature:** Replaced stock Three.js IK translation widgets with camera-facing GLSL **IK Reticles** (`IKHandleMarkers.tsx`), custom `+X/+Y/+Z` rail + `XZ` floor-glide pad **`IKMoveGizmo`** with live 2-bone limb chain beams and elastic out-of-reach tethers, plus smooth whole-body **Pelvis Squat** with flat-planted feet.
- **Delivered Systems (`IKHandleMarkers.tsx`, `IKMoveGizmo.tsx`, `runtimeIK.ts`, `JointControlPopover.tsx`, `StudioCanvas.tsx`):** 1-gesture screen-plane dragging (`>=4px`), continuous pole-hint blending, symmetric `Elbow/Knee Swivel`, `Plant` foot, `solvePelvisSquatIK` + ankle leveling, and `StageReference` / `StudioLighting` memoization (`0` idle draws).
- **Verification (`/` `334 kB` / `421 kB`, `sw-precache` `37b05d559a6e`):** `verify_phase13_cdp.mjs` passed `"Left Hand · Δ66cm"` direct drag, `"Pelvis · Squat -33cm"` (`idleAfterSquat: 0`), `Fisheye 70%` IK drag, and `412×915` compact IK tray (`popHeight: 101`, `82%` clear).

---

### Phase 14 — Atelier Default, Rembrandt 3-Pt Lighting & 2-Value Notan, Proportion Morphs, Head Ruler & `Guides & Ref`
- **Date:** `2026-11-26` | **Milestones:** `30–32` | **Git Commit:** `3fa001a` (`3fa001aa4a87c4bd6daa49d395a4d29d568f5928`)
- **Visual & UI Signature:** Opening screen transformed into a **Classical Atelier** (`Gray` `#686E78`, matte `Ivory` **`Female`** mannequin in **`Contrapposto`** under `42°` Rembrandt 3-point lighting), `2-Value Shadow (Notan)` hard-edge toon toggle, interactive **Head-Unit Ruler**, `Thirds/Cross/Golden Spiral` composition crops, and local Reference `Backdrop` / `Corner PiP`.
- **Delivered Systems (`lightingPresets.ts`, `notanGradient.ts`, `proportions.ts`, `HeadUnitRuler.tsx`, `CompositionOverlay.tsx`, `ReferenceOverlay.tsx`, `StudioRightRail.tsx`):** `4` lighting presets (`Rembrandt`, `Chiaroscuro`, `Top-Down`, `Rim`), `6.5H/7.5H/8.5H` non-cascading bone proportion scaling across all 5 skeletons, `4th` Right-Rail icon (`Guides & Ref`), and promotion of `mannequin-female.glb` into `CORE_URLS` (`28` core URLs).
- **Verification (`/` `345 kB` / `432 kB`, `sw-precache` `1442cc2006d0`):** `verify_phase14_cdp.mjs` verified `idleAtelier: 0`, Notan cutout, `5.9 -> 8.7 Heads` ruler across rigs, locked click-through Backdrop, and offline reload (`0` errors).

---

### Phase 15 — Procedural Constructive Breakdown, Real-Time Ink & Blueprint Shaders & Layered `.SVG` Export
- **Date:** `2026-11-26` | **Milestones:** `33–35` | **Git Commit:** `9865136` (`9865136d02dbfcdb82ef9fbdee634620579b2a35`)
- **Visual & UI Signature:** Live **Loomis Head**, **Bridgman Torso Prisms**, **Cross-Contour Limb Cylinders**, **Line of Action**, **Gravity Plumb**, and **14 Bony Landmarks** (`Ghost | Only`) inside the 3D mannequin, paired with real-time Depth+Normal Sobel NPR shaders (**`Blue-Pencil`**, **`Planar`**, **`Comic Ink`**, **`Skeleton Sheet`**) inside Right-Rail `Lighting | Drawing` tabs and editable Inkscape **Layered `.SVG`** export.
- **Delivered Systems (`src/types/drawing.ts`, `constructiveGeometry.ts`, `ConstructiveOverlay.tsx`, `CurvilinearLens.tsx`, `svgBlueprintExporter.ts`, `studioThemes.ts`):** Unified multi-pass shader (Color+Shadow, Normal+Depth, 3×3 Sobel + hatching composite, Pass 3.5 constructive lines, Pass 4 interactive controls), fixed invalid Tailwind `/84`/`/86` utilities in `studioThemes.ts`, and implemented vertex-welded Ramer-Douglas-Peucker Layered `.SVG` blueprints.
- **Verification (`/` `361 kB` / `449 kB`, `sw-precache` `0550a36fc067`):** `verify_phase15_cdp.mjs` passed all 4 shaders (`0` idle draws), `2880×1800` Comic Ink Transparent PNG (`0` orange bleed), and `58–85 KB` multi-layer `.SVG` offline export.
- **Video Recreation Notes:** **Recommended Era 4 (`9865136`).** Huge visual showcase: cycle `Ghost Constructive -> Blue-Pencil -> Planar -> Comic Ink -> Skeleton Sheet` on `Fisheye` in seconds.

---

### Phase 16 — On-Device AI Photo-to-3D-Pose & Hand Reconstruction
- **Date:** `2026-11-26` | **Milestones:** `36–38` | **Git Commit:** `06b0941` (`06b09418806fc891cb9a5d50a77174c7df30cfdf`)
- **Visual & UI Signature:** **`Photo → Pose (AI)`** button in sidebar + **`Extract 3D Pose`** inside Reference Image card launching the frosted `PhotoToPoseModal` (`100% On-Device · Photos never leave your device`), overlaying multi-person 2D skeletons + bboxes and snapping 1–4 figures + matched hand gestures + camera angle + `Ghost Backdrop (35%)` straight onto Studio mannequins.
- **Delivered Systems (`scripts/syncAiAssets.mjs`, `public/ai/`, `src/ai/visionEngine.ts`, `src/ai/poseRetargeting.ts`, `PhotoToPoseModal.tsx`):** Self-hosted `@mediapipe/tasks-vision@^1.2.3` CPU SIMD WASM runtime (`31 MB` lazy bucket `mortal-mesh-ai-v1`, `0` `/ai/` bytes on boot), `mpToStudio` world retargeter across all `52` bones + `poleDirectionWorld` IK, `21`-point hand classifier across all `12` gestures, and cropped half-body fallback.
- **Verification (`/` `375 kB` / `462 kB`, `sw-precache` `e15f3098fa02`, `30` core + `4` AI):** `test_pose_retargeting.mjs` + `verify_phase16_cdp.mjs` verified `98%` confidence closed-loop reconstruction (`Victory` + `Lunge`), `Ctrl+Z` rollback (`0.0000m`), `0` idle draws, and true `offline: true` AI inference.

---

### Phase 17 — Interactive 6-Module Anatomy Academy, 3D Timed Gesture Gym, Share URLs & SEO Pages
- **Date:** `2026-11-26` | **Milestones:** `39–41` | **Git Commit:** `60e9d14` (`60e9d14e3fcee735aef161f9fcad6fab55e88c70`)
- **Visual & UI Signature:** Sidebar `Learn` strip (**`Academy` + `Gesture Gym`**), clickable bony **Landmark Callout Pins** on `Skeleton`, distraction-free Gesture Gym (`00:30` HUD + bell chimes + post-timer `ORBIT`), **`Share 3D Link`** (`/?p=...`), and `66` static SEO reference pages (`/poses`, `/hands`, `/gesture-timer`).
- **Delivered Systems (`academyCurriculum.ts`, `AnatomyAcademy.tsx`, `AcademyLandmarkPins.tsx`, `GestureGym.tsx`, `studioChime.ts`, `poseUrlCodec.ts`, `seoContent.ts`, `app/poses/`, `app/hands/`, `app/gesture-timer/`, `app/sitemap.ts`):** Non-destructive `sandboxSavedSceneRef`, `0`-draw `1 Hz` gym countdown, compact `~347`-char base64url scene codec (`/?p=`, `/?pose=`, `/?hand=`, `/?mode=gym`), and zero-Three.js static SEO catalog.
- **Verification (`71/71` routes, `/` `399 kB` / `486 kB`, `sw-precache` `be4472a159b9`):** `verify_phase17_cdp.mjs` passed 6 Academy modules, `30s` Gym (`0` idle draws), `/?p=` round-trip, `66` sitemap URLs (`200 OK`), and offline Gym/Academy execution.

---

### Phase 18 — Atelier 2D Study Pad, Responsive Split & Vellum Layouts, `X-Ray Slide Check` & Multi-Format Exports
- **Date:** `2026-11-27` | **Milestones:** `42–44` | **Git Commit:** `f5a85b9` (`f5a85b91ef9deda45973e4b7368aa4acf4a1d484`)
- **Visual & UI Signature:** Clean top **`Studio | Pad | School`** switcher (`WorkspaceModeBar`), **Atelier Study Pad** (`Col-Erase Pencil`, `Charcoal`, `Fineliner Ink`, `Eraser`, `Hold-to-Snap`, 3-layer stack, `50/50 Split` draggable divider on Desktop/Tablet, transparent **`Vellum Overlay` & `42/58 Stacked`** on phones), **`X-Ray Slide Check`** (`Surface | Skeleton | Loomis | Notan`), and offline **`.PSD` (`8BPS`), `.SVG`, `.PNG`, `.WEBP`, `.WEBM`** exporter.
- **Delivered Systems (`src/types/pad.ts`, `padBridge.ts`, `padRenderer.ts`, `padStorage.ts`, `padExporter.ts`, `PadCanvas.tsx`, `PadWorkspace.tsx`, `PadExportPopover.tsx`, `WorkspaceModeBar.tsx`, `SchoolWorkspaceSlot.tsx`):** Zero-WebGL `2D` canvas loop with S-Pen coalesced events + palm rejection, IndexedDB sketchbook persistence (`mortal-mesh-sketchbook-v1`), `containInPane` Studio containment, and lazy `ag-psd` (`8BPS`) splitting.
- **Verification (`/` `420 kB` / `508 kB`, `sw-precache` `1dc098da380a`, `33` core):** `verify_phase18_cdp.mjs` recorded `0` WebGL draws during sketching, `447 KB` `.PSD` (`8BPS`), Transparent `.PNG`, `.SVG`, `.WEBP`, offline IDB reload + export, and 5-viewport layout checks.
- **Video Recreation Notes:** **Recommended Era 5 (`f5a85b9`).** Show `Photo → Pose` AI extraction right beside the brand-new `50/50 Split` + Phone `Vellum` tracing pad and `.PSD` export.

---

### Phase 19 — `KINETIC-5` Interactive Anatomy School (8 Modules), Pad-Integrated Gesture Gym & Mobile/Tablet UI Polish
- **Date:** `2026-11-27` | **Milestones:** `45–47` + Responsive Overlay Fix | **Git Commits:** `1f9f563`, `9357fab`
- **Visual & UI Signature:** Consolidated **`School`** workspace (`KINETIC-5 Course (8) | Gesture Gym | My Studies`), **`X-Ray Sight`** tap-the-bone pin game revealing `skeleton-rig.glb` accuracy vectors, **`Draw on Pad`** Gesture Gym with `Orbit & Check`, and refined collision-free mobile/tablet portrait+landscape HUD overlays (`Stage` compact button, 2-row phone tutorial/gym bars, `containStudioInPane` ViewCube & `1×4` rail).
- **Delivered Systems (`kineticCurriculum.ts`, `SchoolWorkspace.tsx`, `LessonOverlayBar.tsx`, `LandmarkPinOverlay.tsx`, `StudyGalleryModal.tsx`, `GestureGym.tsx`, `app/anatomy-school/page.tsx`):** Non-destructive **Dual Studio + Pad Sandboxing**, IndexedDB `studies` gallery with `.PSD`/`.SVG`/`.WEBM` re-export, `/anatomy-school` SEO route (`67` sitemap URLs), plus `9357fab` 7-device portrait/landscape polish across `FloatingSidebar`, `WorkspaceModeBar`, `ViewportGizmo`, `StudioRightRail`, `StudioDock`, and `PadWorkspace`.
- **Verification (`72/72` routes, `/` `426 kB` / `513 kB`, `sw-precache` `d2c58c8aec19`):** `verify_phase19_cdp.mjs` + `verify_responsive_overlays_cdp.mjs` verified `0` WebGL draws during Module 1 & Gym countdown, `Avg Offset 86px` X-Ray Sight, `My Studies` offline `.PSD` export, and all 7 viewports cleanly.

---

### Phase 20 — `Spatial Eye Scoring`, GPU Body-Mass Morphs, Asaro `Planar Head` & 18-Group Kinetic Écorché
- **Date:** `2026-11-29` | **Milestones:** `48–50` | **Git Commit:** `efd3944` (`efd394414b104b91a74ef3688913ab76af54f8d5`)
- **Visual & UI Signature:** **Quantitative Sighting Feedback** (`Score My Eye` green 3D truth vs amber sketch Shoulder/Pelvis/Torso axis vectors + `Silhouette / Proportion / Tilts` scorecard + `Écorché` X-Ray chip), real-time GPU **`Athletic | Soft | Slender`** body mass sliders (`0` extra `.glb` bytes!), faceted Asaro **`Planar Head & Neck Bust`**, and **`18` poseable muscle groups (`35` living bellies)** swelling/stretching with interactive **`Inspect Origin / Insertion`** cards.
- **Delivered Systems (`spatialEyeScorer.ts`, `bodyMassMorphs.ts`, `planarBustGeometry.ts`, `PlanarHeadOverlay.tsx`, `muscleGroups.ts`, `MuscleEnvelopesOverlay.tsx`, `MuscleInspectorCard.tsx`):** `256×256` dilated contour scoring (`mortal-mesh:eye-stats:v1`), seam-free quantized-normal GPU morph synthesis, `Skeleton + Muscles` 1-tap Écorché mode, and `0`-loop imperative muscle matrix/cross-section scaling (`Biceps radialScale = 1.179` vs `Triceps 0.888`).
- **Verification (`72/72` routes, `/` `448 kB` / `535 kB`, `sw-precache` `af8cc13de17f`):** `verify_phase20_cdp.mjs` passed GPU morph isolation, Planar Head SVG export (`490` paths), interactive muscle inspection pins, Split/Vellum/Gym Eye scores, and all 7 viewports.

---

### Phase 21 — 7-Point IK, Mobile Drawer Fix, Study Pad 2.0 & Sectioned School Tutorial / Codex Slot
- **Date:** `2026-11-29` | **Milestones:** `51–53` | **Git Commit:** `1db4a86` (`1db4a86bb1611c78ae27034032ef9cc682c241c1`)
- **Visual & UI Signature:** Expanded top bar to **`Studio | Pad | School | Codex`**, added **`Chest`** (chamfered square) + **`Head`** (crosshair circle) IK reticles & **`Lock Body`** torso anchor, overhauled **Study Pad 2.0** (textured pencil tooth grain, full **`Lasso`** transform pill, animated upper-left **`Floating Layer Pill`**, **2nd-tap Brush & Paper Grid** popover, compact 8-icon fixed bottom toolstrip fitting `360px`, **`75%–300%` 1:1 Optically Synced Vellum Zoom**), and refactored `School` into a 5-section / 10-drill App Tutorial.
- **Delivered Systems (`runtimeIK.ts`, `IKHandleMarkers.tsx`, `IKMoveGizmo.tsx`, `StudioDock.tsx`, `padRenderer.ts`, `PadCanvas.tsx`, `PadWorkspace.tsx`, `StudioCanvas.tsx`, `appTutorialCurriculum.ts`, `TutorialOverlayBar.tsx`, `SchoolWorkspace.tsx`):** Multi-segment `solveChestIK` & `solveHeadIK`, mobile `FloatingSidebar` `56px` top-bar clearance, `camera.setViewOffset` 1:1 optical Vellum Zoom sync (`0` idle draws), and non-destructive `Tutorial` drill validation.
- **Verification (`72/72` routes, `/` `458 kB` / `546 kB`, `sw-precache` `de849f360f50`):** `verify_phase21_cdp.mjs` passed 7-pt IK + `Lock Body` (`0.00000` pelvis drift), `360px` non-scrolling dock/toolstrip, `200%` synced Vellum zoom (`dx=0, dz=0, subRatio=2`), Lasso undo, and Tutorial staging.
- **Video Recreation Notes:** **Recommended Era 6 (`1db4a86`).** Show `Athletic` + `Planar Head` + `35`-muscle Écorché + `7-Point IK Lock Body` + `Pad 2.0` `200%` synced Vellum zoom & Lasso in action.

---

### Phase 22 — `Codex`: *The Living Machine* Paid 15-Chapter Interactive Anatomy Course
- **Date:** `2026-11-29` | **Milestones:** `54–56` | **Git Commit:** `05d4d24` (`05d4d24a2361897c12189bea7a480c1adbeea663`)
- **Visual & UI Signature:** Dedicated **`Codex`** tier (*The Living Machine*: `15` chapters, `11` Edition 2 Studio Sheets, `77`-card searchable Pocket Desk Deck, offline LemonSqueezy/Founder unlock modal), live **`2:1` Scapulohumeral Coupling** (`[data-testid="rail-kinetic-coupling-toggle"]`), AAOS Clinical ROM cues inside `JointArcGizmo`, `28` bony GPS pins + 3-color spine + **`Coin-Stack`** foreshortening rings + fat-pad cushions, and **`5` procedural Pad Lab engines** (`Zone A/B Blind Recall`, `Turnaround Grid`, `Rubber-Band O1..O3`, `Forensic Fix-It`, `28-Pin GPS Drop`).
- **Delivered Systems (`src/types/codex.ts`, `kineticCoupling.ts`, `aaosRomData.ts`, `chapters.ts`, `referenceDeck.ts`, `codexProgress.ts`, `codexEntitlement.ts`, `api/codex/activate/route.ts`, `PadLabTemplates.tsx`, `LivingPlateControls.tsx`, `CodexWorkspace.tsx`, `CodexOverlayBar.tsx`, `DeskDeckPanel.tsx`, `CodexUnlockModal.tsx`):** Strictly lazy-loaded curriculum (`next/dynamic`), stateless HMAC-SHA256 activation (`MM-CODEX-TEST-2026`), `1d/4d/14d` Spaced Recall (`mortal-mesh:codex:v1`), and clean `School` separation.
- **Verification (`73/73` routes, `/` `473 kB` / `560 kB`, `sw-precache` `1f1f01f62a80`, `39` core URLs):** `verify_phase22_cdp.mjs` passed `0°→180°` shoulder/clavicle `2:1` scrubbing (`Clav +30.0°`), Zone B blind curtain scoring, Ch. 5 Top-Down ViewCube snap, 28 projected pins (`0` NaNs), Desk Deck search, 7 viewports, and Airplane Mode Codex launch.

---

### Phase 23 — `Codex` 5-Step Interactive `Learn → Practice Lab` Lesson Engine & 15 Inline SVG Biomechanical Schematics
- **Date:** `2026-12-02` | **Milestones:** `57–59` | **Git Commit:** `4d46083` (`4d460839306b3afa95185f79df95937dbbaeb22d`)
- **Visual & UI Signature:** Opening any Codex chapter now launches an editorial split-screen (**`50/50` Desktop/Tablet**, `44% 3D / 56% Sheet` on Phones) **5-Step Lesson Player** (`1. Concept`, `2. Mechanics`, `3. States`, `4. Trap/Fix`, `5. Palpate`) paired with **15 crisp inline SVG schematics** reacting live to 3D scrubbers, clickable **`Neutral | Contracted | Stretched`** cards, 3D **Forensic `Trap vs Fix`** toggle, `30s` palpation countdown, **`Chapters ▾`** quick-jump dropdown, and dual `Lesson X/5` + `Lab Done` Hub badges.
- **Delivered Systems (`src/data/livingMachine/lessonContent.ts`, `LessonSchematics.tsx`, `CodexLessonPlayer.tsx`, `CodexOverlayBar.tsx`, `CodexWorkspace.tsx`, `codexProgress.ts`, `page.tsx`):** `75` structured lesson steps across all `15` chapters (`0` PDFs/images in `public/`), preserved Pad strokes seamlessly across `Practice Lab <-> Learn` toggles (`pendingCodexPadRestoreRef`), and Ch. 7 coupling override on Forensic Trap.
- **Verification (`73/73` routes, `/` `474 kB` / `562 kB`, `sw-precache` `d48484eae296`, `40` core URLs):** `verify_phase23_cdp.mjs` verified all `15` chapters, Ch. 7 3D+SVG scrubber sync, `0` idle draws on Step 3/Step 5/Pad sketching, `391040px` Pad preservation, 7 viewports, and offline Ch. 8/11 playback.

---

### Phase 24 — `Codex` Plain-English Overhaul, 74-Entry 3D Visual Glossary & Playful Interactive Mechanics
- **Date:** `2026-12-02` | **Milestones:** `60–62` | **Git Commit:** `3af0bb5` (`3af0bb5c1269b62b3d6467c8d4a51411281d0d0f`)
- **Visual & UI Signature:** Dual **Plain English | Pro Terms** reading mode across all `15` lessons + `15` SVG schematics, clickable underlined `AnatomyTerm` glossary chips (`74` entries, `219` `[[term]]` tokens) opening portal popovers with **`Show on 3D ✨`** pulsing rings directly over the 3D anatomy (`SpotlightHighlightOverlay`), **X-Ray Layer Peel (`1.Shapes | 2.Bones | 3.Muscles | 4.Light`)**, Discovery Missions (`Aha! Unlocked ✓`), **1-tap Quick Eye Check**, **`Spot & Fix` Beat A → B mini-game**, circular SVG palpation ring + Web Audio cues + **Level / XP / Streak** Hub progress strip.
- **Delivered Systems (`glossary.ts`, `AnatomyTerm.tsx`, `RichLessonText.tsx`, `SpotlightHighlightOverlay.tsx`, `DeskDeckPanel.tsx`, `CodexLessonPlayer.tsx`, `CodexOverlayBar.tsx`, `CodexWorkspace.tsx`, `codexProgress.ts`, `page.tsx`):** Persisted `mortal-mesh:codex-prefs:v1`, pure CSS portal spotlight overlay (`0` idle WebGL draws after `<= 1300ms`), and unified dark/gray light editorial lesson cards.
- **Verification (`73/73` routes, `/` `476 kB` / `563 kB`, `sw-precache` `7c8b3bd1576c`, `41` core URLs):** `verify_phase24_cdp.mjs` confirmed `0` broken glossary tokens across `219` tags, lazy chunk isolation (`696.*.js` `175.1 KB`, `827.*.js` `16.3 KB`), `0` WebGL draws on Spotlight/Quick Check, `XP=60`, 7 viewports, and offline Ch. 8/11 reload.

---

### Phase 25 — Full-App Tri-Perspective Audit, Joint Council Synthesis & Active QA Remediation
- **Date:** `2026-12-02` | **Milestones:** `63–65` | **Git Commit:** `9b7c1bb` (`9b7c1bbbe439f808fcb35eb66b6878372d42b935`, `origin/main`)
- **Visual & UI Signature:** Polish, mathematical rigor & offline immunity across every tier: pixel-accurate **Vellum Spatial Eye** shoulder/pelvis vector alignment (`89%` with `89% === 89%` `Flip H` parity), organically twisting Écorché muscle bellies hugging flexed/twisted torsos, clean `360px` phone Pad X-Ray bar + collision-free Lasso pill avoidance above `L1 · Construct`, and rock-solid **Airplane Mode (`offline: true`)** routing.
- **Tri-Perspective Audit & Joint Council Remediations (`Batches 1–3`):**
  - **Batch 1 — AI Vision & Biomechanics (`src/ai/visionEngine.ts`, `src/ai/poseRetargeting.ts`, `src/components/MuscleEnvelopesOverlay.tsx`, `src/data/muscleGroups.ts`):**
    - Fixed `P0` duplicate multi-hand assignment by indexing `handCandidates` with `handIndex` inside `Set<number>` instead of comparing spread object clones.
    - Replaced world-fixed `midControlBias` with zero-allocation scratch quaternion rotation (`_originDeltaQ`, `_insertDeltaQ`, `_midBiasQ`) via `resolveActualMuscleBoneName` and refined `latissimus-dorsi` anchors (`spine_02 -> upperarm_{s}`, radii `0.034 / 0.026`); removed dead `footPitchDeg` in `solveFootOrientation`.
  - **Batch 2 — Pad 2.0 Spatial Eye, Mobile HUD & Bridge Lifecycle (`src/components/pad/PadWorkspace.tsx`, `src/components/pad/PadCanvas.tsx`, `src/components/pad/PadExportPopover.tsx`):**
    - Fixed `P0` Vellum Spatial Eye vertical shift (`boxRect.top - paneRect.top`) + added empty-canvas guard on `handleScoreMyEye` and empty Timelapse / Transparent PNG exports.
    - Compacted `360px` `pad-xray-bar`, added `halfPillW` horizontal clamping + top-left `L1 · Construct` (`pad-floating-layer-pill`) exclusion flip for `pad-lasso-action-pill`, removed redundant `tool` dep from `PadBridge` registration `useEffect`, and wired `Escape` popover/score dismissal.
  - **Batch 3 — Offline PWA Hardening, Sandbox Isolation & SEO JSON-LD (`public/sw.js`, `src/components/PwaManager.tsx`, `src/app/page.tsx`, `src/app/poses/page.tsx`, `src/app/hands/page.tsx`, `src/app/gesture-timer/page.tsx`):**
    - Fixed `P0` `handleNavigate` cache poisoning so visiting `/poses` caches under `url.pathname` instead of overwriting `'/'`; added `resolveActiveCacheName()` wake-up cache lookup and `503` offline-miss fallback in `handleCacheFirst`.
    - Added `disposed` unmount guards & `registration.installing` listener cleanup in `PwaManager.tsx`, preserved/restored `kineticCouplingEnabled` + cleared `codexSpotlightTimerRef` across School/Codex sandboxing in `page.tsx`, and added `CollectionPage`/`WebApplication` JSON-LD metadata on `/poses`, `/hands`, and `/gesture-timer`.
- **Final Verification (`73/73` routes, `/` `476 kB` / `564 kB`, `sw-precache` `68e42f3a7713`, `41` core URLs):**
  - `npx tsc --noEmit`, `node scripts/validatePoses.mjs` (`50` poses + `12×2` hands, `0` violations), `! grep -rn "console\.log" src/`, `du -sh public/models` (`4.2M`), and referential integrity check (`18` muscles / `35` bellies, `74` glossary, `219` tokens, `77` desk cards, `9` AAOS entries, `0` violations) all exited `0`.
  - Production Chrome & True Airplane Mode QA (`verify_phase25_final.mjs`, `0` console/page/network errors): verified SEO/API (`400/400/403/200`), Studio `idleDefault: 0`, `Notan + Comic Ink + Fisheye` `idleShader: 0`, Transparent PNG (`cornerAlpha: 0`), Layered `.SVG`, all `5` models + Écorché + IK + `/?p=` (`len=347`), closed-loop MediaPipe Contrapposto (`Confidence 96%`) + Blank rejection, Pad `0` WebGL draws + `89%` (`89% === 89%` `Flip H`) + `200%` zoom + `8BPS` `.PSD`/`PNG`/`SVG`/`WEBP`, School `0`-draw Gym + `kineticCouplingEnabled` restore, Codex `0`-draw Spotlight/Quick Check, **True `offline: true`** (unpoisoned `/`, offline AI, offline IDB `10` strokes + offline `8BPS` `.PSD`, offline Codex Ch. 8/11), and visual + bounding-box checks across all `7` viewports (`360×740`, `384×760`, `412×915`, `915×412`, `800×1280`, `1280×800`, `1440×900`).
- **Video Recreation Notes:** **Recommended Era 7 (`9b7c1bb`).** Final showcase sweep: Contrapposto Studio -> Photo-to-Pose AI -> `50/50 Split` + `Vellum Spatial Eye (89%)` -> Phone `360px` Codex 5-step Lesson (`Plain | Pro` + `Show on 3D ✨` + Écorché).

---

### Phase 26 — Master Rigged 22-Bone Z-Anatomy Sculpted 2-Layer Écorché Integration
- **Date:** `2026-12-07` | **Milestones:** `66–68` | **Git Commit:** `3faa319` (`3faa319...`, followed by GLB restorations `52860c7` / `045405d`) | **Parent Commit:** `dd5e312`
- **Visual & UI Signature:** Adds the sculpted 6-mesh, 22-bone **Z-Anatomy Écorché** (`Écorché` pill in Model selector, `ATTRIBUTIONS.md` `CC BY-SA 4.0`) with dedicated concentric **2-Layer Controls** (`Bones Only | X-Ray (55%) | Solid`, `Skeleton Layer` toggle, `Muscle Opacity 0–100%` slider + `0%/50%/100%` stops, and `Functional` 6-color vs `Studio Clay` terracotta shading), clean `"22-Bone Core Rig · Wrist Only"` popover notice, `"N/A on Écorché"` Body Mass guard, upgraded Codex Step 3 `Color Wrap` -> real sculpted Écorché, Pad 2.0 `X-Ray Slide Check -> Écorché`, compact `/?p=` `za` sharing, and **`Offline Ready (6/6 Models)`**.
- **Implemented Architecture & Files:**
  - **Milestone 66 (Asset Audit & Repair + Core Rig Integration):** Audited & repaired `public/models/z-anatomy-unified.glb` via `draco3d` (`342` stray legend vertices removed, X-centered `0.000024m`, Y-grounded `[0, 2]`, `22` symmetric bones, rigid-island `layer_skeleton` weighting + connected-island-barriered 4-bone smooth `muscle_*` weighting with zero torso/axilla tearing, `1.2M` Draco GLB); registered `'z-anatomy'` in `src/data/modelCatalog.ts` (`supportsBodyMassMorphs: false`, `hasFingerBones: false`, `hasSculptedEcorche: true`); added `ZAnatomyColorMode`, `ZAnatomyLayerState`, `DEFAULT_Z_ANATOMY_LAYERS`, and `clampZAnatomyLayers` in `src/types/scene.ts`; added `Z_ANATOMY_MAPPING` & split `lowerarm/hand` pronation T-Pose calibration in `src/rig/rigAdapter.ts`; gated `src/rig/bodyMassMorphs.ts` on `supportsBodyMassMorphs`; updated `src/components/JointControlPopover.tsx`.
  - **Milestone 67 (Concentric 2-Layer Material Engine, Sculpted Layer UI, Codex Step 3 & Pad X-Ray):** Created `src/utils/zAnatomyMaterials.ts` (`renderOrder=1` `layer_skeleton` with `polygonOffset` anti-Z-fighting vs `renderOrder=2` `muscle_*` toggling `transparent`/`depthWrite` at `0.995`, plus `2-Value Notan` toon & constructive ghost syncing); updated `src/components/AnatomyModel.tsx` (isolated per-instance cloned materials, visible-mesh `computeSkinnedBounds`, suppressed procedural `MuscleEnvelopesOverlay` on `'z-anatomy'`); filtered hidden meshes in `src/utils/svgBlueprintExporter.ts`; added sculpted 2-Layer `Anatomy Layers` UI & `"Switch to Sculpted Écorché"` CTA in `src/components/FloatingSidebar.tsx`; set `layer2MuscleModelId: 'z-anatomy'` & `hasSculptedEcorche: true` in `src/types/codex.ts`; wired `handleChangeZAnatomyLayers`, `handleSwitchToSculptedEcorche`, live pose-preserving Codex Step 3 `'z-anatomy'` swaps, and Pad 2.0 `X-Ray -> Écorché` capture in `src/app/page.tsx`.
  - **Milestone 68 (Persistence, Share URLs, `6/6` Offline PWA & Documentation):** Added backward-compatible `zAnatomyLayers` persistence in `src/types/sceneIO.ts`, `src/utils/sceneSerialization.ts`, and `src/app/page.tsx`; added compact `za: [skeleton01, opacityPct, studio01]` encoding/decoding in `src/utils/poseUrlCodec.ts`; added `/models/z-anatomy-unified.glb` to `OPTIONAL_MODEL_URLS` in `scripts/generatePrecache.mjs` (`public/sw-precache.json` `version=e5389d873272`, `41` core URLs, `4` optional models); added `ATTRIBUTIONS.md` and updated `progress.md` per Section 3.4.
- **Final Verification Outputs:**
  - `npx tsc --noEmit`, `node scripts/validatePoses.mjs` (`50` poses + `12×2` hand gestures, `0` violations), `! grep -rn "console\.log" src/`, and `rm -rf .next && npm run build` (`73/73` routes built, `/` `480 kB` / `567 kB` First Load JS, `0` SEO/AI paths in `coreUrls`) all exited `0`.
  - Production Chrome + Direct Visual PNG Inspection + True Airplane Mode QA (`PORT=3026`, `0` console/page/network errors): verified `Idle WebGL draws (2s): 0`, visually inspected `T-Pose` (Functional Solid), `Contrapposto` (`X-Ray 55%`), `Action Lunge` (`Bones Only 0%` & `Studio Clay 100%`), `Victory Arms Raised` (`2-Value Notan` & `Comic Ink`), Transparent PNG (`cornerAlpha: 0`), `Bones Only` Layered `.SVG` (`silhouette-contours`), `"22-Bone Core Rig · Wrist Only"` + Wrist FK sliders, `"N/A on Écorché"` Body Mass badge, multi-figure Clay/Bone isolation + Figure Lock immunity, Codex `Ch. 1` Step 3 (`28` pins, `0` NaNs) + `Ch. 2` Step 3, Pad 2.0 `X-Ray -> Écorché` + `Score Eye`, `localStorage` autosave & `/?p=` Share URL round-trip, `Offline Ready (6/6 Models)` + True `offline: true` reload/posing, and `0` horizontal overflow (`tabs: 4`, `railBtns: 4`) across all `7` viewports (`360×740`, `384×760`, `412×915`, `915×412`, `800×1280`, `1280×800`, `1440×900`).
- **Video Recreation Notes:** **Recommended Era 8 (`3faa319`).** Show `Action Lunge` morphing `Bones Only (0%)` -> `X-Ray (55%)` -> `Solid (100%)` -> `Studio Clay`, dual-figure Locked Skeleton vs Terracotta Écorché, `Codex` Ch. 1 `3. Color Wrap`, and `Pad 2.0` X-Ray Écorché overlay.

---

### Phase 27 — Model Catalog Rebrand, Planar Head Relocation, Strict Exclusive 6-Layer `Anatomy Layers` Lock & Full 52-Bone Z-Anatomy Integration
- **Date:** `2026-12-08` | **Milestones:** `69–71` | **Parent Commit:** `045405d`
- **Visual & UI Signature:** Cleanly groups models into **`Figures`** (`Classic Male`, disabled `Classic Female` + `Soon` pill), **`Mannequins`** (`Male 1 · Slim`, `Male 2 · Athletic`, `Female 1`), and **`Anatomy`** (`Skeleton`, **`Écorché 6-Layer`**); relocates `Planar Head` + `Frame Head & Neck Bust` into each surface/skeleton figure's **`Proportions & Head`** sub-drawer and removes all procedural muscle UI; strictly locks **`Anatomy Layers`** on non-Écorché models behind a single 1-tap `Switch to Écorché (6-Layer)` CTA; unlocks the **6-Layer Anatomy Deck** (`Full Écorché`, `Skeleton Only`, `X-Ray Muscles`, `Prime Movers`, 6 individual color-coded eye/slider channels, muted atelier `Functional | Studio Clay` palettes, `CC BY-SA 4.0`) + full **52-bone hand gestures** (`Peace`, `Fist`, `Pinch`) on the immutable `453K` `public/models/z-anatomy-unified.glb`; adds Codex Step 3 regional emphasis (`Chapter Focus` <-> `All 6 · 100%`) and exact 6-layer Pad X-Ray ghosting/restore.
- **Implemented Architecture & Files:**
  - **Milestone 69 (Catalog Rebrand, Open-Access Hook, Planar Head Relocation & 52-Bone Rig Parity):** Grouped & rebranded `src/data/modelCatalog.ts` (`MODEL_CATALOG_GROUPS`, disabled `classic-female` stub, `supportsPlanarHead`, `hasAnatomyLayers`, `isProFeature`, `resolveMannequinModelId` aliasing `'z-anatomy-unified'` -> `'z-anatomy'`, `z-anatomy` `hasFingerBones: true`); added open-access paywall hook `hasEcorcheAccess()` in `src/utils/codexEntitlement.ts` (true unless `NEXT_PUBLIC_ENABLE_ECORCHE_PAYWALL === 'true'`); mapped `'z-anatomy'` to all **52** canonical bones (`CLASSIC_MAPPING`) and updated `calibrateArmSideToTPose` (`55%` forearm / `45%` hand knuckle-vector pronation split) in `src/rig/rigAdapter.ts`; updated Drill 5 in `src/data/appTutorialCurriculum.ts` + `src/app/page.tsx` and synced `Classic Male` label in `src/components/school/GestureGym.tsx`.
  - **Milestone 70 (6-Layer Deck, Muted Palettes, Exclusive Lock UI, Codex Step 3 & Pad X-Ray):** Added `ZAnatomyLayerKey`, `ZAnatomyLayerChannel`, `ZAnatomy6LayerState`, `ZAnatomyLayerPresetId`, `Z_ANATOMY_LAYER_META`, `buildZAnatomyPresetState`, `detectMatchingZAnatomyPreset`, and `clampZAnatomy6Layers` (with legacy 2-layer migration) in `src/types/scene.ts`; updated `src/utils/zAnatomyMaterials.ts` with muted Functional/Studio Clay palettes, forced `vertexColors: false`, concentric per-channel syncing, `CODEX_CHAPTER_PRIMARY_MUSCLE_LAYERS`, `getCodexStep3ZAnatomyLayers`, and `buildPadXRayGhostLayers`; unmounted unused procedural `<MuscleEnvelopesOverlay>` and suppressed `PlanarHeadOverlay`/`shrinkInnerHead` on `'z-anatomy'` in `src/components/AnatomyModel.tsx`; updated `src/components/StudioPrimitives.tsx` & `src/components/FloatingSidebar.tsx` with relocated `Proportions & Head` + strict exclusive `Anatomy Layers` lock/deck; added `Chapter Focus | All 6 · 100%` control in `src/components/codex/LivingPlateControls.tsx`, `src/components/codex/CodexOverlayBar.tsx`, and `src/data/livingMachine/chapters.ts`; wired `onSplitXRayActiveChange`, `savedPadXRayLayersRef`, and Vellum X-Ray state restoration across `src/components/pad/PadWorkspace.tsx` and `src/app/page.tsx`.
  - **Milestone 71 (Persistence, `6/6` Offline PWA & Full QA):** Added `zAnatomy6Layers` + backward-compatible `zAnatomyLayers` / `'z-anatomy-unified'` parsing across `src/types/sceneIO.ts`, `src/utils/sceneSerialization.ts`, `src/utils/poseUrlCodec.ts` (`za6` compact encoding), and `src/app/page.tsx`; rebuilt `public/sw-precache.json` (`version=f441cddfad1b`, `41` core URLs including `/draco/draco_decoder.wasm`, `4` optional models including `453K` `/models/z-anatomy-unified.glb`); updated `progress.md`.
- **Final Verification Outputs:**
  - `sha256sum public/models/z-anatomy-unified.glb` (`91f153d6...fe04f`, `453K`) verified untouched; `LEGACY_ALIAS_AND_MIGRATION_OK` verified in Node; `npx tsc --noEmit`, `node scripts/validatePoses.mjs` (`50` poses + `12×2` hands, `0` violations), `! grep -rn "console\.log" src/`, and `rm -rf .next && npm run build` (`73/73` routes built, `/` `475 kB` / `562 kB` First Load JS) all exited `0`.
  - Production Headless Chrome CDP QA + Direct Visual PNG Inspection (`PORT=3027`, `0` console/page/network errors): verified `Idle WebGL draws (1500ms): 0`, `tabs: 4`, `rail: 4`, grouped Model Catalog + disabled `Classic Female · Soon`, relocated `Planar Head`, strict exclusive `Anatomy Layers` lock across all `5` non-Écorché models (`0` procedural controls), `Écorché 6-Layer` unlock (`52-Bone Full Rig`, `BodyParts3D (CC BY-SA 4.0)`), full 52-bone `Peace`/`Fist`/`Pinch` hand articulation (`Gestures | Wrist` tabs + angled 3/4 visual close-ups), 4 quick presets + `Studio Clay` + `Notan` + `Comic Ink` Transparent PNG (`2880×1514`, `cornerAlpha: 0`, `centerAlpha: 255`), Pad X-Ray live 6-mesh WebGL ghost (`0.25` opacity, `vertexColors: false`) & exact per-layer restoration (`Skeleton 100%, Flexors 80%, Extensors 100%, Stabilizers 40%, Spirals 0%, Tendons 60%`), `localStorage` autosave + `/?p=` (`len=392`) round-trip, Codex `Ch. 7` Step 3 (`Chapter Focus` <-> `All 6 · 100%`), School Drill 5, `Offline Ready (6/6 Models)` + True Airplane Mode (`offline: true`), and `0` horizontal overflow across all `7` viewports (`360×740`, `390×844`, `412×915`, `768×1024`, `812×375`, `1024×768`, `1440×900`).
- **Video Recreation Notes:** **Recommended Era 9 (`117bd65`).** Compare the locked `Anatomy Layers` card on `Female 1` -> 1-tap `Switch to Écorché (6-Layer)` -> 6-layer presets & independent channel sliders -> close-up 52-bone `Peace / Fist / Pinch` on `z-anatomy` -> Codex `Ch. 7` Step 3 regional emphasis -> Pad X-Ray live ghost + exact state restore.

---

### Phase 28 — Master Z-Anatomy 52-Bone Rig & Anatomy Overhaul, Exclusive Auto-Pop-Down `ANATOMY LAYERS` UI & Direct Single-Repo `/codex-carnis` Integration
- **Date:** `2026-12-08` | **Milestones:** `72–75` | **Parent Commit:** `117bd65`
- **Visual & UI Signature:** Overhauls `public/models/z-anatomy-unified.glb` (`452K` Draco) from skeletal pivots (`9/9` Blender biomechanical audit PASS with `0` spikes `>3.5x` and `0` stranded hand verts), exposing crisp terracotta six-pack `Rectus abdominis` framed by ochre-amber `External abdominal oblique`, stripping aponeurosis/facial/pelvic clutter, and calibrating all 52 bones + 5-finger phalanges (`calibrateArmSideToTPose`); removes the locked `Anatomy Layers` card on non-Écorché models (`null`) while keeping `Planar Head` + `Frame Bust` under `Proportions & Head` and auto-popping `ANATOMY LAYERS` open beneath `Scene Figures` ONLY when `Écorché 6-Layer` is selected; integrates Codex Carnis directly inside Mortal Mesh at `/codex-carnis` and `/codex-carnis/studio-editor` behind `.codex-carnis-root` isolation with a smart in-browser vs. installed-PWA breakout launcher, strict 2-layer `3D Écorché`, relative `Beam to Mortal Mesh` sync back to `/?from=codex-carnis&...`, and full offline PWA pack caching.
- **Implemented Architecture & Files:**
  - **Milestone 72 (Blender `rebuild_master_rig.py` Overhaul, GLB Export & `RigAdapter` Parity):** Fixed `classify_layer` so `Rectus abdominis` (`L=1/R=1`) stays unobscured terracotta `muscle_flexor` and `External abdominal oblique` (`L=1/R=1`, windowed `35,242` anterior sheath faces) routes to ochre-amber `muscle_spiral`; excluded cranial aponeurosis, `temporoparietalis`, `platysma`, `palatopharyngeus`, fasciae, and pelvic-floor clutter while keeping superficial facial muscles; anchored shoulder, elbow, wrist, hip, knee (`3.3°`), ankle (`3.1°`), cervical (`9.3°`), and 30 finger bones onto exact symmetrical skeletal pivots (`L/R = 0.99–1.00` across all 6 decimated meshes); replaced shoulder/forearm/digit weight cliffs with symmetry-safe Lipschitz-bounded `(1 - u)^2` ramps (`max_b=2` on torso blends) + 4 inverse-edge-length post-decimation smoothing passes; exported via `stage4_export_glb.py`, Draco-compressed (`2.79 MB -> 461.9 KB` -> `452K` on disk), deployed `public/models/z-anatomy-unified.glb`, and extended `calibrateArmSideToTPose` in `src/rig/rigAdapter.ts` for Z-Anatomy T-Pose finger/thumb parity.
  - **Milestone 73 (Exclusive Auto-Pop-Down `ANATOMY LAYERS` UI & Drill 5 Copy):** Added `.anatomy-layers-popdown` animation in `src/app/globals.css`; refactored `src/components/FloatingSidebar.tsx` to return `null` (zero DOM node, zero `Locked` card/badge) when `activeMannequin?.modelId !== 'z-anatomy'`, relocate the `ANATOMY LAYERS` deck right beneath `Scene Figures` above `Pose Presets`, and auto-expand `openSections.layers` when switching onto `z-anatomy` while preserving manual collapse/re-expand; updated Drill 5 copy in `src/data/appTutorialCurriculum.ts`.
  - **Milestone 74 (Direct Single-Repo Codex Carnis Integration at `/codex-carnis` & PWA Browser Breakout):** Added Codex Carnis tokens (`walnut-deep`, `vellum-warm`, `brass-aged`, `terracotta-flex`, etc.) + `serif` font family in `tailwind.config.ts`; created style-isolated `src/app/codex-carnis/codex-carnis.css` scoped strictly under `.codex-carnis-root`; built lightweight zero-dependency 51-icon `src/components/codex-carnis/CodexIcons.tsx`; ported non-portal types (`src/types/codexCarnis.ts`), pack data (`src/data/codex-carnis/*`), procedural parchment/foley/rig helpers (`src/lib/codex-carnis/*` w/ TS `Array.from` compatibility), and UI components (`src/components/codex-carnis/*` including `ssr: false` dynamic `Anatomy3DStage` strictly 2-layer Muscle + Skeleton, zero skin controls, `frameloop="demand"`); created `/codex-carnis/layout.tsx`, `page.tsx`, and `studio-editor/page.tsx`; implemented `src/utils/codexCarnisLauncher.ts`, `src/components/CodexCarnisLaunchButton.tsx` (mounted in `src/components/codex/CodexWorkspace.tsx` header), and `src/components/codex-carnis/PwaBreakoutBar.tsx`; wired `?from=codex-carnis&...` + same-origin `CODEX_CARNIS_BEAM` `postMessage` synchronization in `src/app/page.tsx` (`buildCodexCarnisBeamSnapshot`). Never modified `/home/sheen/codex-carnis` and omitted portal/auth files.
  - **Milestone 75 (Headers, Offline Pack Precache, Build & Full QA):** Added `/packs/:path*` (`Cache-Control: public, max-age=3600, stale-while-revalidate=86400`) headers in `next.config.mjs` and `vercel.json`; updated `scripts/generatePrecache.mjs` + `public/sw.js` to track & background-warm `optionalPackUrls` (`/codex-carnis`, route chunks, `/packs/*/manifest.json`) without bloating `CORE_URLS`; verified mobile `360px` header wrapping in `DraftingTable.tsx` + `TechniquePill.tsx`; updated `progress.md`.
- **Final Verification Outputs:**
  - **Blender 9/9 Audit (`rebuild_master_rig.py`):** `T-Pose 1.70x`, `Overhead 150° 2.58x`, `Elbow Flex -120° 1.98x`, `Deep Squat 2.62x`, `Spine Twist +30° 1.91x`, `Fist Curl -75° 2.54x`, `Foot & Toe Roll 1.40x`, `Cross-Chest Reach 2.00x`, `Hand-Detachment stranded_verts=0` (**all 9 PASS with `0` spikes >3.5x**).
  - **Static, Hygiene & Clean Build:** `npx tsc --noEmit`, `node scripts/validatePoses.mjs` (`50` poses + `12×2` hand gestures, `0` violations), `grep -rn "console\.log" src/` (`0` matches), `grep -rn "localhost"` in Codex Carnis files (`0` matches), and `rm -rf .next && npm run build` (`75/75` routes built; `/` `306 kB` / `563 kB` First Load JS — zero bundle bloat; `/codex-carnis` `52.5 kB / 331 kB`; `/codex-carnis/studio-editor` `2.5 kB / 110 kB`; `public/sw-precache.json` `version=3fffd13aba69` w/ `61` core URLs, `4` optional models, `6` optional pack URLs, `4` lazy AI assets) all exited `0`.
  - **Production Headless Chrome + Visual PNG Inspection + Offline & 7-Viewport QA (`PORT=3028`, `pageErrors: []`, `consoleErrors: []`):** Visually inspected `Neutral Standing`, `T-Pose` (`+ 7-Pt IK` Head/Chest/Pelvis reticle alignment), `Arms Crossed Confident`, `Victory Arms Raised`, `Heroic Power Stance`, back-side `Neutral Standing`, auto-pop-down `ANATOMY LAYERS`, Codex Carnis `2.5D Plate` (`rgb(239, 229, 206)`), `3D Écorché` (strictly 2 layers, `hasSkinControl: false`, `idleDraws: 0`), `Beam to Mortal Mesh` return to `/?from=codex-carnis&...`, regular vs mocked standalone PWA launcher (`_blank`, `noopener,noreferrer`, `launchedFrom=pwa`), `Offline Ready` (`SW active: true`) + True `offline: true` reloads on BOTH `/` and `/codex-carnis`, and `0px` overflow across all `7` viewports (`360×740`, `384×760`, `412×915`, `915×412`, `800×1280`, `1280×800`, `1440×900`) on both `/` and `/codex-carnis`.
- **Video Recreation Notes:** **Recommended Era 10 (`main` / Phase 28).** Contrast pre-overhaul vs repaired 52-bone `Écorché 6-Layer` (`Victory Arms Raised`, `Arms Crossed Confident`, unobscured terracotta six-pack abs & ochre obliques), showcase `ANATOMY LAYERS` popping open automatically beneath `Scene Figures` on `Écorché 6-Layer` (`null` on mannequins), launch `/codex-carnis` from the Codex header (`2.5D Plate` -> `3D Écorché` strict 2-layer), and click `Beam to Mortal Mesh` to sync directly back into Studio.

---

### Phase 29 — Codex Carnis v2 Pure-3D Unified Rebuild (`CC1` + `CC2` Fusion)
- **Date:** `2026-12-09` | **Branch:** `feat/codex-carnis-unified` | **Parent Commit:** `8913581` (`main`)
- **Visual & UI Signature:** Fuses `cc1`'s full-bleed edge-to-edge editorial wings + physical brass-astrolabe `Aether Goggles` with `cc2`'s repaired 52-bone, 6-mesh `z-anatomy-unified.glb` (`2.00m` grounded) pure-3D WebGL stage; eliminates `2.5D Plate`, `Skin` layer controls, and `Front | Side | Back` completely; embeds a persistent 3-swatch paper theme switcher (`Aged Parchment` `#EFE5CE` default, `Indigo Plate` `#10233B`, `Warm Graphite` `#2B2926`); adds `⟲ Left` / `⟳ Right` (`±45°` + press-and-hold turntable orbit), `Free Move` (`OrbitControls` paused automatically while dragging overlays), and `Reset View` (`R`); syncs draggable brass `Study Light` puck (`RAKE °`) directly to 3D directional lighting & `2-Value Notan`; supports zoomed-in occlusion-free Study Base Poses + live 3D articulation across **all 12 joints** (`cranium` .. `feet`) bidirectionally synced to `JointDofMiniDiagram`; and upgrades `Aether Goggles` (`G`, `T`, `Esc`) to real-time dual-pass **GPU stencil circular aperture** (`1.0×–3.0×` off-center magnification + independent `MUSCLE -> PRIME -> BONE` peel / `X-Ray` shutter at **`0` idle WebGL draw calls**).
- **Implemented Architecture & Files:**
  - **Milestone 1 (Types, 12-Joint Atlas, 52-Bone Poser & Diagram):** Consolidated `src/types/codexCarnis.ts`; created `src/data/codex-carnis/wholeBodyJointAtlas.ts` (`12` joints, occlusion-free Study Base Poses, spherical camera targets, AAOS sliders); upgraded `src/lib/codex-carnis/zAnatomy52Pose.ts` (`applyWorldAxisDelta`) and created `src/lib/codex-carnis/wholeBodyJointPoser.ts` (`computeShoulderRhythmTelemetry` 2:1 split, deterministic 52-bone posing + world-projected `projectLive3DOverlayLandmarks` & 12 clickable joint pins); upgraded `src/components/codex-carnis/JointDofMiniDiagram.tsx`.
  - **Milestone 2 (Pure-3D Stage, Stencil Aether Goggles & 2D Plate Removal):** Created `src/components/codex-carnis/UnifiedVitruvian3DStage.tsx` (`frameloop="demand"`, `gl={{ stencil: true, alpha: true, preserveDrawingBuffer: true }}`, dual-pass circular GPU stencil renderer, live dynamic DPR/buffer sync, adaptive portrait FOV + upper framing, synchronized Vitruvian / 8-Head / `Loomis | Bridgman | Vilppu` / interactive pins SVG overlay); upgraded `src/components/codex-carnis/AetherGogglesOverlay.tsx` (removed 2D snapshots & `Skin`, added `XR` X-Ray plunger & `MUSCLE | PRIME | BONE` rotary collar), `BrassLamp.tsx`, and `MasterGuidelinesOverlay.tsx`; rewrote `src/app/codex-carnis/studio-editor/page.tsx` into a 12-joint 3D Atlas Inspector and deleted `30` obsolete 2D/plate/legacy files (`AnatomyStage.tsx`, `SimplifiedSkeletonSVG.tsx`, `TightMuscleVectorLayer.tsx`, `XRayGoggleOverlay.tsx`, `VitruvianStage.tsx`, `HybridAnatomyStage.tsx`, `HybridWebGLCanvas.tsx`, `DraftingTable.tsx`, `CodexCarnisWorkspace.tsx`, `Anatomy3DStage.tsx`, `MasterLoupe.tsx`, `JointControlsOverlay.tsx`, `CrimsonPencilOverlay.tsx`, `BrassPaperclipTray.tsx`, `TechniquePill.tsx`, `TechniqueTutorialModal.tsx`, `proceduralPlates.ts`, `parchment*.ts`, `threeRigCalibration.ts`, `zAnatomy*.ts`, `pack*.ts`, `tearSheetExport.ts`).
  - **Milestone 3 (3-Theme Full-Bleed Wings, Mobile Portrait Shell & Launcher):** Scoped full-bleed 3-theme CSS variables (`aged-parchment`, `indigo-plate`, `warm-graphite`) in `src/app/codex-carnis/codex-carnis.css`; rebuilt `LandscapeWings.tsx`, `PortraitBonePopover.tsx`, `CodexCarnisUnifiedWorkspace.tsx` (`codex-carnis:paper-theme:v2`, `Esc` precedence closing Goggles before Full Body), `src/app/codex-carnis/page.tsx`, `PwaBreakoutBar.tsx`, `codexCarnisLauncher.ts`, `CodexCarnisLaunchButton.tsx`, and `CodexWorkspace.tsx` launcher prop.
- **Final Verification Outputs (`feat/codex-carnis-unified`):**
  - **Static, Hygiene & Clean Build:** `npx tsc --noEmit`, `node scripts/validatePoses.mjs` (`50` poses + `12×2` hands, `0` violations), `0` `"2.5D Plate"` matches, `0` `console.log` matches in `src/`, `0` `localhost` matches in Codex Carnis files, and `rm -rf .next && npm run build` (`75/75` routes built; `/` `262 kB` / `563 kB` First Load JS; `/codex-carnis` `57.8 kB` / `375 kB`; `/codex-carnis/studio-editor` `1.65 kB` / `105 kB`; `public/sw-precache.json` `version=e4fec1010217`) all exited `0`.
  - **Production Headless Chrome WebGL Visual QA (`PORT=3029`, `0` console/page errors):** Verified browser launcher (`href="/codex-carnis"`) & mocked standalone PWA breakout (`launchedFrom=pwa`); verified `52` bones & `6` meshes, zero `2.5D Plate` / `Skin` / `Front|Side|Back`, `0` idle WebGL draws at rest (`1->1`), after orbit (`31->31`), and with Aether Goggles active (`134->134`); verified all 3 paper themes (`aged-parchment`, `indigo-plate` `rgb(16, 35, 59)`, `warm-graphite` + `2-Value Notan` + `Study Light` drag), `Loomis` 3D projection, `Rotate Right +45°` (`0° -> 45°`) & `Free Move` drag-orbit, all **12 joints** zoomed (`0.61m..1.38m`) and scrubbed live sliders with `2:1` clavicle telemetry (`135°` -> `GH 100° SCAP 35° CLAV +27°`), GPU circular stencil `Aether Goggles` (`BONE · 2.25×` & `X-RAY · 2.25×` + drag), `Esc` precedence, `Beam to Mortal Mesh` (`/?from=codex-carnis&region=whole-body&joint=clavicle&dof=110,90,80`), and `0px` horizontal overflow across `1440×900`, `1280×800`, `800×1280`, `412×915`, and `360×740`.

---

### Phase 30 — Workspace Navigation Consolidation (`Studio | Pad | Codex`, Bottom-Dock `Tutorial + Shortcuts`, & Integrated `Codex` Gym / Studies)
- **Date:** `2026-12-11` | **Branch:** `main` | **Parent Commit:** `9675c4f`
- **Visual & UI Signature:** Declutters the top workspace switcher down to strictly **3 tabs (`Studio | Pad | Codex`)** by retiring the legacy `School` tab (`SchoolWorkspace.tsx` deleted); unifies the 5-section / 10-drill **Interactive Tutorial** with **Keyboard & Touch Shortcuts** inside an upgraded frosted-glass modal (`ShortcutsModal.tsx`, tabs `✨ Tutorial` | `⌨️ Shortcuts`) launched straight from bottom `StudioDock` (`✨` desktop/tablet button + `?` button w/ emerald unread indicator dot on `< 640px` phones keeping `360×740` dock strictly non-scrolling at `0px` overflow) and `?` hotkey, plus an `All Drills` menu trigger on `TutorialOverlayBar`; and moves **Timed `Gesture Gym`** and **`My Saved Studies`** into `CodexWorkspace.tsx` alongside `Chapters` (`Chapters | Gesture Gym | Studies` + `Desk Deck` + `Open Codex Carnis` + `Back to Studio`), keeping both `Gesture Gym` and `Studies` **100% free and un-paywalled** offline.
- **Implemented Architecture & Files:**
  - **Narrowed Workspace Mode & Deep-Link Codec (`src/types/pad.ts`, `src/components/WorkspaceModeBar.tsx`, `src/utils/poseUrlCodec.ts`, `src/app/anatomy-school/page.tsx`):** Narrowed `WorkspaceTier` to `'studio' | 'pad' | 'codex'` (with `WorkspaceMode` alias and `'codex'` `sourceKind`), reduced `TIER_OPTIONS` strictly to `Studio | Pad | Codex`, added `?mode=tutorial` & `?mode=codex&tab=...` support while preserving legacy `?mode=gym` (routes to `Codex -> Gesture Gym`) and `?mode=school` (routes to `Codex`, or live drill when `&drill=<id>` is present), and updated `/anatomy-school` SEO CTA to `/?mode=gym`.
  - **Unified Bottom-Dock Studio Help & Walkthrough Modal (`src/components/ShortcutsModal.tsx`, `src/components/StudioDock.tsx`, `src/components/school/TutorialOverlayBar.tsx`):** Upgraded `ShortcutsModal.tsx` (`StudioHelpTab = 'tutorial' | 'shortcuts'`) with segmented `Tutorial (X/10 Complete)` and `Shortcuts` (`Keyboard Controls` + `Touch & Stylus`) panes, `Esc`/backdrop closing, and `Open Codex →` CTA; added `hidden sm:flex` `dock-tutorial-btn` (`✨`) and `< 640px` emerald progress dot (`dock-tutorial-dot`) on `dock-shortcuts-btn` (`?`) in `StudioDock.tsx`; added `tutorial-all-drills-btn` / `tutorial-drawer-all-drills-btn` (`onOpenTutorialMenu`) in `TutorialOverlayBar.tsx` preserving non-destructive sandbox restoration on `Exit`.
  - **Codex Consolidation, `.PNG` Study Export & Legacy Cleanup (`src/components/codex/CodexWorkspace.tsx`, `src/components/school/StudyGalleryModal.tsx`, `src/components/school/GestureGym.tsx`, `src/app/page.tsx`):** Upgraded `CodexWorkspace.tsx` (`CodexSubTab = 'chapters' | 'gym' | 'studies'`) with responsive zero-overflow sub-navigation hosting `Chapters` (+ `Studio Sheets`), `Gesture Gym`, `Studies`, `Desk Deck`, `CodexCarnisLaunchButton`, and `Back to Studio`; added 1-tap `PNG` export (`exportPadPng`) + 2-tap delete confirmation + updated copy in `StudyGalleryModal.tsx`; updated `GestureGym.tsx` summary return CTA (`Back to Codex Gym`); wired unified state, sandbox return routing (`Exit Gym -> Codex -> Gym`, `View Saved Studies -> Codex -> Studies`), and `#codex` hash routing in `src/app/page.tsx`; deleted dead `src/components/school/SchoolWorkspace.tsx`.
- **Final Verification Outputs (`main`):**
  - **Static, Hygiene & Clean Build:** `npx tsc --noEmit`, `node scripts/validatePoses.mjs` (`50` poses + `12×2` hand gestures, `0` violations), `! grep -rn "console\.log" src/` (`0` matches), zero dangling `SchoolWorkspace` / `tier-btn-school` references, and `rm -rf .next && npm run build` (`75/75` routes built; `/` **`261 kB`** / **`563 kB`** First Load JS; `/codex-carnis` `57.8 kB` / `375 kB`; `/codex-carnis/studio-editor` `1.65 kB` / `105 kB`; `public/sw-precache.json` `version=e2d5bbbd9507`, `45` core URLs, `4` optional models, `6` optional pack URLs, `4` lazy AI assets) all exited `0` (note `eslint` is not installed in `package.json`, so lint/type checks ran via `tsc` + `next build`).
  - **Production Headless Chrome + Visual PNG Inspection + Offline & 7-Viewport QA (`PORT=3030`, `0` console/page/HTTP errors):** Verified strictly `3` top tabs (`Studio | Pad | Codex`, zero `School`) and `4` right-rail icons at `1440×900`; verified `dock-tutorial-btn` (`✨` -> `Tutorial` `0/10 Complete`, 5 sections / 10 drills), `dock-shortcuts-btn` (`?` -> `Shortcuts`), `?` hotkey, tablet `800×1280` dock, and phone `412×915` / `360×740` zero-overflow dock (`dock-tutorial-btn` hidden, `dock-tutorial-dot` visible); verified non-destructive Tutorial sandbox (`kineticCouplingEnabled` restored to `true` after Drill 1), `All Drills` modal re-entry, completion tracking, and `0` idle WebGL draw calls over `1.2s`; verified free un-paywalled `Codex -> Chapters | Gesture Gym | Studies`, `30s` `Draw on Pad` Gym session emitting `0` idle WebGL draw calls across `2.5s` of `1 Hz` countdown, `Orbit & Check`, IndexedDB study save + `.PNG` / `.PSD` downloads + clean exit back to `Codex -> Gesture Gym`; verified `/?mode=gym`, `/?mode=tutorial`, `/?mode=school`, active Service Worker (`navigator.serviceWorker.controller: true`) + true `offline: true` reloads across `Studio`, bottom-bar `Tutorial`, and `Codex -> Gesture Gym / Studies`; and visually inspected PNG captures across all `7` viewports (`360×740`, `384×760`, `412×915`, `915×412`, `800×1280`, `1280×800`, `1440×900`) confirming `0px` horizontal overflow and zero clipped/overlapping UI.

### Phase 31 — Spatial On-Screen Tutorial Coach Marks & Editorial `STUDIO MANUAL` Field Manual Overhaul
- **Date:** `2026-12-11` | **Branch:** `main` | **Parent Commit:** `a70abd4`
- **Visual & UI Signature:** Eliminates floating checklist cards, cheat helper buttons, `✨` (`SparklesIcon`) icons, and SaaS emerald progress pills completely; replaces `TutorialOverlayBar.tsx` with a surgical **pass-through spatial CAD spotlight (`TutorialCoachOverlay.tsx`)** featuring an ultra-slim `30px` top pill (`01 / 10` + 10 tick segments + `Index` + `×`, positioned cleanly top-right in `Pad` mode & bottom in `Codex`), transparent `<mask>` cutout around live DOM controls & CPU-projected 3D joints (`0` idle WebGL draws), `45°` chamfered **Technical Drafting Amber** (`#E5A93C` on Dark/Gray; `#B45309` on White) CAD leader lines, animated pure-SVG gesture ghosts (`tap`, `drag-arc`, `drag-ik`, `drag-slider`, `draw-stroke`), smart 4-quadrant auto-dodging micro-callouts (`<= 12` words, direct imperative physical verbs, `260ms` `"✓ Locked in"` flash), and off-screen `"Center View"` recovery; and transforms `ShortcutsModal.tsx` into a bespoke Dieter Rams / Shapr3D **`STUDIO MANUAL`** featuring a monochrome horizontal **Command Strip** (`XX / 10 MASTERED` + `2px` hairline rule + `Resume XX →` / `Reset`), `4` monospace track dividers, and `10` custom `44×36px` 1px wireframe CAD schematics (`TutorialSchematicIcon.tsx`) across `White`, `Gray`, and `Dark` themes.
- **Implemented Architecture & Files:**
  - **Stable `data-tour` Anchor Registry & Curriculum Rewrite (`src/data/appTutorialCurriculum.ts`, `src/utils/poseUrlCodec.ts`, `src/components/{StudioPrimitives,WorkspaceModeBar,FloatingSidebar,StudioDock,StudioRightRail,ViewportGizmo,JointControlPopover,CodexCarnisLaunchButton}.tsx`, `PadWorkspace.tsx`, `CodexWorkspace.tsx`):** Added `CompassIcon` + `ToggleSwitch.dataTour` in `StudioPrimitives.tsx`; replaced `SparklesIcon` / emerald dots in `StudioDock.tsx` with `CompassIcon` and Drafting Amber indicators; instrumented `data-tour` attributes across all 9 UI components (including mobile + desktop branches of `ViewportGizmo`, `JointControlPopover`, and `PadWorkspace`, plus both launcher branches of `CodexCarnisLaunchButton`); rewrote `appTutorialCurriculum.ts` into `4` tracks (`TUTORIAL_TRACKS`) and `10` modules of sequential 1-target atomic `substeps[]` (`01.A`..`10.C`) with entry-only `autoSkip` predicates, selector-presence predicates, and `LEGACY_DRILL_ID_MAP` / `resolveTutorialDrillId` compatibility in `poseUrlCodec.ts`.
  - **Zero-Draw Spatial Coach-Mark Overlay & Live Wiring (`src/app/globals.css`, `src/components/school/TutorialCoachOverlay.tsx`, `src/app/page.tsx`):** Added opacity/SVG dash pure CSS keyframes (`0` WebGL draws) in `globals.css`; built `TutorialCoachOverlay.tsx` with discrete-event `useTargetRect` (`ResizeObserver` + capture `scroll` + `resize` + targeted `MutationObserver`), CPU matrix 3D bone viewport projection (`projectBoneToViewport` via `PoseBridge.getBoneWorldPosition` + `projectWorldPoints`), 4-quadrant overlap avoidance, `← Back` / `Skip →` / `Finish Tour →`, and entry-once `autoSkip` state machine; updated `src/app/page.tsx` to preserve native `Studio`/`Pad`/`Codex` positioning during tours, keep `WorkspaceModeBar` & `CodexWorkspace` visible during Modules 08/10, switch workspaces inside the tutorial sandbox (`handleSelectWorkspaceTier` `activeTutorialDrillIdRef` guard), track `flexorLayerAdjusted`, offset `StudioToast` cleanly (`92px`), remove cheat helper logic, and delete obsolete `TutorialOverlayBar.tsx`.
  - **Editorial `STUDIO MANUAL` (`src/components/school/TutorialSchematicIcon.tsx`, `src/components/ShortcutsModal.tsx`):** Created `10` custom wireframe SVGs in `TutorialSchematicIcon.tsx`; rebuilt `ShortcutsModal.tsx` into `STUDIO MANUAL` (`Interactive Tour (XX/10)` | `Shortcuts & Gestures`) with monochrome command strip, `onResetProgress`, `2`-col desktop/tablet card grid & dense mobile index rows, zero `✨` and zero `emerald-*`.
- **Final Verification Outputs (`main`):**
  - **Static, Hygiene & Clean Build:** `npx tsc --noEmit`, `node scripts/validatePoses.mjs` (`50` poses + `12×2` hands, `0` violations), `! grep -rn "console\.log" src/`, anti-slop grep verifying `0` matches for `✨`/`SparklesIcon`/`emerald-`/`#10B981` across tutorial components & dock, and `rm -rf .next && npm run build` (`75/75` routes built; `/` **`266 kB`** / **`568 kB`** First Load JS; `public/sw-precache.json` `version=8f64937ec929`) all exited `0`.
  - **Production Headless Chrome CDP + Visual PNG Audit (`PORT=3031`, `0` console/page errors):** Verified `STUDIO MANUAL` craft across `Gray`, `Dark`, and `White` themes (`1440×900` & `412×915`, `0px` overflow, 10/10 wireframe SVGs); verified Module 01 real 3D projection + real canvas clicks on `upperarm_l` (`01.A`) -> `hand_l` (`01.C`) -> `[data-tour="gesture-peace"]` (`01.D`) completion with **`0` idle WebGL draw calls** across `1.5s`; verified Module 04 (`rail-lighting` -> `toggle-notan` -> `lighting-subtab-drawing` -> `shader-comic-ink`) and Module 06 on `412×915` mobile with initially closed sidebar (`sidebar-toggle` -> `model-ecorche` -> `anatomy-preset-xray` -> `anatomy-layer-flexors`); verified Module 08 (`tab-pad` -> `pad-layer-pill` -> `draw-stroke` real drag on Pad at **`0` WebGL draw calls**) and Module 10 (`tab-codex` -> `codex-subtab-gym` -> `codex-open-carnis` -> `Finish Tour →`); verified non-destructive `White` theme sandbox restore on `×` Exit and `0px` overflow / `0` callout-over-target/pill collisions across all **`7` viewports** (`360×740`, `384×760`, `412×915`, `915×412`, `800×1280`, `1280×800`, `1440×900`).

---

## Appendix A. Complete Categorical Reference — All 50 Calibrated Poses & 12 Hand Gestures

All **50 poses** (`src/data/poses.ts`) and **12 symmetric hand gestures** (`src/data/handGestures.ts`) pass `node scripts/validatePoses.mjs` with **`0` ROM/bone violations**.

### A.1 Pose Category Summary (`50` Total)

| Category Key | Display Label | Count |
| --- | --- | --- |
| `foundation` | Foundation | 5 |
| `classical` | Classical & Fine Art | 10 |
| `action` | Action & Comic Hero | 10 |
| `combat` | Martial Arts & Combat | 8 |
| `dance` | Dance & Athletics | 8 |
| `gesture` | Seated & Expressive Gesture | 9 |
| **All** | **Total** | **50** |

### A.2 Foundation (`foundation` — 5 poses)
1. `t-pose` — **T-Pose**: Neutral anatomical bind pose grounded cleanly at the origin
2. `a-pose` — **A-Pose**: Relaxed standing posture with lowered arms and balanced stance
3. `vitruvian-man` — **Vitruvian Man**: Symmetric star proportion study echoing Leonardo da Vinci canon
4. `neutral-standing` — **Neutral Standing**: Natural everyday stance with gentle spinal S-curve and ease
5. `attention-stance` — **Attention Stance**: Tall aligned posture with chest lifted and arms braced cleanly

### A.3 Classical & Fine Art (`classical` — 10 poses)
1. `contrapposto` — **Contrapposto (David)**: Classic weight-shift stance with opposing hip drop and shoulder counter-tilt
2. `the-thinker` — **The Thinker (Rodin)**: Hunched seated contemplation with right elbow braced onto the knee supporting the chin
3. `discobolus` — **Discobolus (Discus Thrower)**: Extreme classical torsion winding the back arm behind the hip prior to release
4. `venus-pudica` — **Venus Pudica**: Graceful modest classical stance with soft shoulder turn and crossed shielding forearms
5. `adlocutio` — **Adlocutio (Orator)**: Augustus Prima Porta commanding oratorical stance with raised proclaiming right arm
6. `atlas-bearing-sky` — **Atlas Bearing Sky**: Strained Titan squat bracing elbows and palms upward beneath celestial load
7. `creation-of-adam` — **Creation of Adam Reach**: Sistine Chapel languid reclining reach extending the forearm and trailing fingers
8. `laocoon-twist` — **Laocoön Serpentine Twist**: Dramatic Baroque diagonal writhe arching the ribcage away while wrenching both arms
9. `odalisque-reclining` — **Odalisque Reclining**: Side-resting figure propped gracefully on one bent arm with long crossed leg line
10. `kneeling-supplicant` — **Kneeling Supplicant**: Upright one-knee / twin-knee devotional kneel with palms pressed toward the chest

### A.4 Action & Comic Hero (`action` — 10 poses)
1. `superhero-landing` — **Three-Point Superhero Landing**: Iconic comic-book knee-down impact landing with right fist planted toward the floor
2. `rooftop-spider-perch` — **Rooftop Spider-Perch**: Deep coiled rooftop perch with wide knees and fingertips poised low between feet
3. `mid-air-jump` — **Mid-Air Hero Jump** `[AIR]`: Dynamic aerial leap with tucked knee and trailing reaching arm above floor
4. `superman-flight` — **Superman Flight** `[AIR]`: Horizontal high-speed heroic flight punching one fist forward overhead
5. `power-levitation` — **Power Levitation** `[AIR]`: Upright hovering levitation with swept-back cape shoulders and bent trailing knee
6. `action-lunge` — **Action Lunge**: Dynamic forward lunge with torso counter-twist and braced striking arms
7. `sprint-mid-stride` — **Sprint Mid-Stride**: Explosive sprint stride with high knee drive and crisp contralateral arm swing
8. `matrix-dodge` — **Backward Matrix Dodge**: Deep cinematic hyper-extended backbend dodging horizontally above bent braced knees
9. `skydiving-freefall` — **Skydiving Freefall** `[AIR]`: Belly-to-earth arched freefall posture with spread stabilizing arms and bent shins
10. `heroic-power-stance` — **Heroic Power Stance**: Wide grounded comic power stance with fists anchored on the hips and lifted chest

### A.5 Martial Arts & Combat (`combat` — 8 poses)
1. `orthodox-boxing-guard` — **Orthodox Boxing Guard**: Tight chin-tucked boxing peekaboo guard with lead shoulder and staggered stance
2. `crane-kick-balance` — **Crane Kick Balance**: Single-leg crane chamber balance with outstretched wing-raised wrists
3. `high-roundhouse-kick` — **High Roundhouse Kick**: Extended horizontal side/roundhouse kick supported cleanly on a pivoted standing leg
4. `jeet-kune-do-guard` — **Jeet Kune Do Guard**: Side-on intercepting stance with extended lead hand and coiled rear striking arm
5. `two-handed-sword-guard` — **Two-Handed Sword Guard**: Centered two-handed middle guard gripping an imaginary hilt forward of the torso
6. `archer-full-draw` — **Archer Full Draw**: Extended left bow-arm sightline paired with right drawing elbow anchored past the cheek
7. `rising-uppercut` — **Rising Uppercut**: Upward driving corkscrew uppercut twisting hips and shoulders into a rising right fist
8. `low-spear-thrust` — **Low Spear Thrust**: Deep martial low-horse lunge driving both arms along a fierce forward thrust line

### A.6 Dance & Athletics (`dance` — 8 poses)
1. `ballet-arabesque` — **Ballet Arabesque**: Elevated classical arabesque line extending rear leg high behind while reaching forward
2. `ballet-grand-jete` — **Ballet Grand Jeté** `[AIR]`: Suspended grand jeté split leap with graceful arched spine and swept port de bras
3. `yoga-tree-pose` — **Yoga Tree Pose**: Vrksasana single-leg balance with raised arms overhead and open turned-out knee
4. `yoga-warrior-ii` — **Yoga Warrior II**: Virabhadrasana II wide lunging stance with arms parallel to the horizon and turned gaze
5. `track-sprinter-set` — **Track Sprinter Set**: Track starting-block set position coiled forward over planted hands ready for the gun
6. `handstand-balance` — **Handstand Balance**: Inverted gymnastics handstand grounded directly through stacked wrists and shoulders
7. `parkour-vault` — **Parkour Vault** `[AIR]`: Dynamic speed-vault clearing an obstacle horizontally over one planted push-off hand
8. `baseball-pitch-windup` — **Baseball Pitch Wind-Up**: High-torque pitching delivery tucking the glove arm ahead of the coiled throwing shoulder

### A.7 Seated & Expressive Gesture (`gesture` — 9 poses)
1. `seated-casual` — **Seated Casual**: Balanced upright seated study resting forearms lightly near the thighs
2. `cross-legged-meditate` — **Cross-Legged Meditate**: Centered cross-legged meditation seated quietly on the floor with open resting palms
3. `exhausted-slouch` — **Exhausted Slouch**: Heavy rounded-shoulder fatigue collapsing the torso and bowing the head downward
4. `arms-crossed-confident` — **Arms Crossed Confident**: Self-assured standing attitude with folded forearms tucked securely across the chest
5. `casual-hip-lean` — **Casual Hip Lean**: Asymmetric relaxed hip lean with one hand perched on the waist and crossed ankles
6. `over-the-shoulder-turn` — **Over-the-Shoulder Turn**: Dynamic contrapposto twist turning shoulders and chin cleanly back over one shoulder
7. `reaching-skyward` — **Reaching Skyward**: Long upward stretch balancing on toes while extending one hand open toward the sky
8. `kneeling-despair` — **Kneeling Despair**: Dramatic double-knee drop throwing the chest open and palms upward in anguish
9. `victory-arms-raised` — **Victory Arms Raised**: Triumphant V-arm celebration thrusting twin fists skyward with chest lifted high

### A.8 Calibrated Hand Gestures (`12` Presets × Left/Right — `handGestures.ts`)
`relaxed` · `open` · `spread` · `fist` · `grab` · `hold` · `point` · `peace` · `rock` · `middle-finger` · `thumbs-up` · `pinch` (mirrored L↔R along calibrated thumb flexion `+X`, CMC `Y/Z` symmetry).
