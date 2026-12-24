// Flip to true in the morning to restore the Games tab, library, and screensaver posters.
export const SHOW_GAMES_TAB = false;

const ALL_HOME_TAB_KEYS = ["family-tab", "home-tab", "track-tab", "games-tab"] as const;

export const HOME_TAB_KEYS: readonly (typeof ALL_HOME_TAB_KEYS)[number][] = SHOW_GAMES_TAB
  ? ALL_HOME_TAB_KEYS
  : ALL_HOME_TAB_KEYS.filter((key) => key !== "games-tab");
