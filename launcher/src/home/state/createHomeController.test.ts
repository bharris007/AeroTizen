import { expect, test, vi } from "vitest";

import { SHOW_GAMES_TAB } from "../../games/showGamesTab";
import { launcherConfig } from "../../launcherConfig";
import { createStore } from "../../shared/state/createStore";
import type { Inventory } from "../types";

import { createHomeController } from "./createHomeController";

const KEY = launcherConfig.KEY;

const controller = (pins: { header?: readonly string[]; home?: readonly string[] } = {}) => {
  const inventory = createStore<Inventory>({
    apps: [{ id: "demo", name: "Demo" }],
    inputs: [],
    items: [],
    ready: true,
  });
  const toasts: string[] = [];
  let saved = {
    continueWatching: false,
    home: ["demo"],
    homeAppLayout: "grid" as const,
    homeCardColumns: 3,
    homeInitialized: true,
    pinnedHeaderIds: [...(pins.header ?? [])],
    pinnedHomeIds: [...(pins.home ?? ["calendar", "weather"])],
    pinnedHomeInitialized: pins.home !== undefined,
    radarView: null as {
      latitude: number;
      longitude: number;
      placeLatitude: number;
      placeLongitude: number;
      zoom: number;
    } | null,
    weatherLocation: null,
  };
  const settings = {
    getSnapshot: () => saved,
    subscribe: () => () => undefined,
    update: (patch: Partial<typeof saved>) => {
      saved = { ...saved, ...patch };
    },
  };
  const runtime = {
    apps: { byId: (id: string) => (id === "demo" ? { id, name: "Demo" } : undefined) },
    config: launcherConfig,
    continueWatching: { getSnapshot: () => ({ items: [] }) },
    hideToast: () => undefined,
    homewatch: { useSamsungHome: () => undefined },
    inputs: { show: () => undefined },
    toast: (message: string) => {
      toasts.push(message);
    },
    translate: (key: string) => key,
  };
  const home = createHomeController(
    {
      appItems: { current: null },
      appViewport: { current: null },
      continueItems: { current: null },
      continueViewport: { current: null },
      describe: () => ({ artwork: [], title: "" }),
      inventory,
      nodes: new Map(),
      rows: { current: null },
      runtime,
      settings,
      showMoveInstructions: () => undefined,
    } as never,
    (action) => {
      action();
    },
  );
  return Object.assign(home, { readSettings: () => saved, toasts });
};

const press = (home: ReturnType<typeof controller>, code: number) => {
  home.bridge.keydown(code, { preventDefault() {} });
};

const ok = (home: ReturnType<typeof controller>) => {
  press(home, KEY.ENTER);
  home.bridge.keyup(KEY.ENTER);
};

test("moves from the header to Family and between its columns", () => {
  const home = controller();
  home.bridge.focus();
  // Family is the default page; its weather card is the first content item.
  expect(home.state.getSnapshot()).toMatchObject({ page: "family", selected: "family-weather" });

  // Up from weather reaches the radar control, then the Family tab.
  press(home, KEY.UP);
  expect(home.state.getSnapshot()).toMatchObject({ page: "family", selected: "family-radar" });
  press(home, KEY.UP);
  expect(home.state.getSnapshot()).toMatchObject({ page: "family", selected: "family-tab" });

  // Down moves into the family content columns.
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().selected).toBe("family-weather");
  press(home, KEY.RIGHT);
  expect(home.state.getSnapshot().selected).toBe("family-calendar");
  // Up from the calendar reaches its day control, then the tabs.
  press(home, KEY.UP);
  expect(home.state.getSnapshot().selected).toBe("family-day");
  press(home, KEY.UP);
  expect(home.state.getSnapshot().selected).toBe("family-tab");

  // Right moves to the Watch tab; activating it switches pages.
  press(home, KEY.RIGHT);
  expect(home.state.getSnapshot().selected).toBe("home-tab");
  ok(home);
  expect(home.state.getSnapshot()).toMatchObject({ page: "home", selected: "home-tab" });

  // Back returns to the default Family page.
  press(home, KEY.BACK);
  expect(home.state.getSnapshot()).toMatchObject({ page: "family", selected: "family-tab" });
});

