import { cleanup, fireEvent, screen } from "@testing-library/preact";
import { expect, test, vi } from "vitest";

import type { QuietTime, SettingsSnapshot } from "../../../contracts/preferences";
import { SHOW_GAMES_TAB } from "../../../games/showGamesTab";
import { DEFAULT_QUIET_TIME_ID, MAX_QUIET_TIMES } from "../../../screensaver/quietTime";
import { DEFAULT_SETTINGS } from "../../../services/preferences/defaults";
import { InputScopeContext } from "../../../shared/input/context";
import { createInputScope } from "../../../shared/input/createInputScope";
import { createNavigation } from "../../../shared/navigation/createNavigation";
import { createStore } from "../../../shared/state/createStore";
import { renderWithEnglish } from "../../../test/renderWithEnglish";
import type { Category } from "../../layout/categories";
import type { SettingsActions } from "../../types";

import { ScreensaverSettings } from "./ScreensaverSettings";

const environment = {
  drawer: createStore<{ category: Category; expanded: boolean }>({ category: "screensaver", expanded: true }),
  navigation: createNavigation(() => undefined),
};
vi.mock("../../hooks/useSettingsEnvironment", () => ({ useSettingsEnvironment: () => environment }));

const input = createInputScope();
const quietActions = () => ({
  addQuietTime: vi.fn(),
  cycleQuietTimeDays: vi.fn(),
  removeQuietTime: vi.fn(),
  setQuietTimeEnabled: vi.fn(),
  setScreensaverGame: vi.fn(),
  setScreensaverIdleMinutes: vi.fn(),
  setScreensaverPanel: vi.fn(),
  stepQuietTimeHour: vi.fn(),
});
const render = (overrides: Partial<typeof DEFAULT_SETTINGS> = {}) => {
  const actions = quietActions();
  const settings = {
    ...DEFAULT_SETTINGS,
    homeInitialized: true,
    timeFormat: "12",
    ...overrides,
  } as unknown as SettingsSnapshot;
  renderWithEnglish(
    <InputScopeContext.Provider value={input}>
      <ScreensaverSettings settings={settings} actions={actions as unknown as SettingsActions} />
    </InputScopeContext.Provider>,
  );
  return actions;
};

test("it offers every idle time, Off and each of the screens, all on by default", () => {
  render();
  for (const label of ["Off", "5 min", "10 min", "15 min", "20 min", "30 min", "1 hour"]) {
    expect(screen.getByRole("button", { name: label })).toBeTruthy();
  }
  const screens = ["Weather", "Calendar", "Countdown", "Scouts", "Radar"];
  const games = [
    "Games",
    "Wakebreak",
    "Moonshot",
    "Moon Aliens",
    "Island Run",
    "Rebound King",
    "Quest of the Full Send",
    "Adventures of Captain Black Feather",
    "Zoomies!",
  ];
  for (const label of SHOW_GAMES_TAB ? [...screens, ...games] : screens) {
    expect(screen.getByRole("switch", { name: label }).getAttribute("aria-checked")).toBe("true");
  }
  if (!SHOW_GAMES_TAB) {
    for (const label of games) {
      expect(screen.queryByRole("switch", { name: label })).toBeNull();
    }
  }
  expect(screen.getByRole("button", { name: "20 min" }).getAttribute("aria-pressed")).toBe("true");
});

test("choosing a time and toggling a screen report to the settings actions", () => {
  const actions = render({ screensaverPanels: ["weather"] });
  fireEvent.click(screen.getByRole("button", { name: "10 min" }));
  expect(actions.setScreensaverIdleMinutes).toHaveBeenCalledWith(10);
  fireEvent.click(screen.getByRole("switch", { name: "Radar" }));
  expect(actions.setScreensaverPanel).toHaveBeenCalledWith("radar", true);
  fireEvent.click(screen.getByRole("switch", { name: "Weather" }));
  expect(actions.setScreensaverPanel).toHaveBeenCalledWith("weather", false);
  if (SHOW_GAMES_TAB) {
    fireEvent.click(screen.getByRole("switch", { name: "Moonshot" }));
    expect(actions.setScreensaverGame).toHaveBeenCalledWith("moonshot", false);
  }
});

