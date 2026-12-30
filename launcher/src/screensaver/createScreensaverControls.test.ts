import { afterEach, beforeEach, expect, test, vi } from "vitest";

import type { QuietTime, ScreensaverPanelId } from "../contracts/preferences";
import { GAME_IDS, gameIdFromSlide } from "../games/gameCatalog";
import { SHOW_GAMES_TAB } from "../games/showGamesTab";

import {
  createScreensaverControls,
  createScreensaverTimings,
  expandScreensaverSlides,
  interleaveGameSlides,
  nextExpandedSlide,
  nextScreensaverPanel,
  parseScreensaverTestMode,
  SCREENSAVER_EXIT_FADE_MS,
  SCREENSAVER_FADE_MS,
  SCREENSAVER_PANEL_MS,
  SCREENSAVER_PRELOAD_MS,
} from "./createScreensaverControls";
import { DEFAULT_QUIET_TIMES } from "./quietTime";
import {
  DEFAULT_SCREENSAVER_IDLE_MINUTES,
  SCREENSAVER_PANELS,
  type ScreensaverOptions,
  screensaverOptions,
} from "./screensaverSettings";

const MINUTE_MS = 60 * 1000;
const IDLE_MS = DEFAULT_SCREENSAVER_IDLE_MINUTES * MINUTE_MS;

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

const setup = ({
  blocked = () => false,
  initial = { games: GAME_IDS, idleMs: IDLE_MS, panels: SCREENSAVER_PANELS },
}: { blocked?: () => boolean; initial?: ScreensaverOptions } = {}) => {
  let options = initial;
  const controls = createScreensaverControls({
    isBlocked: blocked,
    now: () => Date.now(),
    options: () => options,
    timers: window,
    timings: createScreensaverTimings(),
  });
  return {
    controls,
    change: (next: ScreensaverOptions) => {
      options = next;
      controls.reconfigure();
    },
  };
};
const panelsSeen = (controls: ReturnType<typeof setup>["controls"]) => {
  const seen: string[] = [];
  controls.state.subscribe(() => {
    const { current, phase } = controls.state.getSnapshot();
    if (phase === "on" && seen[seen.length - 1] !== current) {
      seen.push(current);
    }
  });
  return seen;
};

test("it starts after twenty quiet minutes and not a moment before", () => {
  const { controls } = setup();
  vi.advanceTimersByTime(IDLE_MS - 1);
  expect(controls.isActive()).toBe(false);
  vi.advanceTimersByTime(1);
  expect(controls.isActive()).toBe(true);
  expect(controls.state.getSnapshot().current).toBe("weather");
  controls.dispose();
});

test("remote activity pushes the start back by a full idle period", () => {
  const { controls } = setup();
  vi.advanceTimersByTime(IDLE_MS - MINUTE_MS);
  controls.activity();
  vi.advanceTimersByTime(IDLE_MS - 1);
  expect(controls.isActive()).toBe(false);
  vi.advanceTimersByTime(1);
  expect(controls.isActive()).toBe(true);
  controls.dispose();
});

test("a video, stream or other app on screen starts the quiet wait over instead of the screensaver", () => {
  let blocked = true;
  const { controls } = setup({ blocked: () => blocked });
  vi.advanceTimersByTime(IDLE_MS);
  expect(controls.isActive()).toBe(false);
  blocked = false;
  vi.advanceTimersByTime(IDLE_MS - 1);
  expect(controls.isActive()).toBe(false);
  vi.advanceTimersByTime(1);
  expect(controls.isActive()).toBe(true);
  controls.dispose();
});

test("each panel stays about a minute and the enabled screens loop in order", () => {
  const { controls } = setup();
  const seen = panelsSeen(controls);
  vi.advanceTimersByTime(IDLE_MS);
  expect(seen).toEqual(["weather"]);
  const cycle = expandScreensaverSlides(SCREENSAVER_PANELS, 1);
  vi.advanceTimersByTime(SCREENSAVER_PANEL_MS * cycle.length + 1);
  expect(seen).toEqual([...cycle, "weather"]);
  controls.dispose();
});

