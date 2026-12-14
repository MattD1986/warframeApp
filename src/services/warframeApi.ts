import { BucketCategory, CatalogCache, PrimeItem } from '../types/warframe';
import { RelicsCache, RelicLookupMap } from '../types/relics';
import { DataBucket } from '../types/buckets';
import {
  loadCachedCatalog,
  loadCachedRelics,
  saveCachedCatalog,
  saveCachedRelics,
} from './storageService';
import { buildRelicLookup } from '../utils/relicLookup';
import { normalizeComponents } from '../utils/partNaming';

const RAW_BASE =
  'https://raw.githubusercontent.com/WFCD/warframe-items/master/data/json';

export type BucketKind = 'gear' | 'relics' | 'resources'

export interface BucketEndpointConfig {
  bucket: DataBucket;
  kind: BucketKind;
  urls: string[];
  enabled: boolean;
}

export const BUCKET_CONFIGS: BucketEndpointConfig[] = [
  {
    bucket: 'warframes',
    kind: 'gear',
    urls: [`${RAW_BASE}/Warframes.json`],
    enabled: true,
  },
  {
    bucket: 'primary',
    kind: 'gear',
    urls: [`${RAW_BASE}/Primary.json`],
    enabled: true,
  },
  {
    bucket: 'secondary',
    kind: 'gear',
    urls: [`${RAW_BASE}/Secondary.json`],
    enabled: true,
  },
  {
    bucket: 'melee',
    kind: 'gear',
    urls: [`${RAW_BASE}/Melee.json`],
    enabled: true,
  },
  {
    bucket: 'archwing',
    kind: 'gear',
    urls: [
      `${RAW_BASE}/Archwing.json`,
      `${RAW_BASE}/Arch-Gun.json`,
      `${RAW_BASE}/Arch-Melee.json`,
    ],
    enabled: true,
  },
  {
    bucket: 'others',
    kind: 'gear',
    urls: [`${RAW_BASE}/Sentinels.json`],
    enabled: true,
  },
  {
    bucket: 'relics',
    kind: 'relics',
    urls: [`${RAW_BASE}/Relics.json`],
    enabled: true,
  },
  {
    bucket: 'resources',
    kind: 'resources',
    urls: [`${RAW_BASE}/Resources.json`],
    enabled: false,
  },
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

function getBucketUrls(bucket: DataBucket): string[]{
  const config = BUCKET_CONFIGS.find((entry) => entry.bucket === bucket);
  if (!config || !config.enabled) return [];
  return config.urls
}

async function fetchGearUrl(
  url: string,
  bucket: BucketCategory,
): Promise<PrimeItem[]>{
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} fetching ${url}`)
  }

  const data = (await res.json()) as RawWarframeItem[];
  if (!Array.isArray(data)) return [];

  return data
    .filter((item) => {
      if (!item?.name || !item?.uniqueName) return false;
      const isSkin = item.category === 'Skins' || /\bSkin\b/i.test(item.name);
      return !isSkin;
    })
    .map((item) => {
      const cleanName = item.name!.trim()
      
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
  const gearConfigs = BUCKET_CONFIGS.filter(
    (cfg): cfg is BucketEndpointConfig & { bucket: BucketCategory } =>
      cfg.kind === 'gear' && cfg.enabled,
  );

  const tasks = gearConfigs.flatMap((cfg) =>
    cfg.urls.map((url) => fetchGearUrl(url, cfg.bucket)),
  );

  const results = await Promise.all(tasks);

  const freshCache: CatalogCache = {
    updatedAt: new Date().toISOString(),
    items: results.flat(),
  };

  await saveCachedCatalog(freshCache);
  return freshCache;
}

export async function syncCatalog(
  forceNetwork = false,
): Promise<CatalogLoadResult>{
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
          ? `Could not reach WFCD API: loaded saved cache (${String(err)})`
          : `Offline or API unreachable; using cached catalog (${String(err)})`,
      };
    }
    throw err;
  }
}

export const syncPrimeCatalog = syncCatalog;

export async function syncRelicsLookup(): Promise<RelicsLoadResult> {
  const existingCache = await loadCachedRelics();
  const [reliscURL] = getBucketUrls('relics');

  try {
    const res = await fetch(reliscURL);
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} fetching ${reliscURL}`);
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
