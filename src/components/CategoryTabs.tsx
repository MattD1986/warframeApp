import { CategoryStat } from '../hooks/useTracker';
import { BucketCategory } from '../types/warframe';
import '../styles/CategoryTabs.css';

export type CategoryTabKey = 'all' | BucketCategory;

interface CategoryTabsProps {
  categories: CategoryStat[];
  activeTab: CategoryTabKey;
  onSelectTab: (category: CategoryTabKey) => void;
}

export function CategoryTabs({
  categories,
  activeTab,
  onSelectTab,
}: CategoryTabsProps) {
  return (
    <nav className="category-tabs" aria-label="Prime Categories">
      <button
        type="button"
        className={`category-tab ${activeTab === 'all' ? 'category-tab--active' : ''}`}
        onClick={() => onSelectTab('all')}
      >
        <span>All</span>
      </button>

      {categories.map((cat) => {
        const isActive = cat.key === activeTab;
        return (
          <button
            key={cat.key}
            type="button"
            className={`category-tab ${isActive ? 'category-tab--active' : ''}`}
            onClick={() => onSelectTab(cat.key)}
          >
            <span>{cat.label}</span>
            <span className="tab-count">
              {cat.completed}/{cat.total}
            </span>
          </button>
        );
      })}
    </nav>
  );
}
