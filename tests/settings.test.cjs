// Launcher tests run the real browser scripts in a Node sandbox: node --test tests/*.test.cjs
const assert = require("node:assert/strict");
const test = require("node:test");
const vm = require("node:vm");
const { installClock } = require("./helpers/clock.cjs");
const { loadTypeScript } = require("./helpers/load_typescript.cjs");
const { installSettings } = require("./helpers/settings.cjs");
const { launcherConfig } = loadTypeScript("launcher/src/launcherConfig.ts");

function loadSettings(storage, defaults = {}) {
  const store = { ...storage };
  const localStorage = {
    getItem: (k) => (k in store ? store[k] : null),
    setItem: (k, v) => {
      store[k] = String(v);
    },
  };
  const A = { config: launcherConfig };
  const context = vm.createContext({
    window: { AeroTizen: A, Intl, navigator: { language: "en-GB", languages: ["en-GB"] } },
    localStorage,
  });
  installClock(context);
  installSettings(context, defaults);
  A.settings.load();
  return { settings: A.settings, store };
}

test("defaults apply when nothing is saved", () => {
  const { settings } = loadSettings({});
  assert.equal(settings.getSnapshot().background, "aurora");
  assert.equal(settings.getSnapshot().tempUnit, "C");
  assert.equal(settings.getSnapshot().timeFormat, "24");
  assert.equal(settings.getSnapshot().homeInitialized, false, "first launch selects default tiles");
  assert.equal(settings.getSnapshot().showWeather, true);
  assert.equal(settings.getSnapshot().showTime, true);
  assert.equal(settings.getSnapshot().showNetwork, true);
  assert.equal(settings.getSnapshot().homeCardColumns, 3);
  assert.equal(settings.getSnapshot().homeAppLayout, "grid");
});

test("Home layout persists independently of app size and rejects unknown layout values", () => {
  const key = "aerotizen.settings.v1";
  const { settings, store } = loadSettings({ [key]: JSON.stringify({ homeCardColumns: 4 }) });
  assert.equal(settings.getSnapshot().homeAppLayout, "grid");
  settings.update({ homeAppLayout: "scroll" });

  const restarted = loadSettings(store).settings;
  assert.equal(restarted.getSnapshot().homeAppLayout, "scroll");
  assert.equal(restarted.getSnapshot().homeCardColumns, 4);
  for (const value of [null, true, "carousel", "rectangle"]) {
    assert.equal(
      loadSettings({ [key]: JSON.stringify({ homeAppLayout: value }) }).settings.getSnapshot().homeAppLayout,
      "grid",
    );
  }
});

test("card columns validate the current values and preserve other preferences", () => {
  const key = "aerotizen.settings.v1";
  for (const homeCardColumns of [undefined, null, 3, 4, 5, "4", 0, 6, "invalid"]) {
    const values = {
      homeCardColumns,
      home: ["video.app", "__fire"],
      background: "lava",
      showWeather: false,
      tempUnit: "F",
      timeFormat: "12",
    };
    const { settings, store } = loadSettings({ [key]: JSON.stringify(values) });
    const expected = [3, 4, 5].includes(homeCardColumns) ? homeCardColumns : 3;
    assert.equal(settings.getSnapshot().homeCardColumns, expected);
    const saved = JSON.parse(store[key]);
    assert.equal(saved.homeCardColumns, expected);
    assert.deepEqual(saved.home, values.home);
    assert.equal(saved.background, values.background);
    assert.equal(saved.showWeather, false);
    assert.equal(saved.tempUnit, "F");
    assert.equal(saved.timeFormat, "12");
    assert.equal(loadSettings(store).settings.getSnapshot().homeCardColumns, expected);
  }
});

test("browser preview defaults do not override a saved card column count", () => {
  const key = "aerotizen.settings.v1";
  const { settings } = loadSettings({ [key]: JSON.stringify({ homeCardColumns: 3 }) }, { homeCardColumns: 5 });
  assert.equal(settings.getSnapshot().homeCardColumns, 3);
  assert.equal(loadSettings({}, { homeCardColumns: 5 }).settings.getSnapshot().homeCardColumns, 5);
});

test("missing visibility preferences keep all header items visible", () => {
  const { settings } = loadSettings({
    "aerotizen.settings.v1": JSON.stringify({ tempUnit: "F", dateFormat: "none" }),
  });
  assert.equal(settings.getSnapshot().showWeather, true);
  assert.equal(settings.getSnapshot().showTime, true);
  assert.equal(settings.getSnapshot().showNetwork, true);
  assert.equal(settings.getSnapshot().dateFormat, "none");
  assert.equal(settings.getSnapshot().tempUnit, "F");
});

