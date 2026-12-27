import { cleanup, screen } from "@testing-library/preact";
import { afterEach, expect, test } from "vitest";

import { SCOUTS_SEED_PINS, SCOUTS_SEED_PROGRESS } from "../../scouts/seed";
import { renderWithEnglish } from "../../test/renderWithEnglish";
import type { ScreensaverPanel as PanelName } from "../createScreensaverControls";
import { createScreensaverEnvironment } from "../test/createScreensaverEnvironment";

import { ScreensaverPanel } from "./ScreensaverPanel";

afterEach(cleanup);

const show = (panel: PanelName) => {
  const { env, ...rest } = createScreensaverEnvironment();
  return { ...rest, ...renderWithEnglish(<ScreensaverPanel environment={env} panel={panel} />) };
};

test("the weather panel is the full-screen forecast with no Back hint", () => {
  show("weather");
  expect(screen.getByText("Franklin, TN")).toBeTruthy();
  expect(screen.queryByText("Press Back to close")).toBeNull();
});

test("the calendar panel shows three days of events and none of the paging controls", () => {
  const { container } = show("calendar");
  expect(container.querySelector('[data-calendar-span="3"]')).not.toBeNull();
  expect(screen.getByText("Dentist")).toBeTruthy();
  expect(container.querySelector("[data-calendar-page]")).toBeNull();
  expect(container.querySelector("[data-calendar-spans]")).toBeNull();
});

test("a game poster slide is the full-bleed 16:9 artwork", () => {
  const { container } = show("game-island-run");
  expect(container.querySelector("[data-game-screensaver='island-run'] img")?.getAttribute("src")).toBe(
    "assets/games/island-run.png",
  );
});

test("the Countdown panel is the year-round countdown scene", () => {
  const { container } = show("christmas");
  expect(container.querySelector("[data-christmas-countdown]")).not.toBeNull();
  expect(container.querySelector("[data-countdown-event]")).not.toBeNull();
});

test("each Scouts slide is one scout's full-screen trail, with no key hints", () => {
  const { env, scouts } = createScreensaverEnvironment();
  scouts.set({
    ...scouts.getSnapshot(),
    pins: SCOUTS_SEED_PINS,
    progress: SCOUTS_SEED_PROGRESS,
  });
  const huck = renderWithEnglish(<ScreensaverPanel environment={env} panel="scouts-0" />);
  expect(huck.container.querySelector("[data-scouts-trail]")?.getAttribute("data-youth")).toBe("14440047");
  expect(huck.container.textContent).toContain("Huck");
  expect(huck.container.textContent).toContain("Arrow of Light");
  expect(huck.container.querySelector("[data-hiker]")?.getAttribute("data-adventure")).toBe("151");
  expect(huck.container.querySelector("kbd")).toBeNull();
  expect(scouts.refresh).toHaveBeenCalledTimes(1);
  huck.unmount();

  const jonah = renderWithEnglish(<ScreensaverPanel environment={env} panel="scouts-1" />);
  expect(jonah.container.querySelector("[data-scouts-trail]")?.getAttribute("data-youth")).toBe("14440049");
  expect(jonah.container.textContent).toContain("Jonah");
  expect(jonah.container.querySelector('[data-summit="bear"]')).not.toBeNull();
  expect(scouts.refresh).toHaveBeenCalledTimes(2);
  jonah.unmount();
});

test("the radar panel watches the radar service and leaves Home's own radar map alone", () => {
  const { env, radarMap } = createScreensaverEnvironment();
  const homeCard = document.createElement("div");
  homeCard.setAttribute("data-family-radar-map", "");
  homeCard.setAttribute("data-radar-chrome", "card");
  document.body.append(homeCard);
  const { container, unmount } = renderWithEnglish(<ScreensaverPanel environment={env} panel="radar" />);
  const map = container.querySelector("[data-radar-chrome='full']");
  expect(map?.hasAttribute("data-radar-isolated")).toBe(true);
  expect(map?.hasAttribute("data-family-radar-map")).toBe(false);
  expect(radarMap.watch).toHaveBeenCalledTimes(1);
  expect(homeCard.isConnected).toBe(true);
  unmount();
  homeCard.remove();
});
