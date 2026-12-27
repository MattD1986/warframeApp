import { useState } from 'react';
import { ApiSyncToast } from './components/ApiSyncToast';
import { AppBackground } from './components/AppBackground';
import { ArmoryView } from './components/ArmoryView';
import { ChecklistView } from './components/ChecklistView';
import { MasteryOverviewCard } from './components/MasteryOverviewCard';
import { OptionsModal } from './components/OptionsModal';
import { ActiveView, SidebarNav } from './components/SidebarNav';
import { useTracker } from './hooks/useTracker';
import { loadBackgroundSettings } from './utils/welcomBackground';
import './styles/App.css';
import { FilterPreferences, loadFilterPreferences, saveFilterPreferences } from './utils/filterPreferences';

export function App() {
  const tracker = useTracker();
  const [activeView, setActiveView] = useState<ActiveView>('overview');
  const [toastDone, setToastDone] = useState(false);
  const [revealKey, setRevealKey] = useState(0);
  const [bgSettings, setBgSettings] = useState(loadBackgroundSettings);
  const [isOptionsOpen, setIsOptionsOpen] = useState(false);
  const [filterPreferences, setFilterPreferences] = useState<FilterPreferences>(loadFilterPreferences,);

  function handleFilterPreferencesChange(next: FilterPreferences) {
    setFilterPreferences(next);
    saveFilterPreferences(next);
  }

  return (
    <div className="app-shell">
      <AppBackground settings={bgSettings} />

      <SidebarNav
        activeView={activeView}
        lastUpdated={tracker.lastUpdated}
        isLoading={tracker.isLoading}
        onSelectOverview={() => {
          setActiveView('overview');
          setRevealKey((n) => n + 1);
        }}
        onSelectChecklist={() => setActiveView('checklist')}
        onSelectArmory={() => setActiveView('armory')}
        onOpenOptions={() => setIsOptionsOpen(true)}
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

        {activeView === 'overview' && (
          <MasteryOverviewCard
            ready={toastDone}
            revealKey={revealKey}
            totalPrimes={tracker.items.length}
            completedPrimes={tracker.completedPrimes}
            categoryStats={tracker.categoryStats}
          />
        )}

        {activeView === 'checklist' && (
          <ChecklistView
            items={tracker.items}
            progress={tracker.progress}
            categoryStats={tracker.categoryStats}
            completedPrimes={tracker.completedPrimes}
            relicLookup={tracker.relicLookup}
            onSetPartQuantity={tracker.setPartQuantity}
            onToggleAllParts={tracker.toggleAllPartsForItem}
            defaultCategory={filterPreferences.checklistCategory}
            defaultStatus={filterPreferences.checklistStatus}
          />
        )}

        {activeView === 'armory' && (
          <ArmoryView
            items={tracker.armoryItems}
            ownedPartsByItem={tracker.progress}
            onToggleMastered={tracker.toggleItemMastered}
            onTogglePartSlot={tracker.togglePartSlot}
            defaultCategory={filterPreferences.armoryCategory}
            defaultStatus={filterPreferences.armoryStatus}
          />
        )}
      </main>

      <OptionsModal
        isOpen={isOptionsOpen}
        lastUpdated={tracker.lastUpdated}
        isSyncing={tracker.isLoading}
        progress={tracker.progress}
        backgroundSettings={bgSettings}
        onBackgroundSettingsChange={setBgSettings}
        filterPreferences={filterPreferences}
        onFilterPreferencesChange={handleFilterPreferencesChange}
        onReloadCatalog={tracker.reloadCatalog}
        onImportProgress={tracker.importProgress}
        onClose={() => setIsOptionsOpen(false)}
      />
    </div>
  );
}

export default App;
