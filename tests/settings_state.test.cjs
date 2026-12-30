const { test } = require("node:test");
const assert = require("node:assert/strict");
const { loadTypeScript } = require("./helpers/load_typescript.cjs");
const { createSettingsService } = loadTypeScript("launcher/src/services/createSettingsService.ts");
const { createStore } = loadTypeScript("launcher/src/shared/state/createStore.ts");
const { createSettingsActions } = loadTypeScript("launcher/src/settings/state/createSettingsActions.ts");
const { createSettingsBridge } = loadTypeScript("launcher/src/settings/services/createSettingsBridge.ts");

const harness = () => {
  let saves = 0;
  const defaults = {
    background: "black",
    customColour: "#000000",
    customGradient: { start: "#336699", end: "#ff0000", angle: 90 },
    home: ["one"],
    inputNames: {},
    speed: 1,
    homeCardColumns: 3,
    homeAppLayout: "grid",
    weatherPhoto: false,
    showWeather: true,
    showTime: true,
    showNetwork: true,
    tempUnit: "C",
    weatherLocation: null,
    weatherShowLocation: true,
    dateFormat: "short",
    timeFormat: "24",
    continueWatching: false,
    continueWatchingApps: [],
    showLiveTv: true,
    hideDisconnectedHdmi: false,
  };
  const settings = createSettingsService({
    defaults,
    storage: { getItem: () => null, setItem: () => saves++ },
    storageKey: "settings",
    speedRange: { MIN: 0.2, MAX: 2 },
    locale: { timeFormat: () => "24", tempUnit: () => "C" },
  });
  const calls = [];
  const services = {
    backgrounds: [{ id: "black", category: "solid", preview: "#000" }],
    config: { SPEED: { MIN: 0.2, MAX: 2, STEP: 0.1 } },
  };
  for (const name of [
    "applyBackground",
    "applyClock",
    "applyCardSize",
    "applySpeed",
    "openStore",
    "useSamsungHome",
    "clearHomeFocus",
    "finishEditing",
  ]) {
    services[name] = (...args) => calls.push([name, ...args]);
  }
  const view = createStore({
    open: false,
    mounted: false,
    openedAt: 0,
    colourPicker: null,
  });
  const transaction = (action) => action();
  const actions = createSettingsActions(settings, services, view, transaction);
  let now = 1000;
  const bridge = createSettingsBridge(view, services, transaction, () => now++);
  return {
    settings,
    actions,
    view,
    bridge,
    calls,
    get saves() {
      return saves;
    },
  };
};

test("one service publishes stable immutable snapshots for actions and direct updates", () => {
  const h = harness();
  let updates = 0;
  const unsubscribe = h.settings.subscribe(() => updates++);
  const before = h.settings.getSnapshot();
  assert.equal(before, h.settings.getSnapshot(), "reads do not allocate");
  h.settings.update({});
  assert.equal(updates, 0, "unchanged update does not notify the view");
  h.actions.setTimeFormat("12");
  const time = h.settings.getSnapshot();
  assert.equal(time.home, before.home, "unrelated arrays retain identity");
  assert.equal(time.inputNames, before.inputNames);
  h.settings.update({
    home: [...h.settings.getSnapshot().home, "external"],
    inputNames: { ...h.settings.getSnapshot().inputNames, "HDMI 1": "Console" },
    weatherLocation: { name: "Example", latitude: 1, longitude: 2 },
  });
  const external = h.settings.getSnapshot();
  assert.deepEqual(before.home, ["one"]);
  assert.deepEqual(before.inputNames, {});
  assert.deepEqual(external.home, ["one", "external"]);
  assert.equal(external.inputNames["HDMI 1"], "Console");
  h.settings.update({ weatherLocation: { ...h.settings.getSnapshot().weatherLocation, name: "Changed" } });

  assert.equal(external.weatherLocation.name, "Example", "nested source mutations cannot alter old snapshots");
  assert.throws(() => external.home.push("forbidden"), TypeError);
  assert.equal(updates, 3);
  unsubscribe();
  h.actions.setTimeFormat("24");
  assert.equal(updates, 3);
  h.settings.dispose();
  h.settings.update({ background: "snow" });
  assert.equal(updates, 3, "disposed settings do not publish changes");
});

