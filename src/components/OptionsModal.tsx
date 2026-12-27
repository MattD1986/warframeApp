import { ChangeEvent, useEffect, useRef, useState } from 'react';
import { UserProgressMap } from '../types/warframe';
import { formatCatalogDate } from '../utils/dateFormat';
import {
  BackgroundSettings,
  saveBackgroundSettings,
} from '../utils/welcomBackground';
import {
  ArmoryCategoryFilter,
  ChecklistCategoryFilter,
  CompletionFilter,
  FilterPreferences,
} from '../utils/filterPreferences';
import '../styles/OptionsModal.css';

interface OptionsModalProps {
  isOpen: boolean;
  lastUpdated: string | null;
  isSyncing: boolean;
  progress: UserProgressMap;
  backgroundSettings: BackgroundSettings;
  onBackgroundSettingsChange: (next: BackgroundSettings) => void;
  filterPreferences: FilterPreferences;
  onFilterPreferencesChange: (next: FilterPreferences) => void;
  onReloadCatalog: () => void;
  onImportProgress: (nextOwned: UserProgressMap) => Promise<void> | void;
  onClose: () => void;
}

function extractImportedProgress(rawText: string): UserProgressMap {
  const parsed: unknown = JSON.parse(rawText);

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid JSON structure.');
  }

  const record = parsed as Record<string, unknown>;
  const candidate =
    record.owned && typeof record.owned === 'object' ? record.owned : parsed;

  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) {
    throw new Error('Backup file does not contain valid progress data.');
  }

  const normalized: UserProgressMap = {};
  for (const [itemKey, partsVal] of Object.entries(
    candidate as Record<string, unknown>,
  )) {
    if (!partsVal || typeof partsVal !== 'object' || Array.isArray(partsVal)) {
      continue;
    }
    const cleanParts: Record<string, number> = {};
    for (const [partKey, qty] of Object.entries(
      partsVal as Record<string, unknown>,
    )) {
      if (typeof qty === 'number' && Number.isFinite(qty) && qty >= 0) {
        cleanParts[partKey] = Math.floor(qty);
      }
    }
    normalized[itemKey] = cleanParts;
  }

  return normalized;
}

