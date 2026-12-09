'use client';

import React, { useEffect, useState } from 'react';
import { Paperclip, Download, Send, Trash2, BookmarkPlus, X } from '@/components/codex-carnis/CodexIcons';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type { ClippedSheet } from '@/types/codexCarnis';

interface BrassPaperclipTrayProps {
  onClipCurrent: () => ClippedSheet | null;
  onRestoreClip: (clip: ClippedSheet) => void;
  onExportPng: () => void;
  onExportSvg: () => void;
  onBeamToMortalMesh: () => void;
}

const CLIPS_STORAGE_KEY = 'codex_carnis_clipped_sheets_v1';

export function BrassPaperclipTray({
  onClipCurrent,
  onRestoreClip,
  onExportPng,
  onExportSvg,
  onBeamToMortalMesh,
}: BrassPaperclipTrayProps) {
  const [open, setOpen] = useState(false);
  const [clips, setClips] = useState<ClippedSheet[]>([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(CLIPS_STORAGE_KEY);
      if (raw) {
        setClips(JSON.parse(raw) as ClippedSheet[]);
      }
    } catch {
      // ignore storage issues
    }
  }, []);

  function persistClips(next: ClippedSheet[]) {
    setClips(next);
    try {
      localStorage.setItem(CLIPS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  }

  function handleClip() {
    const sheet = onClipCurrent();
    if (!sheet) return;
    studioFoley.playBrassClick();
    persistClips([sheet, ...clips].slice(0, 8));
  }

  function handleDelete(id: string) {
    studioFoley.playBrassClick();
    persistClips(clips.filter((c) => c.id !== id));
  }

  return (
    <div className="relative z-30">
      {/* Antiqued Brass Paperclip Trigger */}
      <button
        type="button"
        onClick={() => {
          studioFoley.playBrassClick();
          setOpen((v) => !v);
        }}
        title="Brass Paperclip Tray — Clip Sheet, Export Tear-Sheet, Beam to Mortal Mesh"
        className="glass-pill flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-brass-aged shadow-lg transition hover:border-brass-aged hover:text-vellum-warm"
      >
        <Paperclip className="h-4 w-4 -rotate-45" />
        <span className="hidden sm:inline font-mono text-[11px]">
          Clip ({clips.length})
        </span>
      </button>

      {open && (
        <div className="glass-pill absolute right-0 top-11 w-80 rounded-2xl p-3.5 text-vellum-warm shadow-2xl">
          <div className="mb-2.5 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-brass-aged">
              Brass Paperclip Tray
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="rounded p-1 text-vellum-warm/60 hover:bg-white/10 hover:text-vellum-warm"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Primary Actions */}
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={handleClip}
              className="col-span-2 flex items-center justify-center gap-1.5 rounded-lg bg-brass-aged px-3 py-2 font-sans text-xs font-semibold text-walnut-deep transition hover:brightness-110"
            >
              <BookmarkPlus className="h-3.5 w-3.5" />
              Clip Current Study Sheet
            </button>

            <button
              type="button"
              onClick={() => {
                studioFoley.playPaperRip();
                onExportPng();
              }}
              className="flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 font-mono text-[10px] hover:bg-white/15"
            >
              <Download className="h-3 w-3 text-brass-aged" /> Tear-Sheet PNG
            </button>

            <button
              type="button"
              onClick={() => {
                studioFoley.playPaperRip();
                onExportSvg();
              }}
              className="flex items-center justify-center gap-1 rounded-lg border border-white/15 bg-white/5 px-2.5 py-1.5 font-mono text-[10px] hover:bg-white/15"
            >
              <Download className="h-3 w-3 text-brass-aged" /> Layered SVG
            </button>

            <button
              type="button"
              onClick={() => {
                studioFoley.playBrassClick();
                onBeamToMortalMesh();
              }}
              className="col-span-2 flex items-center justify-center gap-1.5 rounded-lg border border-vermilion-bone/60 bg-vermilion-bone/20 px-3 py-1.5 font-mono text-[11px] text-vellum-warm transition hover:bg-vermilion-bone/35"
            >
              <Send className="h-3.5 w-3.5 text-apricot-fat" />
              Beam to Mortal Mesh
            </button>
          </div>

          {/* Clipped Study Cards */}
          <div className="mt-3 border-t border-white/10 pt-2.5">
            <div className="mb-1.5 font-mono text-[10px] uppercase tracking-wider text-vellum-warm/60">
              Clipped Reference Cards
            </div>
            {clips.length === 0 ? (
              <p className="py-3 text-center text-[11px] italic text-vellum-warm/50">
                No study sheets clipped yet. Save any Loupe, Lamp &amp; DoF setup above.
              </p>
            ) : (
              <div className="max-h-56 space-y-1.5 overflow-y-auto pr-1">
                {clips.map((clip) => (
                  <div
                    key={clip.id}
                    className="group flex items-center gap-2 rounded-lg border border-white/10 bg-black/30 p-1.5 transition hover:border-brass-aged/60"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        studioFoley.playBrassClick();
                        onRestoreClip(clip);
                        setOpen(false);
                      }}
                      className="flex flex-1 items-center gap-2 text-left"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={clip.thumbnailDataUrl}
                        alt={clip.label}
                        className="h-11 w-11 rounded border border-brass-aged/30 object-cover"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="truncate font-serif text-xs font-semibold text-vellum-warm">
                          {clip.label}
                        </div>
                        <div className="font-mono text-[9px] text-brass-aged">
                          {clip.angle.toUpperCase()} · D{Math.round(clip.loupe.depth * 100)}% · F
                          {clip.loupe.formDial}%
                        </div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(clip.id)}
                      className="p-1 text-vellum-warm/40 hover:text-vermilion-bone"
                      title="Remove clipped sheet"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