test("unset Home preferences and a saved empty list have distinct snapshots", () => {
  const h = harness();
  h.settings.update({ home: null });

  const unset = h.settings.getSnapshot();
  assert.equal(unset.homeInitialized, false);
  assert.deepEqual(unset.home, []);
  let updates = 0;
  h.settings.subscribe(() => updates++);
  h.settings.update({ home: [] });
  assert.equal(h.settings.getSnapshot().homeInitialized, true);
  assert.equal(h.settings.getSnapshot().home, unset.home, "unchanged list contents retain identity");
  assert.equal(updates, 1, "initialization changes notify both views even if the list stays empty");
  h.settings.dispose();
});

test("actions persist preferences and invoke only the relevant service", () => {
  const h = harness();
  const cases = [
    ["setBackground", "aurora", "background", "applyBackground"],
    ["setWeatherVisible", false, "showWeather", null],
    ["setLocationVisible", false, "weatherShowLocation", null],
    ["setTempUnit", "F", "tempUnit", null],
    ["setDateFormat", "iso", "dateFormat", "applyClock"],
    ["setNetworkVisible", false, "showNetwork", null],
    ["setLiveTvVisible", false, "showLiveTv"],
    ["setHomeCardColumns", 5, "homeCardColumns", "applyCardSize"],
    ["setHomeAppLayout", "scroll", "homeAppLayout", "applyCardSize"],
    ["setHdmiVisibility", true, "hideDisconnectedHdmi"],
    ["setLocation", { name: "Example", latitude: 1, longitude: 2 }, "weatherLocation", null],
  ];
  for (const [action, value, key, service] of cases) {
    h.calls.length = 0;
    h.actions[action](value);
    assert.deepEqual(h.settings.getSnapshot()[key], value);
    assert.deepEqual(h.calls, service ? [[service]] : []);
  }
  assert.equal(h.saves, cases.length);
  h.actions.setTimeFormat("none");
  assert.equal(h.settings.getSnapshot().showTime, false);
  h.actions.setTimeFormat("24");
  assert.equal(h.settings.getSnapshot().showTime, true);
  h.actions.saveInputName("HDMI 1", "Console");
  const saves = h.saves;
  h.actions.saveInputName("HDMI 1", "Console");
  assert.equal(h.saves, saves, "unchanged blur does not save twice");
  h.actions.saveInputName("HDMI 1", "");
  assert.deepEqual(h.settings.getSnapshot().inputNames, {});
  h.actions.toggleApp("two");
  assert.deepEqual(h.settings.getSnapshot().home, ["one", "two"]);
  h.actions.toggleApp("one");
  h.actions.toggleApp("two");
  assert.deepEqual(h.settings.getSnapshot().home, []);
  for (let i = 0; i < 30; i++) h.actions.setSpeed(-1);
  assert.equal(h.settings.getSnapshot().speed, 0.2);
  for (let i = 0; i < 30; i++) h.actions.setSpeed(1);
  assert.equal(h.settings.getSnapshot().speed, 2);
});

