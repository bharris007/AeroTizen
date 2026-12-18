import { act, fireEvent, screen } from "@testing-library/preact";
import { expect, test, vi } from "vitest";

import type { CalendarEvent, FamilyCalendarSnapshot } from "../../../contracts/familyCalendar";
import type { FamilyForecastSnapshot } from "../../../contracts/familyForecast";
import {
  activeRadarImageLoads,
  queuedRadarImageLoads,
  RADAR_LOAD_WATCHDOG_MS,
  resetRadarImageQueue,
} from "../../../services/radar/radarImageLoader";
import { MAX_RADAR_IMAGE_HEIGHT, MAX_RADAR_IMAGE_WIDTH } from "../../../services/radar/rainViewer";
import { createStore } from "../../../shared/state/createStore";
import { renderWithEnglish } from "../../../test/renderWithEnglish";
import { createCardEnvironment } from "../../test/createCardEnvironment";
import type { FamilyPane, HomeState } from "../../types";
import { FamilyBoard } from "../FamilyBoard/FamilyBoard";

import { FamilyExpanded } from "./FamilyExpanded";

// Chicago is UTC-6 on 15 January 2026, a Thursday.
const NOON = Date.UTC(2026, 0, 15, 18, 30);
const at = (day: number, hour: number) => Date.UTC(2026, 0, 15 + day, hour + 6);

const forecast: FamilyForecastSnapshot = {
  code: 61,
  conditions: { feelsLike: 66.6, humidity: 81, windSpeed: 12.4 },
  days: [
    { code: 61, high: 75, low: 51, precipitation: 70, weekday: 4 },
    { code: 2, high: 66, low: 48, weekday: 5 },
  ],
  high: 75,
  hours: [
    { code: 61, hour: 12, precipitation: 60, temperature: 70 },
    { code: 2, hour: 13, precipitation: 5, temperature: 71 },
  ],
  latitude: 35.9251,
  locationLabel: "Franklin, TN",
  longitude: -86.8689,
  low: 51,
  status: "ready",
  sunriseMinute: 7 * 60 + 5,
  sunsetMinute: 17 * 60 + 2,
  temperature: 72.4,
  timeZone: "America/Chicago",
};

const timed = (id: string, name: string, day: number, hour: number): CalendarEvent => ({
  allDay: false,
  calendarId: "family",
  color: "#33b679",
  end: at(day, hour + 1),
  id,
  start: at(day, hour),
  title: name,
});

const events: CalendarEvent[] = [
  timed("a", "Dentist", 0, 9),
  timed("b", "Soccer", 1, 16),
  timed("c", "Piano", 2, 15),
  timed("d", "Far away", 4, 10),
  {
    allDay: true,
    calendarId: "family",
    color: "#8e24aa",
    endDay: 20470,
    id: "e",
    startDay: 20469,
    title: named("Trip"),
  },
];

function named(name: string) {
  return name;
}

const environment = (patch: Partial<HomeState>, nextForecast: FamilyForecastSnapshot = forecast) => {
  const env = createCardEnvironment("family-calendar");
  env.state.set({ ...env.state.getSnapshot(), page: "family", ...patch });
  const calendar: FamilyCalendarSnapshot = {
    events,
    pairing: { code: "", expiresAt: 0, state: "idle", url: "" },
    statuses: {},
    syncing: false,
  };
  return {
    ...env,
    runtime: { ...env.runtime, familyCalendar: createStore(calendar), familyForecast: createStore(nextForecast) },
    status: { time: createStore(NOON) },
  } as unknown as typeof env;
};

const open = (expanded: FamilyPane, patch: Partial<HomeState> = {}) => {
  const env = environment({ expanded, ...patch });
  const view = renderWithEnglish(<FamilyExpanded env={env} timeFormat="12" unit="F" />);
  return { env, ...view };
};

test("shows nothing until a pane is expanded", () => {
  const env = environment({ expanded: null });
  const { container } = renderWithEnglish(<FamilyExpanded env={env} timeFormat="12" unit="F" />);
  expect(container.querySelector("[data-family-overlay]")).toBeNull();
});

