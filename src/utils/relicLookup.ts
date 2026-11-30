import { RelicDropInfo, RelicLookupMap } from '../types/relics';

interface RawRelicReward {
  rarity?: string;
  chance?: number;
  itemName?: string;
  item?: {
    name?: string;
  };
}

interface RawRelicItem {
  name?: string;
  vaulted?: boolean;
  rewards?: RawRelicReward[];
}

function normalizeKey(value: string): string {
  return value.trim().toLowerCase().replace(/\s+/g, ' ');
}

function stripRelicRefinement(relicName: string): string {
  return relicName
    .replace(/\s+(Intact|Exceptional|Flawless|Radiant)$/i, '')
    .trim();
}

function resolveIntactRarity(reward: RawRelicReward): string {
  if (typeof reward.chance === 'number') {
    if (reward.chance >= 20) return 'Common';
    if (reward.chance >= 5) return 'Uncommon';
    if (reward.chance > 0) return 'Rare';
  }
  return reward.rarity?.trim() || 'Unknown';
}

function addEntry(
  map: RelicLookupMap,
  key: string,
  entry: RelicDropInfo,
  isIntact: boolean,
): void {
  const normalized = normalizeKey(key);
  if (!normalized) return;

  if (!map[normalized]) {
    map[normalized] = [];
  }

  const existingIndex = map[normalized].findIndex(
    (existing) => existing.relicName === entry.relicName,
  );

  if (existingIndex === -1) {
    map[normalized].push(entry);
  } else if (isIntact) {
    map[normalized][existingIndex] = {
      ...map[normalized][existingIndex],
      rarity: entry.rarity,
      vaulted: entry.vaulted ?? map[normalized][existingIndex].vaulted,
    };
  }
}

export function buildRelicLookup(rawRelics: unknown): RelicLookupMap {
  const map: RelicLookupMap = {};
  if (!Array.isArray(rawRelics)) return map;

  for (const raw of rawRelics as RawRelicItem[]) {
    const rawName = raw?.name?.trim();
    if (!rawName || !Array.isArray(raw.rewards)) continue;

    const baseRelicName = stripRelicRefinement(rawName);
    const isIntact = /\bIntact$/i.test(rawName);

    for (const reward of raw.rewards) {
      const rewardItemName = (
        reward?.item?.name ??
        reward?.itemName ??
        ''
      ).trim();
      if (!rewardItemName) continue;

      const rarity = isIntact
        ? resolveIntactRarity(reward)
        : reward.rarity?.trim() || 'Unknown';

      addEntry(
        map,
        rewardItemName,
        {
          relicName: baseRelicName,
          rarity,
          vaulted: raw.vaulted,
        },
        isIntact,
      );
    }
  }

  return map;
}

export function getRelicsForPart(
  lookup: RelicLookupMap,
  primeItemName: string,
  componentName: string,
): RelicDropInfo[] {
  const normItem = normalizeKey(primeItemName);
  const normPart = normalizeKey(componentName);

  const baseCandidates = new Set<string>();

  if (normPart) {
    baseCandidates.add(normPart);

    if (normItem && normPart.startsWith(`${normItem} `)) {
      const stripped = normPart.slice(normItem.length).trim();
      if (stripped) baseCandidates.add(stripped);
    } else if (normItem) {
      baseCandidates.add(`${normItem} ${normPart}`);
    }
  }

  for (const candidate of baseCandidates) {
    if (lookup[candidate]?.length) {
      return lookup[candidate];
    }

    const withBlueprint = candidate.endsWith(' blueprint')
      ? candidate
      : `${candidate} blueprint`;

    if (lookup[withBlueprint]?.length) {
      return lookup[withBlueprint];
    }
  }

  return [];
}