test("key-router bridge delegates to current handlers and releases them on cleanup", () => {
  const h = harness();
  h.settings.update({ background: "aurora" });
  h.bridge.open();
  assert.equal(h.settings.getSnapshot().background, "aurora");
  assert.equal(h.bridge.isOpen(), true);
  assert.deepEqual(h.view.getSnapshot(), {
    open: true,
    mounted: true,
    colourPicker: null,
    openedAt: 1000,
  });
  h.bridge.open();
  assert.equal(h.view.getSnapshot().openedAt, 1000, "repeated open preserves the preview timestamp");
  const events = [];
  const old = h.bridge.register({
    focus() {
      events.push("old");
    },
    blur() {},
    keydown() {},
  });
  const current = h.bridge.register({
    focus() {
      events.push("focus");
    },
    blur() {
      events.push("blur");
    },
    keydown(code) {
      events.push(code);
    },
  });
  old();
  h.bridge.focus();
  h.bridge.keydown(40, { preventDefault() {} });
  h.bridge.close();
  assert.deepEqual(events, ["focus", 40, "blur"]);
  assert.deepEqual(h.view.getSnapshot(), {
    open: false,
    mounted: true,
    colourPicker: null,
    openedAt: 1000,
  });
  current();
  h.bridge.focus();
  h.bridge.keydown(13, { preventDefault() {} });
  assert.equal(events.length, 3);
  assert.equal(h.calls.filter(([name]) => name === "finishEditing").length, 1);
  h.bridge.open();
  assert.equal(h.view.getSnapshot().openedAt, 1001, "a new opening captures a fresh preview timestamp");
});

test("weather wallpaper action preserves background and speed and refreshes the shared consumers", () => {
  const h = harness();
  h.actions.setWeatherPhoto(true);
  assert.equal(h.settings.getSnapshot().weatherPhoto, true);
  assert.equal(h.settings.getSnapshot().background, "black");
  assert.equal(h.settings.getSnapshot().speed, 1);
  assert.deepEqual(h.calls, [["applyBackground"]]);
  h.actions.setWeatherPhoto(false);
  assert.equal(h.settings.getSnapshot().weatherPhoto, false);
  assert.equal(h.saves, 2);
});

test("Continue Watching selection is persisted with immutable snapshots", () => {
  const h = harness();
  const before = h.settings.getSnapshot();
  h.actions.setContinueWatching(true);
  h.actions.toggleContinueApp("video.app");
  const selected = h.settings.getSnapshot();
  assert.deepEqual(selected.continueWatchingApps, ["video.app"]);
  assert.deepEqual(before.continueWatchingApps, []);
  assert.equal(Object.isFrozen(selected.continueWatchingApps), true);
  h.actions.setContinueWatching(false);
  assert.deepEqual(h.settings.getSnapshot().continueWatchingApps, ["video.app"], "off retains the chosen apps");
  h.actions.toggleContinueApp("video.app");
  assert.deepEqual(h.settings.getSnapshot().continueWatchingApps, []);
});

test("colour drafts do not save until Apply and cancellation retains the full saved background", () => {
  const h = harness();
  h.settings.update({ weatherPhoto: true });
  const saved = h.saves;
  h.actions.openColourPicker();
  h.actions.adjustColour("lightness", 1);
  h.actions.closeColourPicker(false);
  assert.equal(h.saves, saved);
  assert.equal(h.settings.getSnapshot().background, "black");
  assert.equal(h.settings.getSnapshot().weatherPhoto, true);
  h.actions.openColourPicker();
  h.actions.adjustColour("lightness", 1);
  h.actions.closeColourPicker(true);
  assert.equal(h.settings.getSnapshot().background, "custom");
  assert.equal(h.settings.getSnapshot().customColour, "#030303");
  assert.equal(h.settings.getSnapshot().weatherPhoto, false);
  assert.equal(h.saves, saved + 1);
  h.actions.setBackground("black");
  assert.equal(h.settings.getSnapshot().customColour, "#030303", "preset choices retain the custom colour");
});

test("opening the picker reads the current custom colour and discards an earlier cancelled draft", () => {
  const h = harness();
  h.settings.update({ background: "custom", customColour: "#336699" });
  const saved = h.saves;
  h.actions.openColourPicker();
  const draft = h.view.getSnapshot().colourPicker;
  const channels = draft.colour;
  assert.equal(Math.round(channels.hue), 210);
  assert.equal(Math.round(channels.strength), 50);
  assert.equal(Math.round(channels.lightness), 40);
  h.actions.adjustColour("hue", 1);
  h.actions.closeColourPicker(false);
  h.actions.openColourPicker();
  assert.deepEqual(h.view.getSnapshot().colourPicker, draft);
  assert.equal(h.saves, saved, "opening and cancelling never save a different colour");
});

