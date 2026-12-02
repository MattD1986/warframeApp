import { useCallback, useEffect, useMemo, useState } from 'react';
import { saveUserProgress, loadUserProgress } from '../services/storageService';
import { syncPrimeCatalog, syncRelicsLookup } from '../services/warframeApi';
import { RelicLookupMap } from '../types/relics';
import { BucketCategory, PrimeItem, UserProgressMap } from '../types/warframe';

export interface CategoryStat {
  key: BucketCategory;
  label: string;
  completed: number;
  total: number;
}

export const CATEGORY_ORDER: { key: BucketCategory; label: string }[] = [
  { key: 'warframes', label: 'Warframes' },
  { key: 'primary', label: 'Primary' },
  { key: 'secondary', label: 'Secondary' },
  { key: 'melee', label: 'Melee' },
  { key: 'archwing', label: 'Archwing' },
  { key: 'others', label: 'Others' },
];

const EXCLUDED_PRIME_NAMES = new Set([
  'excalibur prime',
  'gotva prime',
  'lato prime',
  'skana prime',
  'war prime',
]);

function isExcludedPrimeItem(item: PrimeItem): boolean {
  return EXCLUDED_PRIME_NAMES.has(item.name.trim().toLowerCase());
}

export function isPrimeCompleted(
  item: PrimeItem,
  itemProgress: Record<string, number> | undefined,
): boolean {
  if (item.components.length === 0) return false;
  return item.components.every(
    (part) => (itemProgress?.[part.uniqueName] ?? 0) >= part.itemCount,
  );
}

export function usePrimeTracker() {
  const [items, setItems] = useState<PrimeItem[]>([]);
  const [relicLookup, setRelicLookup] = useState<RelicLookupMap>({});
  const [progress, setProgress] = useState<UserProgressMap>({});
  const [isLoading, setIsLoading] = useState(true);

  const [syncSource, setSyncSource] = useState<'network' | 'cache' | null>(
    null,
  );
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  const importProgress = useCallback(async (nextOwned: UserProgressMap) => {
    setProgress(nextOwned);
    await saveUserProgress(nextOwned);
  }, []);

  const loadAppData = useCallback(async (forceNetwork = false) => {
    setIsLoading(true);
    setError(undefined);
    setWarning(undefined);

    try {
      const savedProgress = await loadUserProgress();
      setProgress(savedProgress.owned);

      const {
        catalog,
        source,
        warning: syncWarning,
      } = await syncPrimeCatalog(forceNetwork);
      const filteredItems = catalog.items.filter(
        (item) => !isExcludedPrimeItem(item),
      );
      setItems(filteredItems);
      setSyncSource(source);
      setLastUpdated(catalog.updatedAt);
      setWarning(syncWarning);

      try {
        const relicsResult = await syncRelicsLookup();
        setRelicLookup(relicsResult.lookup);
      } catch {
        setRelicLookup({});
      }
    } catch (err) {
      setError(`Could not load Prime catalog: ${String(err)}`);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAppData(false);
  }, [loadAppData]);

  const setPartQuantity = useCallback(
    async (
      itemUniqueName: string,
      partUniqueName: string,
      quantity: number,
    ) => {
      const clampedQty = Math.max(0, quantity);

      setProgress((prev) => {
        const updated: UserProgressMap = {
          ...prev,
          [itemUniqueName]: {
            ...(prev[itemUniqueName] ?? {}),
            [partUniqueName]: clampedQty,
          },
        };

        void saveUserProgress(updated).catch((err) => {
          setWarning(`Failed to save progress locally: ${String(err)}`);
        });

        return updated;
      });
    },
    [],
  );

  const toggleAllPartsForItem = useCallback(
    async (item: PrimeItem) => {
      const currentlyComplete = isPrimeCompleted(
        item,
        progress[item.uniqueName],
      );

      setProgress((prev) => {
        const nextItemParts: Record<string, number> = {};
        for (const part of item.components) {
          nextItemParts[part.uniqueName] = currentlyComplete
            ? 0
            : part.itemCount;
        }

        const updated: UserProgressMap = {
          ...prev,
          [item.uniqueName]: nextItemParts,
        };

        void saveUserProgress(updated).catch((err) => {
          setWarning(`Failed to save progress locally: ${String(err)}`);
        });

        return updated;
      });
    },
    [progress],
  );

  const { completedPrimes, categoryStats } = useMemo(() => {
    let totalCompleted = 0;

    const counts: Record<BucketCategory, { completed: number; total: number }> =
      {
        warframes: { completed: 0, total: 0 },
        primary: { completed: 0, total: 0 },
        secondary: { completed: 0, total: 0 },
        melee: { completed: 0, total: 0 },
        archwing: { completed: 0, total: 0 },
        others: { completed: 0, total: 0 },
      };

    for (const item of items) {
      const bucket = counts[item.bucket];
      if (!bucket) continue;

      bucket.total += 1;
      if (isPrimeCompleted(item, progress[item.uniqueName])) {
        bucket.completed += 1;
        totalCompleted += 1;
      }
    }

    const stats: CategoryStat[] = CATEGORY_ORDER.map(({ key, label }) => ({
      key,
      label,
      completed: counts[key].completed,
      total: counts[key].total,
    }));

    return { completedPrimes: totalCompleted, categoryStats: stats };
  }, [items, progress]);

  return {
    items,
    relicLookup,
    progress,
    isLoading,
    syncSource,
    lastUpdated,
    warning,
    error,
    completedPrimes,
    categoryStats,
    importProgress,
    reloadCatalog: () => void loadAppData(true),
    setPartQuantity,
    toggleAllPartsForItem,
  };
}