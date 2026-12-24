import type { MessageKey } from "../shared/i18n/catalogues";

export interface GameEntry {
  readonly id: string;
  readonly poster: string;
  readonly titleKey: MessageKey;
  readonly youtubeVideoId: string | null;
}

// Console library order. A null youtubeVideoId keeps the Trailer coming soon toast.
export const GAMES: readonly GameEntry[] = [
  { id: "wakebreak", poster: "assets/games/wakebreak.png", titleKey: "games.wakebreak", youtubeVideoId: "tzX2x-EAsEE" },
  { id: "moonshot", poster: "assets/games/moonshot.png", titleKey: "games.moonshot", youtubeVideoId: "PdT2prbcgBg" },
  {
    id: "moon-aliens",
    poster: "assets/games/moon-aliens.png",
    titleKey: "games.moonAliens",
    youtubeVideoId: "PemsImW0XlE",
  },
  {
    id: "island-run",
    poster: "assets/games/island-run.png",
    titleKey: "games.islandRun",
    youtubeVideoId: "fwLAJE0EkzU",
  },
  {
    id: "rebound-king",
    poster: "assets/games/rebound-king.png",
    titleKey: "games.reboundKing",
    youtubeVideoId: "gKqB7yz0LiM",
  },
];

export const GAME_IDS: readonly string[] = GAMES.map((game) => game.id);
export const GAME_KEY_PREFIX = "game:";
export const GAME_SLIDE_PREFIX = "game-";

export const gameKey = (id: string) => GAME_KEY_PREFIX + id;
export const gameSlideId = (id: string) => GAME_SLIDE_PREFIX + id;

export const gameById = (id: string) => GAMES.find((game) => game.id === id);

export const gameByYoutubeVideoId = (youtubeVideoId: string) =>
  GAMES.find((game) => game.youtubeVideoId === youtubeVideoId);

export const gameIdFromKey = (key: string) =>
  key.startsWith(GAME_KEY_PREFIX) ? key.slice(GAME_KEY_PREFIX.length) : null;

export const gameIdFromSlide = (slide: string) =>
  slide.startsWith(GAME_SLIDE_PREFIX) ? slide.slice(GAME_SLIDE_PREFIX.length) : null;
