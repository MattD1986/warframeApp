import { formatCatalogDate } from '../utils/dateFormat';
import '../styles/CatalogUpdatedLabel.css';

interface CatalogUpdatedLabelProps {
  lastUpdated: string | null;
  isLoading?: boolean;
}

export function CatalogUpdatedLabel({
  lastUpdated,
  isLoading = false,
}: CatalogUpdatedLabelProps) {
  if (!lastUpdated && !isLoading) return null;

  return (
    <div
      className="catalog-updated-label"
      title={
        lastUpdated ? `Catalog updated: ${lastUpdated}` : 'Syncing catalog...'
      }
    >
      <span
        className={`catalog-updated-dot ${isLoading ? 'is-syncing' : ''}`}
        aria-hidden="true"
      />
      <span className="catalog-updated-text">
        {isLoading
          ? 'Syncing catalog…'
          : `API updated - ${formatCatalogDate(lastUpdated!)}`}
      </span>
    </div>
  );
}
