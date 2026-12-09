export interface CodexCarnisLaunchParams {
  region?: string;
  plate?: string;
  angle?: string;
  launchedFrom?: string;
  absolute?: boolean;
}

/**
 * Detects whether Mortal Mesh is running inside an installed/standalone PWA window
 * rather than a regular browser tab.
 */
export function isInstalledPwaMode(): boolean {
  if (typeof window === 'undefined') return false;

  const queries = [
    '(display-mode: standalone)',
    '(display-mode: minimal-ui)',
    '(display-mode: fullscreen)',
  ];
  try {
    if (queries.some((q) => window.matchMedia?.(q)?.matches === true)) {
      return true;
    }
  } catch {
    // Ignore matchMedia errors in constrained browsers
  }

  const nav = window.navigator as Navigator & { standalone?: boolean };
  if (nav?.standalone === true) return true;
  if (typeof document !== 'undefined' && document.referrer.startsWith('android-app://')) {
    return true;
  }
  return false;
}

export function buildCodexCarnisUrl(params: CodexCarnisLaunchParams = {}): string {
  const sp = new URLSearchParams();
  sp.set('region', params.region ?? 'shoulder-arm');
  sp.set('plate', params.plate ?? 'plate-1');
  if (params.angle) sp.set('angle', params.angle);
  if (params.launchedFrom) sp.set('launchedFrom', params.launchedFrom);

  const relative = `/codex-carnis?${sp.toString()}`;
  if (!params.absolute) return relative;

  const customOrigin = process.env.NEXT_PUBLIC_CODEX_CARNIS_ORIGIN?.trim();
  const origin =
    customOrigin && customOrigin.length > 0
      ? customOrigin.replace(/\/+$/, '')
      : typeof window !== 'undefined'
        ? window.location.origin
        : '';

  return origin ? `${origin}${relative}` : relative;
}

export function launchCodexCarnisExternal(
  params: Omit<CodexCarnisLaunchParams, 'absolute'> = {},
): Window | null {
  if (typeof window === 'undefined') return null;
  const targetUrl = buildCodexCarnisUrl({ ...params, absolute: true });
  return window.open(targetUrl, '_blank', 'noopener,noreferrer');
}
