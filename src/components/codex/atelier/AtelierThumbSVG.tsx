'use client';

import type {
  AtelierFocusLandmark,
  AtelierStageNumber,
} from '@/types/atelier';
import type { StudioThemeId } from '@/types/anatomy';

interface AtelierThumbSVGProps {
  focusLandmark: AtelierFocusLandmark;
  number: number;
  studioTheme: StudioThemeId;
  className?: string;
}

export function AtelierSessionThumbSVG({
  focusLandmark,
  number,
  studioTheme,
  className = '',
}: AtelierThumbSVGProps) {
  const isLight = studioTheme === 'light';
  const bg = isLight ? '#F3EFE4' : '#14171D';
  const ink = isLight ? '#18181B' : '#F2EAD8';
  const blue = isLight ? '#1F5FA8' : '#5CA5EB';
  const accent = isLight ? '#B45309' : '#E5A93C';
  const sang = isLight ? '#A64532' : '#E0775E';
  const faint = isLight ? '#D4CEC0' : '#2D323D';

  const shiftX = ((number % 5) - 2) * 1.5;

  return (
    <svg
      viewBox="0 0 120 76"
      width={120}
      height={76}
      aria-hidden="true"
      className={`block select-none ${className}`}
      style={{ backgroundColor: bg }}
    >
      {/* Drafting border ticks */}
      <g stroke={faint} strokeWidth="0.75">
        <path
          d="M 4 10 L 4 4 L 10 4 M 110 4 L 116 4 L 116 10 M 116 66 L 116 72 L 110 72 M 10 72 L 4 72 L 4 66"
          fill="none"
        />
        <line x1="60" y1="6" x2="60" y2="70" strokeDasharray="2 3" />
      </g>

      {focusLandmark === 'full' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          {/* Plumb & 8H ticks */}
          <line x1="22" y1="10" x2="22" y2="66" stroke={blue} strokeWidth="0.8" />
          {[10, 24, 38, 52, 66].map((y) => (
            <line key={y} x1="19" y1={y} x2="26" y2={y} stroke={blue} strokeWidth="0.7" />
          ))}
          {/* Figure synthesis */}
          <path
            d={`M ${60 + shiftX} 12 Q ${65 + shiftX} 34 ${58 + shiftX} 64`}
            stroke={sang}
            strokeWidth="1.2"
          />
          <polygon
            points={`${50 + shiftX},21 ${70 + shiftX},21 ${67 + shiftX},36 ${53 + shiftX},36`}
            fill={bg}
            stroke={ink}
            strokeWidth="1.15"
          />
          <polygon
            points={`${53 + shiftX},40 ${67 + shiftX},40 ${69 + shiftX},49 ${51 + shiftX},49`}
            fill={bg}
            stroke={ink}
            strokeWidth="1.15"
          />
          <circle cx={60 + shiftX} cy="15" r="4.5" stroke={accent} strokeWidth="1.2" />
          <path
            d={`M ${50 + shiftX} 22 L ${42 + shiftX} 36 L ${45 + shiftX} 48 M ${70 + shiftX} 22 L ${78 + shiftX} 35 L ${73 + shiftX} 47 M ${55 + shiftX} 49 L ${51 + shiftX} 65 M ${65 + shiftX} 49 L ${69 + shiftX} 65`}
            stroke={ink}
            strokeWidth="1.15"
          />
        </g>
      )}

      {focusLandmark === 'torso' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path
            d="M 42 18 L 76 16 L 73 40 L 45 42 Z"
            fill={bg}
            stroke={ink}
            strokeWidth="1.25"
          />
          <path
            d="M 76 16 L 86 21 L 83 43 L 73 40"
            stroke={blue}
            strokeWidth="1"
          />
          <ellipse cx="59" cy="30" rx="13" ry="11" stroke={blue} strokeWidth="0.85" strokeDasharray="3 2" />
          <path
            d="M 46 47 L 74 46 L 77 60 L 43 61 Z"
            fill={bg}
            stroke={accent}
            strokeWidth="1.25"
          />
          <path d="M 60 18 Q 52 38 61 59" stroke={sang} strokeWidth="1.4" />
        </g>
      )}

      {focusLandmark === 'head-neck' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="58" cy="31" r="17" stroke={blue} strokeWidth="1.1" />
          <ellipse cx="64" cy="31" rx="9" ry="12" stroke={ink} strokeWidth="1" strokeDasharray="2 2" />
          <path d="M 41 29 L 75 29 M 58 14 L 58 55" stroke={blue} strokeWidth="0.85" />
          <path
            d="M 44 35 L 49 53 L 61 57 L 71 45"
            stroke={accent}
            strokeWidth="1.4"
          />
          <path d="M 52 54 L 49 67 M 67 48 L 71 67" stroke={ink} strokeWidth="1.15" />
        </g>
      )}

      {focusLandmark === 'shoulder' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 28 32 Q 44 26 60 32 Q 76 26 92 32" stroke={sang} strokeWidth="1.5" />
          <circle cx="60" cy="32" r="2.6" fill={accent} />
          <path
            d="M 24 31 C 21 44 31 53 38 48 C 44 43 45 34 35 30 Z"
            stroke={accent}
            strokeWidth="1.25"
          />
          <path
            d="M 38 38 L 60 34 L 56 54 L 35 50 Z"
            stroke={ink}
            strokeWidth="1.15"
          />
          <path d="M 28 48 L 22 66 M 92 32 L 98 56" stroke={ink} strokeWidth="1.2" />
          <path d="M 67 35 L 80 35 L 74 52 Z" stroke={blue} strokeWidth="1" />
        </g>
      )}

      {focusLandmark === 'arm-hand' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 24 54 L 46 32 L 72 28" stroke={ink} strokeWidth="1.25" />
          <path d="M 46 32 Q 59 22 72 28" stroke={accent} strokeWidth="1.45" />
          <polygon
            points="72,22 89,20 91,36 74,38"
            fill={bg}
            stroke={ink}
            strokeWidth="1.25"
          />
          <path d="M 89 22 L 106 20 M 90 27 L 108 26 M 90 32 L 105 32" stroke={blue} strokeWidth="1.1" />
          <line x1="98" y1="18" x2="98" y2="35" stroke={sang} strokeWidth="1" />
          <line x1="103" y1="18" x2="103" y2="35" stroke={sang} strokeWidth="1" />
        </g>
      )}

      {focusLandmark === 'leg-foot' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 48 10 L 58 34 L 54 58" stroke={ink} strokeWidth="1.3" />
          <path d="M 48 10 L 54 32" stroke={blue} strokeWidth="0.9" strokeDasharray="2 2" />
          <ellipse cx="56" cy="24" rx="7" ry="12" stroke={ink} strokeWidth="1" />
          <path d="M 59 38 Q 68 45 56 56" stroke={accent} strokeWidth="1.3" />
          <polygon
            points="51,57 62,56 76,65 49,66"
            fill={bg}
            stroke={accent}
            strokeWidth="1.3"
          />
          <circle cx="55" cy="58" r="2.2" fill={sang} />
        </g>
      )}
    </svg>
  );
}

