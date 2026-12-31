import { UserProgressMap } from '../types/progress';
import { PrimeItemCard } from './PrimeItemCard';
import { RelicDropInfo, RelicLookupMap } from '../types/relics';
import '../styles/PrimeGrid.css';
import { ArmoryItem } from '../types/armory';

interface PrimeGridProps {
  items: ArmoryItem[];
  progress: UserProgressMap;
  categoryLabelMap: Record<string, string>;
  showCategoryBadges: boolean;
  relicLookup?: RelicLookupMap;
  onSetPartQuantity: (
    itemUniqueName: string,
    partUniqueName: string,
    quantity: number,
  ) => void;
  onToggleAllParts: (item: ArmoryItem) => void;
  onSelectPartRelics?: (partName: string, relics: RelicDropInfo[]) => void;
  onSelectItemRelics?: (item: ArmoryItem) => void;
}

export function PrimeGrid({
  items,
  progress,
  categoryLabelMap,
  showCategoryBadges,
  relicLookup = {},
  onSetPartQuantity,
  onToggleAllParts,
  onSelectPartRelics,
  onSelectItemRelics,
}: PrimeGridProps) {
  if (items.length === 0) {
    return (
      <p className="empty-state">No Prime items match your current filter.</p>
    );
  }

  return (
    <div className="prime-grid">
      {items.map((item) => (
        <PrimeItemCard
          key={item.uniqueName}
          item={item}
          itemProgress={progress[item.uniqueName]}
          categoryLabel={categoryLabelMap[item.bucket]}
          showCategoryBadge={showCategoryBadges}
          onSetPartQuantity={onSetPartQuantity}
          onToggleAllParts={onToggleAllParts}
          relicLookup={relicLookup}
          onSelectPartRelics={onSelectPartRelics}
          onSelectItemRelics={onSelectItemRelics}
        />
      ))}
    </div>
  );
}
