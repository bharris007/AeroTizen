const { test, expect } = require("./launcher_fixture.cjs");

const IDLE_MS = 20 * 60 * 1000;
const PANEL_MS = 60 * 1000;
// Monday 3:00 PM, outside the default weekday 7:00–8:00 quiet window, so these journeys stay deterministic.
const outsideQuietHours = () => new Date(2026, 11, 14, 15, 0, 0);

test.beforeEach(async ({ page }) => {
  await page.route("https://**/*", (route) => route.fulfill({ contentType: "application/json", body: "{}" }));
  await page.route("http://127.0.0.1:47790/**", (route) => route.fulfill({ body: "{}" }));
  // Seeded once per tab, so a reload keeps whatever the test saved.
  await page.addInitScript(() => {
    if (!sessionStorage.getItem("seeded")) {
      sessionStorage.setItem("seeded", "1");
      localStorage.setItem(
        "aerotizen.settings.v1",
        JSON.stringify({ home: ["__fire"], background: "black", showWeather: false, language: "en" }),
      );
    }
  });
});

test("after twenty quiet minutes the screensaver rotates, and the key that wakes it does nothing else", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install({ time: outsideQuietHours() });
  await page.goto("/");
  await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
  const gamesShown = (await page.locator("#games-tab").count()) > 0;
  const saver = page.locator("[data-screensaver]");
  const panel = (name) => page.locator('[data-screensaver-panel="' + name + '"][data-visible="true"]');
  const fullScreen = page.locator("[data-family-overlay]");
  const card = page.getByRole("button", { name: /^Weather, / });
  await expect(card).toBeFocused();

  await test.step("it stays away until the full idle time has passed, and key presses restart the wait", async () => {
    await page.clock.runFor(IDLE_MS - 1000);
    await expect(saver).toHaveCount(0);
    await page.keyboard.press("ArrowLeft");
    await page.clock.runFor(IDLE_MS - 1000);
    await expect(saver).toHaveCount(0);
    await page.clock.runFor(1000);
    await expect(saver).toBeVisible();
    await expect(panel("weather")).toBeVisible();
  });

  await test.step("a minute later the next chosen screen has replaced the weather", async () => {
    await page.clock.runFor(PANEL_MS);
    await expect(panel(gamesShown ? "game-wakebreak" : "calendar")).toBeVisible();
    await expect(page.locator('[data-screensaver-panel="weather"]')).toHaveCount(0);
    if (!gamesShown) {
      await expect(page.locator('[data-screensaver-panel^="game-"]')).toHaveCount(0);
    }
  });

  await test.step("OK wakes it back to exactly where it was and does not also open the focused weather card", async () => {
    await page.keyboard.press("Enter");
    await page.clock.runFor(500);
    await expect(saver).toHaveCount(0);
    await expect(fullScreen).toHaveCount(0);
    await expect(card).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(fullScreen).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(fullScreen).toHaveCount(0);
  });

  await test.step("it never starts over the fireplace video", async () => {
    await page.evaluate(() => window.Fireplace.open());
    await page.clock.fastForward(IDLE_MS * 2);
    await expect(saver).toHaveCount(0);
  });
  expect(errors).toEqual([]);
});

