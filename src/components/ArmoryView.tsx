import { useCallback, useMemo, useState } from 'react';
import { ArmoryItem } from '../types/armory';
import { ArmoryLine } from './ArmoryLine';
import '../styles/ArmoryView.css';
import { ChecklistToolbar } from './Toolbar';
import { ChecklistHeader } from './Header';
import { groupComponents } from '../utils/componentGrouping';
import type {
  ArmoryCategoryFilter,
  CompletionFilter,
} from '../utils/filterPreferences';

type CategoryFilterKey =
  | 'all'
  | 'warframe'
  | 'primary'
  | 'secondary'
  | 'melee'
  | 'prime';

type MasteryFilter = 'all' | 'mastered' | 'unmastered';

const CATEGORY_FILTERS: { key: CategoryFilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'warframe', label: 'Warframe' },
  { key: 'primary', label: 'Primary' },
  { key: 'secondary', label: 'Secondary' },
  { key: 'melee', label: 'Melee' },
  { key: 'prime', label: 'Prime' },
];

interface ArmoryViewProps {
  items: ArmoryItem[];
  ownedPartsByItem: Record<string, Record<string, number>>;
  defaultCategory?: ArmoryCategoryFilter;
  defaultStatus?: CompletionFilter;
  onToggleMastered: (itemId: string, nextMastered: boolean) => void;
  onTogglePartSlot: (itemId: string, partId: string, slotIndex: number) => void;
}

export function ArmoryView({
  items,
  ownedPartsByItem,
  defaultCategory = 'all',
  defaultStatus = 'all',
  onToggleMastered,
  onTogglePartSlot,
}: ArmoryViewProps) {
  const [selectedCategory, setSelectedCategory] =
    useState<ArmoryCategoryFilter>(defaultCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] =
    useState<CompletionFilter>(defaultStatus);
const [onlyUnmastered, setOnlyUnmastered] = useState(false)
  const isItemComplete = useCallback(
    (item: ArmoryItem) => {
      if (item.mastered) return true;
      if (item.components.length === 0) return false;
      const owned = ownedPartsByItem[item.id] ?? {};
      const mergedComponents = groupComponents(item.components);

      return mergedComponents.every(
        (part) => (owned[part.uniqueName] ?? 0) >= Math.max(1, part.itemCount),
      );
    },
    [ownedPartsByItem],
  );

  const completedCount = useMemo(
    () => items.filter(isItemComplete).length,
    [items, isItemComplete],
  );

  const filteredItems = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return items.filter((item) => {
      if (query && !item.name.toLowerCase().includes(query)) {
        return false;
      }

      const complete = isItemComplete(item);
      if (statusFilter === 'complete' && !complete) return false;
      if (statusFilter === 'incomplete' && complete) return false;

      if (selectedCategory === 'prime' && !item.flags.isPrime) return false;
      if (selectedCategory === 'warframe' && !item.flags.warframe) return false;
      if (selectedCategory === 'primary' && !item.flags.primary) return false;
      if (selectedCategory === 'secondary' && !item.flags.secondary)
        return false;
      if (selectedCategory === 'melee' && !item.flags.melee) return false;
      if (onlyUnmastered && item.mastered) return false;
      

      return true;
    });
  }, [items, isItemComplete, searchQuery, statusFilter, selectedCategory, onlyUnmastered]);

  return (
    <section className="armory-view">
      <ChecklistHeader
        title="Armory"
        subtitle={`Tracked Progress: ${completedCount} / ${items.length} items complete`}
        completedCount={completedCount}
        totalCount={items.length}
        unitLabel="items"
      />

      <div className="armory-filters">
        {CATEGORY_FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`armory-filter ${selectedCategory === f.key ? 'is-active' : ''}`}
            onClick={() => setSelectedCategory(f.key)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <ChecklistToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
      />

      <div className="armory-lines__header" role="row">
        <span className="armory-lines__col-name">Name</span>
        <button
          type="button"
          className={`armory-lines__col-mastered armory-header-filter ${onlyUnmastered ? 'is-active' : ''}`}
          aria-pressed={onlyUnmastered}
          title={
            onlyUnmastered
              ? 'Showing unmastered only — click to show all'
              : 'Click to filter to unmastered items'
          }
          onClick={() => setOnlyUnmastered((prev) => !prev)}
        >
          <span>Mastery</span>
          <span className="armory-header-filter__sub">
            {onlyUnmastered ? 'Unmastered' : 'All'}
          </span>
        </button>
        <span className="armory-lines__col-components">Components</span>
      </div>

      <div className="armory-lines">
        {filteredItems.map((item) => (
          <ArmoryLine
            key={item.id}
            item={item}
            ownedParts={ownedPartsByItem[item.id] ?? {}}
            onToggleMastered={onToggleMastered}
            onTogglePartSlot={onTogglePartSlot}
          />
        ))}
      </div>
    </section>
  );
}
