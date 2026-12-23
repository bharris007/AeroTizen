import type { ScreensaverPanelId } from "../contracts/preferences";
import { GAME_IDS, gameIdFromSlide, gameSlideId } from "../games/gameCatalog";
import { createStore, type Store } from "../shared/state/createStore";

import { isInQuietTime, msUntilNextHour } from "./quietTime";
import { isScreensaverEnabled, SCREENSAVER_PANELS, type ScreensaverOptions } from "./screensaverSettings";

export type ScreensaverPanel = ScreensaverPanelId | `scouts-${number}` | `game-${string}`;

const SCOUTS_SLIDE = /^scouts-(\d+)$/;

export const scoutsSlideIndex = (slide: string): number | null => {
  if (slide === "scouts") {
    return 0;
  }
  const match = SCOUTS_SLIDE.exec(slide);
  return match ? Number(match[1]) : null;
};

const expandBaseSlides = (panels: readonly ScreensaverPanelId[], scoutsCount: number): ScreensaverPanel[] => {
  const count = Math.max(1, Math.floor(scoutsCount));
  const slides: ScreensaverPanel[] = [];
  for (const panel of panels) {
    if (panel === "games") {
      continue;
    }
    if (panel !== "scouts") {
      slides.push(panel);
      continue;
    }
    if (count === 1) {
      slides.push("scouts");
      continue;
    }
    for (let index = 0; index < count; index += 1) {
      slides.push(`scouts-${index}`);
    }
  }
  return slides;
};

const greatestCommonDivisor = (left: number, right: number): number => {
  let a = Math.abs(left);
  let b = Math.abs(right);
  while (b !== 0) {
    const remainder = a % b;
    a = b;
    b = remainder;
  }
  return a;
};

const leastCommonMultiple = (left: number, right: number): number =>
  left === 0 || right === 0 ? 0 : (left / greatestCommonDivisor(left, right)) * right;

// Alternate one non-game slide with one game poster, cycling each list on its own.
// The cycle length is the LCM of the two lists, so leftover posters never pile up at the end.
export const interleaveGameSlides = (
  slides: readonly ScreensaverPanel[],
  gameIds: readonly string[] = GAME_IDS,
): readonly ScreensaverPanel[] => {
  const games = gameIds.map((id) => gameSlideId(id) as ScreensaverPanel);
  if (games.length === 0) {
    return slides;
  }
  if (slides.length === 0) {
    return games;
  }
  const pairs = leastCommonMultiple(slides.length, games.length);
  const mixed: ScreensaverPanel[] = [];
  for (let index = 0; index < pairs; index += 1) {
    mixed.push(slides[index % slides.length]);
    mixed.push(games[index % games.length]);
  }
  return mixed;
};

// One full-screen trail slide per scout. A single scout keeps the plain "scouts" id.
// Game posters, when enabled, sit between those slides rather than in one block.
export const expandScreensaverSlides = (
  panels: readonly ScreensaverPanelId[],
  scoutsCount: number,
  gameIds: readonly string[] = GAME_IDS,
): readonly ScreensaverPanel[] => {
  const slides = expandBaseSlides(panels, scoutsCount);
  return panels.includes("games") ? interleaveGameSlides(slides, gameIds) : slides;
};

export const nextExpandedSlideIndex = (index: number, slides: readonly ScreensaverPanel[]): number =>
  slides.length === 0 ? 0 : (index + 1) % slides.length;

export const nextExpandedSlide = (
  current: ScreensaverPanel,
  slides: readonly ScreensaverPanel[],
  currentIndex?: number,
): ScreensaverPanel => {
  if (slides.length === 0) {
    return current;
  }
  if (currentIndex !== undefined && slides[currentIndex] === current) {
    return slides[nextExpandedSlideIndex(currentIndex, slides)];
  }
  const index = slides.indexOf(current);
  if (index >= 0) {
    return slides[nextExpandedSlideIndex(index, slides)];
  }
  let family: ScreensaverPanelId = current as ScreensaverPanelId;
  if (scoutsSlideIndex(current) !== null) {
    family = "scouts";
  } else if (gameIdFromSlide(current) !== null) {
    family = "games";
  }
  const start = SCREENSAVER_PANELS.indexOf(family);
  for (let offset = 1; offset <= SCREENSAVER_PANELS.length; offset += 1) {
    const candidate = SCREENSAVER_PANELS[(Math.max(start, 0) + offset) % SCREENSAVER_PANELS.length];
    const match = slides.find(
      (slide) =>
        slide === candidate ||
        (candidate === "scouts" && scoutsSlideIndex(slide) !== null) ||
        (candidate === "games" && gameIdFromSlide(slide) !== null),
    );
    if (match) {
      return match;
    }
  }
  return slides[0];
};

