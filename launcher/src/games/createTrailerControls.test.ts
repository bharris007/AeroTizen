import { afterEach, expect, test, vi } from "vitest";

import { PLAYER_SPLASH_FADE_MS, PLAYER_SPLASH_FALLBACK_MS } from "../shared/player/createPlayerSplash";

import { createTrailerControls } from "./createTrailerControls";

afterEach(() => {
  vi.useRealTimers();
});

test("opening a trailer keeps the DadTube helper URL, and a missing id never opens a frame", () => {
  const trailer = createTrailerControls();
  trailer.open("nope");
  expect(trailer.isOpen()).toBe(false);
  expect(trailer.state.getSnapshot().url).toBeNull();
  trailer.open("dQw4w9WgXcQ");
  expect(trailer.isOpen()).toBe(true);
  expect(trailer.state.getSnapshot()).toMatchObject({
    open: true,
    splash: "loading",
    videoId: "dQw4w9WgXcQ",
    url: "https://dadtube.vercel.app/trailer?v=1&id=dQw4w9WgXcQ",
  });
  trailer.close();
  expect(trailer.isOpen()).toBe(false);
  trailer.dispose();
});

test("opening Wakebreak shows its poster splash until the helper reports playing", () => {
  vi.useFakeTimers();
  const trailer = createTrailerControls();
  trailer.open("tzX2x-EAsEE");
  expect(trailer.state.getSnapshot()).toMatchObject({
    poster: "assets/games/wakebreak.png",
    splash: "loading",
  });
  trailer.pagePlaying();
  expect(trailer.state.getSnapshot().splash).toBe("fading");
  vi.advanceTimersByTime(PLAYER_SPLASH_FADE_MS);
  expect(trailer.state.getSnapshot().splash).toBe("hidden");
  trailer.dispose();
});

test("the trailer splash fades after the fallback timeout if playing never arrives", () => {
  vi.useFakeTimers();
  const trailer = createTrailerControls();
  trailer.open("PdT2prbcgBg");
  expect(trailer.state.getSnapshot().poster).toBe("assets/games/moonshot.png");
  vi.advanceTimersByTime(PLAYER_SPLASH_FALLBACK_MS);
  expect(trailer.state.getSnapshot().splash).toBe("fading");
  trailer.close();
  expect(trailer.state.getSnapshot()).toMatchObject({ open: false, splash: "hidden" });
  vi.advanceTimersByTime(PLAYER_SPLASH_FADE_MS);
  expect(trailer.state.getSnapshot().splash).toBe("hidden");
  trailer.dispose();
});
