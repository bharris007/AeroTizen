import { expect, test, vi } from "vitest";

import { launcherConfig } from "../launcherConfig";
import { createStore } from "../shared/state/createStore";

import { createScoutsClient } from "./createScoutsClient";
import { createScoutsControls, type ScoutsUiState } from "./createScoutsControls";
import { tileKey } from "./navigation";
import { SCOUTS_SEED_PINS, SCOUTS_SEED_PROGRESS } from "./seed";

const press = (controls: ReturnType<typeof createScoutsControls>, code: number) => {
  const event = { preventDefault: vi.fn() };
  controls.keydown(code, event);
  return event;
};

const harness = () => {
  const calls: { method: string; token?: string; url: string }[] = [];
  const client = createScoutsClient({
    request: (options) => {
      calls.push(options);
      return Promise.resolve({
        body: { pins: SCOUTS_SEED_PINS, progress: SCOUTS_SEED_PROGRESS },
        status: 200,
      });
    },
    storage: { getItem: () => null, setItem: () => undefined },
  });
  const ui = createStore<ScoutsUiState>({
    adventureId: null,
    draftAddress: "",
    draftToken: "",
    open: false,
    originYouthIndex: 0,
    returnKey: "",
    screen: "board",
    selected: "",
    youthId: null,
  });
  let pending: (() => void) | undefined;
  const controls = createScoutsControls({
    client,
    keys: launcherConfig.KEY,
    timers: {
      clearInterval: () => undefined,
      clearTimeout: () => {
        pending = undefined;
      },
      setInterval: () => 1,
      setTimeout: (callback) => {
        pending = callback;
        return 2;
      },
    },
    ui,
  });
  return { calls, client, controls, hold: () => pending?.(), ui };
};

test("arrows open a checklist and Back closes it without changing a requirement", () => {
  const { controls, ui } = harness();
  controls.open();
  const { KEY } = launcherConfig;
  press(controls, KEY.RIGHT);
  press(controls, KEY.RIGHT);
  press(controls, KEY.RIGHT);
  press(controls, KEY.DOWN);
  press(controls, KEY.DOWN);
  press(controls, KEY.ENTER);
  expect(ui.getSnapshot()).toMatchObject({
    adventureId: "118",
    screen: "checklist",
    youthId: "14440049",
  });
  press(controls, KEY.ENTER);
  expect(ui.getSnapshot().screen).toBe("checklist");
  press(controls, KEY.BACK);
  expect(ui.getSnapshot()).toMatchObject({ screen: "board", selected: tileKey("14440049", "118") });
  press(controls, KEY.BACK);
  expect(ui.getSnapshot().open).toBe(false);
});

test("a short OK opens an elective and holding OK pins it", async () => {
  const { calls, client, controls, hold, ui } = harness();
  controls.open();
  const { KEY } = launcherConfig;
  const huckAll = "all:14440047";
  ui.set({ ...ui.getSnapshot(), selected: huckAll });
  press(controls, KEY.ENTER);
  expect(ui.getSnapshot().screen).toBe("electives");
  press(controls, KEY.ENTER);
  controls.keyup(KEY.ENTER);
  expect(ui.getSnapshot()).toMatchObject({ adventureId: "aol-archery", screen: "checklist" });
  expect(client.getSnapshot().pins.youth[0].adventureIds.includes("aol-archery")).toBe(false);
  press(controls, KEY.BACK);
  expect(ui.getSnapshot().screen).toBe("electives");
  press(controls, KEY.ENTER);
  hold();
  controls.keyup(KEY.ENTER);
  expect(ui.getSnapshot().screen).toBe("electives");
  expect(client.getSnapshot().pins.youth[0].adventureIds.includes("aol-archery")).toBe(true);
  press(controls, KEY.BACK);
  expect(ui.getSnapshot()).toMatchObject({ screen: "board", selected: huckAll });

  ui.set({ ...ui.getSnapshot(), selected: "source" });
  press(controls, KEY.ENTER);
  controls.setDraft("https://family.example/scouts", "family-pin");
  const typed = press(controls, KEY.RIGHT);
  expect(typed.preventDefault).not.toHaveBeenCalled();
  press(controls, KEY.BACK);
  await Promise.resolve();
  expect(client.getSnapshot()).toMatchObject({ apiBaseUrl: "https://family.example", pinsToken: "family-pin" });
  expect(calls.some((call) => call.url === "https://family.example/api/scouts")).toBe(true);
});
