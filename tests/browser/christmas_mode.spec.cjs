const { test, expect } = require("./launcher_fixture.cjs");
const errors = new WeakMap();
test.beforeEach(async ({ page }) => {
  const messages = [];
  errors.set(page, messages);
  page.on("pageerror", (error) => messages.push(error.message));
  page.on("console", (message) => {
    if (message.type() === "error") messages.push(message.text());
  });
  await page.route("https://**/*", (route) => route.fulfill({ contentType: "application/json", body: "{}" }));
  await page.route("http://127.0.0.1:47790/**", (route) => route.fulfill({ body: "{}" }));
  await page.addInitScript(() => {
    localStorage.setItem("aerotizen.settings.v1", JSON.stringify({ background: "black", language: "en" }));
  });
  // Keep the live countdown on New Year's Eve for this family schedule check.
  await page.clock.install({ time: new Date(2026, 11, 27, 14, 7, 0) });
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([]);
});

test("Christmas Mode opens from the Settings badge and is driven entirely by the remote", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.AeroTizen?.settingsUi && window.Christmas);
  await page.evaluate(() => AeroTizen.settingsUi.open());
  const badge = page.locator("[data-christmas-badge]");
  await expect(badge).toBeVisible();
  await expect(badge).toContainText("Christmas Mode");
  await expect(page.locator('[data-key="section:appearance"]')).toHaveAttribute("data-focused", "true");

  await page.keyboard.press("ArrowUp");
  await expect(badge).toHaveAttribute("data-focused", "true");
  await page.keyboard.press("Enter");

  const mode = page.locator("#christmas-mode");
  await expect(mode).toBeVisible();
  await expect(page.locator("#editor")).toBeHidden();
  await expect(mode.locator("[data-christmas-bingo]")).toBeVisible();
  await expect(mode.locator('[role="tab"]')).toHaveCount(0);

  await test.step("the Christmas typography renders from the packaged fonts", async () => {
    const loaded = await page.evaluate(async () => {
      const fonts = ['italic 400 64px "Playfair Display"', '300 64px "Jost"'];
      const faces = await Promise.all(fonts.map((font) => document.fonts.load(font, "Merry 0123")));
      return faces.map((matches) => matches.map((face) => face.family.replace(/"/g, "") + " " + face.status));
    });
    expect(loaded).toEqual([["Playfair Display loaded"], ["Jost loaded"]]);
  });

  await test.step("the top-right switch flips between Bingo and the countdown in place", async () => {
    await page.keyboard.press("ArrowUp");
    await expect(mode.locator('[data-christmas-view-switch="countdown"] [role="button"]')).toHaveAttribute(
      "data-focused",
      "true",
    );
    await page.keyboard.press("Enter");
    await expect(mode.locator('[data-christmas-countdown="countdown"]')).toBeVisible();
    await expect(mode.locator("[data-christmas-bingo]")).toHaveCount(0);
    await expect(mode.locator('[data-christmas-view-switch="bingo"] [role="button"]')).toHaveAttribute(
      "data-focused",
      "true",
    );
    await page.keyboard.press("Enter");
    await expect(mode.locator("[data-christmas-bingo]")).toBeVisible();
  });

  await page.keyboard.press("Escape");
  await expect(mode).toBeHidden();
  await expect(page.locator("#editor")).toBeHidden();
  expect(await page.evaluate(() => window.Christmas.isOpen())).toBe(false);
});

test("the Track tab opens the Countdown", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.AeroTizen?.settingsUi && window.Christmas);
  await expect(page.locator("#christmas-shortcut")).toHaveCount(0);
  await expect(page.locator("[data-header-pin]")).toHaveCount(0);
  const order = await page.evaluate(() =>
    [...document.querySelector("[data-header-shortcuts]").children].map((node) => node.id).filter(Boolean),
  );
  expect(order).toEqual(["gear"]);
  expect(order).not.toContain("network");
  const gamesShown = (await page.locator("#games-tab").count()) > 0;
  await expect(page.locator("[data-header-tabs] [role=button]")).toHaveText(
    gamesShown ? ["Home", "Watch", "Track", "Games"] : ["Home", "Watch", "Track"],
  );

  await page.keyboard.press("ArrowUp");
  await expect(page.locator("[data-family-radar]")).toHaveAttribute("data-focused", "true");
  await page.keyboard.press("ArrowUp");
  await expect(page.locator("#family-tab")).toHaveAttribute("data-focused", "true");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#track-tab")).toHaveAttribute("data-focused", "true");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  const tile = page.locator('[data-channel="christmas"]');
  await expect(tile).toHaveAttribute("data-focused", "true");
  await page.keyboard.press("Enter");

  const mode = page.locator("#christmas-mode");
  await expect(mode).toBeVisible();
  await expect(mode.locator('[data-christmas-countdown="countdown"]')).toBeVisible();
  await expect(mode.locator("[data-christmas-bingo]")).toHaveCount(0);
  await expect(mode.locator('[data-countdown-event="newYearsEve"]')).toBeVisible();
  await expect(mode.getByText("New Year's Eve", { exact: true })).toBeVisible();
  await expect(mode.getByText("until New Year's Eve")).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(mode).toBeHidden();
  await expect(tile).toHaveAttribute("data-focused", "true");
  expect(await page.evaluate(() => window.Christmas.isOpen())).toBe(false);
});
