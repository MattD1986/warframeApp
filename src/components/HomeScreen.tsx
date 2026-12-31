import { useCallback, useEffect, useState } from 'react';
import {
  fetchWorldStateBriefing,
  formatSyncPill,
  getFallbackWorldState,
  type WorldStateBriefing,
} from '../services/fetchAndSyncWorldState';
import '../styles/HomeScreen.css';

export type HomeNavigateTarget =
  | {
      view: 'primes';
      search?: string;
      status?: 'all' | 'incomplete' | 'complete';
    }
  | { view: 'armory'; status?: 'all' | 'incomplete' | 'complete' };

interface HomeScreenProps {
  onNavigate?: (target: HomeNavigateTarget) => void;
  onSyncNow?: () => void;
}

interface AlmostDonePrime {
  name: string;
  bucket: string;
  ownedParts: number;
  totalParts: number;
  missingPart: string;
}

interface RelicOverlapItem {
  relic: string;
  tier: 'Lith' | 'Meso' | 'Neo' | 'Axi';
  missingTargets: number;
  sampleParts: string[];
}

function useNow(intervalMs = 1000): number {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);

  return now;
}

function formatRemaining(expiresAtMs: number, nowMs: number): string {
  const diffSec = Math.max(0, Math.floor((expiresAtMs - nowMs) / 1000));
  const days = Math.floor(diffSec / 86400);
  const hours = Math.floor((diffSec % 86400) / 3600);
  const minutes = Math.floor((diffSec % 3600) / 60);
  const seconds = diffSec % 60;

  if (days > 0) return `${days}d ${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`;
  return `${minutes}m ${String(seconds).padStart(2, '0')}s`;
}