interface AtelierStageRoadmapSVGProps {
  studioTheme: StudioThemeId;
  activeStage: AtelierStageNumber;
  onSelectStage: (stage: AtelierStageNumber) => void;
}

const ROADMAP_STEPS: ReadonlyArray<{
  stage: AtelierStageNumber;
  code: string;
  label: string;
  modelTag: string;
}> = [
  { stage: 1, code: '01', label: 'Stick Flow', modelTag: 'Slim' },
  { stage: 2, code: '02', label: 'Loomis 8H', modelTag: 'Egg+Bucket' },
  { stage: 3, code: '03', label: 'Real Bone', modelTag: 'Skeleton' },
  { stage: 4, code: '04', label: '3D Boxes', modelTag: 'Occluded' },
  { stage: 5, code: '05', label: 'Cushions', modelTag: 'Écorché' },
  { stage: 6, code: '06', label: 'Realistic', modelTag: 'Classic↔XRay' },
  { stage: 7, code: '07', label: 'Heroic Push', modelTag: 'Exaggerated' },
];

export function AtelierStageRoadmapSVG({
  studioTheme,
  activeStage,
  onSelectStage,
}: AtelierStageRoadmapSVGProps) {
  const isLight = studioTheme === 'light';
  const strokeMain = isLight ? '#18181B' : '#F2EAD8';
  const strokeBlue = isLight ? '#1F5FA8' : '#5CA5EB';
  const strokeAmber = isLight ? '#B45309' : '#E5A93C';
  const strokeSang = isLight ? '#A64532' : '#E0775E';

  return (
    <div className="grid grid-cols-7 gap-1.5 min-w-[600px]">
      {ROADMAP_STEPS.map((item) => {
        const active = item.stage === activeStage;
        return (
          <button
            key={item.stage}
            type="button"
            onClick={() => onSelectStage(item.stage)}
            className={`group flex flex-col items-center rounded-lg border px-1.5 py-2 text-center transition-colors ${
              active
                ? isLight
                  ? 'border-[#B45309] bg-[#B45309]/10'
                  : 'border-[#E5A93C]/70 bg-[#E5A93C]/10'
                : isLight
                  ? 'border-black/10 bg-black/[0.02] hover:border-black/25'
                  : 'border-white/10 bg-white/[0.03] hover:border-white/25'
            }`}
          >
            <svg
              viewBox="0 0 44 44"
              width={44}
              height={44}
              aria-hidden="true"
              className="mb-1 block"
            >
              <g fill="none" strokeLinecap="round" strokeLinejoin="round">
                {item.stage === 1 && (
                  <>
                    <circle cx="22" cy="8" r="3.2" stroke={strokeMain} strokeWidth="1.2" />
                    <path d="M 22 12 Q 25 21 20 30" stroke={strokeSang} strokeWidth="1.5" />
                    <path d="M 13 16 L 31 18 M 16 28 L 28 27" stroke={strokeAmber} strokeWidth="1.2" />
                    <path d="M 19 29 L 17 40 M 25 29 L 27 40" stroke={strokeMain} strokeWidth="1.2" />
                  </>
                )}
                {item.stage === 2 && (
                  <>
                    <circle cx="22" cy="8" r="3.6" stroke={strokeBlue} strokeWidth="1.1" />
                    <ellipse cx="22" cy="19" rx="6" ry="7" stroke={strokeMain} strokeWidth="1.2" />
                    <polygon points="17,27 27,27 28,33 16,33" stroke={strokeBlue} strokeWidth="1.1" />
                    <path d="M 15 14 Q 22 12 29 14" stroke={strokeSang} strokeWidth="1.3" />
                  </>
                )}
                {item.stage === 3 && (
                  <>
                    <circle cx="22" cy="8" r="3.5" stroke={strokeMain} strokeWidth="1.2" />
                    <path d="M 17 16 Q 22 14 27 16 M 17 20 L 27 20 M 19 24 L 22 21 L 25 24" stroke={strokeMain} strokeWidth="1.1" />
                    <path d="M 22 11 L 22 29 M 16 29 C 16 26 28 26 28 29" stroke={strokeAmber} strokeWidth="1.2" />
                    <path d="M 18 30 L 17 40 M 26 30 L 27 40" stroke={strokeMain} strokeWidth="1.15" />
                  </>
                )}
                {item.stage === 4 && (
                  <>
                    <polygon points="15,13 27,13 26,24 16,24" stroke={strokeMain} strokeWidth="1.25" />
                    <polyline points="27,13 31,16 30,27 26,24" stroke={strokeBlue} strokeWidth="1" />
                    <polygon points="16,27 26,27 27,33 15,33" stroke={strokeAmber} strokeWidth="1.2" />
                    <ellipse cx="12" cy="21" rx="2.2" ry="3.2" stroke={strokeBlue} strokeWidth="1" />
                    <ellipse cx="33" cy="21" rx="2.2" ry="3.2" stroke={strokeBlue} strokeWidth="1" />
                  </>
                )}
                {item.stage === 5 && (
                  <>
                    <path d="M 12 16 C 12 12 20 12 22 18 C 24 12 32 12 32 16" stroke={strokeSang} strokeWidth="1.5" />
                    <path d="M 18 20 Q 22 28 17 34 M 26 20 Q 22 28 27 34" stroke={strokeBlue} strokeWidth="1.3" />
                    <circle cx="22" cy="9" r="3.4" stroke={strokeMain} strokeWidth="1.1" />
                  </>
                )}
                {item.stage === 6 && (
                  <>
                    <path d="M 14 14 C 15 11 29 11 30 14 L 27 27 L 29 38 M 14 14 L 17 27 L 15 38" stroke={strokeMain} strokeWidth="1.35" />
                    <path d="M 22 13 L 22 29 M 18 19 L 26 19 M 18 23 L 26 23" stroke={strokeAmber} strokeWidth="1" />
                    <circle cx="22" cy="8" r="3.4" stroke={strokeMain} strokeWidth="1.2" />
                  </>
                )}
                {item.stage === 7 && (
                  <>
                    <path d="M 9 14 C 11 9 17 10 22 15 C 27 10 33 9 35 14 L 26 27 L 29 39 M 9 14 L 18 27 L 15 39" stroke={strokeAmber} strokeWidth="1.65" />
                    <circle cx="22" cy="8" r="3.2" stroke={strokeMain} strokeWidth="1.2" />
                  </>
                )}
              </g>
            </svg>
            <span
              className={`font-mono text-[9.5px] font-bold tracking-wider ${
                active
                  ? isLight
                    ? 'text-[#B45309]'
                    : 'text-[#E5A93C]'
                  : isLight
                    ? 'text-zinc-500'
                    : 'text-zinc-400'
              }`}
            >
              {item.code}
            </span>
            <span
              className={`mt-0.5 text-[10.5px] font-semibold leading-tight ${
                isLight ? 'text-zinc-900' : 'text-zinc-100'
              }`}
            >
              {item.label}
            </span>
            <span
              className={`mt-0.5 font-mono text-[9px] ${
                isLight ? 'text-zinc-500' : 'text-zinc-400'
              }`}
            >
              {item.modelTag}
            </span>
          </button>
        );
      })}
    </div>
  );
}
