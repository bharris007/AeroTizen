import { expect, test, vi } from "vitest";

import { launcherConfig } from "../launcherConfig";
import { createStore } from "../shared/state/createStore";

import { createScoutsClient } from "./createScoutsClient";
import { createScoutsControls, type ScoutsUiState } from "./createScoutsControls";
import { SCOUTS_MODE_KEY, tileKey, trailKey, trailPaneKey } from "./navigation";
import { SCOUTS_SEED_PINS, SCOUTS_SEED_PROGRESS } from "./seed";

const PINS_TOKEN = "build-pins-token";

const press = (controls: ReturnType<typeof createScoutsControls>, code: number) => {
  const event = { preventDefault: vi.fn() };
  controls.keydown(code, event);
  return event;
};

const harness = () => {
  const calls: { body?: string; method: string; token?: string; url: string }[] = [];
  let clock = 0;
  const client = createScoutsClient({
    request: (options) => {
      calls.push(options);
      const saved = options.body ? (JSON.parse(options.body) as unknown) : null;
      return Promise.resolve({
        body: options.method === "PUT" ? saved : { pins: SCOUTS_SEED_PINS, progress: SCOUTS_SEED_PROGRESS },
        status: 200,
      });
    },
    storage: {
      getItem: () =>
        JSON.stringify({
          apiBaseUrl: "https://aerotizen-cal.vercel.app",
          pins: SCOUTS_SEED_PINS,
          pinsToken: PINS_TOKEN,
          progress: SCOUTS_SEED_PROGRESS,
        }),
      setItem: () => undefined,
    },
  });
  const ui = createStore<ScoutsUiState>({
    adventureId: null,
    draftAddress: "",
    draftToken: "",
    open: false,
    originYouthIndex: 0,
    returnKey: "",
    returnScreen: "",
    screen: "board",
    selected: "",
    youthId: null,
  });
  const controls = createScoutsControls({
    client,
    keys: launcherConfig.KEY,
    now: () => clock,
    timers: {
      clearInterval: () => undefined,
      clearTimeout: () => undefined,
      setInterval: () => 1,
      setTimeout: () => 2,
    },
    ui,
  });
  const tap = (code: number) => {
    const event = press(controls, code);
    controls.keyup(code);
    return event;
  };
  return {
    advance: (ms: number) => {
      clock += ms;
    },
    calls,
    client,
    controls,
    tap,
    ui,
  };
};

test("arrows open a checklist and Back closes it without changing a requirement", () => {
  const { controls, tap, ui } = harness();
  controls.open();
  expect(ui.getSnapshot().screen).toBe("trail");
  controls.activate(SCOUTS_MODE_KEY);
  expect(ui.getSnapshot()).toMatchObject({ screen: "board", selected: tileKey("14440047", "151") });
  const { KEY } = launcherConfig;
  press(controls, KEY.RIGHT);
  press(controls, KEY.RIGHT);
  press(controls, KEY.DOWN);
  press(controls, KEY.DOWN);
  press(controls, KEY.DOWN);
  tap(KEY.ENTER);
  expect(ui.getSnapshot()).toMatchObject({
    adventureId: "118",
    screen: "checklist",
    youthId: "14440049",
  });
  tap(13);
  expect(ui.getSnapshot().screen).toBe("checklist");
  press(controls, KEY.BACK);
  expect(ui.getSnapshot()).toMatchObject({ screen: "board", selected: tileKey("14440049", "118") });
  press(controls, KEY.BACK);
  expect(ui.getSnapshot().open).toBe(false);
});

test("the trail keeps pane focus, then adventure focus, and Back returns to that waypoint", async () => {
  const { advance, client, controls, tap, ui } = harness();
  controls.open();
  const { KEY } = launcherConfig;
  expect(ui.getSnapshot()).toMatchObject({ screen: "trail", selected: trailPaneKey("14440047") });
  press(controls, KEY.RIGHT);
  expect(ui.getSnapshot()).toMatchObject({ originYouthIndex: 1, selected: trailPaneKey("14440049") });
  press(controls, KEY.DOWN);
  expect(ui.getSnapshot()).toMatchObject({ screen: "trail", selected: trailKey("14440049", "119") });
  press(controls, KEY.UP);
  expect(ui.getSnapshot()).toMatchObject({ selected: trailKey("14440049", "118") });
  tap(KEY.ENTER);
  expect(ui.getSnapshot()).toMatchObject({ adventureId: "118", screen: "checklist", youthId: "14440049" });
  tap(KEY.ENTER);
  expect(ui.getSnapshot().screen).toBe("checklist");
  press(controls, KEY.BACK);
  expect(ui.getSnapshot()).toMatchObject({ screen: "trail", selected: trailKey("14440049", "118") });
  press(controls, KEY.BACK);
  expect(ui.getSnapshot()).toMatchObject({ screen: "trail", selected: trailPaneKey("14440049") });
  press(controls, KEY.DOWN);
  press(controls, KEY.UP);
  press(controls, 13);
  advance(600);
  controls.keyup(13);
  await Promise.resolve();
  await Promise.resolve();
  expect(ui.getSnapshot()).toMatchObject({ screen: "trail", selected: trailKey("14440049", "118") });
  expect(client.getSnapshot().pins.youth[1].adventureIds.includes("118")).toBe(false);
});