test("a second Back on Home cannot leave a hidden second radar instance", () => {
  const env = environment({
    active: true,
    expanded: null,
    page: "family",
    weatherFocus: "view",
    weatherRadar: true,
  });
  const radarMap = {
    ...createStore({ frames: [], host: "", status: "loading" as const }),
    dispose() {},
    watch: vi.fn(() => () => undefined),
  };
  const view = {
    ...env,
    runtime: { ...env.runtime, radarMap },
    settings: createStore({ performanceMode: true, radarView: null }),
  } as unknown as typeof env;
  const ui = (
    <div>
      <FamilyBoard env={view} shown timeFormat="12" />
      <FamilyExpanded env={view} timeFormat="12" unit="F" />
    </div>
  );
  const { container, rerender } = renderWithEnglish(ui);

  expect(container.querySelectorAll("[data-family-radar-map]")).toHaveLength(1);
  expect(container.querySelector("[data-family-radar-map]")?.getAttribute("data-radar-chrome")).toBe("card");

  // Simulate the Tizen leftover: a stray card map left in a clipped column far down the page.
  const leftover = document.createElement("div");
  leftover.setAttribute("data-family-radar-map", "");
  leftover.setAttribute("data-radar-chrome", "card");
  leftover.setAttribute("data-testid", "leaked-radar");
  leftover.style.top = "2900px";
  container.querySelector("[data-family-weather-view]")?.append(leftover);
  expect(container.querySelectorAll("[data-family-radar-map]").length).toBeGreaterThan(1);

  // A second Back on Home (already collapsed) must prune the leftover so only one map remains.
  view.state.set({ ...view.state.getSnapshot(), expanded: null });
  rerender(
    <div>
      <FamilyBoard env={view} shown timeFormat="12" />
      <FamilyExpanded env={view} timeFormat="12" unit="F" />
    </div>,
  );

  expect(container.querySelectorAll("[data-family-radar-map]")).toHaveLength(1);
  expect(container.querySelector("[data-testid='leaked-radar']")).toBeNull();
  expect(container.querySelector("[data-family-radar-map]")?.getAttribute("data-radar-chrome")).toBe("card");
});

test("full-screen weather shows current conditions, details, hours and days", () => {
  const { container } = open("weather");
  expect(container.querySelector("[data-family-overlay='weather']")).not.toBeNull();
  expect(screen.getByText("72°")).toBeDefined();
  expect(screen.getByText("Rain")).toBeDefined();
  expect(screen.getByText("Feels like 67°")).toBeDefined();
  expect(screen.getByText("Wind 12 mph")).toBeDefined();
  expect(screen.getByText("Humidity 81%")).toBeDefined();
  expect(screen.getByText("70% chance of rain")).toBeDefined();
  expect(screen.getByText("Sunrise 7:05 AM")).toBeDefined();
  expect(screen.getByText("Sunset 5:02 PM")).toBeDefined();
  expect(screen.getByText("Now")).toBeDefined();
  expect(screen.getByText("60%")).toBeDefined();
  expect(screen.queryByText("5%")).toBeNull();
  expect(screen.getByText("2-day forecast")).toBeDefined();
  expect(container.querySelectorAll("[data-family-days] [data-family-day]")).toHaveLength(2);
  expect(screen.getByText("Press Back to close")).toBeDefined();
});

test("full-screen weather fills ten days and dates a weekday the second time it appears", () => {
  const days = Array.from({ length: 12 }, (_, index) => ({
    code: 1,
    dayOfMonth: 15 + index,
    high: 50 + index,
    low: 30,
    weekday: (4 + index) % 7,
  }));
  const env = environment({ expanded: "weather" }, { ...forecast, days });
  const { container } = renderWithEnglish(<FamilyExpanded env={env} timeFormat="12" unit="F" />);
  const labels = [...container.querySelectorAll("[data-family-days] [data-family-day]")].map(
    (row) => row.firstElementChild?.textContent,
  );
  expect(screen.getByText("10-day forecast")).toBeDefined();
  expect(labels).toEqual(["Today", "Fri", "Sat", "Sun", "Mon", "Tue", "Wed", "Thu 22", "Fri 23", "Sat 24"]);
});