test.skipIf(!SHOW_GAMES_TAB)(
  "a TV that saved screens before Games existed still shows Games off and easy to turn on",
  () => {
    render({ screensaverPanels: ["weather", "calendar", "christmas", "scouts", "radar"] });
    expect(screen.getByRole("switch", { name: "Games" }).getAttribute("aria-checked")).toBe("false");
    expect(screen.getByRole("switch", { name: "Wakebreak" }).getAttribute("aria-checked")).toBe("true");
  },
);

test.skipIf(!SHOW_GAMES_TAB)("each game thumbnail can be turned off or back on from the Screensaver page", () => {
  const actions = render({ screensaverGames: ["wakebreak", "moonshot", "island-run"] });
  expect(screen.getByRole("switch", { name: "Moon Aliens" }).getAttribute("aria-checked")).toBe("false");
  fireEvent.click(screen.getByRole("switch", { name: "Moonshot" }));
  expect(actions.setScreensaverGame).toHaveBeenCalledWith("moonshot", false);
  fireEvent.click(screen.getByRole("switch", { name: "Moon Aliens" }));
  expect(actions.setScreensaverGame).toHaveBeenCalledWith("moon-aliens", true);
});

test("it says so when nothing will run: no screens chosen, or the time is Off", () => {
  render({ screensaverPanels: [] });
  expect(screen.getByRole("status").textContent).toContain("The screensaver is off");
});
test("the explanation shows when it is on", () => {
  render();
  expect(screen.getByRole("status").textContent).toContain("Any remote button brings you back");
});

const weekdayMorning = "Weekdays · 7:00 AM – 8:00 AM";

test("quiet time starts as weekday mornings and the remote controls report each edit", () => {
  const actions = render();
  expect(screen.getByRole("heading", { name: "Quiet Time" })).toBeTruthy();
  expect(screen.getByRole("heading", { name: weekdayMorning })).toBeTruthy();
  expect(screen.getByRole("switch", { name: weekdayMorning }).getAttribute("aria-checked")).toBe("true");
  fireEvent.click(screen.getByRole("switch", { name: weekdayMorning }));
  expect(actions.setQuietTimeEnabled).toHaveBeenCalledWith(DEFAULT_QUIET_TIME_ID, false);
  fireEvent.click(screen.getByRole("button", { name: "Days, Weekdays" }));
  expect(actions.cycleQuietTimeDays).toHaveBeenCalledWith(DEFAULT_QUIET_TIME_ID);
  fireEvent.click(screen.getByRole("button", { name: "Decrease Start, 7:00 AM" }));
  expect(actions.stepQuietTimeHour).toHaveBeenCalledWith(DEFAULT_QUIET_TIME_ID, "startHour", -1);
  fireEvent.click(screen.getByRole("button", { name: "Increase End, 8:00 AM" }));
  expect(actions.stepQuietTimeHour).toHaveBeenCalledWith(DEFAULT_QUIET_TIME_ID, "endHour", 1);
  fireEvent.click(screen.getByRole("button", { name: "Remove " + weekdayMorning }));
  expect(actions.removeQuietTime).toHaveBeenCalledWith(DEFAULT_QUIET_TIME_ID);
  fireEvent.click(screen.getByRole("button", { name: "Add quiet time" }));
  expect(actions.addQuietTime).toHaveBeenCalledOnce();
});

test("a second quiet window is shown with the clock format, and Add stops at the limit", () => {
  const evening: QuietTime = { id: "evening", enabled: true, days: "everyday", startHour: 21, endHour: 22 };
  render({ quietTimes: [evening], timeFormat: "24" });
  expect(screen.getByRole("heading", { name: "Every day · 21:00 – 22:00" })).toBeTruthy();
  expect(screen.getByRole("button", { name: "Add quiet time" }).getAttribute("aria-disabled")).not.toBe("true");
  cleanup();
  const full = Array.from({ length: MAX_QUIET_TIMES }, (_, index) => ({ ...evening, id: "rule-" + index }));
  const blocked = render({ quietTimes: full, timeFormat: "24" });
  const add = screen.getByRole("button", { name: "Add quiet time" });
  expect(add.getAttribute("aria-disabled")).toBe("true");
  fireEvent.click(add);
  expect(blocked.addQuietTime).not.toHaveBeenCalled();
});

test("with every quiet window removed, only Add quiet time remains", () => {
  render({ quietTimes: [] });
  expect(screen.queryByRole("heading", { name: weekdayMorning })).toBeNull();
  expect(screen.getByRole("button", { name: "Add quiet time" })).toBeTruthy();
});