test("Track opens Scouts and Christmas, and Watch opens the eagle cam", () => {
  const home = controller();
  const openChristmas = vi.fn();
  const openScouts = vi.fn();
  const openEagle = vi.fn();
  window.Christmas = { close() {}, isOpen: () => false, open: openChristmas };
  window.Scouts = { close() {}, isOpen: () => false, open: openScouts };
  window.Eagle = { close() {}, isOpen: () => false, open: openEagle };
  try {
    home.bridge.focus();
    press(home, KEY.UP);
    press(home, KEY.UP);
    press(home, KEY.RIGHT);
    press(home, KEY.RIGHT);
    expect(home.state.getSnapshot().selected).toBe("track-tab");
    ok(home);
    expect(home.state.getSnapshot()).toMatchObject({ page: "track", selected: "track-tab" });
    press(home, KEY.DOWN);
    expect(home.state.getSnapshot().selected).toBe("channel:scouts");
    ok(home);
    expect(openScouts).toHaveBeenCalledOnce();
    press(home, KEY.RIGHT);
    expect(home.state.getSnapshot().selected).toBe("channel:christmas");
    ok(home);
    expect(openChristmas).toHaveBeenCalledWith("countdown");

    home.showPage("home");
    press(home, KEY.DOWN);
    press(home, KEY.RIGHT);
    press(home, KEY.RIGHT);
    expect(home.state.getSnapshot().selected).toBe("channel:eagles");
    ok(home);
    expect(openEagle).toHaveBeenCalledOnce();
  } finally {
    window.Christmas = undefined;
    window.Scouts = undefined;
    window.Eagle = undefined;
  }
});

test("the header remote walk has no Wi-Fi stop: gear to Track and back with no gap", () => {
  const home = controller();
  home.bridge.focus();
  press(home, KEY.UP);
  press(home, KEY.UP);
  expect(home.state.getSnapshot().selected).toBe("family-tab");
  const walk = (key: number, steps: number) =>
    Array.from({ length: steps }, () => {
      press(home, key);
      return home.state.getSnapshot().selected;
    });
  // No pins: Left holds at the gear. Right runs Home, Watch, Track, then Games when that tab is shown.
  expect(walk(KEY.LEFT, 3)).toEqual(["gear", "gear", "gear"]);
  expect(walk(KEY.RIGHT, 5)).toEqual(
    SHOW_GAMES_TAB
      ? ["family-tab", "home-tab", "track-tab", "games-tab", "games-tab"]
      : ["family-tab", "home-tab", "track-tab", "track-tab", "track-tab"],
  );
  expect(home.state.getSnapshot().selected).not.toBe("network");
});

test.skipIf(SHOW_GAMES_TAB)("a hidden Games tab cannot be reached from the header or showPage", () => {
  const home = controller();
  const openTrailer = vi.fn();
  window.Trailer = { close() {}, isOpen: () => false, open: openTrailer };
  try {
    home.bridge.focus();
    home.showPage("games");
    expect(home.state.getSnapshot()).toMatchObject({ page: "family", selected: "family-tab" });
    home.activate("games-tab");
    expect(home.state.getSnapshot().page).toBe("family");
    home.activate("game:wakebreak");
    expect(openTrailer).not.toHaveBeenCalled();
    press(home, KEY.UP);
    press(home, KEY.UP);
    press(home, KEY.RIGHT);
    press(home, KEY.RIGHT);
    press(home, KEY.RIGHT);
    expect(home.state.getSnapshot().selected).toBe("track-tab");
    ok(home);
    expect(home.state.getSnapshot()).toMatchObject({ page: "track", selected: "track-tab" });
  } finally {
    window.Trailer = undefined;
  }
});

