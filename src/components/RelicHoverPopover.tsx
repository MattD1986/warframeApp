import { RelicDropInfo } from '../types/relics';
import '../styles/RelicHoverPopover.css';

interface RelicHoverPopoverProps {
  relics: RelicDropInfo[];
}

export function RelicHoverPopover({ relics }: RelicHoverPopoverProps) {
  if (relics.length === 0) {
    return (
      <div className="relic-hover-popover" role="tooltip">
        <span className="relic-hover-empty">No relic drops found</span>
      </div>
    );
  }

  return (
    <div className="relic-hover-popover" role="tooltip">
      <div className="relic-hover-heading">Relic Sources</div>
      <ul className="relic-hover-list">
        {relics.slice(0, 6).map((relic) => (
          <li
            key={`${relic.relicName}-${relic.rarity}`}
            className="relic-hover-item"
          >
            <span className="relic-hover-name">{relic.relicName}</span>
            <span className="relic-hover-rarity">{relic.rarity}</span>
          </li>
        ))}
      </ul>
      {relics.length > 6 && (
        <div className="relic-hover-more">
          +{relics.length - 6} more (click for all)
        </div>
      )}
    </div>
  );
}
