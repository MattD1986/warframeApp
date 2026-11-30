import { useEffect, useState } from 'react';
import '../styles/ApiSyncToast.css';

interface ApiSyncToastProps {
  isLoading: boolean;
  syncSource: 'network' | 'cache' | null;
  warning?: string;
  error?: string;
  onDismissed: () => void;
}

export function ApiSyncToast({
  isLoading,
  syncSource,
  warning,
  error,
  onDismissed,
}: ApiSyncToastProps) {
  const [visible, setVisible] = useState(true);
  const [closing, setClosing] = useState(false);

  const isFailed = Boolean(error || warning || syncSource === 'cache');

  useEffect(() => {
    //keep toast open when still loading
    if (isLoading) {
      setVisible(true);
      setClosing(false);
      return;
    }

    //after loading finished, with fading an informing App.tsx loading has finished
    const fadeTimer = window.setTimeout(() => {
      setClosing(true);
    }, 2800);

    const removeTimer = window.setTimeout(() => {
      setVisible(false);
      onDismissed();
    }, 3200);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(removeTimer);
    };
  }, [isLoading, onDismissed]);

  if (!visible) return null;

  let statusClass = 'is-loading';
  let message = 'Loading API connection ...';

  if (!isLoading) {
    if (isFailed) {
      statusClass = 'is-warning';
      message =
        'Failed, using last stored local cache. Try connecting manually through the options screen.';
    } else {
      statusClass = 'is-success';
      message = 'API connection successfull, last update saved to local cache.';
    }
  }

  return (
    <div
      className={`api-sync-toast ${statusClass} ${closing ? 'is-closing' : ''}`}
      role="status"
      aria-live="polite"
    >
      <span className="api-sync-dot" aria-hidden="true" />
      <p className="api-sync-message">{message}</p>
    </div>
  );
}
