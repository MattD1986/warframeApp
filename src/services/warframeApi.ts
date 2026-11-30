import {
  BucketCategory,
  CatalogCache,
  PrimeComponent,
  PrimeItem,
} from '../types/warframe';
import { loadCachedCatalog, saveCachedCatalog } from './storageService';
import { RelicsCache, RelicLookupMap } from '../types/relics';
import { buildRelicLookup } from '../utils/relicLookup';
import { loadCachedRelics, saveCachedRelics } from './storageService';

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

export interface RelicsLoadResult {
  lookup: RelicLookupMap;
  updatedAt: string;
  source: 'network' | 'cache';
  warning?: string;
}

function formatPartNameFromUniqueName(uniqueName: string): string {
  const tail = uniqueName.split('/').pop() ?? uniqueName;
  const cleaned = tail
    .replace(/Component$/i, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .trim();

  if (/\bHelmet\b/i.test(cleaned)) {
    return 'Neuroptics';
  }

  return cleaned || 'Part';
}

function normalizeComponents(raw?: RawComponent[]): PrimeComponent[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .filter((c) => {
      const id = c?.uniqueName ?? '';
      const label = c?.name ?? id;
      if (!label) return false;
      // Skip common crafting resources like Orokin Cell
      if (/OrokinCell/i.test(id) || /Orokin Cell/i.test(label)) return false;
      return true;
    })
    .map((c, idx) => {
      const id = c.uniqueName ?? `part-${idx}`;
      const readableName = c.name?.trim() || formatPartNameFromUniqueName(id);

      return {
        uniqueName: id,
        name: readableName,
        itemCount:
          typeof c.itemCount === 'number' && c.itemCount > 0 ? c.itemCount : 1,
      };
    });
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
    .map((item) => ({
      uniqueName: item.uniqueName!,
      name: item.name!.trim(),
      category: item.category ?? bucket,
      bucket,
      vaulted: item.vaulted,
      components: normalizeComponents(item.components),
    }));
}

export interface CatalogLoadResult {
  catalog: CatalogCache;
  source: 'network' | 'cache';
  warning?: string;
}

export async function syncPrimeCatalog(
  forceNetwork = false,
): Promise<CatalogLoadResult> {
  const existingCache = await loadCachedCatalog();

  if (!forceNetwork && existingCache && existingCache.items.length > 0) {
    try {
      const results = await Promise.all(
        ENDPOINTS.map((ep) => fetchBucket(ep.url, ep.bucket)),
      );
      const freshCache: CatalogCache = {
        updatedAt: new Date().toISOString(),
        items: results.flat(),
      };
      await saveCachedCatalog(freshCache);
      return { catalog: freshCache, source: 'network' };
    } catch (err) {
      return {
        catalog: existingCache,
        source: 'cache',
        warning: `Offline or API unreachable; using cached catalog (${String(err)})`,
      };
    }
  }

  try {
    const results = await Promise.all(
      ENDPOINTS.map((ep) => fetchBucket(ep.url, ep.bucket)),
    );
    const freshCache: CatalogCache = {
      updatedAt: new Date().toISOString(),
      items: results.flat(),
    };
    await saveCachedCatalog(freshCache);
    return { catalog: freshCache, source: 'network' };
  } catch (err) {
    if (existingCache && existingCache.items.length > 0) {
      return {
        catalog: existingCache,
        source: 'cache',
        warning: `Could not reach WFCD API; loaded saved cache (${String(err)})`,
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
