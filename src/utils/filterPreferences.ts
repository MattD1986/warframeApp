import type { BucketCategory } from '../types/warframe';

export type CompletionFilter = 'all' | 'complete' | 'incomplete';
export type ChecklistCategoryFilter = 'all' | BucketCategory;
export type ArmoryCategoryFilter =
  | 'all'
  | 'warframe'
  | 'primary'
  | 'secondary'
  | 'melee'
  | 'prime';

export interface FilterPreferences {
  checklistCategory: ChecklistCategoryFilter;
  checklistStatus: CompletionFilter;
  armoryCategory: ArmoryCategoryFilter;
  armoryStatus: CompletionFilter;
}

const STORAGE_KEY = 'warframeapp.filterPreferences.v1';

export const DEFAULT_FILTER_PREFERENCES: FilterPreferences = {
  checklistCategory: 'all',
  checklistStatus: 'all',
  armoryCategory: 'all',
  armoryStatus: 'all',
};

export function loadFilterPreferences(): FilterPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_FILTER_PREFERENCES;
    return { ...DEFAULT_FILTER_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_FILTER_PREFERENCES;
  }
}

export function saveFilterPreferences(prefs: FilterPreferences): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  } catch {}
}