test("gradient drafts edit each colour independently, save once, and reopen the saved gradient", () => {
  const h = harness();
  const before = h.settings.getSnapshot();
  h.actions.openGradientPicker();
  h.actions.adjustColour("hue", 1);
  h.actions.setGradientStop(1);
  h.actions.adjustColour("lightness", 10);
  h.actions.adjustGradientAngle(-100);
  assert.equal(h.saves, 0);
  assert.deepEqual(h.settings.getSnapshot().customGradient, before.customGradient);
  const draft = h.view.getSnapshot().colourPicker;
  assert.equal(draft.angle, 350);
  assert.equal(Math.round(draft.colours[0].hue), 211);
  assert.equal(Math.round(draft.colours[1].hue), 0);
  h.actions.closeColourPicker(false);
  assert.equal(h.saves, 0);
  h.actions.openGradientPicker();
  assert.equal(h.view.getSnapshot().colourPicker.angle, 90);
  h.actions.adjustGradientAngle(1);
  h.actions.closeColourPicker(true);
  assert.equal(h.saves, 1);
  assert.equal(h.settings.getSnapshot().background, "custom-gradient");
  assert.equal(h.settings.getSnapshot().customColour, "#000000");
  assert.deepEqual(h.settings.getSnapshot().customGradient, { start: "#336699", end: "#ff0000", angle: 91 });
  h.actions.openGradientPicker();
  assert.equal(h.view.getSnapshot().colourPicker.angle, 91);
  const gradient = { ...h.settings.getSnapshot().customGradient, start: "#ffffff" };
  h.settings.update({ customGradient: gradient });
  gradient.end = "#000000";
  assert.equal(h.settings.getSnapshot().customGradient.end, "#ff0000", "updates copy the gradient object");
  assert.equal(before.customGradient.start, "#336699", "updates cannot change an old snapshot");
  assert.equal(Object.isFrozen(h.settings.getSnapshot().customGradient), true);
});

test("screensaver choices persist, keep rotation order, and can all be turned off", () => {
  const h = harness();
  const before = h.settings.getSnapshot();
  h.actions.setScreensaverPanel("calendar", false);
  h.actions.setScreensaverPanel("scouts", false);
  assert.deepEqual(h.settings.getSnapshot().screensaverPanels, ["weather", "christmas", "radar", "games"]);
  assert.equal(Object.isFrozen(h.settings.getSnapshot().screensaverPanels), true);
  h.actions.setScreensaverPanel("calendar", true);
  assert.deepEqual(h.settings.getSnapshot().screensaverPanels, ["weather", "calendar", "christmas", "radar", "games"]);
  assert.equal(before.screensaverPanels.length, 6, "earlier snapshots are not changed");
  h.actions.setScreensaverIdleMinutes(30);
  assert.equal(h.settings.getSnapshot().screensaverIdleMinutes, 30);
  for (const panel of ["weather", "calendar", "christmas", "radar", "games"]) {
    h.actions.setScreensaverPanel(panel, false);
  }
  assert.deepEqual(h.settings.getSnapshot().screensaverPanels, []);
  h.actions.setScreensaverGame("moonshot", false);
  h.actions.setScreensaverGame("island-run", false);
  assert.deepEqual(h.settings.getSnapshot().screensaverGames, [
    "wakebreak",
    "moon-aliens",
    "rebound-king",
    "quest-of-the-full-send",
    "captain-black-feather",
    "zoomies",
  ]);
  assert.equal(Object.isFrozen(h.settings.getSnapshot().screensaverGames), true);
  h.actions.setScreensaverGame("moonshot", true);
  assert.deepEqual(h.settings.getSnapshot().screensaverGames, [
    "wakebreak",
    "moonshot",
    "moon-aliens",
    "rebound-king",
    "quest-of-the-full-send",
    "captain-black-feather",
    "zoomies",
  ]);
});

