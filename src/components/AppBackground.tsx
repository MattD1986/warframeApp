import { useEffect, useState, type CSSProperties } from "react";
import { BackgroundSettings, pickRandomWelcomeBackground, } from "../utils/welcomBackground";

interface AppBackgroundProps {
    settings: BackgroundSettings
}

export function AppBackground({ settings }: AppBackgroundProps) {
    const [backgroundUrl, setBackgroundUrl] = useState<string | undefined>(() =>
        pickRandomWelcomeBackground(),
    );

    useEffect(() => {
        if (settings.isStatic) return;

        const ms = Math.max(5, settings.intervalSeconds) * 1000;
        const timer = window.setInterval(() => {
            setBackgroundUrl((prev) => pickRandomWelcomeBackground(prev));
        }, ms);

        return () => window.clearInterval(timer);
    }, [settings.isStatic, settings.intervalSeconds]);

    const bgStyle: CSSProperties | undefined = backgroundUrl
        ? ({ '--app-bg-image': `url('${backgroundUrl}')` } as CSSProperties)
        : undefined;
    
    return <div className="app-bg-layer" style={bgStyle} aria-hidden="true" />;
}