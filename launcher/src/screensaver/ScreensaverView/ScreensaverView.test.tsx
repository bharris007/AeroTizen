import { cleanup } from "@testing-library/preact";
import { afterEach, expect, test } from "vitest";

import { createStore } from "../../shared/state/createStore";
import { renderWithEnglish } from "../../test/renderWithEnglish";
import { createScreensaverTimings, type ScreensaverState } from "../createScreensaverControls";
import { createScreensaverEnvironment } from "../test/createScreensaverEnvironment";

import { ScreensaverView } from "./ScreensaverView";

afterEach(cleanup);

const state = (patch: Partial<ScreensaverState>) =>
  createStore<ScreensaverState>({ blending: false, current: "weather", incoming: null, phase: "on", ...patch });

test("nothing is drawn while it is off, and only the panel on screen is built", () => {
  const { env } = createScreensaverEnvironment();
  const timings = createScreensaverTimings();
  const off = renderWithEnglish(
    <ScreensaverView environment={env} state={state({ phase: "off" })} timings={timings} />,
  );
  expect(off.container.querySelector("[data-screensaver]")).toBeNull();
  off.unmount();
  const on = renderWithEnglish(<ScreensaverView environment={env} state={state({})} timings={timings} />);
  expect(on.container.querySelectorAll("[data-screensaver-panel]")).toHaveLength(1);
  expect(on.container.querySelector("[data-screensaver-panel='weather']")?.getAttribute("data-visible")).toBe("true");
});

test("the next panel is built beside the current one, hidden until it blends in", () => {
  const { env } = createScreensaverEnvironment();
  const timings = createScreensaverTimings();
  const store = state({ incoming: "calendar" });
  const { container } = renderWithEnglish(<ScreensaverView environment={env} state={store} timings={timings} />);
  const visible = (panel: string) =>
    container.querySelector("[data-screensaver-panel='" + panel + "']")?.getAttribute("data-visible");
  expect(visible("weather")).toBe("true");
  expect(visible("calendar")).toBe("false");
});
