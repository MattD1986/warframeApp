export interface BaroBriefing {
  status: 'Active' | 'En Route';
  relay: string;
  expiresAtMs: number;
  isEstimated: boolean;
}

export interface WorldCycleTimer {
  id: 'cetus' | 'vallis' | 'cambion' | 'duviri';
  zone: 'Plains of Eidolon' | 'Orb Vallis' | 'Cambion Drift' | 'Duviri Spiral';
  state: string;
  expiresAtMs: number;
  isEstimated: boolean;
}

export interface WorldStateBriefing {
  baro: BaroBriefing;
  timers: WorldCycleTimer[];
  fetchedAtMs: number;
  source: 'live' | 'cache' | 'fallback';
}

const CACHE_KEY = 'warframe_tracker_worldstate_V1';
const ENDPOINT = 'https://api.warframestat.us/pc';

function parseIsoMs(value: unknown): number | null {
  if (typeof value !== 'string') return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

function readCache(): WorldStateBriefing | null {
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as WorldStateBriefing;
    if (!parsed || !Array.isArray(parsed.timers || !parsed.baro)) return null;
    return { ...parsed, source: 'cache' };
  } catch {
    return null;
  }
}

function writeCache(data: WorldStateBriefing): void {
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    //ignore
  }
}

export function getFallbackWorldState(nowMs = Date.now()): WorldStateBriefing {
  return {
    source: 'fallback',
    fetchedAtMs: nowMs,
    baro: {
      status: 'En Route',
      relay: 'Orcus Relay (Pluto)',
      expiresAtMs: nowMs + (2 * 86400 + 14 * 3600 + 22 * 60) * 1000,
      isEstimated: true,
    },
    timers: [
      {
        id: 'cetus',
        zone: 'Plains of Eidolon',
        state: 'Day',
        expiresAtMs: nowMs + 42 * 60 * 1000,
        isEstimated: true,
      },
      {
        id: 'vallis',
        zone: 'Orb Vallis',
        state: 'Cold',
        expiresAtMs: nowMs + 11 * 60 * 1000,
        isEstimated: true,
      },
      {
        id: 'cambion',
        zone: 'Cambion Drift',
        state: 'Fass',
        expiresAtMs: nowMs + 42 * 60 * 1000,
        isEstimated: true,
      },
      {
        id: 'duviri',
        zone: 'Duviri Spiral',
        state: 'Fear',
        expiresAtMs: nowMs + 78 * 60 * 1000,
        isEstimated: true,
      },
    ],
  };
}

function normalizeWorldState(
  payload: Record<string, unknown>,
  nowMs: number,
): WorldStateBriefing {
  const voidTrader = (payload.voidTrader ?? {}) as Record<string, unknown>;
  const isActive = Boolean(voidTrader.active);
  const baroExpiry =
    parseIsoMs(isActive ? voidTrader.expiry : voidTrader.activation) ??
    nowMs + 2 * 86400 * 1000;

  const cetus = (payload.cetusCycle ?? {}) as Record<string, unknown>;
  const vallis = (payload.vallisCycle ?? {}) as Record<string, unknown>;
  const cambion = (payload.cambionCycle ?? {}) as Record<string, unknown>;
  const duviri = (payload.duviriCycle ?? {}) as Record<string, unknown>;

  const timers: WorldCycleTimer[] = [
    {
      id: 'cetus',
      zone: 'Plains of Eidolon',
      state: String(cetus.state ?? (cetus.isDay ? 'Day' : 'Night')),
      expiresAtMs: parseIsoMs(cetus.expiry) ?? nowMs + 30 * 60 * 1000,
      isEstimated: !parseIsoMs(cetus.expiry),
    },
    {
      id: 'vallis',
      zone: 'Orb Vallis',
      state: String(vallis.state ?? (vallis.isWarm ? 'Warm' : 'Cold')),
      expiresAtMs: parseIsoMs(vallis.expiry) ?? nowMs + 15 * 60 * 1000,
      isEstimated: !parseIsoMs(vallis.expiry),
    },
    {
      id: 'cambion',
      zone: 'Cambion Drift',
      state: String(cambion.active ?? cambion.state ?? 'Unknown'),
      expiresAtMs: parseIsoMs(cambion.expiry) ?? nowMs + 30 * 60 * 1000,
      isEstimated: !parseIsoMs(cambion.expiry),
    },
    {
      id: 'duviri',
      zone: 'Duviri Spiral',
      state: String(duviri.state ?? 'Unknown'),
      expiresAtMs: parseIsoMs(duviri.expiry) ?? nowMs + 60 * 60 * 1000,
      isEstimated: !parseIsoMs(duviri.expiry),
    },
  ];

  const briefing: WorldStateBriefing = {
    source: 'live',
    fetchedAtMs: nowMs,
    baro: {
      status: isActive ? 'Active' : 'En Route',
      relay: String(voidTrader.location ?? 'Relay TBA'),
      expiresAtMs: baroExpiry,
      isEstimated: false,
    },
    timers,
  };

  writeCache(briefing);
  return briefing;
}

export async function fetchWorldStateBriefing(
  signal?: AbortSignal,
): Promise<WorldStateBriefing> {
  const nowMs = Date.now();
  try {
    const res = await fetch(ENDPOINT, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) {
      throw new Error(`Worldstate HTTP ${res.status}`);
    }
    const json = (await res.json()) as Record<string, unknown>;
    return normalizeWorldState(json, nowMs);
  } catch {
    return readCache() ?? getFallbackWorldState(nowMs);
  }
}

export function formatSyncPill(
  briefing: WorldStateBriefing,
  nowMs = Date.now(),
): string {
  if (briefing.source === 'live') return 'Live';
  if (briefing.source === 'fallback') return 'Offline estimate';

  const mins = Math.max(1, Math.floor((nowMs - briefing.fetchedAtMs) / 60000));
  if (mins < 60) return `Cached · ${mins}m ago`;
  const hours = Math.floor(mins / 60);
  return `Cached · ${hours}h ago`;
}