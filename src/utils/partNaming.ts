import { PrimeComponent } from '../types/warframe';

interface RawComponentInput {
  uniqueName?: string;
  name?: string;
  itemCount?: number;
}

const KNOWN_PART_PATTERN =
  /\b(?:Blueprint|Chassis|Neuroptics|Helmet|Systems|Barrel|Receiver|Link|Upper Limb|Lower Limb|String|Blade|Hilt|Guard|Handle|Pouch|Stars|Disc|Gauntlet|Boot|Cerebrum|Carapace|Holster|Stock|Grip|Ornament)\b/i;

const IGNORED_COMPONENT_PATTERN = new RegExp(
  [
    // Core resources, energy & foundry materials
    /\bchem\b/,
    /\benergy\b/,
    /\bbio\b/,
    /forma/,
    /kuva/,
    /alertium/,
    /orokin\s*cell/,
    /nano\s*spores?|nanospores/,
    /neurodes?/,
    /morphics?/,
    /gallium/,
    /control\s*module/,
    /polymer\s*bundle|polymerbundle/,
    /alloy\s*plate|alloyplate/,
    /nitain\s*extract/,
    /argon\s*crystal/,
    /oxium/,
    /cryotic/,
    /tellurium/,
    /neural\s*sensors?/,
    /plastids?/,
    /ferrite/,
    /salvage/,
    /rubedo/,
    /circuits/,
    /detonite\s*(?:injector|ampule)/,
    /fieldron(?:\s*sample)?/,
    /mutagen\s*(?:mass|sample)/,
    /nullstones/,
    /grn\s*flame/,

    // Open-world resources, fish, gems, ores & bounties
    /orokin\s*fish(?:\s*entroplasma\s*item)?/,
    /orkoin\s*fish\s*sagan\s*module\s*item/,
    /deimos\s*orokin\s*fish\s*[bc]part\s*item/,
    /deimos\s*infested\s*fish\s*fpart\s*item/,
    /deimos\s*rare\s*gem\s*acut\s*item/,
    /deimos\s*eidolon\s*gem\s*(?:acut|bcut)\s*item/,
    /deimos\s*uncommon/,
    /solaris\s*eidolon\s*gem\s*acut\s*item/,
    /solaris\s*fish\s*lathe\s*coogulant\s*item/,
    /solaris\s*(?:rare|uncommon)/,
    /eidolon\s*fish\s*scales\s*item/,
    /eidolon\s*fruit\s*item/,
    /eidolonium/,
    /common\s*gem\s*(?:acut|bcut)\s*aitem/,
    /common\s*ore\s*(?:aalloy\s*aitem|balloy\s*bitem)/,
    /uncommon\s*ore\s*aalloy\s*aitem/,
    /rare\s*ore\s*aalloy\s*aitem/,
    /day\s*(?:uncommon|common\s*fish\s*[abc]part\s*item)/,
    /both\s*common/,
    /entrati(?:e)?\s*lab\s*dog\s*tag\s*(?:rare|common)/,
    /entrati\s*wisp\s*item/,
    /zariman\s*misc\s*item(?:\s*b)?/,
    /zariman\s*dog\s*tag\s*bounty/,
    /1999\s*resource\s*rare(?:\s*a)?/,
    /tau\s*fornax\s*resource\s*chimeric\s*distillate/,
    /narmer\s*bounty\s*resource/,
    /shrine\s*fragment/,
    /quills(?:\s*dog\s*tag)?/,
    /grokdrul\s*item/,
    /cetus\s*wisp\s*item/,
    /iradite\s*item/,
    /sentient\s*(?:shard\s*common\s*item|fragment)/,
    /seriglass\s*shard/,
    /nistlebrush\s*item/,
    /plain\s*mushroom/,
    /arachnoid\s*camper/,
    /forest\s*rodent\s*part\s*item/,
    /bird\s*of\s*prey\s*part\s*item/,

    // Duviri, faction/misc items & non-part entries
    /duviri\s*dragon\s*drop\s*item/,
    /duviri\s*rifle\s*stock/,
    /duviri\s*plante?\s*item\s*e/,
    /generic\s*(?:duviri\s*fish\s*par\s*citem)?/,
    /void\s*wraith\s*item/,
    /void\s*angel\s*item/,
    /concentrated\s*gas/,
    /corpus\s*widget\s*(?:item|[abc]item)/,
    /semi\s*auto\s*rifle/,
    /inf\s*war\s*fan\s*rivet/,
    /inf\s*transform\s*claws\s*weapon\s*glove/,
    /ent\s*fist\s*incarnon\s*glove/,
    /balance\s*(?:speed|damage)/,
  ]
    .map((r) => r.source)
    .join('|'),
  'i',
);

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
    .map((c, idx) => {
      const id = c?.uniqueName ?? `part-${idx}`;
      const rawLabel = c?.name?.trim() || '';
      const formatted = rawLabel || formatPartNameFromUniqueName(id);
      const normalizedName = normalizePartLabel(formatted, parentItemName);
      const itemCount =
        typeof c?.itemCount === 'number' && c.itemCount > 0 ? c.itemCount : 1;

      return {
        uniqueName: id,
        rawLabel,
        formatted,
        normalizedName,
        itemCount,
      };
    })
    .filter(({ rawLabel, formatted, normalizedName, itemCount }) => {
      if (itemCount > MAX_PART_SLOT_COUNT) return false;

      const labelCandidates = [rawLabel, formatted, normalizedName].filter(
        Boolean,
      );
      if (labelCandidates.length === 0) return false;

      return !labelCandidates.some((text) =>
        IGNORED_COMPONENT_PATTERN.test(text),
      );
    })
    .map(({ uniqueName, normalizedName, itemCount }) => ({
      uniqueName,
      name: normalizedName,
      itemCount,
    }));
}
