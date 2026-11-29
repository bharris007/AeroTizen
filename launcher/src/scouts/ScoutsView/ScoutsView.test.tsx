import { act } from "@testing-library/preact";
import { expect, test, vi } from "vitest";

import { createTranslations } from "../../shared/i18n/createTranslations";
import { createStore } from "../../shared/state/createStore";
import { renderWithEnglish } from "../../test/renderWithEnglish";
import type { ScoutsClientSnapshot } from "../createScoutsClient";
import type { ScoutsControls, ScoutsUiState } from "../createScoutsControls";
import { SCOUTS_SEED_PINS, SCOUTS_SEED_PROGRESS } from "../seed";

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
  return { controls, data, view };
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
