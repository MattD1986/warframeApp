import {
  BaseDirectory,
  exists,
  mkdir,
  readTextFile,
  writeTextFile,
} from '@tauri-apps/plugin-fs';

import { CatalogCache, UserProgressFile } from '../types/warframe';
import { RelicsCache } from '../types/relics';

const CATALOG_FILE = 'catalog-cache.json';
const PROGRESS_FILE = 'user-progress.json';
//FS_OPTS = fylesystem options
const FS_OPTS = { baseDir: BaseDirectory.AppLocalData };
const RELICS_CACHE_FILE = 'relics-cache.json';

async function ensureAppLocalDataDir(): Promise<void> {
  const dirExists = await exists('', FS_OPTS);
  if (!dirExists) {
    await mkdir('', { ...FS_OPTS, recursive: true });
  }
}

export async function loadCachedCatalog(): Promise<CatalogCache | null> {
  try {
    await ensureAppLocalDataDir();
    const fileExists = await exists(CATALOG_FILE, FS_OPTS);
    if (!fileExists) return null;

    const raw = await readTextFile(CATALOG_FILE, FS_OPTS);
    return JSON.parse(raw) as CatalogCache;
  } catch (err) {
    console.error('Failed to read cached catalog', err);
    return null;
  }
}

export async function saveCachedCatalog(cache: CatalogCache): Promise<void> {
  await ensureAppLocalDataDir();
  await writeTextFile(CATALOG_FILE, JSON.stringify(cache, null, 2), FS_OPTS);
}

export async function loadUserProgress(): Promise<UserProgressFile> {
  const fallback: UserProgressFile = {
    version: 2,
    updatedAt: new Date().toISOString(),
    owned: {},
    mastered: {},
  };

  try {
    await ensureAppLocalDataDir();
    const fileExists = await exists(PROGRESS_FILE, FS_OPTS);
    if (!fileExists) {
      return fallback;
    }

    const raw = await readTextFile(PROGRESS_FILE, FS_OPTS);
    const parsed = JSON.parse(raw) as Partial<UserProgressFile>;

    return {
      version: parsed.version ?? 2,
      updatedAt: parsed.updatedAt ?? new Date().toISOString(),
      owned: parsed.owned ?? {},
      mastered: parsed.mastered ?? {},
    };
  } catch (err) {
    console.error('Failed to load user progress:', err);
    return {
      ...fallback,
      updatedAt: new Date().toISOString(),
    };
  }
}

export async function loadCachedRelics(): Promise<RelicsCache | null> {
  try {
    const fileExists = await exists(RELICS_CACHE_FILE, {
      baseDir: BaseDirectory.AppLocalData,
    });
    if (!fileExists) return null;

    const raw = await readTextFile(RELICS_CACHE_FILE, {
      baseDir: BaseDirectory.AppLocalData,
    });
    const parsed = JSON.parse(raw) as RelicsCache;

    if (!parsed || typeof parsed.lookup !== 'object' || !parsed.lookup) {
      return null;
    }

    return parsed;
  } catch {
    return null;
  }
}

export async function saveUserProgress(
  owned: UserProgressFile['owned'],
  mastered: Record<string, boolean> = {},
): Promise<UserProgressFile> {
  const payload: UserProgressFile = {
    version: 2,
    updatedAt: new Date().toISOString(),
    owned,
    mastered,
  };
  await ensureAppLocalDataDir();
  await writeTextFile(PROGRESS_FILE, JSON.stringify(payload, null, 2), FS_OPTS);
  return payload;
}

export async function saveCachedRelics(cache: RelicsCache): Promise<void> {
  await writeTextFile(RELICS_CACHE_FILE, JSON.stringify(cache), {
    baseDir: BaseDirectory.AppLocalData,
  });
}
