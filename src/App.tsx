import { useState } from 'react';
import { ApiSyncToast } from './components/ApiSyncToast';
import { AppBackground } from './components/AppBackground';
import { ChecklistView } from './components/ChecklistView';
import { MasteryOverviewCard } from './components/MasteryOverviewCard';
import { ActiveView, SidebarNav } from './components/SidebarNav';
import { usePrimeTracker } from './hooks/usePrimeTracker';
import { loadBackgroundSettings } from './utils/welcomBackground';
import './styles/App.css';

export function App() {
  const tracker = usePrimeTracker();
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [toastDone, setToastDone] = useState(false);
  const [revealKey, setRevealKey] = useState(0);
  const [bgSettings] = useState(loadBackgroundSettings);

  return (
    <div className="app-shell">
      <AppBackground settings={bgSettings} />

      <SidebarNav
        activeView={activeView}
        onSelectOverview={() => {
          setActiveView('overview');
          setRevealKey((n) => n + 1);
        }}
        onSelectChecklist={() => setActiveView('checklist')}
        onOpenOptions={tracker.reloadCatalog}
      />

      <main
        className={`app-stage ${
          activeView === 'overview'
            ? 'app-stage--overview'
            : 'app-stage--checklist'
        }`}
      >
        <ApiSyncToast
          isLoading={tracker.isLoading}
          syncSource={tracker.syncSource}
          warning={tracker.warning}
          error={tracker.error}
          onDismissed={() => setToastDone(true)}
        />

        {activeView === 'overview' ? (
          <MasteryOverviewCard
            ready={toastDone}
            revealKey={revealKey}
            totalPrimes={tracker.items.length}
            completedPrimes={tracker.completedPrimes}
            categoryStats={tracker.categoryStats}
            lastUpdated={tracker.lastUpdated}
          />
        ) : (
          <ChecklistView
            items={tracker.items}
            progress={tracker.progress}
            categoryStats={tracker.categoryStats}
            completedPrimes={tracker.completedPrimes}
            relicLookup={tracker.relicLookup}
            onSetPartQuantity={tracker.setPartQuantity}
            onToggleAllParts={tracker.toggleAllPartsForItem}
            onBackToWelcome={() => setActiveView('overview')}
          />
        )}
      </main>
      {tracker.lastUpdated && (
        <span className="app-catalog-timestamp">
          Catalog updated: {new Date(tracker.lastUpdated).toLocaleDateString()}
        </span>
      )}
    </div>
  );
}

export default App;
