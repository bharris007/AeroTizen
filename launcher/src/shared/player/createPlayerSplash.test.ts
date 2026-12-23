import { afterEach, expect, test, vi } from "vitest";

import { createPlayerSplash, PLAYER_SPLASH_FADE_MS, PLAYER_SPLASH_FALLBACK_MS } from "./createPlayerSplash";

afterEach(() => {
  vi.useRealTimers();
});

test("the splash stays loading until playing, then fades out", () => {
  vi.useFakeTimers();
  const phases: string[] = [];
  const splash = createPlayerSplash((phase) => phases.push(phase));
  splash.show();
  expect(phases).toEqual(["loading"]);
  splash.reveal();
  expect(phases).toEqual(["loading", "fading"]);
  vi.advanceTimersByTime(PLAYER_SPLASH_FADE_MS);
  expect(phases).toEqual(["loading", "fading", "hidden"]);
});

test("a missed playing event still fades the splash after the fallback timeout", () => {
  vi.useFakeTimers();
  const phases: string[] = [];
  const splash = createPlayerSplash((phase) => phases.push(phase));
  splash.show();
  vi.advanceTimersByTime(PLAYER_SPLASH_FALLBACK_MS - 1);
  expect(phases).toEqual(["loading"]);
  vi.advanceTimersByTime(1);
  expect(phases).toEqual(["loading", "fading"]);
  vi.advanceTimersByTime(PLAYER_SPLASH_FADE_MS);
  expect(phases).toEqual(["loading", "fading", "hidden"]);
});

test("hiding the splash cancels the fallback and fade timers", () => {
  vi.useFakeTimers();
  const phases: string[] = [];
  const splash = createPlayerSplash((phase) => phases.push(phase));
  splash.show();
  splash.hide();
  expect(phases).toEqual(["loading", "hidden"]);
  vi.advanceTimersByTime(PLAYER_SPLASH_FALLBACK_MS + PLAYER_SPLASH_FADE_MS);
  expect(phases).toEqual(["loading", "hidden"]);
});
