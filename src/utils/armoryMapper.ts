import { ArmoryItem } from "../types/armory";
import { PrimeItem } from "../types/warframe";

export function buildArmoryItems(
    items: PrimeItem[],
    mastered: Record<string, boolean>,
): ArmoryItem[]{
    return items.map((item) => ({
      id: item.uniqueName,
      name: item.name,
      mastered: Boolean(mastered[item.uniqueName]),
      components: item.components,
      flags: {
        isPrime: /\bPrime\b/i.test(item.name),
        warframe: item.bucket === 'warframes',
        primary: item.bucket === 'primary',
        secondary: item.bucket === 'secondary',
        melee: item.bucket === 'melee',
        archwing: item.bucket === 'archwing',
        other: item.bucket === 'others',
      },
    }));
}