import type {
  AngleId,
  DofState,
  Layer3DState,
  LoupeState,
  PaperTheme,
  PlateSpec,
  StageViewMode,
  TechniqueOverlayState,
} from '@/types/codexCarnis';
import { TECHNIQUE_SPECS } from '@/data/codex-carnis/techniqueTutorials';

interface TearSheetExportInput {
  sourceCanvas: HTMLCanvasElement;
  plate: PlateSpec;
  angle: AngleId;
  dof: DofState;
  loupe: LoupeState;
  paperTheme: PaperTheme;
  technique: TechniqueOverlayState;
  stageMode?: StageViewMode;
  layers3d?: Layer3DState;
}

const PAPER_BG: Record<PaperTheme, { bg: string; ink: string; accent: string }> = {
  'aged-vellum': { bg: '#F3ECE0', ink: '#1E1B18', accent: '#B5945B' },
  'indigo-blueprint': { bg: '#10233B', ink: '#E6EEF8', accent: '#79A7D3' },
  'warm-graphite': { bg: '#2B2926', ink: '#EFE8DC', accent: '#C4A672' },
};

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

/**
 * Exports a crisp archival parchment PNG Tear-Sheet with marginalia & optical telemetry.
 */
export function exportTearSheetPng(input: TearSheetExportInput): void {
  const { sourceCanvas, plate, angle, dof, loupe, paperTheme, stageMode, layers3d } = input;
  const palette = PAPER_BG[paperTheme];

  const out = document.createElement('canvas');
  out.width = 1400;
  out.height = 1600;
  const ctx = out.getContext('2d');
  if (!ctx) return;

  // Background paper
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, out.width, out.height);

  // Brass hairline folio border
  ctx.strokeStyle = palette.accent;
  ctx.lineWidth = 2;
  ctx.strokeRect(36, 36, out.width - 72, out.height - 72);
  ctx.strokeStyle = `${palette.accent}66`;
  ctx.lineWidth = 1;
  ctx.strokeRect(46, 46, out.width - 92, out.height - 92);

  // Header
  ctx.fillStyle = palette.ink;
  ctx.font = '600 34px Georgia, serif';
  ctx.fillText(
    stageMode === '3d'
      ? `CODEX CARNIS 3D — PLATE ${plate.numeral}: ${plate.title.toUpperCase()}`
      : `CODEX CARNIS — PLATE ${plate.numeral}: ${plate.title.toUpperCase()}`,
    74,
    108,
  );

  ctx.fillStyle = palette.accent;
  ctx.font = '500 18px ui-monospace, SFMono-Regular, Menlo, monospace';
  const skPct = layers3d?.skeletonVisible ? Math.round(layers3d.skeletonOpacity * 100) : 0;
  const muPct = layers3d?.muscleVisible ? Math.round(layers3d.muscleOpacity * 100) : 0;
  ctx.fillText(
    stageMode === '3d'
      ? `3D ÉCORCHÉ · SKEL ${skPct}% · MUSC ${muPct}% · ELEV ${dof.elevationDeg}° · ELBOW ${dof.elbowDeg}° · PRON ${dof.pronationDeg}°`
      : `VIEW: ${angle.toUpperCase()}  |  DEPTH: ${Math.round(loupe.depth * 100)}%  |  FORM: ${Math.round(loupe.formDial)}%  |  ELEV ${dof.elevationDeg}° · ELBOW ${dof.elbowDeg}° · PRON ${dof.pronationDeg}°`,
    74,
    144,
  );

  // Main anatomy plate (preserve aspect ratio on square sheet)
  const sw = sourceCanvas.width || 1000;
  const sh = sourceCanvas.height || 1000;
  const boxSize = 1200;
  const ratio = Math.min(boxSize / sw, boxSize / sh);
  const dw = sw * ratio;
  const dh = sh * ratio;
  const dx = 100 + (boxSize - dw) * 0.5;
  const dy = 180 + (boxSize - dh) * 0.5;
  ctx.drawImage(sourceCanvas, dx, dy, dw, dh);

  // Footer note
  ctx.fillStyle = palette.ink;
  ctx.font = 'italic 20px Georgia, serif';
  ctx.fillText(plate.biomechanicalFocus.slice(0, 118), 74, 1465);

  ctx.fillStyle = palette.accent;
  ctx.font = '500 15px ui-monospace, SFMono-Regular, Menlo, monospace';
  ctx.fillText('ARCHIVAL TEAR-SHEET · MORTAL MESH × CODEX CARNIS ATELIER', 74, 1510);

  out.toBlob((blob) => {
    if (blob) {
      triggerDownload(blob, `codex-carnis-${plate.id}-${angle}.png`);
    }
  }, 'image/png');
}

