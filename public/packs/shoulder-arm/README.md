# Shoulder + Arm Complex — Drop-In Art Plates Guide

Codex Carnis ships with complete procedural parchment illustrations out of the box, AND is 100% manifest-driven so you can drop in your own pixel-locked `.webp` renders (Z-Anatomy, NIH Visible Human, Paul Richer / Wellcome 1890 engravings) with **zero code changes**.

## Canvas & Alignment Specification

- **Target Resolution:** `1600 x 1600` px (square 1:1, normalized `0..1000` coordinate grid)
- **Format:** `.webp` with alpha transparency (for `skin_*`, `muscle_*`, `skeleton_*`, `edge_map`)
- **Unbaked Vellum Law:** Export all anatomical ink/wash plates on a **transparent background** (never bake paper texture into the plate). Codex Carnis composites them with `multiply` over the live unbaked vellum sheet so X-Ray crossfades and Paper Theme Switching stay crisp.

## Exact Drop-In Filenames (`public/packs/shoulder-arm/plates/`)

Prefix each file with `<plateId>_<angle>_<layer>.webp`:

### Plate I — 4-Joint Floating Rig (`plate-1`)
Angles: `front`, `three-quarter`, `back`
- `plate-1_front_skin_detailed.webp`
- `plate-1_front_skin_simple.webp`
- `plate-1_front_muscle_detailed.webp`
- `plate-1_front_muscle_simple.webp`
- `plate-1_front_skeleton_detailed.webp`
- `plate-1_front_skeleton_simple.webp`
- `plate-1_front_normal.webp` (tangent-space normal map for Brass Lamp raking light)
- `plate-1_front_edge_map.webp` (RGB edge-hierarchy mask)
- `plate-1_front_archive_1890.webp` (1890 Paul Richer / Wellcome comparison plate)

*(Repeat with `three-quarter` and `back` as you produce them — partial sets work seamlessly; missing layers fall back cleanly to built-in procedural plates.)*

### Plate II — Chain-Link & Great Cross-Over (`plate-2`)
Angle: `front`
- `plate-2_front_skin_detailed.webp` ... `plate-2_front_archive_1890.webp`

### Plate III — Foreshortened Reach / Master Duel (`plate-3`)
Angle: `foreshortened`
- `plate-3_foreshortened_skin_detailed.webp` ... `plate-3_foreshortened_archive_1890.webp`

## Validation

After dropping files into `plates/`, run:

```bash
npm run validate:packs
```

Or open `/studio-editor` in the browser to inspect detected plates and calibrate landmark pins visually.