test("header visibility survives a restart without changing date or weather preferences", () => {
  const location = { name: "London", latitude: 51.5085, longitude: -0.1257, country_code: "GB" };
  const { settings, store } = loadSettings({});
  settings.update({
    showWeather: false,
    showTime: false,
    showNetwork: false,
    dateFormat: "iso",
    timeFormat: "24",
    weatherLocation: location,
    tempUnit: "F",
    weatherShowLocation: false,
  });

  const restarted = loadSettings(store).settings;
  assert.equal(restarted.getSnapshot().showWeather, false);
  assert.equal(restarted.getSnapshot().showTime, false);
  assert.equal(restarted.getSnapshot().showNetwork, false);
  assert.equal(restarted.getSnapshot().dateFormat, "iso");
  assert.equal(restarted.getSnapshot().timeFormat, "24");
  assert.deepEqual(JSON.parse(JSON.stringify(restarted.getSnapshot().weatherLocation)), location);
  assert.equal(restarted.getSnapshot().tempUnit, "F");
  assert.equal(restarted.getSnapshot().weatherShowLocation, false);

  restarted.update({ showWeather: true });
  restarted.update({ showTime: true });
  restarted.update({ showNetwork: true });

  restarted.load();
  assert.equal(restarted.getSnapshot().showWeather, true);
  assert.equal(restarted.getSnapshot().showTime, true);
  assert.equal(restarted.getSnapshot().showNetwork, true);
  assert.deepEqual(JSON.parse(JSON.stringify(restarted.getSnapshot().weatherLocation)), location);
  assert.equal(restarted.getSnapshot().tempUnit, "F");
  assert.equal(restarted.getSnapshot().dateFormat, "iso");
});

test("an empty saved Home stays empty", () => {
  const { settings } = loadSettings({ "aerotizen.settings.v1": JSON.stringify({ home: [] }) });
  assert.deepEqual(JSON.parse(JSON.stringify(settings.getSnapshot().home)), []);
});

test("the theme persists and falls back to the default for unknown values", () => {
  const key = "aerotizen.settings.v1";
  const { settings, store } = loadSettings({});
  assert.equal(settings.getSnapshot().theme, "classic");
  settings.update({ theme: "glass" });
  assert.equal(loadSettings(store).settings.getSnapshot().theme, "glass");
  for (const theme of ["pop", "frost", "gloss", "amethyst", "mint", "halo"]) {
    settings.update({ theme });
    assert.equal(loadSettings(store).settings.getSnapshot().theme, theme);
  }
  for (const defaultTheme of ["classic", "glass"]) {
    for (const theme of [null, true, "frosted"]) {
      const saved = { [key]: JSON.stringify({ theme }) };
      assert.equal(loadSettings(saved, { theme: defaultTheme }).settings.getSnapshot().theme, defaultTheme);
    }
  }
});

test("save writes only known settings under the current key", () => {
  const { settings, store } = loadSettings({});
  settings.update({ background: "snow" });
  settings.update({ unrelated: "ignored" });

  const saved = JSON.parse(store["aerotizen.settings.v1"]);
  assert.equal(saved.background, "snow");
  assert.equal("unrelated" in saved, false);
});

test("corrupt storage falls back to defaults", () => {
  const { settings } = loadSettings({ "aerotizen.settings.v1": "{not json" });
  assert.equal(settings.getSnapshot().background, "aurora");
});

test("settings publish updates and reloads, and unsubscribe is safe to repeat", () => {
  const { settings, store } = loadSettings({});
  const values = [];
  const unsubscribe = settings.subscribe(() => values.push(settings.getSnapshot().background));
  settings.update({ background: "snow" });

  store["aerotizen.settings.v1"] = JSON.stringify({ background: "black" });
  settings.load();
  assert.deepEqual(values, ["snow", "black"]);
  unsubscribe();
  unsubscribe();
  settings.update({ background: "lava" });

  assert.deepEqual(values, ["snow", "black"]);
});

test("Continue Watching requires explicit opt-in and validates saved source choices", () => {
  const { settings } = loadSettings({});
  assert.equal(settings.getSnapshot().continueWatching, false);
  assert.deepEqual(Array.from(settings.getSnapshot().continueWatchingApps), []);
  const key = "aerotizen.settings.v1";
  const restored = loadSettings({
    [key]: JSON.stringify({
      continueWatching: "true",
      continueWatchingApps: ["video.app", "video.app", null, {}, "bad id", "other-app"],
    }),
  }).settings;
  assert.equal(restored.getSnapshot().continueWatching, false);
  assert.deepEqual(Array.from(restored.getSnapshot().continueWatchingApps), ["video.app", "other-app"]);
});

