import { isPrimeCompleted } from '../hooks/usePrimeTracker';
import { RelicDropInfo, RelicLookupMap } from '../types/relics';
import { PrimeItem } from '../types/warframe';
import { PrimePartRow } from './PrimePartRow';
import '../styles/PrimeItemCard.css';

interface PrimeItemCardProps {
  item: PrimeItem;
  itemProgress: Record<string, number> | undefined;
  categoryLabel?: string;
  showCategoryBadge: boolean;
  onSetPartQuantity: (
    itemUniqueName: string,
    partUniqueName: string,
    quantity: number,
  ) => void;
  onToggleAllParts: (item: PrimeItem) => void;
  relicLookup?: RelicLookupMap;
  onSelectPartRelics?: (partName: string, relics: RelicDropInfo[]) => void;
  onSelectItemRelics?: (item: PrimeItem) => void;
}

export function PrimeItemCard({
  item,
  itemProgress,
  categoryLabel,
  showCategoryBadge,
  onSetPartQuantity,
  onToggleAllParts,
  relicLookup = {},
  onSelectPartRelics,
  onSelectItemRelics,
}: PrimeItemCardProps) {
  const safeProgress = itemProgress ?? {};
  const itemDone = isPrimeCompleted(item, safeProgress);

  return (
    <article className={`prime-card ${itemDone ? 'prime-card--complete' : ''}`}>
      <div className="prime-card-header">
        <div className="prime-card-title-group">
          <button
            type="button"
            className="prime-name-btn"
            onClick={() => onSelectItemRelics?.(item)}
            title={`View relic overview for ${item.name}`}
          >
            <h2 className="prime-name">{item.name}</h2>
          </button>

          <div className="prime-meta-row">
            <span
              className={`vault-badge ${
                item.vaulted ? 'vault-badge--vaulted' : 'vault-badge--available'
              }`}
            >
              {item.vaulted ? 'Vaulted' : 'Available'}
            </span>
            {showCategoryBadge && (
              <span className="vault-badge">
                {categoryLabel ?? item.bucket}
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          className={`complete-all-btn ${
            itemDone ? 'complete-all-btn--done' : ''
          }`}
          onClick={() => onToggleAllParts(item)}
        >
          {itemDone ? '✓ Complete' : 'Mark All'}
        </button>
      </div>

      <div className="parts-list">
        {[...item.components]
          .sort((a, b) => {
            const aIsBlueprint = /\bblueprint\b/i.test(a.name);
            const bIsBlueprint = /\bblueprint\b/i.test(b.name);

            if (aIsBlueprint && !bIsBlueprint) return -1;
            if (!aIsBlueprint && bIsBlueprint) return 1;

            return a.name.localeCompare(b.name, undefined, {
              sensitivity: 'base',
            });
          })
          .map((part) => (
            <PrimePartRow
              key={part.uniqueName}
              primeItemName={item.name}
              part={part}
              ownedCount={safeProgress[part.uniqueName] ?? 0}
              onSetQuantity={(partUniqueName, quantity) =>
                onSetPartQuantity(item.uniqueName, partUniqueName, quantity)
              }
              relicLookup={relicLookup}
              onSelectPartRelics={onSelectPartRelics}
            />
          ))}
      </div>
    </article>
  );
}