test("full-screen calendar shows day columns for the span with a now line on today", () => {
  const { container } = open("calendar", { calendarSpan: 3, calendarStart: 0 });
  const columns = container.querySelectorAll("[data-calendar-column]");
  expect([...columns].map((column) => column.getAttribute("data-calendar-column"))).toEqual(["0", "1", "2"]);
  expect(screen.getByText("Dentist")).toBeDefined();
  expect(screen.getByText("Soccer")).toBeDefined();
  expect(screen.getByText("Piano")).toBeDefined();
  expect(screen.queryByText("Far away")).toBeNull();
  expect(screen.getByText("Trip").closest("[data-calendar-day]")?.getAttribute("data-calendar-day")).toBe("1");
  expect(container.querySelector("[data-calendar-column='0'] [data-family-now]")).not.toBeNull();
  expect(container.querySelectorAll("[data-family-now]")).toHaveLength(1);
  expect(screen.getByText("January 15 – January 17")).toBeDefined();
  expect(screen.getByRole("radio", { name: "3 days" }).getAttribute("aria-checked")).toBe("true");
  expect(container.querySelector("[data-calendar-grid]")?.getAttribute("data-focused")).toBe("true");
  expect(container.querySelector("[data-calendar-today]")).toBeNull();
});

test("the span toggle and paging arrows drive the controller", () => {
  const { container, env } = open("calendar", { calendarFocus: "span", calendarSpan: 5, calendarStart: 5 });
  expect(container.querySelectorAll("[data-calendar-column]")).toHaveLength(5);
  expect(container.querySelector("[data-calendar-spans]")?.getAttribute("data-focused")).toBe("true");
  expect(container.querySelector("[data-family-now]")).toBeNull();
  fireEvent.click(screen.getByRole("radio", { name: "1 day" }));
  expect(env.setCalendarSpan).toHaveBeenCalledWith(1);
  fireEvent.click(screen.getByRole("button", { name: "Later" }));
  expect(env.pageCalendar).toHaveBeenCalledWith(1);
  fireEvent.click(screen.getByRole("button", { name: "Earlier" }));
  expect(env.pageCalendar).toHaveBeenCalledWith(-1);
  fireEvent.click(screen.getByText("Back to today"));
  expect(env.calendarToday).toHaveBeenCalled();
});

test("one-day view names the whole date", () => {
  open("calendar", { calendarSpan: 1, calendarStart: 1 });
  expect(screen.getByText("Friday, January 16")).toBeDefined();
  expect(screen.getByText("Soccer")).toBeDefined();
  expect(screen.queryByText("Dentist")).toBeNull();
});

test("the Home calendar pane shows another day with its day control and a way back to today", () => {
  const env = environment({ calendarDay: 1, expanded: null, selected: "family-day" });
  const { container } = renderWithEnglish(<FamilyBoard env={env} shown timeFormat="12" />);
  expect(screen.getByText("Tomorrow")).toBeDefined();
  expect(screen.getByText("Friday, January 16")).toBeDefined();
  expect(screen.getByText("Soccer")).toBeDefined();
  expect(screen.queryByText("Dentist")).toBeNull();
  expect(container.querySelector("[data-family-now]")).toBeNull();
  const control = container.querySelector("[data-family-day-control]") as HTMLElement;
  expect(control.getAttribute("data-focused")).toBe("true");
  expect(screen.getByText("Friday")).toBeDefined();
  expect(screen.getByText("Back to today")).toBeDefined();
  fireEvent.click(container.querySelector("[data-family-day-step='1']") as HTMLElement);
  expect(env.shiftCalendarDay).toHaveBeenCalledWith(1);
  fireEvent.click(control);
  expect(env.shiftCalendarDay).toHaveBeenCalledWith(0);
});

test("full-screen radar keeps a remote toggle back to the forecast", () => {
  const env = environment({ expanded: "weather", weatherFocus: "radar", weatherRadar: true });
  const radarMap = {
    ...createStore({ frames: [], host: "", status: "loading" as const }),
    dispose() {},
    watch: vi.fn(() => () => undefined),
  };
  const view = {
    ...env,
    runtime: { ...env.runtime, radarMap },
    settings: createStore({ performanceMode: true }),
  } as unknown as typeof env;
  const { container } = renderWithEnglish(<FamilyExpanded env={view} timeFormat="12" unit="F" />);

  expect(container.querySelector("[data-family-overlay='weather']")).not.toBeNull();
  expect(container.querySelector("[data-family-expanded='radar']")).not.toBeNull();
  expect(screen.getByText("Loading radar")).toBeDefined();
  expect(screen.getByText("Franklin, TN")).toBeDefined();
  expect(screen.getByText("Press Back to close")).toBeDefined();
  expect(container.querySelector("[data-family-radar-zoom-level]")?.textContent).toBe("7");
  fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
  expect(env.zoomRadar).toHaveBeenCalledWith(1);
  fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
  expect(env.zoomRadar).toHaveBeenCalledWith(-1);
  const toggle = screen.getByRole("button", { name: "Show the forecast" });
  expect(toggle.getAttribute("data-focused")).toBe("true");
  expect(toggle.getAttribute("data-family-radar-toggle")).toBe("forecast");
  fireEvent.click(toggle);
  expect(env.toggleWeatherRadar).toHaveBeenCalledTimes(1);
});