test("custom colours persist, normalize case and reject malformed saved values", () => {
  const key = "aerotizen.settings.v1";
  const original = loadSettings({ [key]: JSON.stringify({ background: "custom", customColour: "#A1B2C3" }) });
  assert.equal(original.settings.getSnapshot().customColour, "#a1b2c3");
  original.settings.update({ customColour: "#A1B2C3" });
  assert.equal(loadSettings(original.store).settings.getSnapshot().customColour, "#a1b2c3");
  for (const customColour of [null, 123, "#fff", "red", "url(example)", "#12345678"]) {
    assert.equal(
      loadSettings({ [key]: JSON.stringify({ customColour }) }).settings.getSnapshot().customColour,
      "#7c5cff",
    );
  }
});

test("custom gradients preserve both colours and direction across a restart and validate saved fields", () => {
  const key = "aerotizen.settings.v1";
  const original = loadSettings({
    [key]: JSON.stringify({
      background: "custom-gradient",
      customGradient: { start: "#AABBCC", end: "#001122", angle: -90 },
    }),
  });
  const restarted = loadSettings(original.store).settings.getSnapshot();
  assert.equal(restarted.background, "custom-gradient");
  assert.equal(restarted.customGradient.start, "#aabbcc");
  assert.equal(restarted.customGradient.end, "#001122");
  assert.equal(restarted.customGradient.angle, 270);
  const invalid = loadSettings({
    [key]: JSON.stringify({ customGradient: { start: "url(example)", end: 7, angle: "90" } }),
  }).settings.getSnapshot();
  assert.equal(invalid.customGradient.start, "#7c5cff");
  assert.equal(invalid.customGradient.end, "#00c4d4");
  assert.equal(invalid.customGradient.angle, 135);
});

test("radar zoom and pan survive a reload and invalid values are dropped", () => {
  const key = "aerotizen.settings.v1";
  const view = {
    latitude: 36.1,
    longitude: -86.7,
    placeLatitude: 35.9251,
    placeLongitude: -86.8689,
    zoom: 9,
  };
  const { settings, store } = loadSettings({});
  assert.equal(settings.getSnapshot().radarView, null);
  settings.update({ radarView: view });
  assert.deepEqual(loadSettings(store).settings.getSnapshot().radarView, view);
  assert.equal(
    loadSettings({ [key]: JSON.stringify({ radarView: { zoom: "close" } }) }).settings.getSnapshot().radarView,
    null,
  );
});

test("screensaver settings default to 20 minutes with every panel, persist, and fall back when invalid", () => {
  const key = "aerotizen.settings.v1";
  const { settings, store } = loadSettings({});
  assert.equal(settings.getSnapshot().screensaverIdleMinutes, 20);
  assert.deepEqual(settings.getSnapshot().screensaverPanels, [
    "weather",
    "calendar",
    "christmas",
    "scouts",
    "radar",
    "games",
  ]);
  assert.deepEqual(settings.getSnapshot().screensaverGames, [
    "wakebreak",
    "moonshot",
    "moon-aliens",
    "island-run",
    "rebound-king",
    "quest-of-the-full-send",
    "captain-black-feather",
    "willow-puppy-world",
  ]);
  settings.update({
    screensaverIdleMinutes: 5,
    screensaverPanels: ["radar", "weather"],
    screensaverGames: ["island-run", "wakebreak"],
  });
  const reloaded = loadSettings(store).settings.getSnapshot();
  assert.equal(reloaded.screensaverIdleMinutes, 5);
  assert.deepEqual(reloaded.screensaverPanels, ["weather", "radar"], "kept in rotation order");
  assert.deepEqual(reloaded.screensaverGames, ["wakebreak", "island-run"], "kept in library order");
  settings.update({ screensaverIdleMinutes: 0, screensaverPanels: [], screensaverGames: [] });
  const off = loadSettings(store).settings.getSnapshot();
  assert.equal(off.screensaverIdleMinutes, 0, "Off is a choice");
  assert.deepEqual(off.screensaverPanels, [], "an empty list is a choice, not a missing value");
  assert.deepEqual(off.screensaverGames, [], "an empty game list is a choice, not a missing value");
  const invalid = loadSettings({
    [key]: JSON.stringify({
      screensaverIdleMinutes: 7,
      screensaverPanels: ["radar", "bogus", "radar"],
      screensaverGames: ["moonshot", "bogus", "moonshot"],
    }),
  }).settings.getSnapshot();
  assert.equal(invalid.screensaverIdleMinutes, 20);
  assert.deepEqual(invalid.screensaverPanels, ["radar"]);
  assert.deepEqual(invalid.screensaverGames, ["moonshot"]);
  const junk = loadSettings({
    [key]: JSON.stringify({ screensaverIdleMinutes: "5", screensaverPanels: "weather", screensaverGames: "wakebreak" }),
  }).settings.getSnapshot();
  assert.equal(junk.screensaverIdleMinutes, 20);
  assert.deepEqual(junk.screensaverPanels, ["weather", "calendar", "christmas", "scouts", "radar", "games"]);
  assert.deepEqual(junk.screensaverGames, [
    "wakebreak",
    "moonshot",
    "moon-aliens",
    "island-run",
    "rebound-king",
    "quest-of-the-full-send",
    "captain-black-feather",
    "willow-puppy-world",
  ]);
  const legacy = loadSettings({
    [key]: JSON.stringify({ screensaverIdleMinutes: 10, screensaverPanels: ["radar", "games"] }),
  }).settings.getSnapshot();
  assert.deepEqual(
    legacy.screensaverGames,
    [
      "wakebreak",
      "moonshot",
      "moon-aliens",
      "island-run",
      "rebound-king",
      "quest-of-the-full-send",
      "captain-black-feather",
      "willow-puppy-world",
    ],
    "missing per-game choices keep every poster on",
  );
});

