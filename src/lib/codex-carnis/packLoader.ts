import { SHOULDER_ARM_PACK } from '@/data/codex-carnis/shoulderArmPack';
import type {
  AngleId,
  LoadedPlateAssets,
  PackManifest,
  PlateAssetKey,
  PlateId,
} from '@/types/codexCarnis';

const manifestCache = new Map<string, PackManifest>();
const assetCache = new Map<string, LoadedPlateAssets>();

export async function loadPackManifest(regionId: string): Promise<PackManifest> {
  const cached = manifestCache.get(regionId);
  if (cached) return cached;

  try {
    const res = await fetch(`/packs/${regionId}/manifest.json`, { cache: 'no-cache' });
    if (res.ok) {
      const json = (await res.json()) as PackManifest;
      // Merge rich cross-section compartment paths from built-in schema if omitted in JSON
      if (regionId === 'shoulder-arm') {
        const merged: PackManifest = {
          ...json,
          plates: json.plates.map((plate) => {
            const builtin = SHOULDER_ARM_PACK.plates.find((p) => p.id === plate.id);
            if (!builtin) return plate;
            return {
              ...plate,
              crossSections: plate.crossSections.map((slice) => {
                const bSlice = builtin.crossSections.find((s) => s.id === slice.id);
                return {
                  ...slice,
                  compartments:
                    slice.compartments.length > 0
                      ? slice.compartments
                      : (bSlice?.compartments ?? []),
                };
              }),
            };
          }),
        };
        manifestCache.set(regionId, merged);
        return merged;
      }
      manifestCache.set(regionId, json);
      return json;
    }
  } catch {
    // Graceful fallback to built-in typed pack
  }

  manifestCache.set('shoulder-arm', SHOULDER_ARM_PACK);
  return SHOULDER_ARM_PACK;
}

function tryLoadImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = url;
  });
}

/**
 * Gracefully probes for drop-in .webp art plates listed in manifest.json.
 * Any missing file resolves cleanly to null so the built-in procedural renderer
 * supplies that layer with zero errors.
 */
export async function loadPlateAssets(
  manifest: PackManifest,
  plateId: PlateId,
  angleId: AngleId,
): Promise<LoadedPlateAssets> {
  const cacheKey = `${manifest.id}:${plateId}:${angleId}`;
  const cached = assetCache.get(cacheKey);
  if (cached) return cached;

  const plate = manifest.plates.find((p) => p.id === plateId);
  const angle = plate?.angles.find((a) => a.id === angleId);
  const images: Partial<Record<PlateAssetKey, HTMLImageElement>> = {};
  const availableKeys: PlateAssetKey[] = [];

  if (angle) {
    const entries = Object.entries(angle.assets) as Array<[PlateAssetKey, string]>;
    const results = await Promise.all(
      entries.map(async ([key, url]) => {
        const img = await tryLoadImage(url);
        return { key, img };
      }),
    );
    for (const { key, img } of results) {
      if (img) {
        images[key] = img;
        availableKeys.push(key);
      }
    }
  }

  const loaded: LoadedPlateAssets = { images, availableKeys };
  assetCache.set(cacheKey, loaded);
  return loaded;
}
