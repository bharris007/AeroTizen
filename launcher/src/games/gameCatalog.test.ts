import { expect, test } from "vitest";

import {
  GAME_IDS,
  gameById,
  gameByYoutubeVideoId,
  gameComingSoon,
  gameIdFromSlide,
  gameKey,
  gameMissingTrailerToast,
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
    "captain-black-feather",
    "willow-puppy-world",
  ]);
  expect(GAMES.map((game) => game.titleKey)).toEqual([
    "games.wakebreak",
    "games.moonshot",
    "games.moonAliens",
    "games.islandRun",
    "games.reboundKing",
    "games.questOfTheFullSend",
    "games.captainBlackFeather",
    "games.willowPuppyWorld",
  ]);
  expect(GAME_IDS).toEqual([
    "wakebreak",
    "moonshot",
    "moon-aliens",
    "island-run",
    "rebound-king",
    "quest-of-the-full-send",
    "captain-black-feather",
    "willow-puppy-world",
  ]);
  expect(GAMES.map((game) => game.youtubeVideoId)).toEqual([
    "tzX2x-EAsEE",
    "PdT2prbcgBg",
    "kdzLyWEC_cs",
    "Y6OLKKtkons",
    "gKqB7yz0LiM",
    null,
    null,
    null,
  ]);
  for (const game of GAMES) {
    expect(game.poster).toBe("assets/games/" + game.id + ".png");
    expect(gameById(game.id)).toBe(game);
    if (game.youtubeVideoId) {
      expect(gameByYoutubeVideoId(game.youtubeVideoId)).toBe(game);
    }
    expect(gameComingSoon(game)).toBe(game.id === "quest-of-the-full-send");
    expect(gameIdFromSlide(gameSlideId(game.id))).toBe(game.id);
    expect(gameKey(game.id)).toBe("game:" + game.id);
  }
});

test("a live game without a trailer is not Coming Soon", () => {
  const quest = gameById("quest-of-the-full-send");
  const captain = gameById("captain-black-feather");
  const willow = gameById("willow-puppy-world");
  expect(quest && gameComingSoon(quest)).toBe(true);
  expect(captain && gameComingSoon(captain)).toBe(false);
  expect(willow && gameComingSoon(willow)).toBe(false);
  expect(gameMissingTrailerToast(quest)).toBe("games.trailerComingSoon");
  expect(gameMissingTrailerToast(captain)).toBe("games.liveTrailerComingSoon");
  expect(gameMissingTrailerToast(willow)).toBe("games.liveTrailerComingSoon");
});
