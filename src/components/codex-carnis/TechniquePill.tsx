'use client';

import React, { useEffect, useState } from 'react';
import { BookOpen, Swords, Sliders, Save, Sparkles } from '@/components/codex-carnis/CodexIcons';
import { TECHNIQUE_ORDER, TECHNIQUE_SPECS } from '@/data/codex-carnis/techniqueTutorials';
import { studioFoley } from '@/lib/codex-carnis/audioFoley';
import type {
  PlateId,
  RemixRecipe,
  TechniqueKey,
  TechniqueOverlayState,
} from '@/types/codexCarnis';

interface TechniquePillProps {
  plateId: PlateId;
  state: TechniqueOverlayState;
  onChange: (next: TechniqueOverlayState) => void;
  onOpenTutorials: (initialKey?: TechniqueKey) => void;
}

const REMIX_STORAGE_KEY = 'codex_carnis_remix_recipes_v1';

export function TechniquePillBar({
  state,
  onChange,
  onOpenTutorials,
}: Omit<TechniquePillProps, 'plateId'>) {
  const [recipes, setRecipes] = useState<RemixRecipe[]>([]);
  const [recipeName, setRecipeName] = useState('');

  useEffect(() => {
    try {
      const raw = localStorage.getItem(REMIX_STORAGE_KEY);
      if (raw) {
        setRecipes(JSON.parse(raw) as RemixRecipe[]);
      }
    } catch {
      // ignore storage issues
    }
  }, []);

  function selectSingle(key: TechniqueKey) {
    studioFoley.playGraphiteScratch(0.22);
    const nextActive = state.active === key && !state.masterDuel && !state.remixActive ? null : key;
    onChange({
      ...state,
      active: nextActive,
      masterDuel: false,
      remixActive: false,
    });
  }

  function toggleMasterDuel() {
    studioFoley.playBrassClick();
    onChange({
      ...state,
      masterDuel: !state.masterDuel,
      remixActive: false,
      active: null,
    });
  }

  function toggleRemix() {
    studioFoley.playBrassClick();
    onChange({
      ...state,
      remixActive: !state.remixActive,
      masterDuel: false,
    });
  }

  function saveRecipe() {
    const name =
      recipeName.trim() ||
      `${TECHNIQUE_SPECS[state.remixPair[0]].shortTitle} + ${TECHNIQUE_SPECS[state.remixPair[1]].shortTitle}`;
    const entry: RemixRecipe = {
      id: `recipe-${Date.now()}`,
      name,
      pair: state.remixPair,
      opacity: state.remixOpacity,
      createdAt: new Date().toISOString(),
    };
    const next = [entry, ...recipes].slice(0, 6);
    setRecipes(next);
    setRecipeName('');
    try {
      localStorage.setItem(REMIX_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    studioFoley.playBrassClick();
  }

  return (
    <div className="relative flex flex-col items-center gap-2">
      {/* Main Floating Frosted-Glass Pill */}
      <div className="glass-pill flex max-w-full flex-wrap items-center justify-center gap-0.5 sm:gap-1 rounded-2xl sm:rounded-full px-1.5 sm:px-2 py-1 sm:py-1.5 shadow-xl">
        {TECHNIQUE_ORDER.map((key) => {
          const spec = TECHNIQUE_SPECS[key];
          const isSelected = state.active === key && !state.masterDuel && !state.remixActive;
          return (
            <button
              key={key}
              type="button"
              onClick={() => selectSingle(key)}
              className={`rounded-full px-3 py-1 font-sans text-xs font-medium transition ${
                isSelected
                  ? 'bg-col-erase-blue text-white shadow'
                  : 'text-vellum-warm/85 hover:bg-white/10'
              }`}
            >
              {spec.shortTitle}
            </button>
          );
        })}

        <span className="mx-0.5 h-4 w-px bg-brass-aged/35" />

        <button
          type="button"
          onClick={toggleMasterDuel}
          className={`flex items-center gap-1 rounded-full px-3 py-1 font-sans text-xs font-medium transition ${
            state.masterDuel
              ? 'bg-vermilion-bone text-white shadow'
              : 'text-vellum-warm/85 hover:bg-white/10'
          }`}
        >
          <Swords className="h-3.5 w-3.5" />
          <span>Master Duel</span>
        </button>

        <button
          type="button"
          onClick={toggleRemix}
          className={`flex items-center gap-1 rounded-full px-2.5 py-1 font-sans text-xs font-medium transition ${
            state.remixActive
              ? 'bg-brass-aged text-walnut-deep font-semibold'
              : 'text-vellum-warm/85 hover:bg-white/10'
          }`}
        >
          <Sliders className="h-3.5 w-3.5" />
          <span>Remix</span>
        </button>

        <button
          type="button"
          onClick={() => onOpenTutorials(state.active ?? 'loomis')}
          title="Open 3-Stage Core Tutorials (Loomis · Bridgman · Vilppu)"
          className="ml-0.5 flex h-7 w-7 items-center justify-center rounded-full border border-brass-aged/40 text-brass-aged transition hover:bg-brass-aged hover:text-walnut-deep"
        >
          <BookOpen className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Master Duel 5-Step Scrubber Bar */}
      {state.masterDuel && (
        <div className="glass-pill flex flex-wrap items-center gap-3 rounded-xl px-3.5 py-2 text-xs text-vellum-warm shadow-xl">
          <div className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-brass-aged">
            <span>Step {state.duelStep}/5</span>
          </div>
          <input
            type="range"
            min={1}
            max={5}
            step={1}
            value={state.duelStep}
            onChange={(e) => {
              studioFoley.playGraphiteScratch(0.16);
              onChange({ ...state, duelStep: Number(e.target.value) });
            }}
            className="h-1 w-32 accent-vermilion-bone"
          />
          <div className="flex rounded-lg border border-white/15 p-0.5 font-mono text-[10px]">
            <button
              type="button"
              onClick={() => onChange({ ...state, duelLayout: 'ghost-overlay' })}
              className={`rounded px-2 py-0.5 ${
                state.duelLayout === 'ghost-overlay'
                  ? 'bg-brass-aged text-walnut-deep font-semibold'
                  : 'text-vellum-warm/75'
              }`}
            >
              Ghost Overlay
            </button>
            <button
              type="button"
              onClick={() => onChange({ ...state, duelLayout: 'side-by-side' })}
              className={`rounded px-2 py-0.5 ${
                state.duelLayout === 'side-by-side'
                  ? 'bg-brass-aged text-walnut-deep font-semibold'
                  : 'text-vellum-warm/75'
              }`}
            >
              Side-by-Side
            </button>
          </div>
        </div>
      )}

      {/* Remix 2-Technique Blender & Recipe Saver */}
      {state.remixActive && (
        <div className="glass-pill w-80 rounded-xl p-3 text-xs text-vellum-warm shadow-2xl">
          <div className="mb-2 flex items-center justify-between">
            <span className="font-mono text-[10px] uppercase tracking-widest text-brass-aged">
              Technique Remix Lab
            </span>
            <Sparkles className="h-3.5 w-3.5 text-brass-aged" />
          </div>

          {[0, 1].map((idx) => {
            const slot = idx as 0 | 1;
            const currentKey = state.remixPair[slot];
            const currentOpacity = state.remixOpacity[slot];
            return (
              <div key={slot} className="mb-2 flex items-center gap-2">
                <select
                  value={currentKey}
                  onChange={(e) => {
                    const pair: [TechniqueKey, TechniqueKey] = [...state.remixPair] as [
                      TechniqueKey,
                      TechniqueKey,
                    ];
                    pair[slot] = e.target.value as TechniqueKey;
                    onChange({ ...state, remixPair: pair });
                  }}
                  className="rounded border border-brass-aged/40 bg-walnut-deep px-2 py-1 font-mono text-[11px] text-vellum-warm"
                >
                  {TECHNIQUE_ORDER.map((k) => (
                    <option key={k} value={k}>
                      {TECHNIQUE_SPECS[k].shortTitle}
                    </option>
                  ))}
                </select>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={Math.round(currentOpacity * 100)}
                  onChange={(e) => {
                    const ops: [number, number] = [...state.remixOpacity] as [number, number];
                    ops[slot] = Number(e.target.value) / 100;
                    onChange({ ...state, remixOpacity: ops });
                  }}
                  className="h-1 flex-1 accent-brass-aged"
                />
                <span className="w-8 text-right font-mono text-[10px]">
                  {Math.round(currentOpacity * 100)}%
                </span>
              </div>
            );
          })}

          <div className="mt-2 flex gap-1.5">
            <input
              type="text"
              value={recipeName}
              onChange={(e) => setRecipeName(e.target.value)}
              placeholder="Recipe name…"
              className="flex-1 rounded border border-white/15 bg-black/30 px-2 py-1 text-[11px] text-vellum-warm placeholder:text-vellum-warm/40"
            />
            <button
              type="button"
              onClick={saveRecipe}
              className="inline-flex items-center gap-1 rounded bg-brass-aged px-2.5 py-1 font-mono text-[10px] font-semibold text-walnut-deep"
            >
              <Save className="h-3 w-3" /> Save
            </button>
          </div>

          {recipes.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1 border-t border-white/10 pt-2">
              {recipes.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() =>
                    onChange({
                      ...state,
                      remixActive: true,
                      remixPair: r.pair,
                      remixOpacity: r.opacity,
                    })
                  }
                  className="rounded-full border border-brass-aged/35 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-vellum-warm/85 hover:bg-brass-aged/25"
                >
                  {r.name}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Normalized 0..1000 animated SVG stroke layer + Margin Note + Dr. Altheia Clinical Whisper.
 */
export function TechniqueSvgOverlay({
  plateId,
  state,
}: {
  plateId: PlateId;
  state: TechniqueOverlayState;
}) {
  if (!state.active && !state.masterDuel && !state.remixActive) {
    return null;
  }

  // Side-by-Side 3-column Master Duel
  if (state.masterDuel && state.duelLayout === 'side-by-side') {
    return (
      <div className="pointer-events-none absolute inset-0 grid grid-cols-3 gap-2 bg-walnut-deep/85 p-3">
        {TECHNIQUE_ORDER.map((key) => {
          const spec = TECHNIQUE_SPECS[key];
          const strokes = spec.plateStrokes[plateId].filter((s) => s.step <= state.duelStep);
          return (
            <div
              key={key}
              className="relative flex flex-col overflow-hidden rounded-lg border border-brass-aged/40 bg-vellum-warm/95"
            >
              <div className="border-b border-brass-aged/30 bg-walnut-deep px-2.5 py-1.5 text-center">
                <div className="font-serif text-sm font-semibold text-vellum-warm">
                  {spec.name}
                </div>
                <div className="font-mono text-[9px] text-brass-aged">
                  {spec.stepLabels[state.duelStep - 1]}
                </div>
              </div>
              <svg viewBox="0 0 1000 1000" className="h-full w-full flex-1">
                {strokes.map((stroke) => (
                  <path
                    key={`${stroke.id}-${state.duelStep}`}
                    d={stroke.d}
                    fill="none"
                    stroke={stroke.strokeColor}
                    strokeWidth={stroke.strokeWidth * 1.4}
                    strokeDasharray={stroke.dashArray}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className={stroke.dashArray ? '' : 'animate-codex-stroke'}
                  />
                ))}
              </svg>
            </div>
          );
        })}
      </div>
    );
  }

  // Ghost-Overlay Master Duel, Remix, or Single Technique
  const layers: Array<{ key: TechniqueKey; opacity: number; maxStep: number }> = [];
  if (state.masterDuel) {
    for (const k of TECHNIQUE_ORDER) {
      layers.push({ key: k, opacity: 0.85, maxStep: state.duelStep });
    }
  } else if (state.remixActive) {
    layers.push({ key: state.remixPair[0], opacity: state.remixOpacity[0], maxStep: 5 });
    layers.push({ key: state.remixPair[1], opacity: state.remixOpacity[1], maxStep: 5 });
  } else if (state.active) {
    layers.push({ key: state.active, opacity: 0.95, maxStep: 5 });
  }

  const primarySpec = state.active ? TECHNIQUE_SPECS[state.active] : null;
  const primaryLastStroke = primarySpec
    ? primarySpec.plateStrokes[plateId][primarySpec.plateStrokes[plateId].length - 1]
    : null;

  return (
    <div className="pointer-events-none absolute inset-0">
      <svg viewBox="0 0 1000 1000" className="h-full w-full">
        {layers.map((layer) => {
          const spec = TECHNIQUE_SPECS[layer.key];
          const strokes = spec.plateStrokes[plateId].filter((s) => s.step <= layer.maxStep);
          return (
            <g key={`${layer.key}-${layer.maxStep}`} opacity={layer.opacity}>
              {strokes.map((stroke, idx) => (
                <path
                  key={`${stroke.id}-${layer.maxStep}`}
                  d={stroke.d}
                  fill="none"
                  stroke={stroke.strokeColor}
                  strokeWidth={stroke.strokeWidth}
                  strokeDasharray={stroke.dashArray}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className={stroke.dashArray ? '' : 'animate-codex-stroke'}
                  style={{ animationDelay: `${idx * 70}ms` }}
                />
              ))}
            </g>
          );
        })}
      </svg>

      {/* Margin Note + Dr. Altheia Clinical Truth vs. Stylization Whisper */}
      {primarySpec && (
        <div className="glass-pill absolute bottom-4 left-4 max-w-xs rounded-xl p-3 text-vellum-warm shadow-xl">
          <div className="mb-1 flex items-center justify-between font-mono text-[10px] uppercase tracking-wider text-brass-aged">
            <span>{primarySpec.name}</span>
            <span>Col-Erase Overlay</span>
          </div>
          {primaryLastStroke && (
            <p className="text-xs leading-snug text-vellum-warm/90">
              {primaryLastStroke.marginNote}
            </p>
          )}
          <div className="mt-2 border-t border-brass-aged/25 pt-1.5 text-[11px] italic text-apricot-fat">
            Dr. Altheia: &ldquo;{primarySpec.clinicalWhisper}&rdquo;
          </div>
        </div>
      )}
    </div>
  );
}
