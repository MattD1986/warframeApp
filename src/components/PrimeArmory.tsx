import { useEffect, useMemo, useState } from 'react';
import {
  CATEGORY_ORDER,
  CategoryStat,
  isPrimeCompleted,
} from '../hooks/useTracker';
import { RelicDropInfo, RelicLookupMap } from '../types/relics';
import { UserProgressMap } from '../types/progress';
import { ArmoryItem } from '../types/armory';
import { getRelicsForPart } from '../utils/relicLookup';
import { CategoryTabs, CategoryTabKey } from './CategoryTabs';
import { ChecklistHeader } from './Header';
import { ChecklistToolbar } from './Toolbar';
import { PrimeGrid } from './PrimeGrid';
import { ComponentRelicGroup, RelicTopPanel } from './RelicTopPanel';
import { scrollToTop } from '../utils/scroll';
import type {
  ChecklistCategoryFilter,
  CompletionFilter,
} from '../utils/filterPreferences';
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
  categoryStats?: CategoryStat[];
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

function formatBucketFallback(bucket: string) {
  return bucket
    .replace(/[-_]+/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

export function ChecklistView({
  items,
  progress,
  categoryStats = [],
  relicLookup = {},
  onSetPartQuantity,
  onToggleAllParts,
  defaultCategory = 'all',
  defaultStatus = 'all',
}: ChecklistViewProps) {
  const [activeTab, setActiveTab] = useState<CategoryTabKey>(defaultCategory);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] =
    useState<CompletionFilter>(defaultStatus);
  const [panelSelection, setPanelSelection] =
    useState<RelicPanelSelection | null>(null);
  const primeItems = useMemo(
    () => items.filter((item) => item.prime === true),
    [items],
  );
  const labelByBucket = useMemo(() => {
    const map: Record<string, string> = {};
    for (const { key, label } of CATEGORY_ORDER) {
      map[key] = label;
    }
    for (const stat of categoryStats) {
      map[stat.key] = stat.label;
    }
    return map;
  }, [categoryStats]);

  const { primeCategoryStats, completedPrimeCount } = useMemo(() => {
    const counts = new Map<
      ArmoryItem['bucket'],
      { completed: number; total: number }
    >();
    let completedTotal = 0;

    for (const item of primeItems) {
      const done = isPrimeCompleted(item, progress[item.uniqueName]);
      if (done) completedTotal += 1;

      const current = counts.get(item.bucket) ?? { completed: 0, total: 0 };
      current.total += 1;
      if (done) current.completed += 1;
      counts.set(item.bucket, current);
    }

    const orderedBuckets: ArmoryItem['bucket'][] = [];
    for (const { key } of CATEGORY_ORDER) {
      if (counts.has(key)) orderedBuckets.push(key);
    }
    for (const bucket of counts.keys()) {
      if (!orderedBuckets.includes(bucket)) {
        orderedBuckets.push(bucket);
      }
    }

    const stats: CategoryStat[] = orderedBuckets.map((bucket) => {
      const bucketCounts = counts.get(bucket) ?? { completed: 0, total: 0 };
      return {
        key: bucket,
        label: labelByBucket[bucket] ?? formatBucketFallback(bucket),
        completed: bucketCounts.completed,
        total: bucketCounts.total,
      };
    });

    return { primeCategoryStats: stats, completedPrimeCount: completedTotal };
  }, [primeItems, progress, labelByBucket]);

  useEffect(() => {
    if (
      activeTab !== 'all' &&
      !primeCategoryStats.some((cat) => cat.key === activeTab)
    ) {
      setActiveTab('all');
    }
  }, [activeTab, primeCategoryStats]);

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
    for (const stat of primeCategoryStats) {
      map[stat.key] = stat.label;
    }
    return map;
  }, [primeCategoryStats]);

  const filteredItems = useMemo(() => {
    const query = trimmedQuery.toLowerCase();

    return primeItems.filter((item) => {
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
  }, [primeItems, activeTab, trimmedQuery, isSearching, statusFilter, progress]);

  return (
    <div className="checklist-page">
      <div className="checklist-container">
        <ChecklistHeader
          completedCount={completedPrimeCount}
          totalCount={primeItems.length}
        />

        <CategoryTabs
          categories={primeCategoryStats}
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