test("screensaver game choices persist, keep library order, and keep the Games toggle in sync", () => {
  const h = harness();
  const before = h.settings.getSnapshot();
  const allGames = [...before.screensaverGames];
  h.actions.setScreensaverGame("moonshot", false);
  h.actions.setScreensaverGame("rebound-king", false);
  assert.deepEqual(
    h.settings.getSnapshot().screensaverGames,
    allGames.filter((id) => id !== "moonshot" && id !== "rebound-king"),
  );
  assert.equal(Object.isFrozen(h.settings.getSnapshot().screensaverGames), true);
  h.actions.setScreensaverGame("moonshot", true);
  assert.deepEqual(
    h.settings.getSnapshot().screensaverGames,
    allGames.filter((id) => id !== "rebound-king"),
  );
  assert.equal(before.screensaverGames.length, allGames.length, "earlier snapshots are not changed");
  h.actions.setScreensaverPanel("games", false);
  assert.deepEqual(
    h.settings.getSnapshot().screensaverGames,
    allGames.filter((id) => id !== "rebound-king"),
  );
  h.actions.setScreensaverGame("island-run", true);
  assert.equal(h.settings.getSnapshot().screensaverPanels.includes("games"), true, "choosing a game turns Games on");
  for (const id of allGames) {
    h.actions.setScreensaverGame(id, false);
  }
  assert.deepEqual(h.settings.getSnapshot().screensaverGames, []);
  assert.equal(h.settings.getSnapshot().screensaverPanels.includes("games"), false, "the last game turns Games off");
  h.actions.setScreensaverPanel("games", true);
  assert.deepEqual(h.settings.getSnapshot().screensaverGames, allGames);
});

test("quiet time rules can be added, edited and removed without changing earlier snapshots", () => {
  const h = harness();
  const before = h.settings.getSnapshot();
  assert.equal(before.quietTimes[0].days, "weekdays");
  assert.equal(before.quietTimes[0].startHour, 7);
  assert.equal(before.quietTimes[0].endHour, 8);
  h.actions.cycleQuietTimeDays(before.quietTimes[0].id);
  h.actions.stepQuietTimeHour(before.quietTimes[0].id, "startHour", -1);
  h.actions.stepQuietTimeHour(before.quietTimes[0].id, "endHour", 1);
  h.actions.setQuietTimeEnabled(before.quietTimes[0].id, false);
  assert.deepEqual(h.settings.getSnapshot().quietTimes[0], {
    id: "weekday-morning",
    enabled: false,
    days: "weekends",
    startHour: 6,
    endHour: 9,
  });
  assert.equal(before.quietTimes[0].enabled, true, "earlier snapshots stay on the old rule");
  assert.equal(before.quietTimes[0].startHour, 7);
  h.actions.addQuietTime();
  assert.equal(h.settings.getSnapshot().quietTimes.length, 2);
  const added = h.settings.getSnapshot().quietTimes[1];
  assert.equal(added.enabled, true);
  assert.equal(added.days, "everyday");
  assert.equal(added.startHour, 21);
  assert.equal(added.endHour, 22);
  assert.equal(Object.isFrozen(added), true);
  h.actions.removeQuietTime(added.id);
  h.actions.removeQuietTime("weekday-morning");
  assert.deepEqual(h.settings.getSnapshot().quietTimes, []);
  for (let count = 0; count < 8; count += 1) {
    h.actions.addQuietTime();
  }
  assert.equal(h.settings.getSnapshot().quietTimes.length, 8);
  h.actions.addQuietTime();
  assert.equal(h.settings.getSnapshot().quietTimes.length, 8);
});
