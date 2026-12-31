import { RelicDropInfo, RelicLookupMap } from '../types/relics';
import type { ArmoryComponent } from '../types/armory';
import { getRelicsForPart } from '../utils/relicLookup';
import { PartStepper } from './PartStepper';
import { RelicIconButton } from './RelicIconButton';
import '../styles/PrimePartRow.css';

interface PrimePartRowProps {
  primeItemName: string;
  part: ArmoryComponent;
  ownedCount: number;
  relicLookup: RelicLookupMap;
  onSetQuantity: (partUniqueName: string, quantity: number) => void;
  onSelectPartRelics?: (partName: string, relics: RelicDropInfo[]) => void;
}

export function PrimePartRow({
  primeItemName,
  part,
  ownedCount,
  relicLookup,
  onSetQuantity,
  onSelectPartRelics,
}: PrimePartRowProps) {
  const partDone = ownedCount >= part.itemCount;
  const hasMultiple = part.itemCount > 1;
  const matchingRelics = getRelicsForPart(
    relicLookup,
    primeItemName,
    part.name,
  );

  const trimmedItem = primeItemName.trim();
  const trimmedPart = part.name.trim();
  const displayPartLabel = trimmedPart
    .toLowerCase()
    .startsWith(`${trimmedItem.toLowerCase()} `)
    ? trimmedPart
    : `${trimmedItem} ${trimmedPart}`;

  return (
    <div className="part-row">
      <div className="part-row-main">
        <div className="part-row-left">
          <RelicIconButton
            partName={displayPartLabel}
            relics={matchingRelics}
            onSelectPart={onSelectPartRelics}
          />

          <label
            className={`part-label ${partDone ? 'part-label--owned' : ''}`}
          >
            <input
              type="checkbox"
              className="part-checkbox"
              checked={partDone}
              onChange={(e) =>
                onSetQuantity(
                  part.uniqueName,
                  e.target.checked ? part.itemCount : 0,
                )
              }
            />
            <span>{part.name}</span>
          </label>
        </div>

        {hasMultiple && (
          <PartStepper
            ownedCount={ownedCount}
            requiredCount={part.itemCount}
            onChange={(nextQty) => onSetQuantity(part.uniqueName, nextQty)}
          />
        )}
      </div>
    </div>
  );
}
