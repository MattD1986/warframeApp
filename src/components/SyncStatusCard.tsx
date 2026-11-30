import { useState } from 'react';
import { CategoryStat } from '../hooks/usePrimeTracker';
import { ProgressBar } from './ProgressBar';

interface SyncStatusCardProps {
  totalPrimes: number;
  completedPrimes: number;
  categoryStats: CategoryStat[];
  syncSource: 'network' | 'cache' | null;
  lastUpdated: string | null;
  warning?: string;
}

export function SyncStatusCard({
  totalPrimes,
  completedPrimes,
  categoryStats,
  syncSource,
  lastUpdated,
  warning,
}: SyncStatusCardProps) {
  const [isBreakdownOpen, setIsBreakdownOpen] = useState(false);

  return (
    <section className="status-card" aria-label="Catalog Sync and Progress">
      <div className="status-header">
        <span className="status-badge">
          {syncSource === 'network' ? 'Synced Online' : 'Loaded from Cache'}
        </span>
        {lastUpdated && (
          <span className="status-timestamp">
            Updated: {new Date(lastUpdated).toLocaleString()}
          </span>
        )}
      </div>

      <ProgressBar
        completed={completedPrimes}
        total={totalPrimes}
        label="Overall Prime Mastery"
      />

      {warning && <p className="status-warning">{warning}</p>}

      <button
        type="button"
        className="breakdown-toggle"
        onClick={() => setIsBreakdownOpen((prev) => !prev)}
      >
        {isBreakdownOpen
          ? 'Hide Category Breakdown'
          : 'Show Category Breakdown'}
      </button>

      {isBreakdownOpen && (
        <div className="breakdown-list">
          {categoryStats.map((cat) => (
            <ProgressBar
              key={cat.key}
              completed={cat.completed}
              total={cat.total}
              label={cat.label}
            />
          ))}
        </div>
      )}
    </section>
  );
}
