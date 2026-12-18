const { test, expect } = require("./launcher_fixture.cjs");

const IDLE_MS = 20 * 60 * 1000;
const PANEL_MS = 60 * 1000;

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
  await page.clock.install();
  await page.goto("/");
  await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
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

  await test.step("a minute later the calendar has replaced the weather", async () => {
    await page.clock.runFor(PANEL_MS);
    await expect(panel("calendar")).toBeVisible();
    await expect(page.locator('[data-screensaver-panel="weather"]')).toHaveCount(0);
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
  await page.clock.install();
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
    for (const name of ["Weather", "Calendar", "Christmas countdown", "Scouts", "Radar"]) {
      await expect(panelSwitch(name)).toHaveAttribute("aria-checked", "true");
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
    expect((await saved()).screensaverPanels).toEqual(["christmas", "scouts", "radar"]);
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
    expect(await saved()).toMatchObject({
      screensaverIdleMinutes: 5,
      screensaverPanels: ["christmas", "scouts", "radar"],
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