test("OK on a pane opens that scout full screen and Back returns to the pane", () => {
  const { controls, tap, ui } = harness();
  controls.open();
  const { KEY } = launcherConfig;
  tap(KEY.ENTER);
  expect(ui.getSnapshot()).toMatchObject({
    screen: "trail-detail",
    selected: trailKey("14440047", "151"),
    youthId: "14440047",
  });
  press(controls, KEY.DOWN);
  expect(ui.getSnapshot().selected).toBe(trailKey("14440047", "160"));
  press(controls, KEY.UP);
  expect(ui.getSnapshot().selected).toBe(trailKey("14440047", "151"));
  press(controls, KEY.UP);
  expect(ui.getSnapshot().selected).toBe(trailKey("14440047", "162"));
  tap(KEY.ENTER);
  expect(ui.getSnapshot()).toMatchObject({ adventureId: "162", screen: "checklist" });
  press(controls, KEY.BACK);
  expect(ui.getSnapshot()).toMatchObject({ screen: "trail-detail", selected: trailKey("14440047", "162") });
  press(controls, KEY.BACK);
  expect(ui.getSnapshot()).toMatchObject({ screen: "trail", selected: trailPaneKey("14440047") });
  press(controls, KEY.BACK);
  expect(ui.getSnapshot().open).toBe(false);
});

test("Up from a trail pane reaches the mode toggle and Down returns to that pane", () => {
  const { controls, tap, ui } = harness();
  controls.open();
  const { KEY } = launcherConfig;
  press(controls, KEY.UP);
  expect(ui.getSnapshot()).toMatchObject({ screen: "trail", selected: SCOUTS_MODE_KEY });
  press(controls, KEY.UP);
  expect(ui.getSnapshot().selected).toBe(SCOUTS_MODE_KEY);
  press(controls, KEY.DOWN);
  expect(ui.getSnapshot()).toMatchObject({ selected: trailPaneKey("14440047") });
  press(controls, KEY.RIGHT);
  press(controls, KEY.UP);
  expect(ui.getSnapshot()).toMatchObject({ originYouthIndex: 1, selected: SCOUTS_MODE_KEY });
  press(controls, KEY.DOWN);
  expect(ui.getSnapshot()).toMatchObject({ selected: trailPaneKey("14440049") });
  press(controls, KEY.LEFT);
  press(controls, KEY.UP);
  tap(KEY.ENTER);
  expect(ui.getSnapshot()).toMatchObject({ screen: "board", selected: tileKey("14440047", "151") });
  press(controls, KEY.UP);
  expect(ui.getSnapshot().selected).toBe("all:14440047");
  press(controls, KEY.UP);
  expect(ui.getSnapshot().selected).toBe(SCOUTS_MODE_KEY);
  press(controls, KEY.DOWN);
  expect(ui.getSnapshot().selected).toBe("all:14440047");
});

test("a short OK opens an elective and holding OK pins it", async () => {
  const { advance, calls, client, controls, tap, ui } = harness();
  controls.open();
  const { KEY } = launcherConfig;
  const huckAll = "all:14440047";
  ui.set({ ...ui.getSnapshot(), selected: huckAll });
  tap(KEY.ENTER);
  expect(ui.getSnapshot().screen).toBe("electives");
  tap(KEY.ENTER);
  expect(ui.getSnapshot()).toMatchObject({ adventureId: "aol-archery", screen: "checklist" });
  expect(client.getSnapshot().pins.youth[0].adventureIds.includes("aol-archery")).toBe(false);
  press(controls, KEY.BACK);
  expect(ui.getSnapshot().screen).toBe("electives");
  press(controls, 13);
  advance(500);
  press(controls, 13);
  advance(200);
  controls.keyup(13);
  expect(ui.getSnapshot().screen).toBe("electives");
  await Promise.resolve();
  await Promise.resolve();
  const put = calls.find((call) => call.method === "PUT");
  expect(put?.url).toBe("https://aerotizen-cal.vercel.app/api/scouts/pins");
  expect(put?.token).toBe(PINS_TOKEN);
  expect(client.getSnapshot().pins.youth[0].adventureIds.includes("aol-archery")).toBe(true);
  press(controls, KEY.BACK);
  expect(ui.getSnapshot()).toMatchObject({ screen: "board", selected: huckAll });
  ui.set({ ...ui.getSnapshot(), selected: tileKey("14440047", "154") });
  press(controls, 13);
  advance(600);
  controls.keyup(13);
  expect(ui.getSnapshot().screen).toBe("board");
  await Promise.resolve();
  await Promise.resolve();
  expect(client.getSnapshot().pins.youth[0].adventureIds.includes("154")).toBe(false);

  ui.set({ ...ui.getSnapshot(), selected: "source" });
  tap(KEY.ENTER);
  controls.setDraft("https://family.example/scouts", "family-pin");
  const typed = press(controls, KEY.RIGHT);
  expect(typed.preventDefault).not.toHaveBeenCalled();
  press(controls, KEY.BACK);
  await Promise.resolve();
  expect(client.getSnapshot()).toMatchObject({ apiBaseUrl: "https://family.example", pinsToken: "family-pin" });
  expect(calls.some((call) => call.url === "https://family.example/api/scouts")).toBe(true);
});

test("a long press in the picker unpins an elective and the next long press pins it again", async () => {
  const { advance, client, controls, ui } = harness();
  controls.open();
  const { KEY } = launcherConfig;
  ui.set({
    ...ui.getSnapshot(),
    screen: "electives",
    selected: "elective:14440047:154",
    youthId: "14440047",
  });
  const hold = () => {
    press(controls, KEY.ENTER);
    advance(600);
    controls.keyup(KEY.ENTER);
  };
  hold();
  await Promise.resolve();
  await Promise.resolve();
  expect(client.getSnapshot().pins.youth[0].adventureIds.includes("154")).toBe(false);
  expect(ui.getSnapshot().screen).toBe("electives");
  hold();
  await Promise.resolve();
  await Promise.resolve();
  expect(client.getSnapshot().pins.youth[0].adventureIds.includes("154")).toBe(true);
  expect(ui.getSnapshot().screen).toBe("electives");
});
