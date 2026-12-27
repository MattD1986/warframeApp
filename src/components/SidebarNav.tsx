import '../styles/SidebarNav.css';
import { CatalogUpdatedLabel } from './CatalogUpdatedLabel';

export type ActiveView = 'overview' | 'checklist' | 'armory';

interface SidebarNavProps {
  activeView: ActiveView;
  lastUpdated: string | null;
  isLoading?: boolean;
  onSelectOverview: () => void;
  onSelectChecklist: () => void;
  onOpenOptions: () => void;
  onSelectArmory: () => void;
}

export function SidebarNav({
  activeView,
  lastUpdated,
  isLoading = false,
  onSelectOverview,
  onSelectChecklist,
  onOpenOptions,
  onSelectArmory,
}: SidebarNavProps) {
  return (
    <aside className="sidebar-nav" aria-label="Primary Navigation">
      <div className="sidebar-brand">
        <span className="sidebar-brand-mark" aria-hidden="true">
          ◈
        </span>
        <div className="sidebar-brand-text">
          <span className="sidebar-title">Warframe Tracker</span>
          <span className="sidebar-version">v{__APP_VERSION__}</span>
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

        <button
          type="button"
          className={`sidebar-item ${
            activeView === 'armory' ? 'is-active' : ''
          }`}
          onClick={onSelectArmory}
        >
          <span className="sidebar-icon" aria-hidden="true">
            ☑
          </span>
          <span className="sidebar-label">Armory</span>
        </button>
      </nav>

      <div className="sidebar-footer">
        <CatalogUpdatedLabel lastUpdated={lastUpdated} isLoading={isLoading} />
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
