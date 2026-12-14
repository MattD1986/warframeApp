import { PrimeComponent } from './warframe';

export type ArmoryCategoryFlag =
  | 'warframe'
  | 'primary'
  | 'secondary'
  | 'melee'
  | 'archwing'
  | 'other';

export interface ArmoryFlags {
  isPrime: boolean;
  warframe: boolean;
  primary: boolean;
  secondary: boolean;
  melee: boolean;
  archwing: boolean;
  other: boolean;
}

export interface ArmoryItem {
  id: string;
  name: string;
  mastered: boolean;
  components: PrimeComponent[];
  flags: ArmoryFlags;
}
