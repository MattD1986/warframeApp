import { useRef, useState, type ChangeEvent, type CSSProperties } from 'react';
import '../styles/welcome.css';
import { CategoryStat } from '../hooks/usePrimeTracker';
import { SyncStatusCard } from './SyncStatusCard';
import { pickRandomWelcomeBackground } from '../utils/welcomBackground';
import { UserProgressMap } from '../types/warframe';
import {
  exportProgressToJsonFile,
  parseProgressBackupFile,
} from '../utils/progressBackup';

interface WelcomeScreenProps {
  isLoading: boolean;
  totalPrimes: number;
  completedPrimes: number;
  categoryStats: CategoryStat[];
  syncSource: 'network' | 'cache' | null;
  lastUpdated: string | null;
  warning?: string;
  error?: string;
  progress: UserProgressMap;
  onImportProgress: (nextOwned: UserProgressMap) => Promise<void>;
  onEnterTracker: () => void;
  onRetrySync: () => void;
}

export function WelcomeScreen({
  isLoading,
  totalPrimes,
  completedPrimes,
  categoryStats,
  syncSource,
  lastUpdated,
  warning,
  error,
  progress,
  onImportProgress,
  onEnterTracker,
  onRetrySync,
}: WelcomeScreenProps) {
  const [backgroundUrl] = useState<string | undefined>(() =>
    pickRandomWelcomeBackground(),
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const welcomePageStyle: CSSProperties | undefined = backgroundUrl
    ? ({ '--welcome-bg-image': `url("${backgroundUrl}")` } as CSSProperties)
    : undefined;

  function handleExportClick() {
    setBackupError(null);
    exportProgressToJsonFile(progress);
    setBackupMessage('Progress exported as a JSON backup file.');
  }

  function handleImportClick() {
    setBackupError(null);
    setBackupMessage(null);
    fileInputRef.current?.click();
  }

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) return;

    setIsImporting(true);
    setBackupError(null);
    setBackupMessage(null);

    try {
      const importedOwned = await parseProgressBackupFile(file);
      await onImportProgress(importedOwned);
      setBackupMessage(`Imported progress from "${file.name}".`);
    } catch (err) {
      setBackupError(
        err instanceof Error ? err.message : 'Could not import backup file.',
      );
    } finally {
      setIsImporting(false);
    }
  }

  return (
    <main className="welcome-page" style={welcomePageStyle}>
      <div className="welcome-card">
        <header className="welcome-header">
          <h1 className="welcome-title">Warframe Prime Tracker</h1>
          <p className="welcome-subtitle">
            Local-first Prime checklist with offline catalog caching.
          </p>
        </header>

        {isLoading ? (
          <p className="welcome-loading">Syncing Prime catalog...</p>
        ) : error ? (
          <div className="welcome-error">
            <p>{error}</p>
            <button type="button" className="btn-primary" onClick={onRetrySync}>
              Retry Sync
            </button>
          </div>
        ) : (
          <>
            <SyncStatusCard
              totalPrimes={totalPrimes}
              completedPrimes={completedPrimes}
              categoryStats={categoryStats}
              syncSource={syncSource}
              lastUpdated={lastUpdated}
              warning={warning}
            />

            <div className="welcome-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={onEnterTracker}
              >
                Open Prime Checklist
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={onRetrySync}
              >
                Refresh Catalog
              </button>
            </div>

            <div className="welcome-actions welcome-backup-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={handleExportClick}
              >
                Export Progress
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={handleImportClick}
                disabled={isImporting}
              >
                {isImporting ? 'Importing...' : 'Import Progress'}
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                hidden
              />
            </div>

            {backupMessage && (
              <p className="welcome-backup-status welcome-backup-status--success">
                {backupMessage}
              </p>
            )}
            {backupError && (
              <p className="welcome-backup-status welcome-backup-status--error">
                {backupError}
              </p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
