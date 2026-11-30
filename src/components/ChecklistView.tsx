import { useMemo, useState, type CSSProperties } from 'react';
import { CategoryStat, isPrimeCompleted } from '../hooks/usePrimeTracker';
import { RelicDropInfo, RelicLookupMap } from '../types/relics';
import { BucketCategory, PrimeItem, UserProgressMap } from '../types/warframe';
import { getRelicsForPart } from '../utils/relicLookup';
import { CategoryTabs } from './CategoryTabs';
import { ChecklistHeader } from './ChecklistHeader';
import { ChecklistToolbar, CompletionFilter } from './ChecklistToolbar';
import { PrimeGrid } from './PrimeGrid';
import { ComponentRelicGroup, RelicTopPanel } from './RelicTopPanel';
import { scrollToTop } from '../utils/scroll';
import { pickRandomWelcomeBackground } from '../utils/welcomBackground';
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
  items: PrimeItem[];
  progress: UserProgressMap;
  categoryStats: CategoryStat[];
  completedPrimes: number;
  relicLookup?: RelicLookupMap;
  onSetPartQuantity: (
    itemUniqueName: string,
    partUniqueName: string,
    quantity: number,
  ) => void;
  onToggleAllParts: (item: PrimeItem) => void;
  onBackToWelcome: () => void;
}

export function ChecklistView({
  items,
  progress,
  categoryStats,
  completedPrimes,
  relicLookup = {},
  onSetPartQuantity,
  onToggleAllParts,
  onBackToWelcome,
}: ChecklistViewProps) {
  const [activeTab, setActiveTab] = useState<BucketCategory>('warframes');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] =
    useState<CompletionFilter>('incomplete');
  const [panelSelection, setPanelSelection] =
    useState<RelicPanelSelection | null>(null);
  const [backgroundUrl] = useState<string | undefined>(() =>
    pickRandomWelcomeBackground(),
  );

  const checklistPageStyle: CSSProperties | undefined = backgroundUrl
    ? ({ '--checklist-bg-image': `url("${backgroundUrl}")` } as CSSProperties)
    : undefined;

  function handleSelectPartRelics(partName: string, relics: RelicDropInfo[]) {
    setPanelSelection({
      mode: 'part',
      title: partName,
      relics,
    });
    scrollToTop();
  }

  function handleSelectItemRelics(item: PrimeItem) {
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
      if (!isSearching && item.bucket !== activeTab) return false;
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
    <div className="checklist-page" style={checklistPageStyle}>
      <div className="checklist-container">
        <ChecklistHeader
          completedPrimes={completedPrimes}
          totalPrimes={items.length}
          onBackToWelcome={onBackToWelcome}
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
