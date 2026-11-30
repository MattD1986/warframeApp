import { useState, type CSSProperties } from 'react';
import '../styles/welcome.css';
import { CategoryStat } from '../hooks/usePrimeTracker';
import { SyncStatusCard } from './SyncStatusCard';
import { pickRandomWelcomeBackground } from '../utils/welcomBackground';

interface WelcomeScreenProps {
  isLoading: boolean;
  totalPrimes: number;
  completedPrimes: number;
  categoryStats: CategoryStat[];
  syncSource: 'network' | 'cache' | null;
  lastUpdated: string | null;
  warning?: string;
  error?: string;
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
  onEnterTracker,
  onRetrySync,
}: WelcomeScreenProps) {
  const [backgroundUrl] = useState<string | undefined>(() =>
    pickRandomWelcomeBackground(),
  );

  const welcomePageStyle: CSSProperties | undefined = backgroundUrl
    ? ({ '--welcome-bg-image': `url("${backgroundUrl}")` } as CSSProperties)
    : undefined;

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
          </>
        )}
      </div>
    </main>
  );
}
