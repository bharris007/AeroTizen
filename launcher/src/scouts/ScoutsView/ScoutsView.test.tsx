import { act, fireEvent } from "@testing-library/preact";
import { expect, test, vi } from "vitest";

import { createTranslations } from "../../shared/i18n/createTranslations";
import { createStore } from "../../shared/state/createStore";
import { renderWithEnglish } from "../../test/renderWithEnglish";
import type { ScoutsClientSnapshot } from "../createScoutsClient";
import type { ScoutsControls, ScoutsUiState } from "../createScoutsControls";
import { trailKey, trailPaneKey } from "../navigation";
import { SCOUTS_SEED_PINS, SCOUTS_SEED_PROGRESS } from "../seed";
import { TRAIL_ART } from "../TrailScene/TrailScene";

import { ScoutsView } from "./ScoutsView";

const renderScouts = (screen: ScoutsUiState["screen"], extra: Partial<ScoutsUiState> = {}) => {
  const data = createStore<ScoutsClientSnapshot>({
    apiBaseUrl: "https://aerotizen-cal.vercel.app",
    offline: false,
    pins: SCOUTS_SEED_PINS,
    pinsToken: "",
    progress: SCOUTS_SEED_PROGRESS,
  });
  const ui = createStore<ScoutsUiState>({
    adventureId: null,
    draftAddress: data.getSnapshot().apiBaseUrl,
    draftToken: "",
    open: true,
    originYouthIndex: 0,
    returnKey: "",
    returnScreen: "",
    screen,
    selected: "tile:14440047:151",
    youthId: null,
    ...extra,
  });
  const controls = {
    activate: vi.fn(),
    close() {},
    isOpen: () => true,
    keydown() {},
    keyup() {},
    open() {},
    setDraft() {},
    subscribe: ui.subscribe,
  } satisfies ScoutsControls;
  const view = renderWithEnglish(
    <ScoutsView
      client={{ ...data, dispose() {}, refresh: () => Promise.resolve(), setEndpoint() {}, togglePin() {} }}
      controls={controls}
      translate={createTranslations("en").getSnapshot().t}
      ui={ui}
    />,
  );
  return { controls, data, ui, view };
};

test("the board shows both scouts, their ranks and the pinned electives", () => {
  const { view } = renderScouts("board");
  expect(view.getByRole("heading", { name: "Huck" })).toBeTruthy();
  expect(view.getByRole("heading", { name: "Jonah" })).toBeTruthy();
  const text = view.container.textContent ?? "";
  expect(text).toContain("Arrow of Light");
  expect(text).toContain("Bear");
  expect(text).toContain("1 of 2 electives");
  expect(text).toContain("0 of 2 electives");
  expect(text).toContain("Cycling");
  expect(text).toContain("Knife Safety");
  expect(text).toContain("Bears on Bikes");
  expect(text).toContain("Waiting for the first sync");
  expect(text).toContain("Pack 290");
  expect(text).not.toContain("+ Add elective");
  expect(view.getAllByRole("button", { name: "+ Add elective" })).toHaveLength(2);
});

test("the trail shows both scouts, parks each hiker, and opens the focused adventure", async () => {
  const { controls, ui, view } = renderScouts("trail", { selected: trailPaneKey("14440047") });
  expect(view.container.querySelector("[data-scouts-screen]")?.getAttribute("data-scouts-screen")).toBe("trail");
  expect(view.getByRole("heading", { name: "Huck" })).toBeTruthy();
  expect(view.getByRole("heading", { name: "Jonah" })).toBeTruthy();
  const huck = view.container.querySelector('[data-trail-variant="pane"][data-youth="14440047"]');
  const names = [...(huck?.querySelectorAll("[data-trail-waypoint]") ?? [])].map((node) =>
    node.getAttribute("data-adventure"),
  );
  expect(names).toEqual(["64", "aol-citizenship", "160", "151", "162", "154", "aol-first-aid", "aol-duty-to-god"]);
  expect(new Set(names).size).toBe(names.length);
  expect(huck?.querySelector("[data-hiker]")?.getAttribute("data-adventure")).toBe("151");
  expect(view.container.querySelector('[data-trail-pane="14440047"]')?.getAttribute("data-focused")).toBe("true");
  expect(view.container.querySelector("[data-trail-waypoint][data-focused='true']")).toBeNull();
  expect(huck?.querySelector('[data-summit="arrow-of-light"]')?.getAttribute("viewBox")).toBe("0 0 120 120");
  expect(view.container.querySelector('[data-summit="bear"]')?.getAttribute("viewBox")).toBe("0 0 120 120");
  expect(view.container.querySelector("[data-scouts-mode]")?.getAttribute("data-scouts-mode")).toBe("trail");
  expect(view.container.textContent).toContain("exit");
  expect(view.container.textContent).not.toContain("pin / unpin");
  const photos = [...view.container.querySelectorAll("img")].map((image) => image.getAttribute("src"));
  expect(photos.filter((src) => src === TRAIL_ART.pane)).toHaveLength(2);
  expect(photos.filter((src) => src === TRAIL_ART.hiker)).toHaveLength(2);

  await act(() => {
    ui.set({ ...ui.getSnapshot(), selected: trailKey("14440047", "aol-duty-to-god") });
  });
  expect(huck?.querySelector("[data-hiker]")?.getAttribute("data-adventure")).toBe("151");
  expect(huck?.querySelector('[data-trail-waypoint="aol-duty-to-god"]')?.getAttribute("data-focused")).toBe("true");
  expect(view.container.querySelector('[data-trail-pane="14440047"]')?.hasAttribute("data-focused")).toBe(false);
  expect(view.container.textContent).toContain("to the pane");
  const duty = view.getByRole("button", { name: /Duty to God/ });
  fireEvent.click(duty);
  expect(controls.activate).toHaveBeenCalledTimes(1);
  expect(controls.activate).toHaveBeenCalledWith(trailKey("14440047", "aol-duty-to-god"));
});

