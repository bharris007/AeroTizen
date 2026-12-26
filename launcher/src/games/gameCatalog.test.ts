import { expect, test } from "vitest";

import {
  GAME_IDS,
  gameById,
  gameByYoutubeVideoId,
  gameComingSoon,
  gameIdFromSlide,
  gameKey,
  GAMES,
  gameSlideId,
} from "./gameCatalog";

test("the games library keeps Bryan's posters in console order", () => {
  expect(GAMES.map((game) => game.id)).toEqual([
    "wakebreak",
    "moonshot",
    "moon-aliens",
    "island-run",
    "rebound-king",
    "quest-of-the-full-send",
  ]);
  expect(GAMES.map((game) => game.titleKey)).toEqual([
    "games.wakebreak",
    "games.moonshot",
    "games.moonAliens",
    "games.islandRun",
    "games.reboundKing",
    "games.questOfTheFullSend",
  ]);
  expect(GAME_IDS).toEqual([
    "wakebreak",
    "moonshot",
    "moon-aliens",
    "island-run",
    "rebound-king",
    "quest-of-the-full-send",
  ]);
  expect(GAMES.map((game) => game.youtubeVideoId)).toEqual([
    "tzX2x-EAsEE",
    "PdT2prbcgBg",
    "kdzLyWEC_cs",
    "Y6OLKKtkons",
    "gKqB7yz0LiM",
    null,
  ]);
  for (const game of GAMES) {
    expect(game.poster).toBe("assets/games/" + game.id + ".png");
    expect(gameById(game.id)).toBe(game);
    if (game.youtubeVideoId) {
      expect(gameByYoutubeVideoId(game.youtubeVideoId)).toBe(game);
      expect(gameComingSoon(game)).toBe(false);
    } else {
      expect(gameComingSoon(game)).toBe(true);
    }
    expect(gameIdFromSlide(gameSlideId(game.id))).toBe(game.id);
    expect(gameKey(game.id)).toBe("game:" + game.id);
  }
});