function useWorldStateBriefing() {
  const [briefing, setBriefing] = useState<WorldStateBriefing>(() =>
    getFallbackWorldState(),
  );
  const [isSyncing, setIsSyncing] = useState(false);

  const refresh = useCallback(async (signal?: AbortSignal) => {
    setIsSyncing(true);
    try {
      const next = await fetchWorldStateBriefing(signal);
      if (!signal?.aborted) {
        setBriefing(next);
      }
    } finally {
      if (!signal?.aborted) {
        setIsSyncing(false);
      }
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void refresh(controller.signal);

    const intervalId = window.setInterval(() => {
      void refresh();
    }, 60_000);

    return () => {
      controller.abort();
      window.clearInterval(intervalId);
    };
  }, [refresh]);

  return { briefing, isSyncing, refresh };
}

const DUMMY_BRIEFING = {
  estimatedMr: 23,
  nextMr: 24,
  mrProgressPct: 72,
  xpRemainingEst: 14200,
  primesCompleted: 130,
  primesTotal: 167,
  armoryMastered: 412,
  armoryTotal: 610,
  baroNote: 'Live/cached via worldStateService when online.',
};

const DUMMY_ALMOST_DONE: AlmostDonePrime[] = [
  {
    name: 'Titania Prime',
    bucket: 'Warframes',
    ownedParts: 3,
    totalParts: 4,
    missingPart: 'Systems Blueprint',
  },
  {
    name: 'Glaive Prime',
    bucket: 'Melee',
    ownedParts: 2,
    totalParts: 3,
    missingPart: 'Blade',
  },
  {
    name: 'Akbolto Prime',
    bucket: 'Secondary',
    ownedParts: 3,
    totalParts: 4,
    missingPart: 'Receiver',
  },
];

const DUMMY_RELIC_OVERLAP: RelicOverlapItem[] = [
  {
    relic: 'Lith T12',
    tier: 'Lith',
    missingTargets: 3,
    sampleParts: ['Titania Systems', 'Baza Barrel', 'Akbolto Receiver'],
  },
  {
    relic: 'Neo S15',
    tier: 'Neo',
    missingTargets: 2,
    sampleParts: ['Glaive Blade', 'Corinth Stock'],
  },
  {
    relic: 'Axi V10',
    tier: 'Axi',
    missingTargets: 2,
    sampleParts: ['Harrow Neuroptics', 'Scindo Handle'],
  },
  {
    relic: 'Meso N14',
    tier: 'Meso',
    missingTargets: 1,
    sampleParts: ['Nidus Chassis'],
  },
];

export function HomeScreen({ onNavigate, onSyncNow }: HomeScreenProps) {
  const [focusMode, setFocusMode] = useState(false);
  const nowMs = useNow(1000);
  const { briefing, isSyncing, refresh } = useWorldStateBriefing();

  const primePct = Math.round(
    (DUMMY_BRIEFING.primesCompleted / Math.max(1, DUMMY_BRIEFING.primesTotal)) *
      100,
  );
  const armoryPct = Math.round(
    (DUMMY_BRIEFING.armoryMastered / Math.max(1, DUMMY_BRIEFING.armoryTotal)) *
      100,
  );

  const baroSentence =
    briefing.baro.status === 'Active'
      ? `Docked at ${briefing.baro.relay}`
      : `En route to ${briefing.baro.relay}`;

  const baroEstimated = briefing.source !== 'live' || briefing.baro.isEstimated;
  const hasEstimatedTimer =
    briefing.source !== 'live' ||
    briefing.timers.some((timer) => timer.isEstimated);

  const handleSyncCatalog = () => {
    void refresh();
    onSyncNow?.();
  };

  return (
    <section
      className={`home-screen ${focusMode ? 'home-screen--focus' : ''}`}
      aria-label="Tenno Briefing Home"
    >
      <header className="home-header">
        <div className="home-header__titles">
          <p className="home-eyebrow">Tenno Briefing · Preview Data</p>
          <h1 className="home-title">Home</h1>
          <div className="home-meta-row">
            <span className="home-pill">
              {isSyncing ? 'Syncing…' : formatSyncPill(briefing, nowMs)}
            </span>
            <span className="home-mr-estimate">
              Est. MR {DUMMY_BRIEFING.estimatedMr} → {DUMMY_BRIEFING.nextMr} (
              {DUMMY_BRIEFING.mrProgressPct}% · ~
              {DUMMY_BRIEFING.xpRemainingEst.toLocaleString()} XP)
            </span>
          </div>
        </div>

        <div className="home-header__actions">
          {!focusMode && (
            <button
              type="button"
              className="home-btn home-btn--ghost"
              disabled={isSyncing}
              onClick={handleSyncCatalog}
            >
              {isSyncing ? 'Syncing…' : 'Sync Catalog'}
            </button>
          )}
          <button
            type="button"
            className={`home-btn ${focusMode ? 'home-btn--active' : ''}`}
            aria-pressed={focusMode}
            onClick={() => setFocusMode((prev) => !prev)}
          >
            {focusMode ? 'Show Briefing' : 'Focus Mode'}
          </button>
        </div>
      </header>

      {!focusMode && (
        <div className="home-grid">
          <div className="home-col">
            <article className="home-card">
              <div className="home-card__head">
                <div>
                  <h2 className="home-card__title">Almost-Done Primes</h2>
                  <p className="home-card__sub">1 part away from completion</p>
                </div>
                <button
                  type="button"
                  className="home-link-btn"
                  onClick={() =>
                    onNavigate?.({ view: 'primes', status: 'incomplete' })
                  }
                >
                  All Primes →
                </button>
              </div>

              <ul className="home-list">
                {DUMMY_ALMOST_DONE.map((item) => (
                  <li key={item.name} className="home-list__row">
                    <div>
                      <strong className="home-item-name">{item.name}</strong>
                      <span className="home-item-meta">
                        {item.bucket} · Missing {item.missingPart}
                      </span>
                    </div>
                    <div className="home-row-right">
                      <span className="home-badge">
                        {item.ownedParts}/{item.totalParts}
                      </span>
                      <button
                        type="button"
                        className="home-btn home-btn--small"
                        onClick={() =>
                          onNavigate?.({ view: 'primes', search: item.name })
                        }
                      >
                        Relics
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </article>

            <article className="home-card home-card--relic-overlap">
              <div className="home-card__head">
                <div>
                  <h2 className="home-card__title">Relic Overlap</h2>
                  <p className="home-card__sub">Ranked by missing part hits</p>
                </div>
              </div>

              <ul className="home-list">
                {DUMMY_RELIC_OVERLAP.map((entry) => (
                  <li key={entry.relic}>
                    <button
                      type="button"
                      className={`home-list__row home-list__row--btn home-tier--${entry.tier.toLowerCase()}`}
                      onClick={() =>
                        onNavigate?.({ view: 'primes', search: entry.relic })
                      }
                    >
                      <div className="home-list__content">
                        <strong className="home-item-name">
                          {entry.relic}
                        </strong>
                        <span className="home-item-meta">
                          {entry.sampleParts.join(', ')}
                        </span>
                      </div>
                      <span className="home-badge">
                        {entry.missingTargets}{' '}
                        {entry.missingTargets === 1 ? 'hit' : 'hits'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </article>
          </div>

          <div className="home-col">
            <article className="home-card">
              <div className="home-card__head">
                <div>
                  <h2 className="home-card__title">Baro Ki&apos;Teer</h2>
                  <p className="home-card__sub">{baroSentence}</p>
                </div>
                <span className="home-countdown">
                  ~ {formatRemaining(briefing.baro.expiresAtMs, nowMs)}
                </span>
              </div>
            </article>

            <article className="home-card">
              <div className="home-card__head">
                <div>
                  <h2 className="home-card__title">World State</h2>
                  <p className="home-card__sub">
                    Open-world cycles &amp; timers
                    {hasEstimatedTimer ? ' · ~ Estimated offline' : ''}
                  </p>
                </div>
              </div>

              <div className="home-timers-grid" aria-label="Open world timers">
                {briefing.timers.map((timer) => {
                  const isEstimated =
                    briefing.source !== 'live' || timer.isEstimated;
                  return (
                    <div key={timer.id} className="home-timer-tile">
                      <div className="home-timer-tile__top">
                        <span className="home-timer-zone">{timer.zone}</span>
                        <span className="home-timer-remaining">
                          ~ {formatRemaining(timer.expiresAtMs, nowMs)}
                        </span>
                      </div>
                      <div className="home-timer-state">{timer.state}</div>
                    </div>
                  );
                })}
              </div>
            </article>

            <article className="home-card">
              <div className="home-card__head">
                <div>
                  <h2 className="home-card__title">Mastery Snapshot</h2>
                  <p className="home-card__sub">
                    Click a tile to jump straight into its tracker
                  </p>
                </div>
              </div>

              <div className="home-snapshot-grid home-snapshot-grid--stacked">
                <button
                  type="button"
                  className="home-stat-tile"
                  onClick={() =>
                    onNavigate?.({ view: 'primes', status: 'all' })
                  }
                >
                  <div className="home-stat-tile__top">
                    <span className="home-stat-tile__label">
                      Prime Collection
                    </span>
                    <span className="home-stat-tile__pct">{primePct}% →</span>
                  </div>
                  <strong className="home-stat-tile__value">
                    {DUMMY_BRIEFING.primesCompleted} /{' '}
                    {DUMMY_BRIEFING.primesTotal}
                  </strong>
                  <div className="home-progress-track" aria-hidden="true">
                    <div
                      className="home-progress-fill home-progress-fill--gold"
                      style={{ width: `${primePct}%` }}
                    />
                  </div>
                </button>

                <button
                  type="button"
                  className="home-stat-tile"
                  onClick={() =>
                    onNavigate?.({ view: 'armory', status: 'all' })
                  }
                >
                  <div className="home-stat-tile__top">
                    <span className="home-stat-tile__label">
                      Armory Mastery
                    </span>
                    <span className="home-stat-tile__pct">{armoryPct}% →</span>
                  </div>
                  <strong className="home-stat-tile__value">
                    {DUMMY_BRIEFING.armoryMastered} /{' '}
                    {DUMMY_BRIEFING.armoryTotal}
                  </strong>
                  <div className="home-progress-track" aria-hidden="true">
                    <div
                      className="home-progress-fill home-progress-fill--emerald"
                      style={{ width: `${armoryPct}%` }}
                    />
                  </div>
                </button>
              </div>
            </article>
          </div>
        </div>
      )}
    </section>
  );
}
