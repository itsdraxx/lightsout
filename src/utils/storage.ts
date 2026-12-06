import type { DriverResult } from '../types';

const PRIMARY_KEY = 'communize_f1_results_v1';
const BACKUP_KEY = 'communize_f1_results_backup_v1';
const LOGO_KEY = 'communize_f1_custom_logo_v1';
const SOUND_KEY = 'communize_f1_sound_enabled_v1';

const DB_NAME = 'communize_f1_cache_db';
const STORE_NAME = 'party_store';
const DB_RECORD_KEY = 'leaderboard_v1';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function writeToIndexedDB(results: DriverResult[]): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(results, DB_RECORD_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    });
  } catch {
    // Fallback gracefully; localStorage already holds primary + mirror copies
  }
}

async function readFromIndexedDB(): Promise<DriverResult[] | null> {
  try {
    const db = await openDB();
    return await new Promise<DriverResult[] | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(DB_RECORD_KEY);
      req.onsuccess = () => {
        db.close();
        resolve(Array.isArray(req.result) ? req.result : null);
      };
      req.onerror = () => {
        db.close();
        resolve(null);
      };
    });
  } catch {
    return null;
  }
}

function parseResults(raw: string | null): DriverResult[] | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter(
      (item): item is DriverResult =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.name === 'string' &&
        (typeof item.reactionMs === 'number' || item.reactionMs === null) &&
        (item.status === 'valid' || item.status === 'dnf') &&
        typeof item.timestamp === 'number'
    );
  } catch {
    return null;
  }
}

export function loadResultsSync(): DriverResult[] {
  const primary = parseResults(localStorage.getItem(PRIMARY_KEY));
  if (primary) return primary;
  const backup = parseResults(localStorage.getItem(BACKUP_KEY));
  if (backup) {
    try {
      localStorage.setItem(PRIMARY_KEY, JSON.stringify(backup));
    } catch {
      // ignore quota errors
    }
    return backup;
  }
  return [];
}

export async function recoverResultsFromIDB(): Promise<DriverResult[] | null> {
  const idbData = await readFromIndexedDB();
  if (idbData && idbData.length > 0) {
    saveResultsSync(idbData);
    return idbData;
  }
  return null;
}

export function saveResultsSync(results: DriverResult[]): void {
  const serialized = JSON.stringify(results);
  try {
    localStorage.setItem(PRIMARY_KEY, serialized);
    localStorage.setItem(BACKUP_KEY, serialized);
  } catch {
    // Storage quota fallback
  }
  void writeToIndexedDB(results);
}

export function sortLeaderboard(results: DriverResult[]): DriverResult[] {
  return [...results].sort((a, b) => {
    if (a.status === 'valid' && b.status !== 'valid') return -1;
    if (a.status !== 'valid' && b.status === 'valid') return 1;
    if (a.reactionMs !== null && b.reactionMs !== null) {
      if (a.reactionMs !== b.reactionMs) return a.reactionMs - b.reactionMs;
    }
    return a.timestamp - b.timestamp;
  });
}

export function loadCustomLogo(): string | null {
  try {
    return localStorage.getItem(LOGO_KEY);
  } catch {
    return null;
  }
}

export function saveCustomLogo(dataUrl: string | null): void {
  try {
    if (dataUrl) {
      localStorage.setItem(LOGO_KEY, dataUrl);
    } else {
      localStorage.removeItem(LOGO_KEY);
    }
  } catch {
    // ignore storage quota errors
  }
}

export function loadSoundPreference(): boolean {
  try {
    const val = localStorage.getItem(SOUND_KEY);
    return val === null ? true : val === 'true';
  } catch {
    return true;
  }
}

export function saveSoundPreference(enabled: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, String(enabled));
  } catch {
    // ignore
  }
}

export function exportResultsCSV(results: DriverResult[]): string {
  const sorted = sortLeaderboard(results);
  const best = sorted.find((r) => r.status === 'valid' && r.reactionMs !== null)?.reactionMs ?? null;
  const header = 'Pos,Driver,Reaction (ms),Reaction (s),Gap to P1 (s),Status,Jump Starts,Recorded At';
  const rows = sorted.map((r, index) => {
    const pos = r.status === 'valid' ? String(index + 1) : 'DNF';
    const ms = r.reactionMs !== null ? String(r.reactionMs) : 'DNF';
    const sec = r.reactionMs !== null ? (r.reactionMs / 1000).toFixed(3) : 'DNF';
    const gap =
      r.reactionMs !== null && best !== null
        ? index === 0
          ? 'LEADER'
          : `+${((r.reactionMs - best) / 1000).toFixed(3)}`
        : '-';
    const date = new Date(r.timestamp).toISOString();
    const escapedName = `"${r.name.replace(/"/g, '""')}"`;
    return `${pos},${escapedName},${ms},${sec},${gap},${r.status.toUpperCase()},${r.jumpStarts},${date}`;
  });
  return [header, ...rows].join('\n');
}
