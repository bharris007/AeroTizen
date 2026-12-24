import type { QuietTime, ScreensaverPanelId } from "../contracts/preferences";
import { GAME_IDS } from "../games/gameCatalog";
import { SHOW_GAMES_TAB } from "../games/showGamesTab";

// Rotation order. Settings keep the enabled ones in this order.
export const SCREENSAVER_PANELS: readonly ScreensaverPanelId[] = [
  "weather",
  "calendar",
  "christmas",
  "scouts",
  "radar",
  "games",
];

// Minutes with no remote input before it starts; 0 turns the screensaver off.
export const SCREENSAVER_OFF_MINUTES = 0;
export const SCREENSAVER_IDLE_CHOICES_MINUTES: readonly number[] = [SCREENSAVER_OFF_MINUTES, 5, 10, 15, 20, 30, 60];
export const DEFAULT_SCREENSAVER_IDLE_MINUTES = 20;

const MINUTE_MS = 60 * 1000;

// What the screensaver needs from the saved settings: how long to wait (0 = never) and which
// screens to rotate through. With no screen chosen there is nothing to show, so it stays off.
export interface ScreensaverOptions {
  readonly games: readonly string[];
  readonly idleMs: number;
  readonly panels: readonly ScreensaverPanelId[];
  readonly quietTimes?: readonly QuietTime[];
}

export const screensaverOptions = (
  settings: {
    readonly quietTimes?: readonly QuietTime[];
    readonly screensaverGames?: readonly string[];
    readonly screensaverIdleMinutes: number;
    readonly screensaverPanels: readonly ScreensaverPanelId[];
  },
  testIdleMs?: number,
): ScreensaverOptions => {
  const panels = SCREENSAVER_PANELS.filter(
    (panel) => settings.screensaverPanels.includes(panel) && (SHOW_GAMES_TAB || panel !== "games"),
  );
  const savedGames = settings.screensaverGames;
  return {
    games: GAME_IDS.filter((id) => (savedGames ?? GAME_IDS).includes(id)),
    idleMs: testIdleMs ?? settings.screensaverIdleMinutes * MINUTE_MS,
    panels,
    quietTimes: settings.quietTimes ?? [],
  };
};

// Games only count when at least one poster is still selected. Other panels always have a slide.
export const screensaverHasSlides = ({ games, panels }: Pick<ScreensaverOptions, "games" | "panels">) =>
  panels.some((panel) => panel !== "games") || (panels.includes("games") && games.length > 0);

export const isScreensaverEnabled = (options: ScreensaverOptions) =>
  options.idleMs > 0 && screensaverHasSlides(options);
