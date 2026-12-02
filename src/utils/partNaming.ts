import { PrimeComponent } from '../types/warframe';

interface RawComponentInput {
  uniqueName?: string;
  name?: string;
  itemCount?: number;
}

const KNOWN_PART_PATTERN =
  /\b(?:Blueprint|Chassis|Neuroptics|Helmet|Systems|Barrel|Receiver|Link|Upper Limb|Lower Limb|String|Blade|Hilt|Guard|Handle|Pouch|Stars|Stock|Grip|Ornament|Disc|Gauntlet|Boot|Cerebrum|Carapace|Holster)\b/i;

const IGNORED_COMPONENT_PATTERN = /(?:Orokin\s*Cell|Alertium)/i;

export function formatPartNameFromUniqueName(uniqueName: string): string {
  const tail = uniqueName.split('/').pop() ?? uniqueName;
  const cleaned = tail
    .replace(/Component$/i, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/\bHelmet\b/gi, 'Neuroptics')
    .replace(/\s+/g, ' ')
    .trim();

  return cleaned || 'Part';
}

export function normalizePartLabel(
  rawLabel: string,
  parentItemName: string,
): string {
  const cleanParent = parentItemName.replace(/\s+/g, ' ').trim();
  const escapedParent = cleanParent.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  let label = rawLabel.replace(/\s+/g, ' ').trim();

  if (escapedParent) {
    label = label.replace(new RegExp(`^${escapedParent}\\s*`, 'i'), '');
    label = label.replace(new RegExp(`\\b${escapedParent}\\b`, 'gi'), '');
  }

  label = label.replace(/^Prime\s+/i, '');

  const match = label.match(KNOWN_PART_PATTERN);
  if (match && match.index !== undefined && match.index > 0) {
    label = label.slice(match.index);
  }

  label = label
    .replace(/\bHelmet\b/gi, 'Neuroptics')
    .replace(/\s+/g, ' ')
    .trim();

  return label || 'Part';
}

export function normalizeComponents(
  raw: RawComponentInput[] | undefined,
  parentItemName: string,
): PrimeComponent[] {
  if (!Array.isArray(raw)) return [];

  return raw
    .filter((c) => {
      const id = c?.uniqueName ?? '';
      const label = c?.name ?? id;
      if (!label) return false;
      return (
        !IGNORED_COMPONENT_PATTERN.test(id) &&
        !IGNORED_COMPONENT_PATTERN.test(label)
      );
    })
    .map((c, idx) => {
      const id = c.uniqueName ?? `part-${idx}`;
      const baseName = c.name?.trim() || formatPartNameFromUniqueName(id);

      return {
        uniqueName: id,
        name: normalizePartLabel(baseName, parentItemName),
        itemCount:
          typeof c.itemCount === 'number' && c.itemCount > 0 ? c.itemCount : 1,
      };
    });
}