test("a repeated weather slide still advances to the leftover game poster", () => {
  const slides = expandScreensaverSlides(SCREENSAVER_PANELS, 1);
  const secondWeather = slides.lastIndexOf("weather");
  expect(secondWeather).toBeGreaterThan(slides.indexOf("weather"));
  expect(nextExpandedSlide("weather", slides, secondWeather)).toBe("game-quest-of-the-full-send");
});

const adjacentGameSlides = (slides: readonly string[]) =>
  slides.some((slide, index) => {
    const next = slides[(index + 1) % slides.length];
    return gameIdFromSlide(slide) !== null && gameIdFromSlide(next) !== null;
  });

test("game posters sit between the other screensaver slides instead of in one block", () => {
  expect(expandScreensaverSlides(["weather", "calendar", "christmas", "scouts", "radar"], 1)).toEqual([
    "weather",
    "calendar",
    "christmas",
    "scouts",
    "radar",
  ]);
  expect(expandScreensaverSlides(["weather", "calendar", "christmas", "scouts", "radar", "games"], 1)).toEqual([
    "weather",
    "game-wakebreak",
    "calendar",
    "game-moonshot",
    "christmas",
    "game-moon-aliens",
    "scouts",
    "game-island-run",
    "radar",
    "game-rebound-king",
    "weather",
    "game-quest-of-the-full-send",
    "calendar",
    "game-captain-black-feather",
    "christmas",
    "game-zoomies",
  ]);
  expect(expandScreensaverSlides(["games"], 1)).toEqual([
    "game-wakebreak",
    "game-moonshot",
    "game-moon-aliens",
    "game-island-run",
    "game-rebound-king",
    "game-quest-of-the-full-send",
    "game-captain-black-feather",
    "game-zoomies",
  ]);
  expect(interleaveGameSlides(["calendar", "radar"])).toEqual([
    "calendar",
    "game-wakebreak",
    "radar",
    "game-moonshot",
    "calendar",
    "game-moon-aliens",
    "radar",
    "game-island-run",
    "calendar",
    "game-rebound-king",
    "radar",
    "game-quest-of-the-full-send",
    "calendar",
    "game-captain-black-feather",
    "radar",
    "game-zoomies",
  ]);
  expect(adjacentGameSlides(interleaveGameSlides(["calendar", "radar"]))).toBe(false);
  expect(expandScreensaverSlides(["calendar", "radar", "games"], 1, ["moonshot", "island-run"])).toEqual([
    "calendar",
    "game-moonshot",
    "radar",
    "game-island-run",
  ]);
  expect(expandScreensaverSlides(["games"], 1, ["wakebreak", "rebound-king"])).toEqual([
    "game-wakebreak",
    "game-rebound-king",
  ]);
});

test("two non-game panels and every enabled game keep rotating through every poster", () => {
  const { controls } = setup({
    initial: {
      games: GAME_IDS,
      idleMs: IDLE_MS,
      panels: ["calendar", "radar", "games"],
    },
  });
  const seen = panelsSeen(controls);
  const cycle = expandScreensaverSlides(["calendar", "radar", "games"], 1);
  vi.advanceTimersByTime(IDLE_MS + SCREENSAVER_PANEL_MS * cycle.length + 1);
  expect(seen).toEqual([...cycle, "calendar"]);
  expect(seen).toContain("game-moon-aliens");
  expect(seen).toContain("game-island-run");
  expect(seen).toContain("game-rebound-king");
  expect(adjacentGameSlides(seen)).toBe(false);
  controls.dispose();
});

test("the next panel is built hidden first, then fades in over the one on screen", () => {
  const { controls } = setup();
  vi.advanceTimersByTime(IDLE_MS);
  const preloadAt = SCREENSAVER_PANEL_MS - SCREENSAVER_FADE_MS - SCREENSAVER_PRELOAD_MS;
  vi.advanceTimersByTime(preloadAt - 1);
  expect(controls.state.getSnapshot().incoming).toBeNull();
  vi.advanceTimersByTime(1);
  expect(controls.state.getSnapshot()).toMatchObject({
    blending: false,
    current: "weather",
    incoming: "game-wakebreak",
  });
  vi.advanceTimersByTime(SCREENSAVER_PRELOAD_MS);
  expect(controls.state.getSnapshot()).toMatchObject({
    blending: true,
    current: "weather",
    incoming: "game-wakebreak",
  });
  vi.advanceTimersByTime(SCREENSAVER_FADE_MS);
  expect(controls.state.getSnapshot()).toMatchObject({ blending: false, current: "game-wakebreak", incoming: null });
  controls.dispose();
});

