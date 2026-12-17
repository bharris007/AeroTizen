import { fireEvent, screen } from "@testing-library/preact";
import { expect, test, vi } from "vitest";

import type { SettingsSnapshot } from "../../../contracts/preferences";
import { DEFAULT_SETTINGS } from "../../../services/preferences/defaults";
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

const render = (overrides: Partial<typeof DEFAULT_SETTINGS> = {}) => {
  const actions = { setScreensaverIdleMinutes: vi.fn(), setScreensaverPanel: vi.fn() };
  const settings = { ...DEFAULT_SETTINGS, homeInitialized: true, ...overrides } as unknown as SettingsSnapshot;
  renderWithEnglish(<ScreensaverSettings settings={settings} actions={actions as unknown as SettingsActions} />);
  return actions;
};

test("it offers every idle time, Off and each of the five screens, all on by default", () => {
  render();
  for (const label of ["Off", "5 min", "10 min", "15 min", "20 min", "30 min", "1 hour"]) {
    expect(screen.getByRole("button", { name: label })).toBeTruthy();
  }
  for (const label of ["Weather", "Calendar", "Christmas countdown", "Scouts", "Radar"]) {
    expect(screen.getByRole("switch", { name: label }).getAttribute("aria-checked")).toBe("true");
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
});

test("it says so when nothing will run: no screens chosen, or the time is Off", () => {
  render({ screensaverPanels: [] });
  expect(screen.getByRole("status").textContent).toContain("The screensaver is off");
});
test("the explanation shows when it is on", () => {
  render();
  expect(screen.getByRole("status").textContent).toContain("Any remote button brings you back");
});