export function OptionsModal({
  isOpen,
  lastUpdated,
  isSyncing,
  progress,
  backgroundSettings,
  onBackgroundSettingsChange,
  filterPreferences,
  onFilterPreferencesChange,
  onReloadCatalog,
  onImportProgress,
  onClose,
}: OptionsModalProps) {
  const [draftBg, setDraftBg] =
    useState<BackgroundSettings>(backgroundSettings);
  const [draftFilters, setDraftFilters] =
    useState<FilterPreferences>(filterPreferences);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraftBg(backgroundSettings);
      setDraftFilters(filterPreferences);
      setStatusMessage(null);
      setErrorMessage(null);
    }
  }, [isOpen, backgroundSettings, filterPreferences]);

  useEffect(() => {
    if (!isOpen) return;

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  function applyBgUpdate(next: BackgroundSettings) {
    const safeSeconds =
      typeof next.intervalSeconds === 'number' &&
      Number.isFinite(next.intervalSeconds) &&
      next.intervalSeconds >= 10
        ? Math.floor(next.intervalSeconds)
        : 60;

    const normalized: BackgroundSettings = {
      isStatic: Boolean(next.isStatic),
      intervalSeconds: safeSeconds,
    };

    setDraftBg(normalized);
    saveBackgroundSettings(normalized);
    onBackgroundSettingsChange(normalized);
  }

  function applyFilterUpdate(next: FilterPreferences) {
    setDraftFilters(next);
    onFilterPreferencesChange(next);
  }

  function handleExportProgress() {
    setErrorMessage(null);
    try {
      const payload = {
        version: 1,
        exportedAt: new Date().toISOString(),
        owned: progress,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      const dateStamp = new Date().toISOString().slice(0, 10);
      link.href = url;
      link.download = `prime-tracker-progress-${dateStamp}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setStatusMessage('Progress backup exported.');
    } catch (err) {
      setErrorMessage(`Failed to export progress: ${String(err)}`);
    }
  }

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMessage(null);
    setStatusMessage(null);
    setIsImporting(true);

    try {
      const text = await file.text();
      const importedOwned = extractImportedProgress(text);
      await onImportProgress(importedOwned);
      setStatusMessage(`Imported progress from "${file.name}".`);
    } catch (err) {
      setErrorMessage(`Could not import backup: ${String(err)}`);
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <div
      className="options-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="options-modal-title"
      onClick={onClose}
    >
      <div className="options-modal" onClick={(e) => e.stopPropagation()}>
        <header className="options-header">
          <div>
            <h2 id="options-modal-title" className="options-title">
              Options
            </h2>
            <p className="options-subtitle">
              Catalog sync, background slideshow, and progress backups
            </p>
          </div>
          <button
            type="button"
            className="options-close-btn"
            onClick={onClose}
            aria-label="Close Options"
          >
            ✕
          </button>
        </header>

        <div className="options-body">
          <section className="options-section">
            <h3 className="options-section-title">Catalog</h3>
            <div className="options-row">
              <div className="options-row-copy">
                <span className="options-label">Prime & Relic Data</span>
                <span className="options-hint">
                  {lastUpdated
                    ? `Last updated: ${formatCatalogDate(lastUpdated)}`
                    : 'No catalog timestamp recorded yet'}
                </span>
              </div>
              <button
                type="button"
                className="options-btn options-btn--amber"
                onClick={onReloadCatalog}
                disabled={isSyncing}
              >
                {isSyncing ? 'Syncing…' : 'Sync Catalog'}
              </button>
            </div>
          </section>

          <section className="options-section">
            <h3 className="options-section-title">Background Slideshow</h3>
            <div className="options-row">
              <div className="options-row-copy">
                <span className="options-label">Lock Static Background</span>
                <span className="options-hint">
                  Disable automatic wallpaper rotation
                </span>
              </div>
              <label className="options-switch">
                <input
                  type="checkbox"
                  checked={draftBg.isStatic}
                  onChange={(e) =>
                    applyBgUpdate({
                      ...draftBg,
                      isStatic: e.target.checked,
                    })
                  }
                />
                <span className="options-switch-slider" />
              </label>
            </div>

            <div className="options-row">
              <div className="options-row-copy">
                <label htmlFor="bg-interval-input" className="options-label">
                  Rotation Interval (seconds)
                </label>
                <span className="options-hint">
                  Minimum 10 seconds when cycling is enabled
                </span>
              </div>
              <input
                id="bg-interval-input"
                type="number"
                min={10}
                max={3600}
                step={5}
                disabled={draftBg.isStatic}
                className="options-number-input"
                value={draftBg.intervalSeconds}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  applyBgUpdate({
                    ...draftBg,
                    intervalSeconds: Number.isFinite(val) ? val : 60,
                  });
                }}
              />
            </div>
          </section>

          <section className="options-section">
            <h3 className="options-section-title">Default Filters</h3>

            <div className="options-row">
              <div className="options-row-copy">
                <label
                  htmlFor="checklist-category-select"
                  className="options-label"
                >
                  Prime Checklist Category
                </label>
                <span className="options-hint">
                  Starting category tab in Prime Tracking Overview
                </span>
              </div>
              <select
                id="checklist-category-select"
                className="options-select"
                data-active={draftFilters.checklistCategory !== 'all'}
                value={draftFilters.checklistCategory}
                onChange={(e) =>
                  applyFilterUpdate({
                    ...draftFilters,
                    checklistCategory: e.target
                      .value as ChecklistCategoryFilter,
                  })
                }
              >
                <option value="all">All</option>
                <option value="warframes">Warframes</option>
                <option value="primary">Primary</option>
                <option value="secondary">Secondary</option>
                <option value="melee">Melee</option>
                <option value="archwing">Archwing</option>
                <option value="others">Others</option>
              </select>
            </div>

            <div className="options-row">
              <div className="options-row-copy">
                <label
                  htmlFor="checklist-status-select"
                  className="options-label"
                >
                  Prime Checklist Status
                </label>
                <span className="options-hint">
                  Starting completion filter in Prime Tracking Overview
                </span>
              </div>
              <select
                id="checklist-status-select"
                className="options-select"
                value={draftFilters.checklistStatus}
                data-active={draftFilters.checklistStatus !== 'all'}
                onChange={(e) =>
                  applyFilterUpdate({
                    ...draftFilters,
                    checklistStatus: e.target.value as CompletionFilter,
                  })
                }
              >
                <option value="all">All</option>
                <option value="incomplete">Incomplete</option>
                <option value="complete">Completed</option>
              </select>
            </div>

            <div className="options-row">
              <div className="options-row-copy">
                <label
                  htmlFor="armory-category-select"
                  className="options-label"
                >
                  Armory Category
                </label>
                <span className="options-hint">
                  Starting category filter in Armory
                </span>
              </div>
              <select
                id="armory-category-select"
                className="options-select"
                value={draftFilters.armoryCategory}
                data-active={draftFilters.armoryCategory !== 'all'}
                onChange={(e) =>
                  applyFilterUpdate({
                    ...draftFilters,
                    armoryCategory: e.target.value as ArmoryCategoryFilter,
                  })
                }
              >
                <option value="all">All</option>
                <option value="warframe">Warframe</option>
                <option value="primary">Primary</option>
                <option value="secondary">Secondary</option>
                <option value="melee">Melee</option>
                <option value="prime">Prime</option>
              </select>
            </div>

            <div className="options-row">
              <div className="options-row-copy">
                <label htmlFor="armory-status-select" className="options-label">
                  Armory Status
                </label>
                <span className="options-hint">
                  Starting completion filter in Armory
                </span>
              </div>
              <select
                id="armory-status-select"
                className="options-select"
                value={draftFilters.armoryStatus}
                data-active={draftFilters.armoryStatus !== 'all'}
                onChange={(e) =>
                  applyFilterUpdate({
                    ...draftFilters,
                    armoryStatus: e.target.value as CompletionFilter,
                  })
                }
              >
                <option value="all">All</option>
                <option value="incomplete">Incomplete</option>
                <option value="complete">Completed</option>
              </select>
            </div>
          </section>

          <section className="options-section">
            <h3 className="options-section-title">Progress Backup</h3>

            <div className="options-row">
              <div className="options-row-copy">
                <span className="options-label">Export Progress</span>
                <span className="options-hint">
                  Download a JSON backup of your owned parts
                </span>
              </div>
              <button
                type="button"
                className="options-btn options-btn--ghost"
                onClick={handleExportProgress}
              >
                Export
              </button>
            </div>

            <div className="options-row">
              <div className="options-row-copy">
                <span className="options-label">Import Progress</span>
                <span className="options-hint">
                  Restore progress from a saved JSON backup file
                </span>
              </div>
              <div className="options-actions-group">
                <button
                  type="button"
                  className="options-btn options-btn--ghost"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isImporting}
                >
                  {isImporting ? 'Importing…' : 'Import'}
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileChange}
                  className="options-hidden-file"
                />
              </div>
            </div>
          </section>

          {statusMessage && (
            <div
              className="options-feedback options-feedback--ok"
              role="status"
            >
              {statusMessage}
            </div>
          )}

          {errorMessage && (
            <div
              className="options-feedback options-feedback--err"
              role="alert"
            >
              {errorMessage}
            </div>
          )}
        </div>

        <footer className="options-footer">
          <button
            type="button"
            className="options-btn options-btn--amber"
            onClick={onClose}
          >
            Done
          </button>
        </footer>
      </div>
    </div>
  );
}
