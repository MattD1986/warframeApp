import { CategoryStat } from '../hooks/usePrimeTracker';
import { ProgressBar } from './ProgressBar';
import '../styles/MasteryOverviewCard.css';
import { useEffect, useState } from 'react';

interface MasteryOverviewCardProps {
  ready: Boolean;
  revealKey: number;
  totalPrimes: number;
  completedPrimes: number;
  categoryStats: CategoryStat[];
  lastUpdated: string | null;
}

export function MasteryOverviewCard({
  ready,
  revealKey,
  totalPrimes,
  completedPrimes,
  categoryStats,
  lastUpdated,
}: MasteryOverviewCardProps) {
  const [isRevealed, setIsRevealed] = useState(false);

  useEffect(() => {
    if (!ready) {
      setIsRevealed(false);
      return;
    }

    setIsRevealed(false);
    const timer = window.setTimeout(() => setIsRevealed(true), 2000);
    return () => window.clearTimeout(timer);
  }, [ready, revealKey]);

  if (!isRevealed) {
    return <span className="bg-gaze-hint">Enjoying the view...</span>;
  }
  return (
    <section
      className="mastery-card"
      aria-label="Overall Prime Mastery Overview"
    >
      <header className="mastery-card-header">
        <div>
          <h1 className="mastery-card-title">Overall Prime Mastery</h1>
          <p className="mastery-card-subtitle">
            Total Prime collection progress across all categories
          </p>
        </div>
      </header>

      <div className="mastery-overall-bar">
        <ProgressBar
          completed={completedPrimes}
          total={totalPrimes}
          label="Total Primes Mastered"
        />
      </div>

      <div className="mastery-categories-grid">
        {categoryStats.map((cat) => (
          <div key={cat.key} className="mastery-category-tile">
            <ProgressBar
              completed={cat.completed}
              total={cat.total}
              label={cat.label}
            />
          </div>
        ))}
      </div>
    </section>
  );
}