// How long each panel stays up before the next one fades in. How long to wait before the
// screensaver starts, and which panels it shows, are Settings (see screensaverSettings.ts).
export const SCREENSAVER_PANEL_MS = 60 * 1000;
// The next panel is built this long before it is shown, so a radar map has loaded when it fades in.
export const SCREENSAVER_PRELOAD_MS = 6000;
export const SCREENSAVER_FADE_MS = 1500;
export const SCREENSAVER_EXIT_FADE_MS = 300;
// Short panels (the test mode) keep the same proportions.
const MAX_FADE_SHARE = 0.25;

export interface ScreensaverTimings {
  readonly fadeMs: number;
  readonly panelMs: number;
  readonly preloadMs: number;
}

export const createScreensaverTimings = (panelMs: number = SCREENSAVER_PANEL_MS): ScreensaverTimings => ({
  fadeMs: Math.min(SCREENSAVER_FADE_MS, panelMs * MAX_FADE_SHARE),
  panelMs,
  preloadMs: Math.min(SCREENSAVER_PRELOAD_MS, panelMs * MAX_FADE_SHARE),
});

export interface ScreensaverTestMode {
  readonly idleMs?: number;
  readonly panelMs?: number;
}

// Test mode: ?screensaverIdle=10&screensaverPanel=8 (seconds) tries it in a browser without the wait.
// The idle time then ignores the saved setting.
export const parseScreensaverTestMode = (search: string): ScreensaverTestMode => {
  const seconds = (name: string) => {
    const match = new RegExp("[?&]" + name + "=(\\d+(?:\\.\\d+)?)(?:&|$)").exec(search);
    const value = match ? Number(match[1]) : 0;
    return value > 0 ? value * 1000 : undefined;
  };
  return { idleMs: seconds("screensaverIdle"), panelMs: seconds("screensaverPanel") };
};

export type ScreensaverPhase = "leaving" | "off" | "on";

export interface ScreensaverState {
  readonly blending: boolean;
  /** The panel on screen. It stays fully visible until the next one has faded in over it. */
  readonly current: ScreensaverPanel;
  /** The next panel, built but not yet shown (blending is false) or fading in (blending is true). */
  readonly incoming: ScreensaverPanel | null;
  readonly phase: ScreensaverPhase;
}

export interface ScreensaverTimers {
  clearTimeout(id: number): void;
  setTimeout(callback: () => void, ms: number): number;
}

export interface ScreensaverControls {
  /** Any remote input while the screensaver is not covering the launcher. */
  activity(): void;
  dispose(): void;
  /** True while the screensaver covers the launcher and owns the remote. */
  isActive(): boolean;
  /** The saved options changed: aim the idle wait at the new time (or stop it). */
  reconfigure(): void;
  readonly state: Store<ScreensaverState>;
  /** Leaves the screensaver; false when it was not showing. */
  wake(): boolean;
}

const OFF: ScreensaverState = { blending: false, current: SCREENSAVER_PANELS[0], incoming: null, phase: "off" };

// The next enabled panel after this one, wrapping round; the same panel when it is the only one.
export const nextScreensaverPanel = (
  panel: ScreensaverPanelId,
  enabled: readonly ScreensaverPanelId[] = SCREENSAVER_PANELS,
): ScreensaverPanelId => {
  const start = SCREENSAVER_PANELS.indexOf(panel);
  for (let offset = 1; offset <= SCREENSAVER_PANELS.length; offset++) {
    const candidate = SCREENSAVER_PANELS[(start + offset) % SCREENSAVER_PANELS.length];
    if (enabled.includes(candidate)) {
      return candidate;
    }
  }
  return panel;
};

