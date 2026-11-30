import { useState } from 'react';
import { ChecklistView } from './components/ChecklistView';
import { WelcomeScreen } from './components/WelcomeScreen';
import { usePrimeTracker } from './hooks/usePrimeTracker';

export function App() {
  const [hasEnteredTracker, setHasEnteredTracker] = useState(false);
  const tracker = usePrimeTracker();

  if (!hasEnteredTracker) {
    return (
      <WelcomeScreen
        isLoading={tracker.isLoading}
        totalPrimes={tracker.items.length}
        completedPrimes={tracker.completedPrimes}
        categoryStats={tracker.categoryStats}
        syncSource={tracker.syncSource}
        lastUpdated={tracker.lastUpdated}
        warning={tracker.warning}
        error={tracker.error}
        progress={tracker.progress}
        onImportProgress={tracker.importProgress}
        onEnterTracker={() => setHasEnteredTracker(true)}
        onRetrySync={tracker.reloadCatalog}
      />
    );
  }

  return (
    <ChecklistView
      items={tracker.items}
      progress={tracker.progress}
      categoryStats={tracker.categoryStats}
      completedPrimes={tracker.completedPrimes}
      relicLookup={tracker.relicLookup}
      onSetPartQuantity={tracker.setPartQuantity}
      onToggleAllParts={tracker.toggleAllPartsForItem}
      onBackToWelcome={() => setHasEnteredTracker(false)}
    />
  );
}

export default App;
