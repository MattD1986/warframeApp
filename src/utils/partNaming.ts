import type { PrimeComponent } from '../types/armory';

interface RawComponentInput {
  uniqueName?: string;
  name?: string;
  itemCount?: number;
}

const IGNORED_COMPONENT_PATH_RE =
  /^\/Lotus\/(?:Types\/Items|Types\/Gameplay\/(?:Venus\/Resources|Zariman\/Resources|1999Wf\/Resources|Duviri\/Resource|Eidolon\/Resources|EntratiLab\/Resources|TauFornax\/Resources))\//i; //"/Lotus/Types/Gameplay/EntratiLab/Resources

const KNOWN_PART_PATTERN =
  /\b(?:Blueprint|Chassis|Neuroptics|Helmet|Systems|Barrel|Receiver|Link|Upper Limb|Lower Limb|String|Blade|Hilt|Guard|Handle|Pouch|Stars|Disc|Gauntlet|Boot|Cerebrum|Carapace|Holster|Stock|Grip|Ornament)\b/i;

const KNOWN_PART_SUFFIX_RE =
  /(blueprint|chassis|neuroptics|helmet|systems|barrel|receiver|link|upper limb|lower limb|string|blade|hilt|guard|handle|pouch|stars|disc|gauntlet|boot|cerebrum|carapace|holster|stock|grip|ornament)$/i;

// Minimal safety net for items whose uniqueName falls outside /Lotus/Types/Items/.
const FALLBACK_IGNORED_LABEL_RE =
  /\b(?:forma|kuva|alertium|argon\s*crystal|oxium|cryotic|tellurium|nullstones)\b/i;

const MAX_PART_SLOT_COUNT = 20;

export function formatPartNameFromUniqueName(uniqueName: string): string {
  const tail = uniqueName.split('/').pop() ?? uniqueName;
  if (/(?:ump)?blueprint$/i.test(tail)) {
    return 'Blueprint';
  }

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

  if (
    !/\bbalance\s+(?:speed|damage)\b/i.test(label) &&
    /\b(?:blueprint|umpblueprint)\b/i.test(label)
  ) {
    return 'Blueprint';
  }

  if (escapedParent) {
    label = label.replace(new RegExp(`^${escapedParent}\\s*`, 'i'), '');
    label = label.replace(new RegExp(`\\b${escapedParent}\\b`, 'gi'), '');
  }

  label = label.replace(/^Prime\s+/i, '');

  const match = label.match(KNOWN_PART_PATTERN);
  if (match && match.index !== undefined && match.index > 0) {
    label = label.slice(match.index);
  }

  const suffixMatch = label.match(KNOWN_PART_SUFFIX_RE);
  if (suffixMatch && suffixMatch.index !== undefined && suffixMatch.index > 0) {
    label = suffixMatch[1];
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
      const uniqueName = c?.uniqueName?.trim() ?? '';
      if (uniqueName && IGNORED_COMPONENT_PATH_RE.test(uniqueName)) {
        return false;
      }

      const itemCount =
        typeof c?.itemCount === 'number' && c.itemCount > 0 ? c.itemCount : 1;
      return itemCount <= MAX_PART_SLOT_COUNT;
    })
    .map((c, idx) => {
      const uniqueName = c?.uniqueName ?? `part-${idx}`;
      const rawLabel = c?.name?.trim() || '';
      const formatted = rawLabel || formatPartNameFromUniqueName(uniqueName);
      const normalizedName = normalizePartLabel(formatted, parentItemName);
      const itemCount =
        typeof c?.itemCount === 'number' && c.itemCount > 0 ? c.itemCount : 1;

      return {
        uniqueName,
        rawLabel,
        formatted,
        normalizedName,
        itemCount,
      };
    })
    .filter(({ rawLabel, formatted, normalizedName }) => {
      const candidates = [rawLabel, formatted, normalizedName].filter(Boolean);
      if (candidates.length === 0) return false;

      return !candidates.some((text) => FALLBACK_IGNORED_LABEL_RE.test(text));
    })
    .map(({ uniqueName, normalizedName, itemCount }) => ({
      uniqueName,
      name: normalizedName,
      itemCount,
    }));
}
