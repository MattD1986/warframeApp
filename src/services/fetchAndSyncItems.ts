import { DataBucket } from '../types/buckets';
import { BucketCategory, CatalogCache, PrimeItem } from '../types/warframe';
import { normalizeComponents } from '../utils/partNaming';
import { loadCachedCatalog, saveCachedCatalog } from './storageService';

const RAW_BASE =
  'https://raw.githubusercontent.com/WFCD/warframe-items/master/data/json';

const NECRAMECH_PATH_RE = /\/Lotus\/Powersuits\/EntratiMech\//i;
const ZAW_TIP_PATH_RE = /\/ModularMelee[^/]*\/Tips?\//i;

export type GearBucketKind = 'gear' | 'resources';
export type ArmoryBucket = DataBucket | 'necramech' | 'zaw';

export interface GearBucketEndpointConfig {
  bucket: ArmoryBucket;
  kind: GearBucketKind;
  urls: string[];
  enabled: boolean;
}

export const GEAR_BUCKET_CONFIGS: GearBucketEndpointConfig[] = [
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
    bucket: 'necramech',
    kind: 'gear',
    urls: [],
    enabled: true,
  },
  {
    bucket: 'zaw',
    kind: 'gear',
    urls: [],
    enabled: true,
  },
  {
    bucket: 'others',
    kind: 'gear',
    urls: [`${RAW_BASE}/Sentinels.json`],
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

export interface RawWarframeItem {
  uniqueName?: string;
  name?: string;
  category?: string;
  type?: string;
  tags?: string[];
  isPrime?: boolean;
  vaulted?: boolean;
  components?: RawComponent[];
}

export interface CatalogLoadResult {
  catalog: CatalogCache;
  source: 'network' | 'cache';
  warning?: string;
}

export function isNecramechItem(
  item: Pick<RawWarframeItem, 'uniqueName' | 'name'>,
): boolean {
  return NECRAMECH_PATH_RE.test(item.uniqueName ?? '');
}

export function isZawItem(
  item: Pick<RawWarframeItem, 'uniqueName' | 'type' | 'tags'>,
): boolean {
  const uniqueName = item.uniqueName ?? '';
  if (!ZAW_TIP_PATH_RE.test(uniqueName)) return false;

  const hasZawMeta =
    Boolean(item.type && /\bzaw\b/i.test(item.type)) ||
    (Array.isArray(item.tags) && item.tags.some((t) => /\bzaw\b/i.test(t)));

  return hasZawMeta || /\/Lotus\/Weapons\/Ostron\/Melee\//i.test(uniqueName);
}

export function classifyBucket(
  item: RawWarframeItem,
  defaultBucket: ArmoryBucket,
): ArmoryBucket {
  const uniqueName = item.uniqueName ?? '';

  if (NECRAMECH_PATH_RE.test(uniqueName)) {
    return 'necramech';
  }

  if (
    (defaultBucket === 'melee' || item.category === 'Melee') &&
    isZawItem(item)
  ) {
    return 'zaw';
  }

  return defaultBucket;
}

export function isPrimeItem(
  item: Pick<RawWarframeItem, 'name' | 'uniqueName' | 'isPrime'>,
): boolean {
  if (item.isPrime === true) return true;
  if (/\bprime\b/i.test(item.name ?? '')) return true;

  const tail = (item.uniqueName ?? '').split('/').pop() ?? '';
  return /prime(?: blueprint)?$/i.test(tail);
}

async function fetchGearUrl(
  url: string,
  defaultBucket: ArmoryBucket,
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
      const isSkin = item.category === 'Skins' || /\bSkin\b/i.test(item.name);
      return !isSkin;
    })
    .map((item) => {
      const cleanName = item.name!.trim();
      const bucket = classifyBucket(item, defaultBucket);

      return {
        uniqueName: item.uniqueName!,
        name: cleanName,
        category: item.category ?? bucket,
        bucket: bucket as BucketCategory,
        prime: isPrimeItem(item),
        vaulted: item.vaulted,
        components: normalizeComponents(item.components, cleanName),
      } as PrimeItem;
    });
}

async function fetchFreshCatalog(): Promise<CatalogCache> {
  const gearConfigs = GEAR_BUCKET_CONFIGS.filter(
    (cfg) => cfg.kind === 'gear' && cfg.enabled && cfg.urls.length > 0,
  );

  const tasks = gearConfigs.flatMap((cfg) =>
    cfg.urls.map((url) => fetchGearUrl(url, cfg.bucket)),
  );

  const results = await Promise.all(tasks);

  const freshCache: CatalogCache = {
    updatedAt: new Date().toISOString(),
    items: results.flat()
  };

  await saveCachedCatalog(freshCache);
  return freshCache;
}

export async function syncCatalog(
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
          ? `Could not reach WFCD API: loaded saved cache (${String(err)})`
          : `Offline or API unreachable; using cached catalog (${String(err)})`,
      };
    }
    throw err;
  }
}

export const syncPrimeCatalog = syncCatalog
