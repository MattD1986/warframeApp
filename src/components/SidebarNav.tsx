import '../styles/SidebarNav.css';

export type ActiveView = 'overview' | 'checklist';

interface SidebarNavProps {
  activeView: ActiveView;
  catalogUpdatedLabel?: string | null;
  onSelectOverview: () => void;
  onSelectChecklist: () => void;
  onOpenOptions: () => void;
}

export function SidebarNav({
  activeView,
  catalogUpdatedLabel,
  onSelectOverview,
  onSelectChecklist,
  onOpenOptions,
}: SidebarNavProps) {
  return (
    <aside className="sidebar-nav" aria-label="Primary Navigation">
      <div className="sidebar-brand">
        <span className="sidebar-brand-mark" aria-hidden="true">
          ◈
        </span>
        <div className="sidebar-brand-text">
          <span className="sidebar-title">Prime Tracker</span>
          <span className="sidebar-subtitle">Warframe</span>
        </div>
      </div>

      <nav className="sidebar-links">
        <button
          type="button"
          className={`sidebar-item ${
            activeView === 'overview' ? 'is-active' : ''
          }`}
          onClick={onSelectOverview}
        >
          <span className="sidebar-icon" aria-hidden="true">
            ◫
          </span>
          <span className="sidebar-label">Overview</span>
        </button>

        <button
          type="button"
          className={`sidebar-item ${
            activeView === 'checklist' ? 'is-active' : ''
          }`}
          onClick={onSelectChecklist}
        >
          <span className="sidebar-icon" aria-hidden="true">
            ☑
          </span>
          <span className="sidebar-label">Prime Tracking</span>
        </button>
      </nav>

      <div className="sidebar-footer">
        {catalogUpdatedLabel && (
          <div className="sidebar-catalog-meta">
            Catalog updated: {catalogUpdatedLabel}
          </div>
        )}
        <button
          type="button"
          className="sidebar-item sidebar-cog-btn"
          onClick={onOpenOptions}
          aria-label="Open Options"
          title="Options"
        >
          <span className="sidebar-icon sidebar-cog" aria-hidden="true">
            ⚙
          </span>
          <span className="sidebar-label">Options</span>
        </button>
      </div>
    </aside>
  );
}
