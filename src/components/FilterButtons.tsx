export type CompletionFilter = 'all' | 'incomplete' | 'complete';

interface FilterButtonsProps {
  value: CompletionFilter;
  onChange: (filter: CompletionFilter) => void;
}

const FILTER_OPTIONS: { key: CompletionFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'incomplete', label: 'Incomplete' },
  { key: 'complete', label: 'Completed' },
];

export function FilterButtons({ value, onChange }: FilterButtonsProps) {
  return (
    <div className="filter-group" role="group" aria-label="Completion Filter">
      {FILTER_OPTIONS.map((option) => (
        <button
          key={option.key}
          type="button"
          className={`filter-btn ${
            value === option.key ? 'filter-btn--active' : ''
          }`}
          onClick={() => onChange(option.key)}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}
