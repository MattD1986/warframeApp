import type { GearBucket } from './buckets';

export type BucketCategory = GearBucket;

export type ArmoryCategoryFlag =
  | 'warframe'
  | 'primary'
  | 'secondary'
  | 'melee'
  | 'archwing'
  | 'necramech'
  | 'zaw'
  | 'other';

export interface ArmoryFlags {
  isPrime: boolean;
  warframe: boolean;
  primary: boolean;
  secondary: boolean;
  melee: boolean;
  archwing: boolean;
  necramech: boolean;
  zaw: boolean;
  other: boolean;
}

export interface ArmoryComponent {
  uniqueName: string;
  name: string;
  itemCount: number;
}

export interface ArmoryItem {
  uniqueName: string;
  name: string;
  category: string;
  bucket: GearBucket;
  prime?: boolean;
  vaulted?: boolean;
  components: ArmoryComponent[];
  flags?: ArmoryFlags;
}

export interface CatalogCache {
  updatedAt: string;
  items: ArmoryItem[];
}

// Temporary aliases while migrating existing imports
export type PrimeComponent = ArmoryComponent;
export type PrimeItem = ArmoryItem;