test.skipIf(!SHOW_GAMES_TAB)("Games is a vertical poster stack, and OK opens each game trailer", () => {
  const home = controller();
  const openTrailer = vi.fn();
  window.Trailer = { close() {}, isOpen: () => false, open: openTrailer };
  try {
    home.bridge.focus();
    press(home, KEY.UP);
    press(home, KEY.UP);
    press(home, KEY.RIGHT);
    press(home, KEY.RIGHT);
    press(home, KEY.RIGHT);
    expect(home.state.getSnapshot().selected).toBe("games-tab");
    ok(home);
    expect(home.state.getSnapshot()).toMatchObject({ page: "games", selected: "games-tab" });
    press(home, KEY.DOWN);
    expect(home.state.getSnapshot().selected).toBe("game:wakebreak");
    ok(home);
    expect(openTrailer).toHaveBeenCalledWith("tzX2x-EAsEE");
    press(home, KEY.DOWN);
    expect(home.state.getSnapshot().selected).toBe("game:moonshot");
    ok(home);
    expect(openTrailer).toHaveBeenCalledWith("PdT2prbcgBg");
    press(home, KEY.DOWN);
    expect(home.state.getSnapshot().selected).toBe("game:moon-aliens");
    ok(home);
    expect(openTrailer).toHaveBeenCalledWith("kdzLyWEC_cs");
    press(home, KEY.DOWN);
    expect(home.state.getSnapshot().selected).toBe("game:island-run");
    ok(home);
    expect(openTrailer).toHaveBeenCalledWith("Y6OLKKtkons");
    press(home, KEY.DOWN);
    expect(home.state.getSnapshot().selected).toBe("game:rebound-king");
    press(home, KEY.RIGHT);
    expect(home.state.getSnapshot().selected).toBe("game:rebound-king");
    ok(home);
    expect(openTrailer).toHaveBeenCalledWith("gKqB7yz0LiM");
    press(home, KEY.DOWN);
    expect(home.state.getSnapshot().selected).toBe("game:quest-of-the-full-send");
    press(home, KEY.RIGHT);
    expect(home.state.getSnapshot().selected).toBe("game:quest-of-the-full-send");
    ok(home);
    expect(openTrailer).toHaveBeenCalledTimes(5);
    expect(home.toasts).toEqual(["games.trailerComingSoon"]);
    expect(home.state.getSnapshot()).toMatchObject({ page: "games", selected: "game:quest-of-the-full-send" });
    press(home, KEY.DOWN);
    expect(home.state.getSnapshot().selected).toBe("game:captain-black-feather");
    ok(home);
    expect(openTrailer).toHaveBeenCalledTimes(5);
    expect(home.toasts).toEqual(["games.trailerComingSoon", "games.liveTrailerComingSoon"]);
    press(home, KEY.DOWN);
    expect(home.state.getSnapshot().selected).toBe("game:willow-puppy-world");
    press(home, KEY.RIGHT);
    expect(home.state.getSnapshot().selected).toBe("game:willow-puppy-world");
    ok(home);
    expect(openTrailer).toHaveBeenCalledTimes(5);
    expect(home.toasts).toEqual([
      "games.trailerComingSoon",
      "games.liveTrailerComingSoon",
      "games.liveTrailerComingSoon",
    ]);
    expect(home.state.getSnapshot()).toMatchObject({ page: "games", selected: "game:willow-puppy-world" });
    press(home, KEY.UP);
    press(home, KEY.UP);
    press(home, KEY.UP);
    press(home, KEY.UP);
    press(home, KEY.UP);
    press(home, KEY.UP);
    press(home, KEY.UP);
    expect(home.state.getSnapshot().selected).toBe("game:wakebreak");
    press(home, KEY.UP);
    expect(home.state.getSnapshot().selected).toBe("games-tab");
    press(home, KEY.BACK);
    expect(home.state.getSnapshot()).toMatchObject({ page: "family", selected: "family-tab" });
  } finally {
    window.Trailer = undefined;
  }
});

test("a pinned header icon opens its channel and an empty pin list leaves only the gear", () => {
  const home = controller({ header: ["scouts", "weather"] });
  const openScouts = vi.fn();
  window.Scouts = { close() {}, isOpen: () => false, open: openScouts };
  try {
    home.bridge.focus();
    press(home, KEY.UP);
    press(home, KEY.UP);
    press(home, KEY.LEFT);
    expect(home.state.getSnapshot().selected).toBe("pin:weather");
    press(home, KEY.LEFT);
    expect(home.state.getSnapshot().selected).toBe("pin:scouts");
    ok(home);
    expect(openScouts).toHaveBeenCalledOnce();
    press(home, KEY.LEFT);
    expect(home.state.getSnapshot().selected).toBe("gear");
  } finally {
    window.Scouts = undefined;
  }
});

