import { useMemo, useState } from 'react';
import { CategoryStat, isPrimeCompleted } from '../hooks/useTracker';
import { RelicDropInfo, RelicLookupMap } from '../types/relics';
import { UserProgressMap } from '../types/progress';
import { ArmoryItem } from '../types/armory';
import { getRelicsForPart } from '../utils/relicLookup';
import { CategoryTabs } from './CategoryTabs';
import { ChecklistHeader } from './Header';
import { ChecklistToolbar } from './Toolbar';
import { PrimeGrid } from './PrimeGrid';
import { ComponentRelicGroup, RelicTopPanel } from './RelicTopPanel';
import { scrollToTop } from '../utils/scroll';
import type { ChecklistCategoryFilter, CompletionFilter } from '../utils/filterPreferences';
import '../styles/ChecklistView.css';

type RelicPanelSelection =
  | {
      mode: 'part';
      title: string;
      relics: RelicDropInfo[];
    }
  | {
      mode: 'overview';
      title: string;
      groups: ComponentRelicGroup[];
    };

interface ChecklistViewProps {
  items: ArmoryItem[];
  progress: UserProgressMap;
  categoryStats: CategoryStat[];
  completedPrimes: number;
  relicLookup?: RelicLookupMap;
  onSetPartQuantity: (
    itemUniqueName: string,
    partUniqueName: string,
    quantity: number,
  ) => void;
  onToggleAllParts: (item: ArmoryItem) => void;
  defaultCategory?: ChecklistCategoryFilter;
  defaultStatus?: CompletionFilter;
}

export function ChecklistView({
  items,
  progress,
  categoryStats,
  completedPrimes,
  relicLookup = {},
  onSetPartQuantity,
  onToggleAllParts,
  defaultCategory = 'all',
  defaultStatus = 'all',
}: ChecklistViewProps) {
  const [activeTab, setActiveTab] = useState<ChecklistCategoryFilter>(defaultCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] =
    useState<CompletionFilter>(defaultStatus);
  const [panelSelection, setPanelSelection] =
    useState<RelicPanelSelection | null>(null);

  function handleSelectPartRelics(partName: string, relics: RelicDropInfo[]) {
    setPanelSelection({
      mode: 'part',
      title: partName,
      relics,
    });
    scrollToTop();
  }

  function handleSelectItemRelics(item: ArmoryItem) {
    const groups: ComponentRelicGroup[] = item.components.map((part) => ({
      componentName: part.name,
      relics: getRelicsForPart(relicLookup, item.name, part.name),
    }));

    setPanelSelection({
      mode: 'overview',
      title: item.name,
      groups,
    });
    scrollToTop();
  }

  function handleCloseRelicPanel() {
    setPanelSelection(null);
  }

  const trimmedQuery = searchQuery.trim();
  const isSearching = trimmedQuery.length > 0;

  const categoryLabelMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const stat of categoryStats) {
      map[stat.key] = stat.label;
    }
    return map;
  }, [categoryStats]);

  const filteredItems = useMemo(() => {
    const query = trimmedQuery.toLowerCase();

    return items.filter((item) => {
      if (!isSearching && activeTab !== 'all' && item.bucket !== activeTab) {
        return false;
      }
      if (isSearching && !item.name.toLowerCase().includes(query)) return false;

      if (statusFilter !== 'all') {
        const done = isPrimeCompleted(item, progress[item.uniqueName]);
        if (statusFilter === 'complete' && !done) return false;
        if (statusFilter === 'incomplete' && done) return false;
      }

      return true;
    });
  }, [items, activeTab, trimmedQuery, isSearching, statusFilter, progress]);

  return (
    <div className="checklist-page">
      <div className="checklist-container">
        <ChecklistHeader
          completedCount={completedPrimes}
          totalCount={items.length}
        />

        <CategoryTabs
          categories={categoryStats}
          activeTab={activeTab}
          onSelectTab={setActiveTab}
        />

        <ChecklistToolbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
        />

        <RelicTopPanel
          partName={panelSelection?.title ?? null}
          relics={panelSelection?.mode === 'part' ? panelSelection.relics : []}
          componentGroups={
            panelSelection?.mode === 'overview'
              ? panelSelection.groups
              : undefined
          }
          onClose={handleCloseRelicPanel}
        />

        <PrimeGrid
          items={filteredItems}
          progress={progress}
          categoryLabelMap={categoryLabelMap}
          showCategoryBadges={isSearching}
          relicLookup={relicLookup}
          onSetPartQuantity={onSetPartQuantity}
          onToggleAllParts={onToggleAllParts}
          onSelectPartRelics={handleSelectPartRelics}
          onSelectItemRelics={handleSelectItemRelics}
        />
      </div>
    </div>
  );
}
