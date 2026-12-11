'use client';

import type { TutorialDrillId } from '@/data/appTutorialCurriculum';

interface TutorialSchematicIconProps {
  drillId: TutorialDrillId;
  accentHex?: string;
  className?: string;
}

/**
 * Minimal 44×36 technical wireframe schematic for each Studio Manual module.
 * Rendered with 1px monochrome strokes + a single Drafting Amber focal highlight.
 */
export function TutorialSchematicIcon({
  drillId,
  accentHex = '#E5A93C',
  className = 'w-[44px] h-[36px]',
}: TutorialSchematicIconProps) {
  const renderPaths = () => {
    switch (drillId) {
      case 'fk-arc-hands':
        return (
          <>
            <circle cx="15" cy="18" r="8.5" strokeOpacity="0.45" />
            <path d="M 15 9.5 A 8.5 8.5 0 0 1 23.5 18" stroke={accentHex} strokeWidth="1.4" />
            <circle cx="15" cy="18" r="2" fill="currentColor" stroke="none" />
            <path d="M 27 23 L 31 12 M 31 12 L 29 7 M 31 12 L 32.5 6.5 M 31 12 L 36 8.5" />
          </>
        );
      case 'ik-chest-head-lock':
        return (
          <>
            <path d="M 11 26 L 18 16 L 26 20 L 34 11" />
            <polygon points="18,16 21,13 24,16 21,19" stroke={accentHex} fill="none" />
            <rect x="8.5" y="25" width="5" height="4" rx="0.75" />
            <circle cx="34" cy="11" r="2.2" fill={accentHex} stroke="none" />
          </>
        );
      case 'camera-optics-fisheye':
        return (
          <>
            <polygon points="15,8 23,12 23,22 15,26 7,22 7,12" strokeOpacity="0.85" />
            <path d="M 7 12 L 15 16 L 23 12 M 15 16 L 15 26" strokeOpacity="0.45" />
            <circle cx="32" cy="18" r="7.5" stroke={accentHex} />
            <ellipse cx="32" cy="18" rx="3.2" ry="7.5" strokeOpacity="0.55" />
            <path d="M 24.5 18 H 39.5" strokeOpacity="0.55" />
          </>
        );
      case 'lighting-notan-ink':
        return (
          <>
            <circle cx="24" cy="18" r="10" />
            <path d="M 24 8 A 10 10 0 0 0 24 28 Z" fill="currentColor" fillOpacity="0.82" stroke="none" />
            <path d="M 7 7 L 13 11" stroke={accentHex} strokeWidth="1.4" />
            <circle cx="7" cy="7" r="1.6" fill={accentHex} stroke="none" />
          </>
        );
      case 'proportions-planar-head':
        return (
          <>
            <polygon points="17,6 24,8 25,20 20,29 14,29 9,20 10,8" />
            <path d="M 10 14 L 17 15 L 24 14 M 17 6 L 17 29" strokeOpacity="0.55" />
            <path d="M 29 7 V 29 M 29 7 H 34 M 29 18 H 33 M 29 29 H 34" stroke={accentHex} />
          </>
        );
      case 'ecorche-6-layers':
        return (
          <>
            <circle cx="22" cy="18" r="11" strokeOpacity="0.4" />
            <circle cx="22" cy="18" r="7.2" stroke={accentHex} strokeDasharray="3 2" />
            <path d="M 19 18 H 25 M 22 14 V 22" strokeWidth="1.35" />
            <path d="M 35 12 H 39 M 35 18 H 39 M 35 24 H 39" strokeOpacity="0.7" />
          </>
        );
      case 'constructive-guides':
        return (
          <>
            <ellipse cx="22" cy="13" rx="6.5" ry="7.5" />
            <polygon points="16,22 28,22 26.5,29 17.5,29" />
            <line x1="22" y1="5" x2="22" y2="31" stroke={accentHex} strokeDasharray="2.5 2" />
          </>
        );
      case 'pad-vellum-layers':
        return (
          <>
            <polygon points="10,13 26,9 34,14 18,18" stroke={accentHex} />
            <polygon points="10,19 26,15 34,20 18,24" strokeOpacity="0.7" />
            <polygon points="10,25 26,21 34,26 18,30" strokeOpacity="0.4" />
          </>
        );
      case 'pad-xray-eye-score':
        return (
          <>
            <circle cx="22" cy="18" r="9" strokeOpacity="0.5" />
            <line x1="10" y1="18" x2="34" y2="18" strokeOpacity="0.45" />
            <line x1="22" y1="6" x2="22" y2="30" strokeOpacity="0.45" />
            <circle cx="22" cy="18" r="2.2" fill={accentHex} stroke="none" />
            <path d="M 14 25 L 29 11" stroke={accentHex} strokeWidth="1.25" />
          </>
        );
      case 'codex-gym-carnis':
        return (
          <>
            <rect x="11" y="7" width="22" height="22" strokeOpacity="0.45" />
            <circle cx="22" cy="18" r="9.5" stroke={accentHex} />
            <path d="M 22 18 V 11 M 22 18 L 27 21" strokeWidth="1.35" />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 44 36"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.15}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {renderPaths()}
    </svg>
  );
}
