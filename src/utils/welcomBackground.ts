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

export function pickRandomWelcomeBackground(): string | undefined {
  if (WELCOME_BACKGROUNDS.length === 0) return undefined;
  const randomIndex = Math.floor(Math.random() * WELCOME_BACKGROUNDS.length);
  return WELCOME_BACKGROUNDS[randomIndex];
}
