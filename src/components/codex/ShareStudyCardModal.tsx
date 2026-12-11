'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import type { StudioThemeId } from '@/types/anatomy';
import type {
  StudyCardFormat,
  StudyCardLayoutMode,
  StudyCardPayload,
  StudyCardThemeId,
} from '@/types/codex';
import {
  downloadStudyCardBlob,
  exportStudyCardBlob,
  loadArtistHandle,
  renderStudyCardToCanvas,
  saveArtistHandle,
  STUDY_CARD_DIMENSIONS,
  type StudyCardRenderOptions,
} from '@/utils/studyReelCardExporter';

export interface ShareStudyCardModalProps {
  isOpen: boolean;
  payload: StudyCardPayload | null;
  studioTheme: StudioThemeId;
  onClose: () => void;
  onToast: (message: string, tone?: 'success' | 'error') => void;
}

const FORMAT_OPTIONS: ReadonlyArray<{ id: StudyCardFormat; label: string }> = [
  { id: '4x5', label: '4:5 Feed · 1080×1350' },
  { id: '9x16', label: '9:16 Story · 1080×1920' },
];

const LAYOUT_OPTIONS: ReadonlyArray<{ id: StudyCardLayoutMode; label: string }> = [
  { id: 'composite-redline', label: 'Composite Redline' },
  { id: 'trap-vs-fix', label: 'Trap vs. Fix' },
  { id: 'trio-strip', label: '3-Panel Strip' },
];

const THEME_OPTIONS: ReadonlyArray<{
  id: StudyCardThemeId;
  label: string;
  swatchHex: string;
}> = [
  { id: 'dark-slate', label: 'Dark Slate', swatchHex: '#111214' },
  { id: 'aged-vellum', label: 'Aged Vellum', swatchHex: '#EFE5CE' },
  { id: 'indigo-blueprint', label: 'Indigo Plate', swatchHex: '#10233B' },
];

