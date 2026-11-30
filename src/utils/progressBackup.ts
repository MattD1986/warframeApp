import { UserProgressFile, UserProgressMap } from '../types/warframe';

export interface ProgressBackupPayload {
  version: number;
  exportedAt: string;
  owned: UserProgressMap;
}

/**
 * Triggers a JSON download of the user's current progression.
 */
export function exportProgressToJsonFile(owned: UserProgressMap): void {
  const payload: ProgressBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    owned,
  };

  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const dateStamp = new Date().toISOString().slice(0, 10);
  const link = document.createElement('a');
  link.href = url;
  link.download = `warframe-prime-progress-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

/**
 * Reads and validates an imported backup file (supports both exported backup files
 * and raw `user-progress.json` files from AppLocalData).
 */
export async function parseProgressBackupFile(
  file: File,
): Promise<UserProgressMap> {
  const text = await file.text();
  let parsed: unknown;

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('The selected file is not valid JSON.');
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Invalid backup file format.');
  }

  const candidate = parsed as Partial<UserProgressFile & ProgressBackupPayload>;

  if (
    !candidate.owned ||
    typeof candidate.owned !== 'object' ||
    Array.isArray(candidate.owned)
  ) {
    throw new Error('Backup file is missing valid "owned" progression data.');
  }

  // Light sanity check on entries so malformed objects don't corrupt state
  const sanitizedOwned: UserProgressMap = {};
  for (const [itemKey, parts] of Object.entries(candidate.owned)) {
    if (!parts || typeof parts !== 'object' || Array.isArray(parts)) continue;

    const cleanParts: Record<string, number> = {};
    for (const [partKey, count] of Object.entries(parts)) {
      if (typeof count === 'number' && Number.isFinite(count) && count >= 0) {
        cleanParts[partKey] = Math.floor(count);
      }
    }
    sanitizedOwned[itemKey] = cleanParts;
  }

  return sanitizedOwned;
}
