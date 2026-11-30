import { RelicDropInfo } from '../types/relics';
import '../styles/RelicTopPanel.css';

export interface ComponentRelicGroup {
  componentName: string;
  relics: RelicDropInfo[];
}

interface RelicTopPanelProps {
  partName: string | null;
  relics: RelicDropInfo[];
  componentGroups?: ComponentRelicGroup[];
  onClose: () => void;
}

export function RelicTopPanel({
  partName,
  relics,
  componentGroups,
  onClose,
}: RelicTopPanelProps) {
  if (!partName) return null;

  const isOverview = Array.isArray(componentGroups);

  return (
    <section
      className="relic-top-panel"
      aria-label={`Relic sources for ${partName}`}
    >
      <div className="relic-top-panel-header">
        <div>
          <div className="relic-top-panel-eyebrow">
            {isOverview ? 'Component Relic Overview' : 'Relic Sources'}
          </div>
          <h3 className="relic-top-panel-title">{partName}</h3>
        </div>

        <button
          type="button"
          className="relic-top-panel-close"
          onClick={onClose}
          aria-label="Close relic panel"
        >
          ✕
        </button>
      </div>

      {isOverview ? (
        <div className="relic-overview-grid">
          {componentGroups.map((group) => (
            <section
              key={group.componentName}
              className="relic-overview-section"
              aria-label={group.componentName}
            >
              <div className="relic-overview-section-header">
                <h4 className="relic-overview-section-title">
                  {group.componentName}
                </h4>
                <span className="relic-overview-section-count">
                  {group.relics.length}
                </span>
              </div>

              {group.relics.length === 0 ? (
                <p className="relic-top-panel-empty">No relic sources found.</p>
              ) : (
                <ul className="relic-overview-relic-list">
                  {group.relics.map((relic) => (
                    <li
                      key={`${group.componentName}-${relic.relicName}`}
                      className="relic-top-panel-item"
                    >
                      <span className="relic-top-panel-name">
                        {relic.relicName}
                      </span>
                      <span className="relic-top-panel-meta">
                        {relic.rarity}
                        {relic.vaulted ? ' · Vaulted' : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      ) : relics.length === 0 ? (
        <p className="relic-top-panel-empty">
          No relic sources found in cached data for this part.
        </p>
      ) : (
        <ul className="relic-top-panel-list">
          {relics.map((relic) => (
            <li key={relic.relicName} className="relic-top-panel-item">
              <span className="relic-top-panel-name">{relic.relicName}</span>
              <span className="relic-top-panel-meta">
                {relic.rarity}
                {relic.vaulted ? ' · Vaulted' : ''}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
