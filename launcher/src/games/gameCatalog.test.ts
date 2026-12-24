import { expect, test } from "vitest";

import { GAME_IDS, gameById, gameByYoutubeVideoId, gameIdFromSlide, gameKey, GAMES, gameSlideId } from "./gameCatalog";

test("the games library keeps Bryan's posters in console order", () => {
  expect(GAMES.map((game) => game.id)).toEqual(["wakebreak", "moonshot", "moon-aliens", "island-run", "rebound-king"]);
  expect(GAMES.map((game) => game.titleKey)).toEqual([
    "games.wakebreak",
    "games.moonshot",
    "games.moonAliens",
    "games.islandRun",
    "games.reboundKing",
  ]);
  expect(GAME_IDS).toEqual(["wakebreak", "moonshot", "moon-aliens", "island-run", "rebound-king"]);
  expect(GAMES.map((game) => game.youtubeVideoId)).toEqual([
    "tzX2x-EAsEE",
    "PdT2prbcgBg",
    "PemsImW0XlE",
    "fwLAJE0EkzU",
    "gKqB7yz0LiM",
  ]);
  for (const game of GAMES) {
    expect(game.poster).toBe("assets/games/" + game.id + ".png");
    expect(gameById(game.id)).toBe(game);
    if (game.youtubeVideoId) {
      expect(gameByYoutubeVideoId(game.youtubeVideoId)).toBe(game);
    }
    expect(gameIdFromSlide(gameSlideId(game.id))).toBe(game.id);
    expect(gameKey(game.id)).toBe("game:" + game.id);
  }
});