test("Settings > Screensaver is driven by the remote, saves, and the rotation follows it", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install({ time: outsideQuietHours() });
  await page.goto("/");
  await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.locator('[data-key="section:screensaver"]').click();
  await expect(page.locator('[data-section-pane="screensaver"]')).toBeVisible();
  await page.clock.runFor(1000);
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("aerotizen.settings.v1")));
  const idle = (name) => page.getByRole("button", { name, exact: true });
  const panelSwitch = (name) => page.getByRole("switch", { name, exact: true });

  await test.step("everything starts on, with twenty minutes selected", async () => {
    await expect(idle("20 min")).toHaveAttribute("aria-pressed", "true");
    const gamesShown = (await panelSwitch("Games").count()) > 0;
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
    for (const name of gamesShown ? [...screens, ...games] : screens) {
      await expect(panelSwitch(name)).toHaveAttribute("aria-checked", "true");
    }
    if (!gamesShown) {
      for (const name of games) {
        await expect(panelSwitch(name)).toHaveCount(0);
      }
    }
  });

  await test.step("the D-pad reaches the choices and OK changes them", async () => {
    await expect(idle("Off")).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(idle("5 min")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(idle("5 min")).toHaveAttribute("aria-pressed", "true");
    expect((await saved()).screensaverIdleMinutes).toBe(5);
    for (
      let presses = 0;
      presses < 5 && !(await panelSwitch("Weather").evaluate((el) => el === document.activeElement));
      presses++
    ) {
      await page.keyboard.press("ArrowDown");
    }
    await expect(panelSwitch("Weather")).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(panelSwitch("Weather")).toHaveAttribute("aria-checked", "false");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(panelSwitch("Calendar")).toHaveAttribute("aria-checked", "false");
    const gamesShown = (await panelSwitch("Games").count()) > 0;
    if (gamesShown) {
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await page.keyboard.press("ArrowDown");
      await expect(panelSwitch("Games")).toBeFocused();
      await page.keyboard.press("Enter");
      await expect(panelSwitch("Games")).toHaveAttribute("aria-checked", "false");
      expect((await saved()).screensaverPanels).toEqual(["christmas", "scouts", "radar"]);
    } else {
      expect((await saved()).screensaverPanels).toEqual(["christmas", "scouts", "radar", "games"]);
    }
  });

  await test.step("back on Home, it starts after five minutes on the first panel still ticked", async () => {
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await expect(page.locator("#editor")).toBeHidden();
    await page.clock.runFor(5 * 60 * 1000 - 1000);
    await expect(page.locator("[data-screensaver]")).toHaveCount(0);
    await page.clock.runFor(1000);
    await expect(page.locator('[data-screensaver-panel="christmas"][data-visible="true"]')).toBeVisible();
    await page.clock.runFor(60 * 1000);
    const huck = page.locator('[data-screensaver-panel="scouts-0"][data-visible="true"]');
    await expect(huck).toBeVisible();
    await expect(huck).toContainText("Huck");
    await expect(huck).toContainText("Arrow of Light");
    await expect(huck.locator("[data-hiker]")).toHaveAttribute("data-adventure", "151");
    const stacking = await huck.locator("[data-scouts-trail]").evaluate((scene) => {
      const z = (selector) => Number(getComputedStyle(scene.querySelector(selector)).zIndex);
      return { hiker: z("[data-hiker]"), label: z("[data-trail-waypoint]"), marker: z("[data-trail-marker]") };
    });
    expect(stacking.hiker).toBeGreaterThan(stacking.marker);
    expect(stacking.label).toBeGreaterThan(stacking.hiker);
    if (process.env.SCOUTS_SHOTS) {
      await huck.screenshot({
        animations: "disabled",
        path: process.env.SCOUTS_SHOTS + "/screensaver-huck.png",
      });
    }
    await page.clock.runFor(60 * 1000);
    const jonah = page.locator('[data-screensaver-panel="scouts-1"][data-visible="true"]');
    await expect(jonah).toBeVisible();
    await expect(jonah).toContainText("Jonah");
    await page.keyboard.press("ArrowDown");
    await page.clock.runFor(500);
    await expect(page.locator("[data-screensaver]")).toHaveCount(0);
  });

  await test.step("the choices survive a reload, and with every screen unticked it never starts", async () => {
    await page.reload();
    await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
    const gamesShown = (await page.locator("#games-tab").count()) > 0;
    expect(await saved()).toMatchObject({
      screensaverIdleMinutes: 5,
      screensaverPanels: gamesShown ? ["christmas", "scouts", "radar"] : ["christmas", "scouts", "radar", "games"],
    });
    await page.evaluate(() => AeroTizen.settings.update({ screensaverPanels: [] }));
    await page.clock.fastForward(60 * 60 * 1000);
    await expect(page.locator("[data-screensaver]")).toHaveCount(0);
    await page.evaluate(() => AeroTizen.settings.update({ screensaverPanels: ["radar"] }));
    await page.clock.runFor(5 * 60 * 1000);
    await expect(page.locator('[data-screensaver-panel="radar"][data-visible="true"]')).toBeVisible();
  });
  expect(errors).toEqual([]);
});