test("quiet times default to weekday mornings, persist, and drop invalid rules", () => {
  const key = "aerotizen.settings.v1";
  const weekdayMorning = { id: "weekday-morning", enabled: true, days: "weekdays", startHour: 7, endHour: 8 };
  const { settings, store } = loadSettings({});
  assert.deepEqual(settings.getSnapshot().quietTimes, [weekdayMorning]);
  assert.equal(Object.isFrozen(settings.getSnapshot().quietTimes), true);
  assert.equal(Object.isFrozen(settings.getSnapshot().quietTimes[0]), true);
  const evening = { id: "evening", enabled: true, days: "everyday", startHour: 21, endHour: 22 };
  settings.update({ quietTimes: [evening, { ...weekdayMorning, enabled: false }] });
  const reloaded = loadSettings(store).settings.getSnapshot();
  assert.deepEqual(reloaded.quietTimes, [evening, { ...weekdayMorning, enabled: false }]);
  settings.update({ quietTimes: [] });
  assert.deepEqual(loadSettings(store).settings.getSnapshot().quietTimes, []);
  const invalid = loadSettings({
    [key]: JSON.stringify({
      quietTimes: [
        weekdayMorning,
        { id: "bad", enabled: "yes", days: "weekdays", startHour: 1, endHour: 2 },
        { id: "night", enabled: true, days: "everyday", startHour: 22, endHour: 6 },
        { id: "night", enabled: true, days: "weekends", startHour: 1, endHour: 2 },
        { id: "float", enabled: true, days: "weekdays", startHour: 7.5, endHour: 8 },
      ],
    }),
  }).settings.getSnapshot();
  assert.deepEqual(invalid.quietTimes, [
    weekdayMorning,
    { id: "night", enabled: true, days: "everyday", startHour: 22, endHour: 6 },
  ]);
  const missing = loadSettings({ [key]: JSON.stringify({ quietTimes: "nope" }) }).settings.getSnapshot();
  assert.deepEqual(missing.quietTimes, [weekdayMorning]);
});

test("header pins start empty and Home pins start as calendar and weather until cleared", () => {
  const key = "aerotizen.settings.v1";
  const first = loadSettings({});
  assert.deepEqual(first.settings.getSnapshot().pinnedHeaderIds, []);
  assert.equal(first.settings.getSnapshot().pinnedHomeInitialized, false);
  assert.deepEqual(first.settings.getSnapshot().pinnedHomeIds, ["calendar", "weather"]);
  assert.equal(JSON.parse(first.store[key]).pinnedHomeIds, null);
  assert.deepEqual(JSON.parse(first.store[key]).pinnedHeaderIds, []);

  first.settings.update({
    pinnedHeaderIds: ["scouts", "scouts", "nope id", "eagles", "a", "b", "c", "d"],
    pinnedHomeIds: ["eagles", "weather", "calendar"],
  });
  const saved = loadSettings(first.store).settings.getSnapshot();
  assert.deepEqual(saved.pinnedHeaderIds, ["scouts", "eagles", "a", "b", "c"]);
  assert.equal(saved.pinnedHomeInitialized, true);
  assert.deepEqual(saved.pinnedHomeIds, ["weather", "calendar"]);

  const again = loadSettings(first.store);
  again.settings.update({ pinnedHomeIds: [] });
  const cleared = loadSettings(again.store).settings.getSnapshot();
  assert.equal(cleared.pinnedHomeInitialized, true);
  assert.deepEqual(cleared.pinnedHomeIds, []);
});