test("OK opens a Family pane full screen and Back closes it with focus kept on that pane", () => {
  const home = controller();
  home.bridge.focus();
  expect(home.state.getSnapshot().selected).toBe("family-weather");
  ok(home);
  expect(home.state.getSnapshot()).toMatchObject({ expanded: "weather", selected: "family-weather" });
  // Arrows do nothing behind the full-screen view.
  press(home, KEY.RIGHT);
  expect(home.state.getSnapshot()).toMatchObject({ expanded: "weather", selected: "family-weather" });
  press(home, KEY.BACK);
  expect(home.state.getSnapshot()).toMatchObject({ expanded: null, page: "family", selected: "family-weather" });

  press(home, KEY.RIGHT);
  ok(home);
  expect(home.state.getSnapshot()).toMatchObject({ expanded: "calendar", selected: "family-calendar" });
  press(home, KEY.BACK);
  expect(home.state.getSnapshot()).toMatchObject({ expanded: null, page: "family", selected: "family-calendar" });
  // Down from a pane stays put.
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().selected).toBe("family-calendar");
});

test("the weather radar control toggles live radar on the card and in full screen", () => {
  const home = controller();
  home.bridge.focus();
  press(home, KEY.UP);
  expect(home.state.getSnapshot()).toMatchObject({
    radarPlaying: false,
    selected: "family-radar",
    weatherFocus: "view",
    weatherRadar: false,
  });
  ok(home);
  expect(home.state.getSnapshot()).toMatchObject({
    radarPlaying: false,
    selected: "family-radar",
    weatherRadar: true,
  });
  ok(home);
  expect(home.state.getSnapshot().weatherRadar).toBe(false);
  press(home, KEY.RIGHT);
  expect(home.state.getSnapshot().selected).toBe("family-radar");
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().selected).toBe("family-weather");

  ok(home);
  expect(home.state.getSnapshot()).toMatchObject({
    expanded: "weather",
    radarPlaying: false,
    weatherFocus: "view",
    weatherRadar: false,
  });
  press(home, KEY.UP);
  expect(home.state.getSnapshot().weatherFocus).toBe("radar");
  press(home, KEY.ENTER);
  press(home, KEY.ENTER);
  expect(home.state.getSnapshot()).toMatchObject({
    expanded: "weather",
    radarPlaying: false,
    weatherFocus: "radar",
    weatherRadar: true,
  });
  home.bridge.keyup(KEY.ENTER);
  expect(home.state.getSnapshot().weatherRadar).toBe(true);
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().weatherFocus).toBe("zoomIn");
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().weatherFocus).toBe("zoomOut");
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().weatherFocus).toBe("pan");
  // Down from pan stays on pan; there is no Lite toggle, span, or timeline.
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().weatherFocus).toBe("pan");
  ok(home);
  expect(home.state.getSnapshot()).toMatchObject({
    expanded: "weather",
    radarPanning: true,
    radarPlaying: false,
    weatherFocus: "pan",
    weatherRadar: true,
  });
  press(home, KEY.BACK);
  expect(home.state.getSnapshot()).toMatchObject({
    expanded: "weather",
    radarPanning: false,
    weatherFocus: "pan",
  });
  press(home, KEY.BACK);
  expect(home.state.getSnapshot()).toMatchObject({
    expanded: null,
    radarPlaying: false,
    selected: "family-weather",
    weatherRadar: true,
  });
});

