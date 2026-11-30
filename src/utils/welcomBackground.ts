const backgroundModules = import.meta.glob<string>(
  '../assets/*.{png,jpg,jpeg,webp,PNG,JPG,JPEG,WEBP}',
  {
    eager: true,
    import: 'default',
  },
);

export const WELCOME_BACKGROUNDS: string[] = Object.values(
  backgroundModules,
).filter(
  (src): src is string => typeof src === 'string' && src.trim().length > 0,
);

export function pickRandomWelcomeBackground(excludeUrl?: string): string | undefined {
  if (WELCOME_BACKGROUNDS.length === 0) return undefined;
  if (WELCOME_BACKGROUNDS.length === 1) return WELCOME_BACKGROUNDS[0];

  const candidates = excludeUrl
    ? WELCOME_BACKGROUNDS.filter((url) => url != excludeUrl) : WELCOME_BACKGROUNDS;
  
  const pool = candidates.length > 0 ? candidates : WELCOME_BACKGROUNDS;
  const randomIndex = Math.floor(Math.random() * pool.length);
  return pool[randomIndex]
}

export interface BackgroundSettings {
  isStatic: boolean;
  intervalSeconds: number;
}

const BG_SETTINGS_KEY = 'warframe-tracker:bg-settings';

export function loadBackgroundSettings(): BackgroundSettings {
  try {
    const raw = localStorage.getItem(BG_SETTINGS_KEY)
    if (!raw) return { isStatic: false, intervalSeconds: 60 };
    const parsed = JSON.parse(raw) as Partial<BackgroundSettings>;
    const seconds =
      typeof parsed.intervalSeconds === 'number' &&
        Number.isFinite(parsed.intervalSeconds) &&
        parsed.intervalSeconds >= 10
        ? Math.floor(parsed.intervalSeconds)
        : 60;
    
    return {
      isStatic: Boolean(parsed.isStatic),
      intervalSeconds: seconds,
    }
  } catch {
    return { isStatic: false, intervalSeconds: 60 };
  }
}

export function saveBackgroundSettings(settings: BackgroundSettings): void {
  localStorage.setItem(BG_SETTINGS_KEY, JSON.stringify(settings))
}