test("waking fades out, then goes quiet and counts a new idle period from the wake", () => {
  const { controls } = setup();
  vi.advanceTimersByTime(IDLE_MS + SCREENSAVER_PANEL_MS * 2);
  expect(controls.wake()).toBe(true);
  expect(controls.isActive()).toBe(false);
  expect(controls.state.getSnapshot().phase).toBe("leaving");
  expect(controls.wake()).toBe(false);
  vi.advanceTimersByTime(SCREENSAVER_EXIT_FADE_MS);
  expect(controls.state.getSnapshot().phase).toBe("off");
  vi.advanceTimersByTime(IDLE_MS - SCREENSAVER_EXIT_FADE_MS - 1);
  expect(controls.state.getSnapshot().phase).toBe("off");
  vi.advanceTimersByTime(1);
  expect(controls.state.getSnapshot()).toMatchObject({ current: "weather", phase: "on" });
  controls.dispose();
});

test("it steps aside if something takes the screen while it is showing", () => {
  let blocked = false;
  const { controls } = setup({ blocked: () => blocked });
  vi.advanceTimersByTime(IDLE_MS);
  blocked = true;
  vi.advanceTimersByTime(SCREENSAVER_PANEL_MS);
  expect(controls.isActive()).toBe(false);
  controls.dispose();
});

test("two scouts become two trail slides inside the same rotation", () => {
  const controls = createScreensaverControls({
    isBlocked: () => false,
    now: () => Date.now(),
    options: () => ({ games: GAME_IDS, idleMs: IDLE_MS, panels: ["calendar", "scouts", "radar"] }),
    scoutsSlideCount: () => 2,
    timers: window,
    timings: createScreensaverTimings(),
  });
  const seen = panelsSeen(controls);
  vi.advanceTimersByTime(IDLE_MS + SCREENSAVER_PANEL_MS * 4 + 1);
  expect(seen).toEqual(["calendar", "scouts-0", "scouts-1", "radar", "calendar"]);
  expect(expandScreensaverSlides(["scouts"], 1)).toEqual(["scouts"]);
  controls.dispose();
});

test("only the chosen panels are shown, in rotation order", () => {
  const panels: ScreensaverPanelId[] = ["calendar", "scouts", "radar"];
  const { controls } = setup({ initial: { games: GAME_IDS, idleMs: IDLE_MS, panels } });
  const seen = panelsSeen(controls);
  vi.advanceTimersByTime(IDLE_MS + SCREENSAVER_PANEL_MS * 3 + 1);
  expect(seen).toEqual(["calendar", "scouts", "radar", "calendar"]);
  controls.dispose();
});

test("a single chosen panel just stays up", () => {
  const { controls } = setup({ initial: { games: GAME_IDS, idleMs: IDLE_MS, panels: ["radar"] } });
  vi.advanceTimersByTime(IDLE_MS + SCREENSAVER_PANEL_MS * 3);
  expect(controls.state.getSnapshot()).toMatchObject({ current: "radar", incoming: null, phase: "on" });
  controls.dispose();
});

test("with no panel chosen, or the idle time off, it never starts", () => {
  const none = setup({ initial: { games: GAME_IDS, idleMs: IDLE_MS, panels: [] } });
  const off = setup({ initial: { games: GAME_IDS, idleMs: 0, panels: SCREENSAVER_PANELS } });
  const noGames = setup({ initial: { games: [], idleMs: IDLE_MS, panels: ["games"] } });
  vi.advanceTimersByTime(IDLE_MS * 3);
  expect(none.controls.isActive()).toBe(false);
  expect(off.controls.isActive()).toBe(false);
  expect(noGames.controls.isActive()).toBe(false);
  expect(vi.getTimerCount()).toBe(0);
  none.controls.dispose();
  off.controls.dispose();
  noGames.controls.dispose();
});

