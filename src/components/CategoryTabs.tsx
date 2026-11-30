import { CategoryStat } from '../hooks/usePrimeTracker';
import { BucketCategory } from '../types/warframe';
import '../styles/CategoryTabs.css';

interface CategoryTabsProps {
  categories: CategoryStat[];
  activeTab: BucketCategory;
  onSelectTab: (category: BucketCategory) => void;
}

export function CategoryTabs({
  categories,
  activeTab,
  onSelectTab,
}: CategoryTabsProps) {
  return (
    <nav className="category-tabs" aria-label="Prime Categories">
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
