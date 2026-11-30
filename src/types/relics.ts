export interface RelicDropInfo {
  relicName: string;
  rarity: string;
  chance?: number;
  vaulted?: boolean;
}

export type RelicLookupMap = Record<string, RelicDropInfo[]>;

export interface RelicsCache {
  updatedAt: string;
  lookup: RelicLookupMap;
}
