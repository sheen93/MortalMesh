'use client';

import type { CodexChapterId } from '@/types/codex';

export interface CodexChapterThumbSVGProps {
  chapterId: CodexChapterId;
  className?: string;
}

const IVORY = '#F2EAD8';
const TERRA = '#C76743';
const COBALT = '#3E638C';
const SAGE = '#4E7B61';
const AMBER = '#E5A93C';
const TENDON = '#8AA3A2';
const MUTED = '#3F4450';

export function CodexChapterThumbSVG({
  chapterId,
  className = '',
}: CodexChapterThumbSVGProps) {
  return (
    <svg
      viewBox="0 0 96 72"
      width={96}
      height={72}
      aria-hidden="true"
      className={`block select-none bg-[#14161A] ${className}`}
    >
      {/* Subtle Blueprint Corner Ticks & Hairline Rule */}
      <g stroke={MUTED} strokeWidth="0.7" opacity="0.65">
        <path d="M 3 8 L 3 3 L 8 3 M 88 3 L 93 3 L 93 8 M 93 64 L 93 69 L 88 69 M 8 69 L 3 69 L 3 64" fill="none" />
        <line x1="48" y1="6" x2="48" y2="66" strokeDasharray="2 3" opacity="0.45" />
      </g>

      {chapterId === 'ch-01' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <line x1="16" y1="14" x2="16" y2="58" stroke={AMBER} strokeWidth="1" strokeDasharray="3 2" />
          <path d="M 10 22 L 22 26 L 20 34 L 12 30 Z" stroke={IVORY} strokeWidth="1.2" />
          <path d="M 11 40 L 21 37 L 23 47 L 10 50 Z" stroke={TERRA} strokeWidth="1.2" />
          <line x1="42" y1="16" x2="54" y2="56" stroke={IVORY} strokeWidth="2.4" />
          <path d="M 68 18 Q 84 34 72 56" stroke={COBALT} strokeWidth="1.8" />
          <circle cx="42" cy="16" r="2.2" fill={AMBER} />
        </g>
      )}

      {chapterId === 'ch-02' && (
        <g fill="none" strokeLinecap="round">
          <circle cx="32" cy="16" r="6" stroke={IVORY} strokeWidth="1.3" />
          <line x1="32" y1="22" x2="32" y2="58" stroke={IVORY} strokeWidth="1.2" />
          <line x1="20" y1="30" x2="44" y2="30" stroke={COBALT} strokeWidth="1.4" />
          <line x1="18" y1="42" x2="46" y2="42" stroke={AMBER} strokeWidth="1" strokeDasharray="2 2" />
          <line x1="58" y1="22" x2="80" y2="22" stroke={TENDON} strokeWidth="1.2" />
          <path d="M 60 32 L 78 32 M 60 44 L 78 44 M 60 54 L 78 54" stroke={SAGE} strokeWidth="1.2" />
          <circle cx="69" cy="38" r="2.4" fill={TERRA} />
        </g>
      )}

      {chapterId === 'ch-03' && (
        <g fill="none" strokeLinecap="round">
          <ellipse cx="48" cy="15" rx="5.5" ry="6.5" stroke={IVORY} strokeWidth="1.2" />
          <path d="M 38 25 L 58 25 L 55 41 L 41 41 Z" stroke={IVORY} strokeWidth="1.1" />
          <path d="M 41 44 L 55 44 L 52 52 L 44 52 Z" stroke={IVORY} strokeWidth="1.1" />
          <line x1="42" y1="52" x2="40" y2="63" stroke={TERRA} strokeWidth="1.4" />
          <line x1="54" y1="52" x2="56" y2="63" stroke={COBALT} strokeWidth="1.4" />
          {[
            [48, 9], [48, 22], [37, 25], [59, 25], [40, 44], [56, 44], [40, 56], [56, 56],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="1.9" fill={AMBER} />
          ))}
        </g>
      )}

      {chapterId === 'ch-04' && (
        <g fill="none" strokeLinecap="round">
          <path d="M 46 12 C 54 18, 42 26, 40 34" stroke={SAGE} strokeWidth="2.4" />
          <path d="M 40 34 C 38 42, 54 46, 52 53" stroke={COBALT} strokeWidth="2.6" />
          <path d="M 52 53 C 50 58, 44 60, 46 64" stroke={AMBER} strokeWidth="2.4" />
          <ellipse cx="47" cy="33" rx="14" ry="11" stroke={IVORY} strokeOpacity="0.45" strokeWidth="1" strokeDasharray="3 2" />
        </g>
      )}

      {chapterId === 'ch-05' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <ellipse cx="46" cy="24" rx="14" ry="11" transform="rotate(-14 46 24)" stroke={IVORY} strokeWidth="1.4" />
          <path d="M 38 43 L 60 39 L 57 54 L 35 58 Z" stroke={TERRA} strokeWidth="1.5" />
          <path d="M 40 35 C 34 39, 34 45, 37 49" stroke={AMBER} strokeWidth="1.4" />
          <path d="M 56 32 C 62 36, 62 42, 59 46" stroke={SAGE} strokeWidth="1.2" strokeDasharray="2 2" />
        </g>
      )}

      {chapterId === 'ch-06' && (
        <g fill="none" strokeLinecap="round">
          <circle cx="46" cy="24" r="13" stroke={IVORY} strokeWidth="1.3" />
          <path d="M 35 28 L 39 43 L 49 46 L 56 37" stroke={IVORY} strokeWidth="1.3" />
          <ellipse cx="52" cy="25" rx="6" ry="9" stroke={AMBER} strokeWidth="1" strokeDasharray="2 2" />
          <line x1="34" y1="24" x2="58" y2="26" stroke={AMBER} strokeWidth="1" />
          <path d="M 52 37 L 42 58 M 36 45 L 42 58" stroke={TERRA} strokeWidth="2" />
        </g>
      )}

      {chapterId === 'ch-07' && (
        <g fill="none" strokeLinecap="round">
          <circle cx="28" cy="40" r="2.6" fill={AMBER} />
          <path d="M 28 40 Q 46 33 66 22" stroke={IVORY} strokeWidth="2.4" />
          <line x1="28" y1="40" x2="72" y2="40" stroke={MUTED} strokeWidth="1" strokeDasharray="3 2" />
          <path d="M 66 22 L 82 14" stroke={SAGE} strokeWidth="2.8" />
          <path d="M 48 20 A 26 26 0 0 1 68 38" stroke={AMBER} strokeWidth="1.2" strokeDasharray="3 2" />
          <polygon points="56,30 68,25 65,42" stroke={COBALT} strokeWidth="1.2" />
        </g>
      )}

      {chapterId === 'ch-08' && (
        <g fill="none" strokeLinecap="round">
          <line x1="22" y1="22" x2="74" y2="48" stroke={COBALT} strokeWidth="2.6" />
          <line x1="22" y1="48" x2="74" y2="20" stroke={TERRA} strokeWidth="2.6" />
          <circle cx="48" cy="34" r="9" stroke={AMBER} strokeWidth="1.2" strokeDasharray="3 2" />
          <circle cx="22" cy="22" r="2.2" fill={IVORY} />
          <circle cx="74" cy="20" r="2.2" fill={AMBER} />
        </g>
      )}

      {chapterId === 'ch-09' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 34 38 L 62 34 L 65 52 L 32 54 Z" stroke={IVORY} strokeWidth="1.4" />
          <path d="M 32 54 L 22 44 L 27 36" stroke={TERRA} strokeWidth="1.6" />
          <path d="M 38 37 L 36 18 M 47 35 L 48 14 M 55 35 L 58 17 M 62 36 L 67 23" stroke={TENDON} strokeWidth="1.8" />
          <path d="M 35 20 Q 51 12 68 24" stroke={AMBER} strokeWidth="1" strokeDasharray="2 2" />
        </g>
      )}

      {chapterId === 'ch-10' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 26 22 Q 48 15 70 22 L 62 38 L 34 38 Z" stroke={IVORY} strokeWidth="1.4" />
          <line x1="34" y1="36" x2="40" y2="62" stroke={TERRA} strokeWidth="2.2" />
          <line x1="62" y1="36" x2="56" y2="62" stroke={TERRA} strokeWidth="2.2" />
          <path d="M 24 26 L 34 40" stroke={SAGE} strokeWidth="2" />
          <path d="M 68 24 C 58 38, 42 48, 42 62" stroke={AMBER} strokeWidth="1.5" strokeDasharray="3 2" />
        </g>
      )}

      {chapterId === 'ch-11' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M 24 18 L 54 32 L 32 58" stroke={IVORY} strokeWidth="2.6" />
          <ellipse cx="62" cy="34" rx="5" ry="7" stroke={COBALT} strokeWidth="1.8" />
          <circle cx="60" cy="44" r="4.5" fill={AMBER} fillOpacity="0.4" stroke={AMBER} strokeWidth="1.3" />
          <path d="M 30 28 C 44 26, 52 28, 59 31" stroke={TERRA} strokeWidth="1.6" />
        </g>
      )}

      {chapterId === 'ch-12' && (
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <line x1="48" y1="12" x2="48" y2="44" stroke={COBALT} strokeWidth="2.4" />
          <line x1="28" y1="36" x2="68" y2="48" stroke={AMBER} strokeWidth="2" />
          <circle cx="32" cy="37" r="2.8" fill={IVORY} />
          <circle cx="64" cy="47" r="2.8" fill={TERRA} />
          <path d="M 34 54 L 68 58 L 76 62 L 26 62 Z" stroke={TENDON} strokeWidth="1.4" />
        </g>
      )}

      {chapterId === 'ch-13' && (
        <g fill="none" strokeLinecap="round">
          <path d="M 24 58 C 32 34, 60 36, 72 14" stroke={AMBER} strokeWidth="2.2" />
          <path d="M 20 26 C 42 32, 54 44, 72 56" stroke={TERRA} strokeWidth="1.8" strokeDasharray="3 2" />
          <circle cx="52" cy="24" r="4.5" stroke={IVORY} strokeWidth="1.3" />
          <path d="M 40 34 L 58 28 M 36 48 L 56 44" stroke={COBALT} strokeWidth="1.6" />
        </g>
      )}

      {chapterId === 'ch-14' && (
        <g fill="none" strokeLinecap="round">
          <ellipse cx="26" cy="24" rx="8" ry="12" stroke={COBALT} strokeWidth="1.5" />
          <ellipse cx="48" cy="34" rx="12" ry="16" stroke={AMBER} strokeWidth="1.8" />
          <ellipse cx="68" cy="44" rx="15" ry="20" stroke={TERRA} strokeWidth="2.4" fill="#14161A" fillOpacity="0.7" />
        </g>
      )}

      {chapterId === 'ch-15' && (
        <g>
          <path d="M 48 14 A 22 22 0 0 1 48 58 Z" fill={IVORY} fillOpacity="0.88" />
          <path d="M 48 14 A 22 22 0 0 0 48 58 Z" fill={COBALT} fillOpacity="0.45" />
          <circle cx="48" cy="36" r="22" fill="none" stroke={AMBER} strokeWidth="1.4" />
          {[18, 28, 38, 46, 54].map((y, idx) => (
            <circle key={idx} cx="48" cy={y} r="1.8" fill={AMBER} />
          ))}
        </g>
      )}
    </svg>
  );
}