test("changing the settings re-aims the wait: a shorter time, then turning it off", () => {
  const { change, controls } = setup();
  vi.advanceTimersByTime(MINUTE_MS * 4);
  change({ games: GAME_IDS, idleMs: 5 * MINUTE_MS, panels: SCREENSAVER_PANELS });
  vi.advanceTimersByTime(MINUTE_MS - 1);
  expect(controls.isActive()).toBe(false);
  vi.advanceTimersByTime(1);
  expect(controls.isActive()).toBe(true);
  controls.wake();
  vi.advanceTimersByTime(SCREENSAVER_EXIT_FADE_MS);
  change({ games: GAME_IDS, idleMs: 0, panels: SCREENSAVER_PANELS });
  vi.advanceTimersByTime(IDLE_MS * 2);
  expect(controls.isActive()).toBe(false);
  controls.dispose();
});

test("unchecking the panel on screen moves on to a chosen one at the next change", () => {
  const { change, controls } = setup();
  vi.advanceTimersByTime(IDLE_MS);
  change({ games: GAME_IDS, idleMs: IDLE_MS, panels: ["scouts", "radar"] });
  vi.advanceTimersByTime(SCREENSAVER_PANEL_MS);
  expect(controls.state.getSnapshot()).toMatchObject({ current: "scouts", phase: "on" });
  controls.dispose();
});

test("panel order wraps, skipping any that are not chosen", () => {
  expect(nextScreensaverPanel("radar")).toBe("games");
  expect(nextScreensaverPanel("games")).toBe("weather");
  expect(nextScreensaverPanel("weather")).toBe("calendar");
  expect(nextScreensaverPanel("scouts", ["weather", "calendar"])).toBe("weather");
  expect(nextScreensaverPanel("calendar", ["calendar"])).toBe("calendar");
});

test("the saved settings become the options; test mode overrides the idle time", () => {
  const saved = { screensaverIdleMinutes: 10, screensaverPanels: ["radar", "weather"] satisfies ScreensaverPanelId[] };
  expect(screensaverOptions(saved)).toEqual({
    games: [...GAME_IDS],
    idleMs: 10 * MINUTE_MS,
    panels: ["weather", "radar"],
    quietTimes: [],
  });
  expect(screensaverOptions({ screensaverIdleMinutes: 10, screensaverPanels: ["games", "weather"] }).panels).toEqual(
    SHOW_GAMES_TAB ? ["weather", "games"] : ["weather"],
  );
  expect(
    screensaverOptions({
      screensaverGames: ["rebound-king", "bogus", "wakebreak"],
      screensaverIdleMinutes: 10,
      screensaverPanels: ["games"],
    }).games,
  ).toEqual(["wakebreak", "rebound-king"]);
  expect(screensaverOptions(saved, 3000).idleMs).toBe(3000);
  const quietTimes = [{ id: "night", enabled: true, days: "everyday" as const, startHour: 22, endHour: 6 }];
  expect(screensaverOptions({ ...saved, quietTimes }).quietTimes).toEqual(quietTimes);
});

const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute, 0, 0);
const withQuiet = (quietTimes: readonly QuietTime[], idleMs = 5 * MINUTE_MS): ScreensaverOptions => ({
  games: GAME_IDS,
  idleMs,
  panels: ["weather"],
  quietTimes,
});

test("quiet time holds the screensaver, then lets it start once the window ends", () => {
  vi.setSystemTime(at(14, 7, 10));
  const { controls } = setup({ initial: withQuiet(DEFAULT_QUIET_TIMES) });
  vi.advanceTimersByTime(5 * MINUTE_MS);
  expect(controls.isActive()).toBe(false);
  vi.advanceTimersByTime(45 * MINUTE_MS);
  expect(controls.isActive()).toBe(true);
  controls.dispose();
});

