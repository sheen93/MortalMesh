import type {
  CodexChapterSpec,
  CodexEntitlementRecord,
} from '@/types/codex';

export const CODEX_LICENSE_STORAGE_KEY = 'mortal-mesh:codex-license:v1';
const CODEX_IDB_NAME = 'mortal-mesh-codex-db';
const CODEX_IDB_STORE = 'entitlements';
const CODEX_IDB_KEY = 'living-machine';

function isValidEntitlementShape(
  raw: unknown
): raw is CodexEntitlementRecord {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Partial<CodexEntitlementRecord>;
  return (
    obj.version === 1 &&
    obj.unlocked === true &&
    obj.plan === 'living-machine-full' &&
    typeof obj.token === 'string' &&
    obj.token.includes('.') &&
    obj.token.length >= 24 &&
    typeof obj.issuedAt === 'number' &&
    Number.isFinite(obj.issuedAt)
  );
}

function openCodexDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(CODEX_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(CODEX_IDB_STORE)) {
          db.createObjectStore(CODEX_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeIdbEntitlement(
  record: CodexEntitlementRecord | null
): Promise<void> {
  const db = await openCodexDb();
  if (!db) return;
  try {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(CODEX_IDB_STORE, 'readwrite');
      const store = tx.objectStore(CODEX_IDB_STORE);
      if (record) {
        store.put(record, CODEX_IDB_KEY);
      } else {
        store.delete(CODEX_IDB_KEY);
      }
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    db.close();
  }
}

async function readIdbEntitlement(): Promise<CodexEntitlementRecord | null> {
  const db = await openCodexDb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(CODEX_IDB_STORE, 'readonly');
      const store = tx.objectStore(CODEX_IDB_STORE);
      const req = store.get(CODEX_IDB_KEY);
      req.onsuccess = () => {
        const res = isValidEntitlementShape(req.result) ? req.result : null;
        db.close();
        resolve(res);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    } catch {
      db.close();
      resolve(null);
    }
  });
}

export function loadCodexEntitlementSync(): CodexEntitlementRecord | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CODEX_LICENSE_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    return isValidEntitlementShape(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function saveCodexEntitlement(
  record: CodexEntitlementRecord | null
): void {
  if (typeof window === 'undefined') return;
  try {
    if (record && isValidEntitlementShape(record)) {
      window.localStorage.setItem(
        CODEX_LICENSE_STORAGE_KEY,
        JSON.stringify(record)
      );
      void writeIdbEntitlement(record);
    } else {
      window.localStorage.removeItem(CODEX_LICENSE_STORAGE_KEY);
      void writeIdbEntitlement(null);
    }
  } catch {
    // Ignore storage errors cleanly
  }
}

/**
 * Offline-safe redundant hydration between localStorage & IndexedDB with zero network calls.
 */
export async function hydrateCodexEntitlementOffline(): Promise<CodexEntitlementRecord | null> {
  const fromLocal = loadCodexEntitlementSync();
  if (fromLocal) {
    void writeIdbEntitlement(fromLocal);
    return fromLocal;
  }
  const fromIdb = await readIdbEntitlement();
  if (fromIdb) {
    try {
      window.localStorage.setItem(
        CODEX_LICENSE_STORAGE_KEY,
        JSON.stringify(fromIdb)
      );
    } catch {
      // ignore
    }
    return fromIdb;
  }
  return null;
}

export async function activateCodexLicenseKey(licenseKey: string): Promise<
  | { ok: true; entitlement: CodexEntitlementRecord }
  | { ok: false; error: string }
> {
  try {
    const res = await fetch('/api/codex/activate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ licenseKey }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      error?: string;
      entitlement?: unknown;
    };
    if (!res.ok || !data.ok || !isValidEntitlementShape(data.entitlement)) {
      return {
        ok: false,
        error: data.error || 'Could not activate license key.',
      };
    }
    saveCodexEntitlement(data.entitlement);
    return { ok: true, entitlement: data.entitlement };
  } catch {
    return {
      ok: false,
      error: 'Network error while activating license. Reconnect once to activate.',
    };
  }
}

export function isChapterUnlocked(
  chapter: Pick<CodexChapterSpec, 'freePreview'>,
  entitlement: CodexEntitlementRecord | null
): boolean {
  return chapter.freePreview || Boolean(entitlement?.unlocked);
}

/**
 * Open-access gating hook for the 6-Layer Z-Anatomy Écorché deck.
 * Stays 100% unlocked now unless NEXT_PUBLIC_ENABLE_ECORCHE_PAYWALL is explicitly set to 'true'.
 */
export function hasEcorcheAccess(): boolean {
  if (process.env.NEXT_PUBLIC_ENABLE_ECORCHE_PAYWALL === 'true') {
    return Boolean(loadCodexEntitlementSync()?.unlocked);
  }
  return true;
}
