import { ArmoryFlags, ArmoryItem } from '../types/armory';
import { MasteryMap } from '../types/progress';

export interface ArmoryViewItem extends ArmoryItem {
  id: string;
  mastered: boolean;
  flags: ArmoryFlags;
}

export function buildArmoryItems(
  items: ArmoryItem[],
  mastered: MasteryMap = {},
): ArmoryViewItem[] {
  return items.map((item) => {
    const flags: ArmoryFlags = item.flags ?? {
      isPrime: Boolean(item.prime),
      warframe: item.bucket === 'warframes',
      primary: item.bucket === 'primary',
      secondary: item.bucket === 'secondary',
      melee: item.bucket === 'melee',
      archwing: item.bucket === 'archwing',
      necramech: item.bucket === 'necramech',
      zaw: item.bucket === 'zaw',
      other: item.bucket === 'others',
    };

    return {
      ...item,
      id: item.uniqueName,
      mastered: Boolean(mastered[item.uniqueName]),
      flags,
    };
  });
}
