const { test, expect } = require("./launcher_fixture.cjs");

const LONG_CITY = "A very long fixture city name";
const LONGEST_DATE_DAY = "2026-09-30T10:20:00Z";
const STATUS_PARTS = ["#weather", "#date", "#time"];
const CITY = "#weather > span";
const TEMPERATURE = "#weather > b";

const openHome = async (page, settings, city, day) => {
  await page.route("https://**/*", (route) => route.fulfill({ body: "{}" }));
  await page.route("http://127.0.0.1:47790/**", (route) => route.fulfill({ body: "{}" }));
  await page.clock.setFixedTime(new Date(day));
  await page.addInitScript(
    ([settings, city, day]) => {
      localStorage.setItem(
        "aerotizen.settings.v1",
        JSON.stringify({
          home: ["demo0"],
          background: "black",
          clockLayout: "classic",
          showWeather: true,
          weatherShowLocation: true,
          ...settings,
        }),
      );
      localStorage.setItem(
        "aerotizen.weather.v2",
        JSON.stringify({ temp: 12, code: 3, day: 1, at: Date.parse(day), unit: "C", source: "auto", city }),
      );
    },
    [settings, city, day],
  );
  await page.goto("/");
  await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await expect(page.locator(TEMPERATURE)).toHaveText(/^\d+°$/);
  // The header shows only the temperature, never the city, even with the old location setting on.
  await expect(page.locator(CITY)).toHaveCount(0);
};

const headerFit = (page) =>
  page.evaluate(
    ([parts, temperature]) => {
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      const tabs = box("[data-header-tabs]");
      const [reading, date] = [box(temperature), box("#date")];
      const gaps = parts.map((part) => Math.round(Math.max(tabs.left - box(part).right, box(part).left - tabs.right)));
      return {
        nearestPart: Math.min(...gaps),
        readingToDate: Math.round(Math.max(date.left - reading.right, reading.left - date.right)),
      };
    },
    [STATUS_PARTS, TEMPERATURE],
  );

for (const [theme, language] of [
  ["classic", "en"],
  ["glass", "ar"],
]) {
  test(`${theme} ${language} header keeps long weather and date text clear of navigation`, async ({ page }) => {
    await openHome(page, { theme, language, dateFormat: "long" }, LONG_CITY, LONGEST_DATE_DAY);
    await expect(page.locator("html")).toHaveAttribute("lang", language);
    await expect(page.locator("#weather")).toBeVisible();
    await expect(page.locator("#date")).toBeVisible();
    await expect(page.locator("#time")).toBeVisible();
    const fit = await headerFit(page);
    expect(fit.nearestPart).toBeGreaterThan(0);
    expect(fit.readingToDate).toBeGreaterThan(0);
    await expect(page.locator("[data-header-tabs]")).toBeInViewport();
  });
}

test("the Wi-Fi status sits at the far right past the clock and the remote never stops on it", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await openHome(page, { theme: "classic", language: "en", showNetwork: true }, "", LONGEST_DATE_DAY);
  const network = page.locator("[data-header-status] #network");
  await expect(network).toBeVisible();
  await expect(page.locator("[data-header-shortcuts] #network")).toHaveCount(0);
  const layout = await page.evaluate(() => {
    const box = (selector) => document.querySelector(selector).getBoundingClientRect();
    const [network, time, header] = [box("#network"), box("#time"), box("[data-home-header]")];
    return {
      afterTime: Math.round(network.left - time.right),
      rightInset: Math.round(header.right - network.right),
      viewport: network.right <= window.innerWidth && network.bottom <= window.innerHeight,
    };
  });
  expect(layout.afterTime).toBeGreaterThan(0);
  expect(layout.rightInset).toBe(64);
  expect(layout.viewport).toBe(true);

  // Up twice reaches the tabs; Right holds at Watch and Left walks the shortcuts with no Wi-Fi stop.
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  const focused = () => page.evaluate(() => document.querySelector('[data-home-header] [id][data-focused="true"]')?.id);
  const stops = [];
  for (const key of [
    "ArrowRight",
    "ArrowRight",
    "ArrowLeft",
    "ArrowLeft",
    "ArrowLeft",
    "ArrowLeft",
    "ArrowLeft",
    "ArrowLeft",
  ]) {
    await page.keyboard.press(key);
    stops.push(await focused());
  }
  expect(stops).toEqual([
    "home-tab",
    "home-tab",
    "family-tab",
    "scouts-shortcut",
    "christmas-shortcut",
    "eagle-shortcut",
    "gear",
    "gear",
  ]);
});