test("the Home calendar pane marks today with a badge", () => {
  const env = environment({ calendarDay: 0, expanded: null });
  const { container } = renderWithEnglish(<FamilyBoard env={env} shown timeFormat="12" />);
  expect(container.querySelector("[data-family-relative='today']")?.textContent).toBe("Today");
  expect(container.querySelector("[data-family-back-to-today]")).toBeNull();
});

const finishQueuedImages = (root: ParentNode, extra: readonly HTMLImageElement[] = []) => {
  for (let step = 0; step < 30; step += 1) {
    if (activeRadarImageLoads() === 0 && queuedRadarImageLoads() === 0) {
      return;
    }
    const candidates = [...root.querySelectorAll("img"), ...extra];
    candidates.filter((image) => image.getAttribute("src")).forEach((image) => image.dispatchEvent(new Event("load")));
  }
};

test("full-screen radar is live-only: one latest image, no play or timeline, and releases images on exit", async () => {
  vi.useFakeTimers();
  resetRadarImageQueue();
  const width = vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(1920);
  const height = vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(1080);
  const stopWatch = vi.fn();
  try {
    const nowSec = Math.floor(NOON / 1000);
    const frames = Array.from({ length: 10 }, (_, index) => ({
      kind: "past" as const,
      path: "/v2/radar/f" + index,
      time: nowSec - (9 - index) * 600,
    }));
    const env = environment({
      expanded: "weather",
      weatherFocus: "zoomIn",
      weatherRadar: true,
    });
    const radarMap = {
      ...createStore({
        frames,
        generated: nowSec,
        host: "https://tilecache.rainviewer.com",
        status: "ready" as const,
      }),
      dispose() {},
      watch: vi.fn(() => stopWatch),
    };
    const view = {
      ...env,
      runtime: { ...env.runtime, radarMap },
      settings: createStore({ performanceMode: false }),
    } as unknown as typeof env;
    const { container, unmount } = renderWithEnglish(<FamilyExpanded env={view} timeFormat="12" unit="F" />);

    const mapNode = container.querySelector("[data-family-radar-map]");
    expect(mapNode?.getAttribute("data-radar-renderer")).toBe("single-image");
    const [imgWidth, imgHeight] = (mapNode?.getAttribute("data-radar-image-size") || "0x0").split("x").map(Number);
    expect(imgWidth).toBeLessThanOrEqual(MAX_RADAR_IMAGE_WIDTH);
    expect(imgHeight).toBeLessThanOrEqual(MAX_RADAR_IMAGE_HEIGHT);
    expect(container.querySelectorAll("canvas")).toHaveLength(0);
    expect(container.querySelector("[data-family-radar-timeline]")).toBeNull();
    expect(container.querySelector("[data-family-radar-play]")).toBeNull();
    expect(container.querySelector("[data-family-radar-lite-toggle]")).toBeNull();
    expect(container.querySelector("[data-family-radar-legend]")).not.toBeNull();
    expect(container.querySelector("[data-family-radar-marker]")).not.toBeNull();
    expect(container.querySelector("[data-radar-reference]")).not.toBeNull();
    expect(activeRadarImageLoads()).toBeLessThanOrEqual(1);
    expect(mapNode?.getAttribute("data-radar-frame")).toBe(String(nowSec));

    await act(() => {
      finishQueuedImages(container);
    });
    expect(container.querySelectorAll("[data-radar-slot]")).toHaveLength(1);
    vi.advanceTimersByTime(10 * 60 * 1000);
    expect(env.commandRadar).not.toHaveBeenCalledWith({ type: "tick" });

    const mountedImages = [...container.querySelectorAll("img")];
    expect(mountedImages.length).toBe(4);
    unmount();
    expect(stopWatch).toHaveBeenCalledTimes(1);
    expect(activeRadarImageLoads()).toBe(0);
    expect(queuedRadarImageLoads()).toBe(0);
    expect(mountedImages.every((image) => image.getAttribute("src") === null)).toBe(true);
  } finally {
    width.mockRestore();
    height.mockRestore();
    vi.useRealTimers();
    resetRadarImageQueue();
  }
});