/**
 * Exports a clean layered SVG Tear-Sheet embedding the current plate raster + crisp vector technique & landmark layers.
 */
export function exportTearSheetSvg(input: TearSheetExportInput): void {
  const { sourceCanvas, plate, angle, dof, loupe, paperTheme, technique, stageMode, layers3d } = input;
  const palette = PAPER_BG[paperTheme];
  const plateDataUrl = sourceCanvas.toDataURL('image/png');
  const is3d = stageMode === '3d';

  const activeTechniques = is3d
    ? []
    : technique.remixActive
      ? technique.remixPair
      : technique.active
        ? [technique.active]
        : [];

  const strokeMarkup = activeTechniques
    .map((key) => {
      const spec = TECHNIQUE_SPECS[key];
      const strokes = spec.plateStrokes[plate.id] ?? [];
      return `<g id="technique-${key}">${strokes
        .map(
          (s) =>
            `<path d="${s.d}" fill="none" stroke="${s.strokeColor}" stroke-width="${s.strokeWidth}" ${s.dashArray ? `stroke-dasharray="${s.dashArray}"` : ''} stroke-linecap="round" stroke-linejoin="round" />`,
        )
        .join('')}</g>`;
    })
    .join('');

  const landmarkMarkup = is3d
    ? ''
    : plate.landmarks
        .filter((l) => l.angles.includes(angle))
        .map(
          (l) =>
            `<g><circle cx="${l.x}" cy="${l.y}" r="6" fill="#B93A32" /><text x="${l.x + 12}" y="${l.y + 4}" fill="${palette.ink}" font-family="ui-monospace, monospace" font-size="13">${l.name}</text></g>`,
        )
        .join('');

  const skPct = layers3d?.skeletonVisible ? Math.round(layers3d.skeletonOpacity * 100) : 0;
  const muPct = layers3d?.muscleVisible ? Math.round(layers3d.muscleOpacity * 100) : 0;
  const subtitle = is3d
    ? `3D ÉCORCHÉ · SKEL ${skPct}% · MUSC ${muPct}% · ELEV ${dof.elevationDeg}° · ELBOW ${dof.elbowDeg}° · PRON ${dof.pronationDeg}°`
    : `VIEW ${angle.toUpperCase()} · DEPTH ${Math.round(loupe.depth * 100)}% · FORM ${Math.round(loupe.formDial)}% · ELEV ${dof.elevationDeg}° · ELBOW ${dof.elbowDeg}° · PRON ${dof.pronationDeg}°`;

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1100 1240" width="1100" height="1240">
  <rect width="1100" height="1240" fill="${palette.bg}" />
  <rect x="24" y="24" width="1052" height="1192" fill="none" stroke="${palette.accent}" stroke-width="1.5" />
  <text x="50" y="74" fill="${palette.ink}" font-family="Georgia, serif" font-size="26" font-weight="600">${is3d ? 'CODEX CARNIS 3D' : 'CODEX CARNIS'} — PLATE ${plate.numeral}: ${plate.title}</text>
  <text x="50" y="102" fill="${palette.accent}" font-family="ui-monospace, monospace" font-size="13">${subtitle}</text>
  <g transform="translate(50, 128)">
    <image href="${plateDataUrl}" width="1000" height="1000" preserveAspectRatio="xMidYMid meet" />
    ${strokeMarkup}
    <g id="bony-landmarks">${landmarkMarkup}</g>
  </g>
  <text x="50" y="1182" fill="${palette.ink}" font-family="Georgia, serif" font-style="italic" font-size="15">${plate.biomechanicalFocus.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>
</svg>`;

  const blob = new Blob([svg], { type: 'image/svg+xml;charset=utf-8' });
  triggerDownload(blob, `codex-carnis-${plate.id}-${angle}.svg`);
}