export const createScreensaverControls = ({
  isBlocked,
  now,
  options,
  scoutsSlideCount = () => 1,
  timers,
  timings,
}: {
  /** True while a video, a live stream or another app has the screen: the idle wait then starts over. */
  isBlocked(): boolean;
  now(): number;
  /** Read on every decision, so Settings changes apply without a restart. */
  options(): ScreensaverOptions;
  /** How many trail slides the Scouts panel splits into. Read when the next slide is chosen. */
  scoutsSlideCount?: () => number;
  timers: ScreensaverTimers;
  timings: ScreensaverTimings;
}): ScreensaverControls => {
  const state = createStore<ScreensaverState>(OFF);
  let idleTimer: number | undefined;
  let stepTimer: number | undefined;
  let exitTimer: number | undefined;
  let quietTimer: number | undefined;
  let lastActivity = now();
  let disposed = false;
  let slideIndex = 0;
  const slidesFor = (current: ScreensaverOptions) =>
    expandScreensaverSlides(current.panels, scoutsSlideCount(), current.games ?? GAME_IDS);
  const quietNow = () => isInQuietTime(options().quietTimes ?? [], new Date(now()));

  const clearTimer = (id: number | undefined) => {
    if (id !== undefined) {
      timers.clearTimeout(id);
    }
  };
  const update = (change: Partial<ScreensaverState>) => state.set({ ...state.getSnapshot(), ...change });

  // One timer for the whole idle wait: a key press only moves lastActivity, and the timer
  // re-aims at the new deadline when it fires, so a held key costs no timer churn.
  // Off (no time, or no panel chosen) means no timer at all.
  const scheduleIdle = () => {
    clearTimer(idleTimer);
    idleTimer = undefined;
    const current = options();
    if (disposed || !isScreensaverEnabled(current)) {
      return;
    }
    const idleDelay = Math.max(0, lastActivity + current.idleMs - now());
    // During quiet time the idle wait must not spin: the next hour is the soonest the window can end.
    const delay = quietNow() ? Math.max(idleDelay, msUntilNextHour(now())) : idleDelay;
    idleTimer = timers.setTimeout(checkIdle, delay);
  };
  const checkIdle = () => {
    idleTimer = undefined;
    const current = options();
    if (disposed || state.getSnapshot().phase !== "off" || !isScreensaverEnabled(current)) {
      return;
    }
    if (now() - lastActivity < current.idleMs) {
      scheduleIdle();
      return;
    }
    if (isBlocked()) {
      lastActivity = now();
      scheduleIdle();
      return;
    }
    if (quietNow()) {
      scheduleIdle();
      return;
    }
    start(current);
  };

  // Each panel: fully shown, then built hidden, then faded in over it, then it replaces it.
  const step = (after: number, change: () => void) => {
    stepTimer = timers.setTimeout(() => {
      stepTimer = undefined;
      if (!disposed && state.getSnapshot().phase === "on") {
        change();
      }
    }, after);
  };
  const planNextPanel = () => {
    step(timings.panelMs - timings.fadeMs - timings.preloadMs, () => {
      const current = options();
      if (isBlocked() || !isScreensaverEnabled(current)) {
        wake();
        return;
      }
      const shown = state.getSnapshot().current;
      const slides = slidesFor(current);
      if (slides.length === 0) {
        wake();
        return;
      }
      if (slides[slideIndex] !== shown) {
        slideIndex = slides.indexOf(shown);
      }
      const recovered =
        slideIndex < 0 ? nextExpandedSlide(shown, slides) : slides[nextExpandedSlideIndex(slideIndex, slides)];
      const nextIndex =
        slideIndex < 0 ? Math.max(0, slides.indexOf(recovered)) : nextExpandedSlideIndex(slideIndex, slides);
      const next = slides[nextIndex] ?? recovered;
      if (next === shown) {
        // Only one panel is chosen: it simply stays.
        planNextPanel();
        return;
      }
      update({ blending: false, incoming: next });
      step(timings.preloadMs, () => {
        update({ blending: true });
        step(timings.fadeMs, () => {
          slideIndex = nextIndex;
          update({ blending: false, current: next, incoming: null });
          planNextPanel();
        });
      });
    });
  };
  const start = (current: ScreensaverOptions) => {
    // The first panel is the first chosen one, in rotation order.
    const slides = slidesFor(current);
    slideIndex = 0;
    const first = slides[0] ?? SCREENSAVER_PANELS[0];
    state.set({ ...OFF, current: first, phase: "on" });
    planNextPanel();
  };
  const scheduleQuietWatch = () => {
    clearTimer(quietTimer);
    quietTimer = undefined;
    const current = options();
    const enabled = (current.quietTimes ?? []).some((rule) => rule.enabled);
    if (disposed || !isScreensaverEnabled(current) || !enabled) {
      return;
    }
    quietTimer = timers.setTimeout(onQuietBoundary, msUntilNextHour(now()));
  };
  const onQuietBoundary = () => {
    quietTimer = undefined;
    if (disposed) {
      return;
    }
    const phase = state.getSnapshot().phase;
    if (quietNow()) {
      if (phase === "on") {
        wake();
      }
    } else if (phase === "off") {
      scheduleIdle();
    }
    scheduleQuietWatch();
  };
  const wake = () => {
    if (state.getSnapshot().phase !== "on") {
      return false;
    }
    clearTimer(stepTimer);
    stepTimer = undefined;
    lastActivity = now();
    update({ phase: "leaving" });
    exitTimer = timers.setTimeout(() => {
      exitTimer = undefined;
      state.set(OFF);
      scheduleIdle();
    }, SCREENSAVER_EXIT_FADE_MS);
    return true;
  };
  scheduleIdle();
  scheduleQuietWatch();
  return {
    activity() {
      if (state.getSnapshot().phase !== "on") {
        lastActivity = now();
      }
    },
    dispose() {
      disposed = true;
      clearTimer(idleTimer);
      clearTimer(stepTimer);
      clearTimer(exitTimer);
      clearTimer(quietTimer);
      state.set(OFF);
    },
    isActive: () => state.getSnapshot().phase === "on",
    reconfigure() {
      const phase = state.getSnapshot().phase;
      if (phase === "on" && quietNow()) {
        wake();
      } else if (phase === "off") {
        scheduleIdle();
      }
      scheduleQuietWatch();
    },
    state,
    wake,
  };
};