const weekdayMorning = "Weekdays · 7:00 AM – 8:00 AM";

const press = async (page, key, times = 1) => {
  for (let index = 0; index < times; index += 1) {
    await page.keyboard.press(key);
  }
};

test("Settings > Screensaver quiet time is edited from the remote and survives a reload", async ({ page }) => {
  test.setTimeout(60_000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install({ time: outsideQuietHours() });
  await page.goto("/");
  await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
  await page.evaluate(() => AeroTizen.settings.update({ timeFormat: "12" }));
  await page.getByRole("button", { name: "Settings", exact: true }).click();
  await page.locator('[data-key="section:screensaver"]').click();
  await expect(page.locator('[data-section-pane="screensaver"]')).toBeVisible();
  const saved = () => page.evaluate(() => JSON.parse(localStorage.getItem("aerotizen.settings.v1")));
  const heading = (name) => page.getByRole("heading", { name, exact: true });

  await test.step("the first run offers weekday mornings from 7:00 to 8:00", async () => {
    await expect(heading("Quiet Time")).toBeVisible();
    await expect(heading(weekdayMorning)).toBeVisible();
    await expect(page.getByRole("switch", { name: weekdayMorning })).toHaveAttribute("aria-checked", "true");
    await expect(page.getByRole("button", { name: "Days, Weekdays" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Add quiet time" })).toBeVisible();
    if (process.env.QUIET_TIME_SHOT) {
      await heading("Quiet Time").evaluate((node) => node.scrollIntoView({ block: "start" }));
      await page.screenshot({ animations: "disabled", path: process.env.QUIET_TIME_SHOT });
    }
  });

  await test.step("OK cycles the days and the arrows step the hours", async () => {
    await expect(page.getByRole("button", { name: "Off", exact: true })).toBeFocused();
    const gamesShown = (await page.getByRole("switch", { name: "Games", exact: true }).count()) > 0;
    await press(page, "ArrowDown", gamesShown ? 17 : 8);
    await expect(page.getByRole("button", { name: "Remove " + weekdayMorning })).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("button", { name: "Days, Weekdays" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(heading("Weekends · 7:00 AM – 8:00 AM")).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(heading("Every day · 7:00 AM – 8:00 AM")).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(heading(weekdayMorning)).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await expect(page.getByRole("switch", { name: weekdayMorning })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("slider", { name: "Start, 7:00 AM" })).toBeFocused();
    await page.keyboard.press("ArrowLeft");
    const earlier = "Weekdays · 6:00 AM – 8:00 AM";
    await expect(heading(earlier)).toBeVisible();
    await page.keyboard.press("ArrowUp");
    await expect(page.getByRole("switch", { name: earlier })).toBeFocused();
    await press(page, "ArrowRight", 2);
    await expect(page.getByRole("button", { name: "Remove " + earlier })).toBeFocused();
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("slider", { name: "End, 8:00 AM" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(heading("Weekdays · 6:00 AM – 9:00 AM")).toBeVisible();
  });

  await test.step("another window can be added, removed, and the edit is still there after a reload", async () => {
    await page.keyboard.press("ArrowDown");
    await expect(page.getByRole("button", { name: "Add quiet time" })).toBeFocused();
    await page.keyboard.press("Enter");
    const evening = "Every day · 9:00 PM – 10:00 PM";
    await expect(heading(evening)).toBeVisible();
    await expect(heading("Weekdays · 6:00 AM – 9:00 AM")).toBeVisible();
    await press(page, "ArrowUp", 2);
    await expect(page.getByRole("button", { name: "Days, Every day" })).toBeFocused();
    await page.keyboard.press("ArrowRight");
    await expect(page.getByRole("button", { name: "Remove " + evening })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(heading(evening)).toHaveCount(0);
    expect(await saved()).toMatchObject({
      quietTimes: [{ id: "weekday-morning", enabled: true, days: "weekdays", startHour: 6, endHour: 9 }],
    });
    await page.reload();
    await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.locator('[data-key="section:screensaver"]').click();
    await expect(heading("Weekdays · 6:00 AM – 9:00 AM")).toBeVisible();
    await expect(heading(evening)).toHaveCount(0);
  });

  await test.step("removing the last window stays empty across a reload", async () => {
    await expect(page.getByRole("button", { name: "Off", exact: true })).toBeFocused();
    const gamesShown = (await page.getByRole("switch", { name: "Games", exact: true }).count()) > 0;
    await press(page, "ArrowDown", gamesShown ? 17 : 8);
    await expect(page.getByRole("button", { name: "Remove Weekdays · 6:00 AM – 9:00 AM" })).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(heading("Weekdays · 6:00 AM – 9:00 AM")).toHaveCount(0);
    await page.reload();
    await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
    expect((await saved()).quietTimes).toEqual([]);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.locator('[data-key="section:screensaver"]').click();
    await expect(heading(weekdayMorning)).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Add quiet time" })).toBeVisible();
  });
  expect(errors).toEqual([]);
});

const visiblePanel = (page) =>
  page.locator('[data-screensaver-panel][data-visible="true"]').getAttribute("data-screensaver-panel");

const isGamePanel = (name) => typeof name === "string" && name.startsWith("game-");

test("game posters stay interleaved, and Screensaver settings can drop or restore one game", async ({ page }) => {
  test.setTimeout(90_000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install({ time: outsideQuietHours() });
  await page.goto("/");
  await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
  if ((await page.locator("#games-tab").count()) === 0) {
    await page.evaluate(() =>
      AeroTizen.settings.update({
        screensaverIdleMinutes: 5,
        screensaverPanels: ["calendar", "radar", "games"],
      }),
    );
    await page.clock.runFor(5 * 60 * 1000);
    await expect(page.locator("[data-screensaver]")).toBeVisible();
    await expect(page.locator('[data-screensaver-panel^="game-"]')).toHaveCount(0);
    await expect(page.locator('[data-screensaver-panel="calendar"][data-visible="true"]')).toBeVisible();
    await page.keyboard.press("Escape");
    await page.clock.runFor(500);
    await expect(page.locator("[data-screensaver]")).toHaveCount(0);
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.locator('[data-key="section:screensaver"]').click();
    await expect(page.getByRole("switch", { name: "Games", exact: true })).toHaveCount(0);
    await expect(page.getByRole("switch", { name: "Moonshot", exact: true })).toHaveCount(0);
    expect(errors).toEqual([]);
    return;
  }
  const saver = page.locator("[data-screensaver]");
  const panelSwitch = (name) => page.getByRole("switch", { name, exact: true });
  const seen = [];

  await test.step("two other screens and five games never show two posters in a row", async () => {
    await page.evaluate(() =>
      AeroTizen.settings.update({
        screensaverIdleMinutes: 5,
        screensaverPanels: ["calendar", "radar", "games"],
        screensaverGames: ["wakebreak", "moonshot", "moon-aliens", "island-run", "rebound-king"],
      }),
    );
    await page.clock.runFor(5 * 60 * 1000);
    await expect(saver).toBeVisible();
    for (let step = 0; step < 12; step += 1) {
      seen.push(await visiblePanel(page));
      await page.clock.runFor(60 * 1000);
    }
    expect(seen).toContain("game-wakebreak");
    expect(seen).toContain("game-moonshot");
    expect(seen).toContain("game-moon-aliens");
    expect(seen).toContain("game-island-run");
    expect(seen).toContain("game-rebound-king");
    for (let index = 1; index < seen.length; index += 1) {
      expect(isGamePanel(seen[index - 1]) && isGamePanel(seen[index])).toBe(false);
    }
    await page.keyboard.press("Escape");
    await page.clock.runFor(500);
    await expect(saver).toHaveCount(0);
  });

  await test.step("unselecting Moonshot on the Screensaver page removes only that poster", async () => {
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.locator('[data-key="section:screensaver"]').click();
    await expect(page.locator('[data-section-pane="screensaver"]')).toBeVisible();
    await panelSwitch("Moonshot").click();
    await expect(panelSwitch("Moonshot")).toHaveAttribute("aria-checked", "false");
    expect(
      (await page.evaluate(() => JSON.parse(localStorage.getItem("aerotizen.settings.v1")))).screensaverGames,
    ).toEqual(["wakebreak", "moon-aliens", "island-run", "rebound-king"]);
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.clock.runFor(5 * 60 * 1000);
    await expect(saver).toBeVisible();
    const withoutMoonshot = [];
    for (let step = 0; step < 8; step += 1) {
      withoutMoonshot.push(await visiblePanel(page));
      await page.clock.runFor(60 * 1000);
    }
    expect(withoutMoonshot).not.toContain("game-moonshot");
    expect(withoutMoonshot.some(isGamePanel)).toBe(true);
    await page.keyboard.press("Escape");
    await page.clock.runFor(500);
    await expect(saver).toHaveCount(0);
  });

  await test.step("selecting Moonshot again puts that poster back in the rotation", async () => {
    await page.getByRole("button", { name: "Settings", exact: true }).click();
    await page.locator('[data-key="section:screensaver"]').click();
    await panelSwitch("Moonshot").click();
    await expect(panelSwitch("Moonshot")).toHaveAttribute("aria-checked", "true");
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await page.clock.runFor(5 * 60 * 1000);
    await expect(saver).toBeVisible();
    const withMoonshot = [];
    for (let step = 0; step < 10; step += 1) {
      withMoonshot.push(await visiblePanel(page));
      await page.clock.runFor(60 * 1000);
    }
    expect(withMoonshot).toContain("game-moonshot");
  });
  expect(errors).toEqual([]);
});

test("quiet time suppresses the screensaver on weekday mornings, weekends, overnight, and a second window", async ({
  page,
}) => {
  test.setTimeout(60_000);
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const saver = page.locator("[data-screensaver]");
  await page.clock.install({ time: new Date(2026, 11, 14, 6, 40, 0) });
  await page.goto("/");
  await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
  await page.evaluate(() => AeroTizen.settings.update({ screensaverIdleMinutes: 5 }));

  await test.step("an active screensaver leaves when weekday quiet time starts and stays off until 8:00", async () => {
    await page.clock.runFor(5 * 60 * 1000);
    await expect(saver).toBeVisible();
    await page.clock.runFor(15 * 60 * 1000);
    await page.clock.runFor(500);
    await expect(saver).toHaveCount(0);
    await page.clock.runFor(20 * 60 * 1000);
    await expect(saver).toHaveCount(0);
    await page.clock.runFor(40 * 60 * 1000);
    await expect(saver).toBeVisible();
  });

  await test.step("Saturday morning is not a weekday window, so the screensaver starts", async () => {
    await page.clock.setSystemTime(new Date(2026, 11, 12, 7, 10, 0));
    await page.reload();
    await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
    await page.clock.runFor(5 * 60 * 1000 - 1000);
    await expect(saver).toHaveCount(0);
    await page.clock.runFor(1000);
    await expect(saver).toBeVisible();
  });

  await test.step("a second window keeps Saturday evening quiet until it ends", async () => {
    await page.evaluate(() =>
      AeroTizen.settings.update({
        quietTimes: [
          { id: "weekday-morning", enabled: true, days: "weekdays", startHour: 7, endHour: 8 },
          { id: "evening", enabled: true, days: "everyday", startHour: 21, endHour: 22 },
        ],
      }),
    );
    await page.clock.setSystemTime(new Date(2026, 11, 12, 21, 10, 0));
    await page.reload();
    await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
    await page.clock.runFor(5 * 60 * 1000);
    await expect(saver).toHaveCount(0);
    await page.clock.runFor(45 * 60 * 1000);
    await expect(saver).toBeVisible();
  });

  await test.step("an overnight weekday window holds Friday night and releases at Saturday midnight", async () => {
    await page.evaluate(() =>
      AeroTizen.settings.update({
        quietTimes: [{ id: "night", enabled: true, days: "weekdays", startHour: 22, endHour: 6 }],
      }),
    );
    await page.clock.setSystemTime(new Date(2026, 11, 18, 23, 0, 0));
    await page.reload();
    await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
    await page.clock.runFor(5 * 60 * 1000);
    await expect(saver).toHaveCount(0);
    await page.clock.runFor(55 * 60 * 1000);
    await expect(saver).toBeVisible();
  });
  expect(errors).toEqual([]);
});
