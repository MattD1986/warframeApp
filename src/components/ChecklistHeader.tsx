import '../styles/CheckListHeader.css';

interface ChecklistHeaderProps {
  completedPrimes: number;
  totalPrimes: number;
  onBackToWelcome: () => void;
}

export function ChecklistHeader({
  completedPrimes,
  totalPrimes,
  onBackToWelcome,
}: ChecklistHeaderProps) {
  return (
    <header className="checklist-header">
      <div>
        <h1 className="checklist-title">Prime Arsenal Checklist</h1>
        <p className="checklist-subtitle">
          Overall Progress: {completedPrimes} / {totalPrimes} Primes complete
        </p>
      </div>
      <button type="button" className="btn-secondary" onClick={onBackToWelcome}>
        Back to Welcome
      </button>
    </header>
  );
}