test("full-screen radar shows unavailable after the 8s watchdog and keeps a Try again control", async () => {
  vi.useFakeTimers();
  resetRadarImageQueue();
  const width = vi.spyOn(Element.prototype, "clientWidth", "get").mockReturnValue(1920);
  const height = vi.spyOn(Element.prototype, "clientHeight", "get").mockReturnValue(1080);
  try {
    const nowSec = Math.floor(NOON / 1000);
    const frames = [
      { kind: "past" as const, path: "/v2/radar/f0", time: nowSec - 600 },
      { kind: "past" as const, path: "/v2/radar/f1", time: nowSec },
    ];
    const env = environment({
      expanded: "weather",
      weatherFocus: "zoomIn",
      weatherRadar: true,
    });
    const radarMap = {
      ...createStore({
        frames,
        generated: nowSec,
        host: "https://tilecache.rainviewer.com",
        status: "ready" as const,
      }),
      dispose() {},
      watch: vi.fn(() => () => undefined),
    };
    const view = {
      ...env,
      runtime: { ...env.runtime, radarMap },
      settings: createStore({ performanceMode: false }),
    } as unknown as typeof env;
    const { container, unmount } = renderWithEnglish(<FamilyExpanded env={view} timeFormat="12" unit="F" />);

    expect(container.querySelectorAll("img")).toHaveLength(4);
    expect(container.querySelectorAll("canvas")).toHaveLength(0);
    expect(container.querySelector("[data-family-radar-track]")).toBeNull();
    expect(container.querySelector("[data-family-radar-lite-toggle]")).toBeNull();

    await act(() => {
      vi.advanceTimersByTime(RADAR_LOAD_WATCHDOG_MS);
    });
    expect(screen.getByText("Live radar is unavailable")).toBeDefined();
    expect(container.querySelector("[data-family-radar-retry]")).not.toBeNull();
    expect(activeRadarImageLoads()).toBe(0);
    expect(queuedRadarImageLoads()).toBe(0);
    unmount();
  } finally {
    width.mockRestore();
    height.mockRestore();
    vi.useRealTimers();
    resetRadarImageQueue();
  }
});

test("live full-screen radar unmounts the card so only one radar instance is on screen", () => {
  const env = environment({
    active: true,
    expanded: "weather",
    page: "family",
    weatherFocus: "view",
    weatherRadar: true,
  });
  const radarMap = {
    ...createStore({ frames: [], host: "", status: "loading" as const }),
    dispose() {},
    watch: vi.fn(() => () => undefined),
  };
  const view = {
    ...env,
    runtime: { ...env.runtime, radarMap },
    settings: createStore({ performanceMode: true, radarView: null }),
  } as unknown as typeof env;
  const ui = (
    <div>
      <FamilyBoard env={view} shown timeFormat="12" />
      <FamilyExpanded env={view} timeFormat="12" unit="F" />
    </div>
  );
  const { container, rerender } = renderWithEnglish(ui);

  const liveMaps = container.querySelectorAll("[data-family-radar-map]");
  expect(liveMaps).toHaveLength(1);
  expect(liveMaps[0]?.getAttribute("data-radar-chrome")).toBe("full");
  expect(container.querySelector("[data-radar-chrome='card']")).toBeNull();
  expect(container.querySelector("[data-family-overlay='weather']")).not.toBeNull();
  expect(container.querySelector("[data-family-board]")?.hasAttribute("hidden")).toBe(true);

  for (let step = 0; step < 4; step += 1) {
    view.state.set({ ...view.state.getSnapshot(), expanded: null });
    rerender(ui);
    view.state.set({ ...view.state.getSnapshot(), expanded: "weather" });
    rerender(ui);
    expect(container.querySelectorAll("[data-family-radar-map]")).toHaveLength(1);
    expect(container.querySelector("[data-family-radar-map]")?.getAttribute("data-radar-chrome")).toBe("full");
    expect(container.querySelector("[data-radar-chrome='card']")).toBeNull();
  }

  view.state.set({ ...view.state.getSnapshot(), expanded: null });
  rerender(
    <div>
      <FamilyBoard env={view} shown timeFormat="12" />
      <FamilyExpanded env={view} timeFormat="12" unit="F" />
    </div>,
  );

  const cardMaps = container.querySelectorAll("[data-family-radar-map]");
  expect(cardMaps).toHaveLength(1);
  expect(cardMaps[0]?.getAttribute("data-radar-chrome")).toBe("card");
  expect(container.querySelector("[data-family-overlay]")).toBeNull();
});
