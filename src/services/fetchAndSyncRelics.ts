import { RelicLookupMap, RelicsCache } from '../types/relics';
import { buildRelicLookup } from '../utils/relicLookup';
import { loadCachedRelics, saveCachedRelics } from './storageService';

export const RELICS_URL =
  'https://raw.githubusercontent.com/WFCD/warframe-items/master/data/json/Relics.json';

interface RawRelicReward {
  itemName?: string;
  uniqueName?: string;
  rarity?: string;
  chance?: number;
  item?: {
    name?: string;
    uniqueName?: string;
  };
}

export interface RawRelic {
  uniqueName?: string;
  name?: string;
  vaulted?: boolean;
  rewards?: RawRelicReward[];
}

export interface CompactRelicReward {
  itemName: string;
  uniqueName?: string;
  rarity?: string;
  chance?: number;
}

export interface CompactRelic {
  uniqueName: string;
  name: string;
  vaulted?: boolean;
  rewards: CompactRelicReward[];
}

export interface RelicsLoadResult {
  lookup: RelicLookupMap;
  updatedAt: string;
  source: 'network' | 'cache' | 'none';
  warning?: string;
}

export function compactRelics(rawRelics: RawRelic[]): CompactRelic[] {
  return rawRelics
    .filter((r) => r?.uniqueName && r?.name)
    .map((r) => ({
      uniqueName: r.uniqueName!.trim(),
      name: r.name!.trim(),
      ...(typeof r.vaulted === 'boolean' ? { vaulted: r.vaulted } : {}),
      rewards: (r.rewards ?? []).map((rew) => ({
        itemName: (rew?.item?.name ?? rew?.itemName ?? '').trim(),
        ...((rew?.item?.uniqueName ?? rew?.uniqueName)
          ? {
              uniqueName: String(
                rew?.item?.uniqueName ?? rew?.uniqueName,
              ).trim(),
            }
          : {}),
        ...(rew?.rarity ? { rarity: rew.rarity } : {}),
        ...(typeof rew?.chance === 'number' ? { chance: rew.chance } : {}),
      })),
    }));
}

export async function syncRelicsLookup(): Promise<RelicsLoadResult>{
    const existingCache = await loadCachedRelics();

    try {
        const res = await fetch(RELICS_URL);
        if (!res.ok) {
            throw new Error(`HTTP ${res.status} fetching ${RELICS_URL}`)
        }

        const rawData = (await res.json()) as RawRelic[];
        const compacted = compactRelics(Array.isArray(rawData) ? rawData : []);
        const lookup = buildRelicLookup(
            compacted as unknown as Parameters<typeof buildRelicLookup>[0]
        );

        const freshCache: RelicsCache = {
            updatedAt: new Date().toISOString(),
            lookup,
        };

        await saveCachedRelics(freshCache)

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
          source: 'none',
          warning: `Could not load relics from API or cache (${String(err)})`,
        };
    }
}
