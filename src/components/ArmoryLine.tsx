import { memo } from 'react';
import type { ArmoryViewItem } from '../utils/armoryMapper';
import { groupComponents } from '../utils/componentGrouping';

interface ArmoryLineProps {
  item: ArmoryViewItem;
  ownedParts: Record<string, number>;
  onToggleMastered: (itemId: string, nextMastered: boolean) => void;
  onTogglePartSlot: (itemId: string, partId: string, slotIndex: number, needed: number) => void;
}

export const ArmoryLine = memo(function ArmoryLine({
  item,
  ownedParts,
  onToggleMastered,
  onTogglePartSlot,
}: ArmoryLineProps) {

  return (
    <div className="armory-line">
      <span className="armory-line__name">{item.name}</span>

      <input
        type="checkbox"
        className="armory-line__mastered"
        checked={item.mastered}
        onChange={(e) => onToggleMastered(item.id, e.target.checked)}
        aria-label={`${item.name} mastered`}
      />

      <div className="armory-line__components">
        {groupComponents(item.components).map((part) => {
          const needed = Math.min(Math.max(1, part.itemCount), 10);
          const ownedQty = ownedParts[part.uniqueName] ?? 0;
          const label = part.name.toLowerCase();

          return Array.from({ length: needed }, (_, idx) => (
            <span
              key={`${part.uniqueName}-${idx}`}
              className="armory-line__part"
            >
              <input
                type="checkbox"
                checked={idx < ownedQty}
                onChange={() => onTogglePartSlot(item.id, part.uniqueName, idx, needed)}
                aria-label={`${item.name} ${label} ${idx + 1}`}
              />
              <span>{label}</span>
            </span>
          ));
        })}
      </div>
    </div>
  );
});
