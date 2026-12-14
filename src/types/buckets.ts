import { BucketCategory } from './warframe';

export type DataBucket = BucketCategory | 'relics' | 'resources';

export const DATA_BUCKETS: DataBucket[] = [
  'warframes',
  'primary',
  'secondary',
  'melee',
  'archwing',
  'others',
  'relics',
  'resources',
];
