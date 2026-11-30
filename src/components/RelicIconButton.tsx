import { useState } from 'react';
import { RelicDropInfo } from '../types/relics';
import { RelicHoverPopover } from './RelicHoverPopover';
import '../styles/RelicIconButton.css';

interface RelicIconButtonProps {
  partName: string;
  relics: RelicDropInfo[];
  onSelectPart?: (partName: string, relics: RelicDropInfo[]) => void;
}

export function RelicIconButton({
  partName,
  relics,
  onSelectPart,
}: RelicIconButtonProps) {
  const [isHovered, setIsHovered] = useState(false);

  return (
    <span
      className="relic-trigger-wrap"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <button
        type="button"
        className="relic-icon-btn"
        aria-label={`View relics for ${partName}`}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          onSelectPart?.(partName, relics);
        }}
      >
        ◈
      </button>

      {isHovered && <RelicHoverPopover relics={relics} />}
    </span>
  );
}
