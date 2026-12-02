import { BucketCategory, CatalogCache, PrimeItem } from '../types/warframe';
import {
  loadCachedCatalog,
  loadCachedRelics,
  saveCachedCatalog,
  saveCachedRelics,
} from './storageService';
import { RelicsCache, RelicLookupMap } from '../types/relics';
import { buildRelicLookup } from '../utils/relicLookup';
import { normalizeComponents } from '../utils/partNaming';

const RAW_BASE =
  'https://raw.githubusercontent.com/WFCD/warframe-items/master/data/json';

const RELICS_URL = `${RAW_BASE}/Relics.json`;

const ENDPOINTS: { url: string; bucket: BucketCategory }[] = [
  { url: `${RAW_BASE}/Warframes.json`, bucket: 'warframes' },
  { url: `${RAW_BASE}/Primary.json`, bucket: 'primary' },
  { url: `${RAW_BASE}/Secondary.json`, bucket: 'secondary' },
  { url: `${RAW_BASE}/Melee.json`, bucket: 'melee' },
  { url: `${RAW_BASE}/Archwing.json`, bucket: 'archwing' },
  { url: `${RAW_BASE}/Sentinels.json`, bucket: 'others' },
  { url: `${RAW_BASE}/Arch-Gun.json`, bucket: 'archwing' },
  { url: `${RAW_BASE}/Arch-Melee.json`, bucket: 'archwing' },
];

interface RawComponent {
  uniqueName?: string;
  name?: string;
  itemCount?: number;
}

interface RawWarframeItem {
  uniqueName?: string;
  name?: string;
  category?: string;
  vaulted?: boolean;
  components?: RawComponent[];
}

export interface CatalogLoadResult {
  catalog: CatalogCache;
  source: 'network' | 'cache';
  warning?: string;
}

export interface RelicsLoadResult {
  lookup: RelicLookupMap;
  updatedAt: string;
  source: 'network' | 'cache';
  warning?: string;
}

async function fetchBucket(
  url: string,
  bucket: BucketCategory,
): Promise<PrimeItem[]> {
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`);
  }

  const data = (await res.json()) as RawWarframeItem[];
  if (!Array.isArray(data)) return [];

  return data
    .filter((item) => {
      if (!item?.name || !item?.uniqueName) return false;
      const isPrime = /\bPrime\b/i.test(item.name);
      const isSkin = item.category === 'Skins' || /\bSkin\b/i.test(item.name);
      return isPrime && !isSkin;
    })
    .map((item) => {
      const cleanName = item.name!.trim();

      return {
        uniqueName: item.uniqueName!,
        name: cleanName,
        category: item.category ?? bucket,
        bucket,
        vaulted: item.vaulted,
        components: normalizeComponents(item.components, cleanName),
      };
    });
}

async function fetchFreshCatalog(): Promise<CatalogCache> {
  const results = await Promise.all(
    ENDPOINTS.map((ep) => fetchBucket(ep.url, ep.bucket)),
  );

  const freshCache: CatalogCache = {
    updatedAt: new Date().toISOString(),
    items: results.flat(),
  };

  await saveCachedCatalog(freshCache);
  return freshCache;
}

export async function syncPrimeCatalog(
  forceNetwork = false,
): Promise<CatalogLoadResult> {
  const existingCache = await loadCachedCatalog();
  const hasCache = Boolean(existingCache && existingCache.items.length > 0);

  try {
    const freshCache = await fetchFreshCatalog();
    return { catalog: freshCache, source: 'network' };
  } catch (err) {
    if (hasCache) {
      return {
        catalog: existingCache!,
        source: 'cache',
        warning: forceNetwork
          ? `Could not reach WFCD API; loaded saved cache (${String(err)})`
          : `Offline or API unreachable; using cached catalog (${String(err)})`,
      };
    }
    throw err;
  }
}

export async function syncRelicsLookup(): Promise<RelicsLoadResult> {
  const existingCache = await loadCachedRelics();

  try {
    const res = await fetch(RELICS_URL);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} fetching ${RELICS_URL}`);
    }

    const rawData = await res.json();
    const lookup = buildRelicLookup(rawData);
    const freshCache: RelicsCache = {
      updatedAt: new Date().toISOString(),
      lookup,
    };

    await saveCachedRelics(freshCache);

    return {
      lookup: freshCache.lookup,
      updatedAt: freshCache.updatedAt,
      source: 'network',
    };
  } catch (err) {
    if (existingCache) {
      return {
        lookup: existingCache.lookup,
        updatedAt: existingCache.updatedAt,
        source: 'cache',
        warning: `Using cached relics (${String(err)})`,
      };
    }

    return {
      lookup: {},
      updatedAt: new Date().toISOString(),
      source: 'cache',
      warning: `Could not load relics (${String(err)})`,
    };
  }
}