export function ShareStudyCardModal({
  isOpen,
  payload,
  studioTheme,
  onClose,
  onToast,
}: ShareStudyCardModalProps) {
  const isLightTheme = studioTheme === 'light';
  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const renderSeqRef = useRef(0);

  const [format, setFormat] = useState<StudyCardFormat>('4x5');
  const [layout, setLayout] = useState<StudyCardLayoutMode>('composite-redline');
  const [theme, setTheme] = useState<StudyCardThemeId>('dark-slate');
  const [showGuruWedges, setShowGuruWedges] = useState(true);
  const [showSketch, setShowSketch] = useState(true);
  const [showEyeScore, setShowEyeScore] = useState(true);
  const [showCredit, setShowCredit] = useState(true);
  const [artistHandle, setArtistHandle] = useState('');
  const [busyAction, setBusyAction] = useState<'download' | 'copy' | 'share' | null>(
    null
  );
  const [copiedFlash, setCopiedFlash] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);
  const [lastExportMeta, setLastExportMeta] = useState<{
    w: number;
    h: number;
  } | null>(null);

  useEffect(() => {
    setArtistHandle(loadArtistHandle());
    if (typeof navigator !== 'undefined' && typeof navigator.canShare === 'function') {
      try {
        const probe = new File([new Uint8Array([0])], 'probe.png', {
          type: 'image/png',
        });
        setCanNativeShare(Boolean(navigator.canShare({ files: [probe] })));
      } catch {
        setCanNativeShare(false);
      }
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !payload) return;
    setFormat('4x5');
    if (payload.defaultLayout) {
      setLayout(payload.defaultLayout);
    } else if (payload.trapSnapshotUrl) {
      setLayout('trap-vs-fix');
    } else {
      setLayout('composite-redline');
    }
    setCopiedFlash(false);
    setLastExportMeta(null);
  }, [isOpen, payload]);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [isOpen, onClose]);

  const hasTrapCompare = Boolean(payload?.trapSnapshotUrl);
  const effectiveLayout: StudyCardLayoutMode =
    layout === 'trap-vs-fix' && !hasTrapCompare ? 'composite-redline' : layout;

  const renderOptions = useMemo<StudyCardRenderOptions>(
    () => ({
      format,
      layout: effectiveLayout,
      theme,
      showGuruWedges,
      showSketch,
      showEyeScore,
      artistHandle,
      showCredit,
    }),
    [
      format,
      effectiveLayout,
      theme,
      showGuruWedges,
      showSketch,
      showEyeScore,
      artistHandle,
      showCredit,
    ]
  );

  // Instant <80ms race-free live preview render onto isolated offscreen buffer -> synchronous blit
  useEffect(() => {
    if (!isOpen || !payload || !previewCanvasRef.current) return undefined;
    const renderSeq = ++renderSeqRef.current;
    const offscreen = window.document.createElement('canvas');

    void renderStudyCardToCanvas(payload, renderOptions, offscreen)
      .then((rendered) => {
        const target = previewCanvasRef.current;
        if (!target || renderSeq !== renderSeqRef.current) return;
        target.width = rendered.width;
        target.height = rendered.height;
        const ctx = target.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, target.width, target.height);
        ctx.drawImage(rendered, 0, 0);
      })
      .catch(() => {
        if (renderSeq === renderSeqRef.current) {
          onToast('Preview render issue', 'error');
        }
      });

    return () => {
      renderSeqRef.current += 1;
    };
  }, [isOpen, payload, renderOptions, onToast]);

  if (!isOpen || !payload) return null;

  const handleDownloadPng = async () => {
    if (busyAction) return;
    setBusyAction('download');
    try {
      const res = await exportStudyCardBlob(payload, renderOptions);
      setLastExportMeta({ w: res.width, h: res.height });
      downloadStudyCardBlob(res.blob, res.filename);
      onToast(
        `Exported ${res.filename} (${res.width}×${res.height})`,
        'success'
      );
    } catch (err) {
      onToast(err instanceof Error ? err.message : 'PNG export failed', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleCopyPng = async () => {
    if (busyAction) return;
    setBusyAction('copy');
    try {
      const res = await exportStudyCardBlob(payload, renderOptions);
      setLastExportMeta({ w: res.width, h: res.height });
      if (
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof window.ClipboardItem !== 'undefined'
      ) {
        await navigator.clipboard.write([
          new window.ClipboardItem({ 'image/png': res.blob }),
        ]);
        setCopiedFlash(true);
        window.setTimeout(() => setCopiedFlash(false), 1800);
        onToast('Copied PNG to clipboard', 'success');
      } else {
        downloadStudyCardBlob(res.blob, res.filename);
        onToast(`Clipboard restricted — downloaded ${res.filename}`, 'success');
      }
    } catch {
      onToast('Clipboard image copy blocked by browser policy', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleNativeShare = async () => {
    if (busyAction) return;
    setBusyAction('share');
    try {
      const res = await exportStudyCardBlob(payload, renderOptions);
      setLastExportMeta({ w: res.width, h: res.height });
      const file = new File([res.blob], res.filename, { type: 'image/png' });
      await navigator.share({
        files: [file],
        title: `${payload.title} · Mortal Mesh`,
      });
      onToast('Shared study card', 'success');
    } catch (err) {
      if ((err as { name?: string })?.name !== 'AbortError') {
        onToast('Share sheet cancelled or unavailable', 'error');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const panelClass = isLightTheme
    ? 'border-black/15 bg-[#F4F4F2]/95 text-[#18181B]'
    : 'border-white/15 bg-[#111214]/95 text-[#F2EAD8]';
  const mutedText = isLightTheme ? 'text-[#52525B]' : 'text-[#A1A1AA]';
  const subBtn = isLightTheme
    ? 'border-black/15 bg-black/[0.04] text-[#18181B] hover:bg-black/[0.1]'
    : 'border-white/15 bg-white/[0.06] text-[#F2EAD8] hover:bg-white/[0.12]';
  const activeBtn = isLightTheme
    ? 'border-[#18181B] bg-[#18181B] text-[#F4F4F2]'
    : 'border-[#E5A93C] bg-[#E5A93C]/20 text-[#E5A93C]';
  const dims = STUDY_CARD_DIMENSIONS[format];

  return (
    <div
      role="presentation"
      onClick={onClose}
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-2.5 backdrop-blur-md sm:p-5"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Export Social Study Card"
        data-testid="share-study-card-modal"
        data-last-export-w={lastExportMeta?.w}
        data-last-export-h={lastExportMeta?.h}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
        className={`flex max-h-[92dvh] w-full max-w-4xl flex-col overflow-hidden rounded-xl border shadow-2xl select-none ${panelClass}`}
      >
        {/* Header */}
        <header className="flex shrink-0 items-center justify-between gap-2 border-b border-current/15 px-3.5 py-2.5 sm:px-5">
          <div className="min-w-0">
            <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#E5A93C]">
              STUDY CARD COMPOSITOR // {dims.width}×{dims.height}
            </span>
            <h2 className="truncate text-xs sm:text-sm font-bold">
              {payload.title}
            </h2>
          </div>
          <button
            type="button"
            data-testid="share-study-card-close"
            aria-label="Close study card exporter"
            onClick={onClose}
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border font-mono text-sm font-bold ${subBtn}`}
          >
            ×
          </button>
        </header>

        {/* Responsive Preview + Controls */}
        <div className="studio-scroll flex flex-1 flex-col gap-4 overflow-y-auto p-3.5 sm:p-5 lg:flex-row">
          {/* Live Scaled Preview */}
          <div className="flex shrink-0 items-center justify-center rounded-lg border border-current/15 bg-black/30 p-3 lg:w-[46%]">
            <canvas
              ref={previewCanvasRef}
              data-testid="share-study-card-preview"
              className="max-h-[38dvh] w-auto max-w-full rounded border border-white/10 shadow-xl lg:max-h-[62dvh]"
            />
          </div>

          {/* Controls */}
          <div className="flex flex-1 flex-col justify-between gap-3.5 min-w-0">
            <div className="space-y-3">
              {/* Format */}
              <div className="space-y-1">
                <label className={`block font-mono text-[10px] font-bold uppercase tracking-wider ${mutedText}`}>
                  Aspect Resolution
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {FORMAT_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`share-card-format-${opt.id}`}
                      onClick={() => setFormat(opt.id)}
                      className={`rounded-md border px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase transition ${
                        format === opt.id ? activeBtn : subBtn
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Layout */}
              <div className="space-y-1">
                <label className={`block font-mono text-[10px] font-bold uppercase tracking-wider ${mutedText}`}>
                  Card Layout
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {LAYOUT_OPTIONS.map((opt) => {
                    const disabled = opt.id === 'trap-vs-fix' && !hasTrapCompare;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={disabled}
                        data-testid={`share-card-layout-${opt.id}`}
                        onClick={() => setLayout(opt.id)}
                        className={`rounded-md border px-2 py-1.5 font-mono text-[10px] font-bold uppercase transition ${
                          effectiveLayout === opt.id
                            ? activeBtn
                            : disabled
                              ? 'opacity-35 cursor-not-allowed border-current/15'
                              : subBtn
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Editorial Theme */}
              <div className="space-y-1">
                <label className={`block font-mono text-[10px] font-bold uppercase tracking-wider ${mutedText}`}>
                  Editorial Plate Theme
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {THEME_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      data-testid={`share-card-theme-${opt.id}`}
                      onClick={() => setTheme(opt.id)}
                      className={`flex items-center justify-center gap-1.5 rounded-md border px-2 py-1.5 font-mono text-[10px] font-bold uppercase transition ${
                        theme === opt.id ? activeBtn : subBtn
                      }`}
                    >
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full border border-white/30"
                        style={{ backgroundColor: opt.swatchHex }}
                      />
                      <span className="truncate">{opt.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Layer & Handle Switches */}
              <div className="space-y-1.5">
                <label className={`block font-mono text-[10px] font-bold uppercase tracking-wider ${mutedText}`}>
                  Overlays &amp; Attribution
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    {
                      key: 'guru',
                      label: 'Guru Wedges',
                      val: showGuruWedges,
                      toggle: () => setShowGuruWedges((v) => !v),
                      disabled: !payload.guruOverlaySvgData && !payload.trioPanels,
                    },
                    {
                      key: 'sketch',
                      label: 'My Sketch',
                      val: showSketch,
                      toggle: () => setShowSketch((v) => !v),
                      disabled: !payload.vellumSketchUrl && !payload.trioPanels,
                    },
                    {
                      key: 'eye',
                      label: 'Eye Score',
                      val: showEyeScore,
                      toggle: () => setShowEyeScore((v) => !v),
                      disabled: typeof payload.eyeScore !== 'number',
                    },
                    {
                      key: 'credit',
                      label: 'Credit',
                      val: showCredit,
                      toggle: () => setShowCredit((v) => !v),
                      disabled: false,
                    },
                  ].map((sw) => (
                    <button
                      key={sw.key}
                      type="button"
                      disabled={sw.disabled}
                      data-testid={`share-card-toggle-${sw.key}`}
                      onClick={sw.toggle}
                      className={`rounded-md border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase transition ${
                        sw.disabled
                          ? 'opacity-35 cursor-not-allowed border-current/15'
                          : sw.val
                            ? activeBtn
                            : subBtn
                      }`}
                    >
                      {sw.val && !sw.disabled ? '✓ ' : ''}
                      {sw.label}
                    </button>
                  ))}
                </div>

                {showCredit && (
                  <input
                    type="text"
                    value={artistHandle}
                    data-testid="share-card-handle-input"
                    placeholder="@yourhandle (optional)"
                    maxLength={32}
                    onChange={(e) => {
                      setArtistHandle(e.target.value);
                      saveArtistHandle(e.target.value);
                    }}
                    className={`w-full rounded-md border px-2.5 py-1.5 font-mono text-xs outline-none transition ${
                      isLightTheme
                        ? 'border-black/15 bg-white text-[#18181B] focus:border-[#18181B]'
                        : 'border-white/15 bg-black/30 text-[#F2EAD8] focus:border-[#E5A93C]'
                    }`}
                  />
                )}
              </div>
            </div>

            {/* 1-Tap Export & Share Bar */}
            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-current/15 pt-3">
              {canNativeShare && (
                <button
                  type="button"
                  data-testid="share-card-native-btn"
                  disabled={busyAction !== null}
                  onClick={() => void handleNativeShare()}
                  className={`rounded-md border px-3 py-2 font-mono text-[10.5px] font-bold uppercase tracking-wider transition ${subBtn}`}
                >
                  {busyAction === 'share' ? 'Sharing…' : 'Share Card'}
                </button>
              )}
              <button
                type="button"
                data-testid="share-card-copy-btn"
                disabled={busyAction !== null}
                onClick={() => void handleCopyPng()}
                className={`rounded-md border px-3 py-2 font-mono text-[10.5px] font-bold uppercase tracking-wider transition ${subBtn}`}
              >
                {copiedFlash
                  ? 'Copied PNG ✓'
                  : busyAction === 'copy'
                    ? 'Copying…'
                    : 'Copy Image'}
              </button>
              <button
                type="button"
                data-testid="share-card-download-btn"
                disabled={busyAction !== null}
                onClick={() => void handleDownloadPng()}
                className="rounded-md bg-[#E5A93C] px-4 py-2 font-mono text-[10.5px] font-bold uppercase tracking-wider text-[#111214] transition hover:bg-[#EEB852]"
              >
                {busyAction === 'download' ? 'Rendering…' : `Download ${dims.shortLabel} PNG`}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
