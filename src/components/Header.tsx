import '../styles/ChecklistHeader.css';

interface ChecklistHeaderProps {
  completedCount: number;
  totalCount: number;
  title?: string;
  subtitle?: string;
  unitLabel?: string;
}

export function ChecklistHeader({
  completedCount,
  totalCount,
  title = 'Prime Checklist',
  subtitle,
  unitLabel = 'Primes'
}: ChecklistHeaderProps) {
  return (
    <header className="checklist-header">
      <div>
        <h1 className="checklist-title">{title}</h1>
        <p className="checklist-subtitle">
          {subtitle ??
            `Overall Progress: ${completedCount} / ${totalCount} ${unitLabel} complete`
          }
        </p>
      </div>
    </header>
  );
}
