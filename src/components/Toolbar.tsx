import { CompletionFilter, FilterButtons } from './FilterButtons';
import { SearchBar } from './SearchBar';
import '../styles/ChecklistToolbar.css';

export type { CompletionFilter };

interface ChecklistToolbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  statusFilter: CompletionFilter;
  onStatusFilterChange: (filter: CompletionFilter) => void;
}

export function ChecklistToolbar({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
}: ChecklistToolbarProps) {
  return (
    <div className="toolbar-row">
      <SearchBar value={searchQuery} onChange={onSearchChange} />
      <FilterButtons value={statusFilter} onChange={onStatusFilterChange} />
    </div>
  );
}