test("full-screen radar pans and zooms with the remote and saves that view", () => {
  const home = controller();
  home.bridge.focus();
  home.toggleWeatherRadar();
  home.expandPane("weather");
  home.commandRadar({ count: 8, nowIndex: 6, type: "sync" });
  expect(home.state.getSnapshot()).toMatchObject({
    radarPanning: false,
    radarPlaying: false,
    weatherFocus: "zoomIn",
    weatherRadar: true,
  });

  // Left/Right do not pan until pan mode is on.
  press(home, KEY.RIGHT);
  expect(home.settings.getSnapshot().radarView).toBeNull();
  expect(home.state.getSnapshot()).toMatchObject({ expanded: "weather", radarPlaying: false });

  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().weatherFocus).toBe("zoomOut");
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().weatherFocus).toBe("pan");
  ok(home);
  expect(home.state.getSnapshot().radarPanning).toBe(true);
  press(home, KEY.RIGHT);
  const panned = home.settings.getSnapshot().radarView;
  expect(panned?.zoom).toBe(7);
  expect(panned?.longitude).toBeGreaterThan(panned?.placeLongitude ?? 0);
  expect(home.state.getSnapshot()).toMatchObject({ expanded: "weather", radarPanning: true, radarPlaying: false });

  press(home, KEY.BACK);
  expect(home.state.getSnapshot()).toMatchObject({
    expanded: "weather",
    radarPanning: false,
    weatherFocus: "pan",
  });
  ok(home);
  expect(home.state.getSnapshot().radarPanning).toBe(true);
  ok(home);
  expect(home.state.getSnapshot().radarPanning).toBe(false);

  press(home, KEY.UP);
  expect(home.state.getSnapshot().weatherFocus).toBe("zoomOut");
  press(home, KEY.UP);
  expect(home.state.getSnapshot().weatherFocus).toBe("zoomIn");
  ok(home);
  ok(home);
  expect(home.settings.getSnapshot().radarView?.zoom).toBe(9);
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().weatherFocus).toBe("zoomOut");
  ok(home);
  expect(home.settings.getSnapshot().radarView?.zoom).toBe(8);
  press(home, KEY.UP);
  for (let step = 0; step < 6; step += 1) {
    ok(home);
  }
  expect(home.settings.getSnapshot().radarView?.zoom).toBe(10);
  press(home, KEY.UP);
  expect(home.state.getSnapshot().weatherFocus).toBe("radar");
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().weatherFocus).toBe("zoomIn");
});

test("the split weather radar card pans and zooms with the remote and saves that view", () => {
  const home = controller();
  home.bridge.focus();
  home.toggleWeatherRadar();
  expect(home.state.getSnapshot()).toMatchObject({
    expanded: null,
    radarPanning: false,
    selected: "family-weather",
    weatherFocus: "view",
    weatherRadar: true,
  });

  // Default arrows still move between the two columns.
  press(home, KEY.RIGHT);
  expect(home.state.getSnapshot().selected).toBe("family-calendar");
  expect(home.settings.getSnapshot().radarView).toBeNull();
  press(home, KEY.LEFT);
  expect(home.state.getSnapshot().selected).toBe("family-weather");

  press(home, KEY.UP);
  expect(home.state.getSnapshot()).toMatchObject({
    selected: "family-weather",
    weatherFocus: "pan",
    radarPanning: false,
  });
  ok(home);
  expect(home.state.getSnapshot().radarPanning).toBe(true);
  press(home, KEY.RIGHT);
  const panned = home.settings.getSnapshot().radarView;
  expect(panned?.zoom).toBe(7);
  expect(panned?.longitude).toBeGreaterThan(panned?.placeLongitude ?? 0);
  expect(home.state.getSnapshot()).toMatchObject({ expanded: null, selected: "family-weather" });

  press(home, KEY.BACK);
  expect(home.state.getSnapshot()).toMatchObject({
    expanded: null,
    radarPanning: false,
    selected: "family-weather",
    weatherFocus: "pan",
  });

  press(home, KEY.UP);
  expect(home.state.getSnapshot()).toMatchObject({ selected: "family-weather", weatherFocus: "zoomOut" });
  press(home, KEY.UP);
  expect(home.state.getSnapshot()).toMatchObject({ selected: "family-weather", weatherFocus: "zoomIn" });
  ok(home);
  expect(home.settings.getSnapshot().radarView?.zoom).toBe(8);
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().weatherFocus).toBe("zoomOut");
  ok(home);
  expect(home.settings.getSnapshot().radarView?.zoom).toBe(7);
  press(home, KEY.UP);
  press(home, KEY.UP);
  expect(home.state.getSnapshot().selected).toBe("family-radar");
  press(home, KEY.RIGHT);
  expect(home.state.getSnapshot().selected).toBe("family-day");
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().selected).toBe("family-calendar");
  press(home, KEY.LEFT);
  expect(home.state.getSnapshot().selected).toBe("family-weather");
});

