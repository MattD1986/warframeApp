// TO BE DELETED !!!

export type BucketCategory =
  | 'warframes'
  | 'primary'
  | 'secondary'
  | 'melee'
  | 'archwing'
  | 'others';

export interface PrimeComponent {
  uniqueName: string;
  name: string;
  itemCount: number;
}

export interface PrimeItem {
  uniqueName: string;
  name: string;
  category: string;
  bucket: BucketCategory;
  vaulted?: boolean;
  components: PrimeComponent[];
}

export interface CatalogCache {
  updatedAt: string;
  items: PrimeItem[];
}

// Map: item.uniqueName -> (component.uniqueName -> owned quantity)
export type ComponentOwnership = Record<string, number>;
export type UserProgressMap = Record<string, ComponentOwnership>;

export interface UserProgressFile {
  version: number;
  updatedAt: string;
  owned: UserProgressMap;
  mastered?: Record<string, boolean>
}
