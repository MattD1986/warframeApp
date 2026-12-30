export type GearBucket =
  | 'warframes'
  | 'primary'
  | 'secondary'
  | 'melee'
  | 'archwing'
  | 'necramech'
  | 'zaw'
  | 'others';

export type DataBucket = GearBucket | 'relics' | 'resources';

export const GEAR_BUCKETS: GearBucket[] = [
  'warframes',
  'primary',
  'secondary',
  'melee',
  'archwing',
  'necramech',
  'zaw',
  'others',
];

export const DATA_BUCKETS: DataBucket[] = [
  ...GEAR_BUCKETS,
  'relics',
  'resources',
];