test("full-screen and card radar ignore media keys and never start playback", () => {
  const home = controller();
  home.bridge.focus();
  home.toggleWeatherRadar();
  home.commandRadar({ count: 6, nowIndex: 5, type: "sync" });
  expect(home.state.getSnapshot()).toMatchObject({
    expanded: null,
    radarPlaying: false,
    selected: "family-weather",
    weatherFocus: "view",
  });

  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().weatherFocus).toBe("view");
  press(home, KEY.MEDIA_PLAY);
  press(home, KEY.MEDIA_PAUSE);
  press(home, KEY.MEDIA_PLAY_PAUSE);
  home.bridge.keyup(KEY.MEDIA_PLAY_PAUSE);
  expect(home.state.getSnapshot().radarPlaying).toBe(false);

  ok(home);
  expect(home.state.getSnapshot()).toMatchObject({
    expanded: "weather",
    radarPlaying: false,
    weatherFocus: "zoomIn",
  });
  press(home, KEY.MEDIA_PLAY_PAUSE);
  home.bridge.keyup(KEY.MEDIA_PLAY_PAUSE);
  press(home, KEY.MEDIA_PLAY);
  expect(home.state.getSnapshot().radarPlaying).toBe(false);
  press(home, KEY.BACK);
  expect(home.state.getSnapshot()).toMatchObject({ expanded: null, radarPlaying: false });
});

test("the calendar's day control changes the Home pane's day and OK returns to today", () => {
  const home = controller();
  home.bridge.focus();
  press(home, KEY.RIGHT);
  press(home, KEY.UP);
  expect(home.state.getSnapshot().selected).toBe("family-day");
  press(home, KEY.RIGHT);
  press(home, KEY.RIGHT);
  expect(home.state.getSnapshot()).toMatchObject({ calendarDay: 2, selected: "family-day" });
  press(home, KEY.LEFT);
  expect(home.state.getSnapshot().calendarDay).toBe(1);
  ok(home);
  expect(home.state.getSnapshot().calendarDay).toBe(0);
  for (let index = 0; index < 12; index++) {
    press(home, KEY.LEFT);
  }
  expect(home.state.getSnapshot().calendarDay).toBe(-7);
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().selected).toBe("family-calendar");

  // Full screen opens on the shown day.
  ok(home);
  expect(home.state.getSnapshot()).toMatchObject({ calendarSpan: 3, calendarStart: -7, expanded: "calendar" });
});

test("in RTL, Left moves the day control forward", () => {
  document.documentElement.dir = "rtl";
  try {
    const home = controller();
    home.bridge.focus();
    home.select("family-day");
    press(home, KEY.LEFT);
    expect(home.state.getSnapshot().calendarDay).toBe(1);
  } finally {
    document.documentElement.dir = "ltr";
  }
});

