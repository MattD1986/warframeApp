import { useCallback, useEffect, useMemo, useState } from 'react';
import { saveUserProgress, loadUserProgress } from '../services/storageService';
import { syncCatalog } from '../services/fetchAndSyncItems';
import { syncRelicsLookup } from '../services/fetchAndSyncRelics';
import type { ArmoryItem } from '../types/armory';
import type { GearBucket } from '../types/buckets';
import type { MasteryMap, UserProgressMap } from '../types/progress';
import type { RelicLookupMap } from '../types/relics';
import { buildArmoryItems } from '../utils/armoryMapper';
import { groupComponents } from '../utils/componentGrouping';

export interface CategoryStat {
  key: GearBucket;
  label: string;
  completed: number;
  total: number;
}

export const CATEGORY_ORDER: { key: GearBucket; label: string }[] = [
  { key: 'warframes', label: 'Warframes' },
  { key: 'primary', label: 'Primary' },
  { key: 'secondary', label: 'Secondary' },
  { key: 'melee', label: 'Melee' },
  { key: 'archwing', label: 'Archwing' },
  { key: 'necramech', label: 'Necramech' },
  { key: 'zaw', label: 'Zaw' },
  { key: 'others', label: 'Others' },
];

const EXCLUDED_PRIME_NAMES = new Set([
  'excalibur prime',
  'gotva prime',
  'lato prime',
  'skana prime',
  'war prime',
]);

function isExcludedPrimeItem(item: ArmoryItem): boolean {
  return EXCLUDED_PRIME_NAMES.has(item.name.trim().toLowerCase());
}

export function isPrimeCompleted(
  item: ArmoryItem,
  itemProgress: Record<string, number> | undefined,
): boolean {
  if (item.components.length === 0) return false;
  return item.components.every(
    (part) => (itemProgress?.[part.uniqueName] ?? 0) >= part.itemCount,
  );
}

export function useTracker() {
  const [allCatalogItems, setAllCatalogItems] = useState<ArmoryItem[]>([]);
  const [relicLookup, setRelicLookup] = useState<RelicLookupMap>({});
  const [progress, setProgress] = useState<UserProgressMap>({});
  const [mastered, setMastered] = useState<MasteryMap>({});
  const [isLoading, setIsLoading] = useState(true);
  const [syncSource, setSyncSource] = useState<'network' | 'cache' | null>(
    null,
  );
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  const loadAppData = useCallback(async (forceNetwork = false) => {
    setIsLoading(true);
    setError(undefined);
    setWarning(undefined);

    try {
      const savedProgress = await loadUserProgress();
      setProgress(savedProgress.owned);
      setMastered(savedProgress.mastered ?? {});

      const {
        catalog,
        source,
        warning: syncWarning,
      } = await syncCatalog(forceNetwork);

      setAllCatalogItems(catalog.items);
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

  const importProgress = useCallback(
    async (nextOwned: UserProgressMap) => {
      setProgress(nextOwned);
      await saveUserProgress(nextOwned, mastered);
    },
    [mastered],
  );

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

        void saveUserProgress(updated, mastered).catch((err) => {
          setWarning(`Failed to save progress locally: ${String(err)}`);
        });

        return updated;
      });
    },
    [mastered],
  );

  const toggleAllPartsForItem = useCallback(
    async (item: ArmoryItem) => {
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

        void saveUserProgress(updated, mastered).catch((err) => {
          setWarning(`Failed to save progress locally: ${String(err)}`);
        });

        return updated;
      });
    },
    [progress, mastered],
  );

  const togglePartSlot = useCallback(
    (
      itemUniqueName: string,
      partUniqueName: string,
      slotIndex: number,
      maxCount?: number,
    ) => {
      setProgress((prev) => {
        const currentQty = prev[itemUniqueName]?.[partUniqueName] ?? 0;
        const isChecked = slotIndex < currentQty;
        const rawNext = isChecked ? currentQty - 1 : currentQty + 1;
        const nextQty =
          typeof maxCount === 'number'
            ? Math.max(0, Math.min(maxCount, rawNext))
            : Math.max(0, rawNext);

        const updated: UserProgressMap = {
          ...prev,
          [itemUniqueName]: {
            ...(prev[itemUniqueName] ?? {}),
            [partUniqueName]: nextQty,
          },
        };

        void saveUserProgress(updated, mastered).catch((err) => {
          setWarning(`Failed to save progress locally: ${String(err)}`);
        });

        return updated;
      });
    },
    [mastered],
  );

  const toggleItemMastered = useCallback(
    (itemUniqueName: string, nextMastered: boolean) => {
      const updatedMastered: MasteryMap = {
        ...mastered,
        [itemUniqueName]: nextMastered,
      };

      let updatedProgress: UserProgressMap = progress;

      if (nextMastered) {
        const catalogItem = allCatalogItems.find(
          (item) => item.uniqueName === itemUniqueName,
        );
        const mergedComponents = groupComponents(catalogItem?.components ?? []);
        const nextParts: Record<string, number> = {
          ...(progress[itemUniqueName] ?? {}),
        };

        for (const part of mergedComponents) {
          nextParts[part.uniqueName] = Math.max(1, part.itemCount ?? 1);
        }

        updatedProgress = {
          ...progress,
          [itemUniqueName]: nextParts,
        };
        setProgress(updatedProgress);
      }

      setMastered(updatedMastered);

      void saveUserProgress(updatedProgress, updatedMastered).catch((err) => {
        setWarning(`Failed to save progress locally: ${String(err)}`);
      });
    },
    [allCatalogItems, mastered, progress],
  );

  const primeItems = useMemo(
    () =>
      allCatalogItems.filter(
        (item) => Boolean(item.prime) && !isExcludedPrimeItem(item),
      ),
    [allCatalogItems],
  );

  const armoryItems = useMemo(
    () => buildArmoryItems(allCatalogItems, mastered),
    [allCatalogItems, mastered],
  );

  const { completedPrimes, categoryStats } = useMemo(() => {
    let totalCompleted = 0;

    const counts: Record<GearBucket, { completed: number; total: number }> = {
      warframes: { completed: 0, total: 0 },
      primary: { completed: 0, total: 0 },
      secondary: { completed: 0, total: 0 },
      melee: { completed: 0, total: 0 },
      archwing: { completed: 0, total: 0 },
      necramech: { completed: 0, total: 0 },
      zaw: { completed: 0, total: 0 },
      others: { completed: 0, total: 0 },
    };

    for (const item of primeItems) {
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
  }, [primeItems, progress]);

  return {
    items: primeItems,
    relicLookup,
    progress,
    isLoading,
    syncSource,
    lastUpdated,
    warning,
    error,
    completedPrimes,
    categoryStats,
    armoryItems,
    togglePartSlot,
    toggleItemMastered,
    importProgress,
    reloadCatalog: () => void loadAppData(true),
    setPartQuantity,
    toggleAllPartsForItem,
  };
}

export const usePrimeTracker = useTracker;