test("the same weekday window does not hold the screensaver on a weekend morning", () => {
  vi.setSystemTime(at(12, 7, 10));
  const { controls } = setup({ initial: withQuiet(DEFAULT_QUIET_TIMES) });
  vi.advanceTimersByTime(5 * MINUTE_MS - 1);
  expect(controls.isActive()).toBe(false);
  vi.advanceTimersByTime(1);
  expect(controls.isActive()).toBe(true);
  controls.dispose();
});

test("a disabled quiet window and a second window are judged separately", () => {
  const rules: QuietTime[] = [
    { id: "morning", enabled: false, days: "weekdays", startHour: 7, endHour: 8 },
    { id: "evening", enabled: true, days: "everyday", startHour: 21, endHour: 22 },
  ];
  vi.setSystemTime(at(14, 7, 10));
  const morning = setup({ initial: withQuiet(rules) });
  vi.advanceTimersByTime(5 * MINUTE_MS);
  expect(morning.controls.isActive()).toBe(true);
  morning.controls.dispose();

  vi.setSystemTime(at(12, 21, 10));
  const evening = setup({ initial: withQuiet(rules) });
  vi.advanceTimersByTime(5 * MINUTE_MS);
  expect(evening.controls.isActive()).toBe(false);
  vi.advanceTimersByTime(45 * MINUTE_MS);
  expect(evening.controls.isActive()).toBe(true);
  evening.controls.dispose();
});

test("an overnight window holds Friday night and lets go at Saturday midnight", () => {
  const overnight: QuietTime[] = [{ id: "night", enabled: true, days: "weekdays", startHour: 22, endHour: 6 }];
  vi.setSystemTime(at(18, 23, 0));
  const { controls } = setup({ initial: withQuiet(overnight) });
  vi.advanceTimersByTime(5 * MINUTE_MS);
  expect(controls.isActive()).toBe(false);
  vi.advanceTimersByTime(55 * MINUTE_MS);
  expect(controls.isActive()).toBe(true);
  controls.dispose();
});

test("quiet time sends an active screensaver back to the launcher and keeps it there", () => {
  vi.setSystemTime(at(14, 6, 40));
  const { controls } = setup({ initial: withQuiet(DEFAULT_QUIET_TIMES) });
  vi.advanceTimersByTime(5 * MINUTE_MS);
  expect(controls.isActive()).toBe(true);
  vi.advanceTimersByTime(15 * MINUTE_MS);
  expect(controls.isActive()).toBe(false);
  expect(controls.state.getSnapshot().phase).toBe("leaving");
  vi.advanceTimersByTime(SCREENSAVER_EXIT_FADE_MS);
  expect(controls.state.getSnapshot().phase).toBe("off");
  vi.advanceTimersByTime(10 * MINUTE_MS);
  expect(controls.isActive()).toBe(false);
  controls.dispose();
});

test("turning on a quiet window that covers now leaves the screensaver immediately", () => {
  vi.setSystemTime(at(14, 7, 30));
  const { change, controls } = setup({ initial: withQuiet([]) });
  vi.advanceTimersByTime(5 * MINUTE_MS);
  expect(controls.isActive()).toBe(true);
  change(withQuiet(DEFAULT_QUIET_TIMES));
  expect(controls.isActive()).toBe(false);
  vi.advanceTimersByTime(SCREENSAVER_EXIT_FADE_MS);
  expect(controls.state.getSnapshot().phase).toBe("off");
  controls.dispose();
});

test("test mode: the idle and panel seconds come from the address, with the fades kept to a quarter of a short panel", () => {
  expect(parseScreensaverTestMode("")).toEqual({ idleMs: undefined, panelMs: undefined });
  const quick = parseScreensaverTestMode("?screensaverIdle=10&screensaverPanel=8");
  expect(quick).toEqual({ idleMs: 10_000, panelMs: 8000 });
  expect(createScreensaverTimings(quick.panelMs)).toEqual({ fadeMs: 1500, panelMs: 8000, preloadMs: 2000 });
  expect(parseScreensaverTestMode("?screensaverIdle=0&screensaverPanel=abc")).toEqual({
    idleMs: undefined,
    panelMs: undefined,
  });
});
