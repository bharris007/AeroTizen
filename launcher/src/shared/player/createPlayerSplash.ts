export type PlayerSplashPhase = "fading" | "hidden" | "loading";

// Keep the splash up until the helper reports playing, then fade it out. The fallback
// stops a missed event from leaving the overlay on screen forever.
export const PLAYER_SPLASH_FALLBACK_MS = 12000;
export const PLAYER_SPLASH_FADE_MS = 250;

export interface PlayerSplash {
  hide(): void;
  reveal(): void;
  show(): void;
}

export const createPlayerSplash = (onPhase: (phase: PlayerSplashPhase) => void): PlayerSplash => {
  let phase: PlayerSplashPhase = "hidden";
  let fallbackTimer: number | null = null;
  let fadeTimer: number | null = null;

  const setPhase = (next: PlayerSplashPhase) => {
    if (phase === next) {
      return;
    }
    phase = next;
    onPhase(next);
  };

  const clearTimers = () => {
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    if (fadeTimer !== null) {
      window.clearTimeout(fadeTimer);
      fadeTimer = null;
    }
  };

  const hide = () => {
    clearTimers();
    setPhase("hidden");
  };

  const reveal = () => {
    if (phase !== "loading") {
      return;
    }
    if (fallbackTimer !== null) {
      window.clearTimeout(fallbackTimer);
      fallbackTimer = null;
    }
    setPhase("fading");
    fadeTimer = window.setTimeout(() => {
      fadeTimer = null;
      setPhase("hidden");
    }, PLAYER_SPLASH_FADE_MS);
  };

  const show = () => {
    clearTimers();
    setPhase("loading");
    fallbackTimer = window.setTimeout(() => {
      fallbackTimer = null;
      reveal();
    }, PLAYER_SPLASH_FALLBACK_MS);
  };

  return { hide, reveal, show };
};