test("the full-screen calendar moves one day at a time and Up picks 1, 3 or 5 days", () => {
  const home = controller();
  home.bridge.focus();
  home.expandPane("calendar");
  expect(home.state.getSnapshot()).toMatchObject({ calendarFocus: "grid", calendarSpan: 3, calendarStart: 0 });
  press(home, KEY.RIGHT);
  expect(home.state.getSnapshot().calendarStart).toBe(1);
  press(home, KEY.RIGHT);
  expect(home.state.getSnapshot().calendarStart).toBe(2);
  press(home, KEY.LEFT);
  expect(home.state.getSnapshot().calendarStart).toBe(1);

  press(home, KEY.UP);
  expect(home.state.getSnapshot().calendarFocus).toBe("span");
  press(home, KEY.RIGHT);
  expect(home.state.getSnapshot().calendarSpan).toBe(5);
  press(home, KEY.RIGHT);
  expect(home.state.getSnapshot().calendarSpan).toBe(5);
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().calendarFocus).toBe("grid");
  press(home, KEY.RIGHT);
  expect(home.state.getSnapshot().calendarStart).toBe(2);

  // OK goes back to today; paging stops at the end of the synced month.
  ok(home);
  expect(home.state.getSnapshot().calendarStart).toBe(0);
  for (let index = 0; index < 40; index++) {
    press(home, KEY.RIGHT);
  }
  expect(home.state.getSnapshot().calendarStart).toBe(26);

  press(home, KEY.UP);
  press(home, KEY.LEFT);
  press(home, KEY.LEFT);
  expect(home.state.getSnapshot().calendarSpan).toBe(1);
  press(home, KEY.BACK);
  expect(home.state.getSnapshot()).toMatchObject({ expanded: null, selected: "family-calendar" });

  // The span is remembered the next time the calendar opens.
  home.expandPane("calendar");
  expect(home.state.getSnapshot()).toMatchObject({ calendarFocus: "grid", calendarSpan: 1 });
});

const holdOk = (home: ReturnType<typeof controller>) => {
  vi.useFakeTimers();
  try {
    press(home, KEY.ENTER);
    vi.advanceTimersByTime(launcherConfig.LONG_PRESS_MS);
    home.bridge.keyup(KEY.ENTER);
  } finally {
    vi.useRealTimers();
  }
};

test("holding OK on Track pins a channel, refuses a sixth shortcut, and opens Home panes", () => {
  const home = controller();
  home.bridge.focus();
  home.showPage("track");
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().selected).toBe("channel:scouts");
  holdOk(home);
  expect(home.readSettings().pinnedHeaderIds).toEqual(["scouts"]);
  expect(home.toasts).toContain("channels.pinnedHeader");
  holdOk(home);
  expect(home.readSettings().pinnedHeaderIds).toEqual([]);

  home.showPage("track");
  press(home, KEY.DOWN);
  press(home, KEY.RIGHT);
  press(home, KEY.RIGHT);
  expect(home.state.getSnapshot().selected).toBe("channel:weather");
  ok(home);
  expect(home.state.getSnapshot()).toMatchObject({ expanded: "weather", page: "track" });
  press(home, KEY.BACK);
  expect(home.state.getSnapshot()).toMatchObject({
    expanded: null,
    page: "track",
    selected: "channel:weather",
  });

  holdOk(home);
  expect(home.state.getSnapshot().pinMenu).toEqual({ id: "weather" });
  home.choosePin("header");
  expect(home.readSettings().pinnedHeaderIds).toEqual(["weather"]);
  home.choosePin("home");
  expect(home.readSettings().pinnedHomeIds).toEqual(["calendar"]);
  home.dismissPin();
  expect(home.state.getSnapshot().pinMenu).toBeNull();
});

test("a full header tells the viewer that five shortcuts is the maximum", () => {
  const home = controller({ header: ["one", "two", "three", "four", "five"] });
  home.bridge.focus();
  home.showPage("home");
  press(home, KEY.DOWN);
  expect(home.state.getSnapshot().selected).toBe("app:demo");
  holdOk(home);
  expect(home.readSettings().pinnedHeaderIds).toEqual(["one", "two", "three", "four", "five"]);
  expect(home.toasts).toContain("channels.headerLimit");
});

test("Home navigation follows zero, one, or two pinned panes", () => {
  const none = controller({ home: [] });
  none.bridge.focus();
  expect(none.state.getSnapshot()).toMatchObject({ page: "family", selected: "family-tab" });
  press(none, KEY.DOWN);
  expect(none.state.getSnapshot().selected).toBe("family-tab");

  const calendar = controller({ home: ["calendar"] });
  calendar.bridge.focus();
  expect(calendar.state.getSnapshot().selected).toBe("family-calendar");
  press(calendar, KEY.RIGHT);
  expect(calendar.state.getSnapshot().selected).toBe("family-calendar");

  const both = controller();
  both.bridge.focus();
  expect(both.state.getSnapshot().selected).toBe("family-weather");
  press(both, KEY.RIGHT);
  expect(both.state.getSnapshot().selected).toBe("family-calendar");
});
