import '../styles/ChecklistHeader.css';

interface ChecklistHeaderProps {
  completedPrimes: number;
  totalPrimes: number;
}

export function ChecklistHeader({
  completedPrimes,
  totalPrimes,
}: ChecklistHeaderProps) {
  return (
    <header className="checklist-header">
      <div>
        <h1 className="checklist-title">Prime Arsenal Checklist</h1>
        <p className="checklist-subtitle">
          Overall Progress: {completedPrimes} / {totalPrimes} Primes complete
        </p>
      </div>
    </header>
  );
}