test("the full-screen trail uses the panorama and keeps the hiker on current progress", async () => {
  const { ui, view } = renderScouts("trail-detail", {
    selected: trailKey("14440047", "151"),
    youthId: "14440047",
  });
  expect(view.container.querySelector("[data-scouts-screen]")?.getAttribute("data-scouts-screen")).toBe("trail-detail");
  const scene = view.container.querySelector('[data-trail-variant="panorama"][data-youth="14440047"]');
  expect(scene?.querySelector("[data-hiker]")?.getAttribute("data-adventure")).toBe("151");
  expect(scene?.querySelector('[data-trail-waypoint="151"]')?.getAttribute("data-focused")).toBe("true");
  expect(view.container.querySelector('[data-youth="14440049"]')).toBeNull();
  const photos = [...view.container.querySelectorAll("img")].map((image) => image.getAttribute("src"));
  expect(photos).toContain(TRAIL_ART.panorama);
  expect(view.container.textContent).toContain("to both scouts");
  await act(() => {
    ui.set({ ...ui.getSnapshot(), selected: trailKey("14440047", "162") });
  });
  expect(scene?.querySelector("[data-hiker]")?.getAttribute("data-adventure")).toBe("151");
  expect(scene?.querySelector('[data-trail-waypoint="162"]')?.getAttribute("data-focused")).toBe("true");
});

test("a checklist shows the requirement text and a hidden adventure stays a placeholder", () => {
  const bikes = renderScouts("checklist", { adventureId: "118", youthId: "14440049" });
  const bikesText = bikes.view.container.textContent ?? "";
  expect(bikesText).toContain("Show how to properly wear a bicycle helmet.");
  expect(bikesText).toContain("Demonstrate how to operate brakes.");
  expect(bikesText).toContain("View only");
  expect(bikes.view.container.querySelector('[data-requirement="5"]')?.getAttribute("data-status")).toBe("Completed");
  bikes.view.unmount();

  const archery = renderScouts("checklist", { adventureId: "aol-archery", youthId: "14440047" });
  expect(archery.view.container.textContent ?? "").toContain("Requirements for this adventure are not shown.");
  expect(archery.view.container.querySelector("[data-requirement]")).toBeNull();
});

test("the picker marks pinned electives and updates the pin when the list changes", async () => {
  const { data, view } = renderScouts("electives", { selected: "elective:14440047:154", youthId: "14440047" });
  const pinned = (id: string) => view.container.querySelector('[data-adventure="' + id + '"] [data-pinned="true"]');
  expect(pinned("154")).toBeTruthy();
  expect(pinned("160")).toBeTruthy();
  expect(pinned("aol-archery")).toBeNull();
  await act(() => {
    data.set({
      ...data.getSnapshot(),
      pins: {
        schemaVersion: 1,
        youth: [{ adventureIds: ["160", "aol-archery", "aol-bb-gun", "aol-fishing"], youthId: "14440047" }],
      },
    });
  });
  expect(pinned("154")).toBeNull();
  expect(pinned("160")).toBeTruthy();
  expect(pinned("aol-archery")).toBeTruthy();
  expect(pinned("aol-fishing")).toBeTruthy();
});
