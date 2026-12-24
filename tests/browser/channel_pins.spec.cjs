const fs = require("node:fs");

const { test, expect } = require("./launcher_fixture.cjs");

const ARTIFACTS = "/opt/cursor/artifacts";

const holdOk = async (page) => {
  await page.keyboard.down("Enter");
  await page.waitForTimeout(700);
  await page.keyboard.up("Enter");
};

const shot = (page, name) => page.screenshot({ path: ARTIFACTS + "/" + name });

test.beforeAll(() => {
  fs.mkdirSync(ARTIFACTS, { recursive: true });
});

test.beforeEach(async ({ page }) => {
  await page.route("https://**/*", (route) => route.fulfill({ body: "{}" }));
  await page.route("http://127.0.0.1:47790/**", (route) => route.fulfill({ body: "{}" }));
  await page.addInitScript(() => {
    if (localStorage.getItem("aerotizen.settings.v1")) {
      return;
    }
    localStorage.setItem(
      "aerotizen.settings.v1",
      JSON.stringify({
        home: ["demo0", "demo1"],
        background: "black",
        language: "en",
        showWeather: false,
      }),
    );
  });
});

test("Watch and Track pin to the header and Home, and five shortcuts is the maximum", async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.goto("/");
  await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready && window.Eagle && window.Scouts);
  const gamesShown = (await page.locator("#games-tab").count()) > 0;
  await expect(page.locator("[data-header-tabs] [role=button]")).toHaveText(
    gamesShown ? ["Home", "Watch", "Track", "Games"] : ["Home", "Watch", "Track"],
  );
  await expect(page.locator("[data-header-pin]")).toHaveCount(0);

  await test.step("holding OK on Watch pins Eagles in the header", async () => {
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-channel-key-hint]")).toContainText("Hold OK");
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("ArrowDown");
    const eagles = page.locator('[data-channel="eagles"]');
    await expect(eagles).toHaveAttribute("data-focused", "true");
    await holdOk(page);
    await expect(eagles.locator("[data-pin-badge]")).toBeVisible();
    await expect(page.locator("#header-pin-eagles")).toBeVisible();
    await expect(page.locator("#toast")).toContainText("Pinned to the top-left header");
    await shot(page, "watch-tab-with-pin.png");
  });

  await test.step("OK on the pinned header icon opens the eagle cam", async () => {
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await expect(page.locator("#home-tab")).toHaveAttribute("data-focused", "true");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await expect(page.locator("#header-pin-eagles")).toHaveAttribute("data-focused", "true");
    await page.keyboard.press("Enter");
    await expect(page.locator("#eagle-mode")).toHaveAttribute("data-open", "true");
    await page.keyboard.press("Escape");
    await expect(page.locator("#eagle-mode")).toHaveAttribute("data-open", "false");
    await expect(page.locator("#header-pin-eagles")).toHaveAttribute("data-focused", "true");
  });

  await test.step("Track uses the same tile grid", async () => {
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    await expect(page.locator("#track-tab")).toHaveAttribute("data-focused", "true");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await expect(page.locator('[data-channel="scouts"]')).toHaveAttribute("data-focused", "true");
    await expect(page.locator("#grid [data-channel]")).toHaveText([
      /Scouts/,
      /Christmas Countdown/,
      /Weather/,
      /Calendar/,
    ]);
    await expect(page.locator("[data-channel-key-hint]")).toBeVisible();
    await shot(page, "track-tab.png");
  });

  await test.step("holding OK on Weather opens Home and header pin choices", async () => {
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("ArrowRight");
    const weather = page.locator('[data-channel="weather"]');
    await expect(weather).toHaveAttribute("data-focused", "true");
    await expect(weather.locator("[data-home-badge]")).toBeVisible();
    await holdOk(page);
    const menu = page.locator("[data-pin-menu]");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("menuitem")).toHaveText(["Unpin from Home", "Pin in top-left header"]);
    await shot(page, "home-eligible-pin-menu.png");
    await page.keyboard.press("Enter");
    await expect(menu.getByRole("menuitem").first()).toHaveText("Pin on Home");
    await expect(weather.locator("[data-home-badge]")).toHaveCount(0);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await expect(page.locator("#header-pin-weather")).toBeVisible();
    await expect(weather.locator("[data-pin-badge]")).toBeVisible();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Enter");
    await expect(weather.locator("[data-home-badge]")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
  });

  await test.step("a sixth header pin is refused", async () => {
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("ArrowLeft");
    await holdOk(page);
    await page.keyboard.press("ArrowRight");
    await holdOk(page);
    await page.keyboard.press("ArrowDown");
    await holdOk(page);
    await page.keyboard.press("ArrowDown");
    await page.keyboard.press("Enter");
    await page.keyboard.press("Escape");
    await expect(page.locator("[data-header-pin]")).toHaveCount(5);
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Enter");
    await page.keyboard.press("ArrowDown");
    await holdOk(page);
    await expect(page.locator("#toast")).toContainText("You can pin up to 5 shortcuts");
    await expect(page.locator("[data-header-pin]")).toHaveCount(5);
  });

  await test.step("Home keeps its panes and the pinned header icons survive reload", async () => {
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("ArrowLeft");
    await page.keyboard.press("Enter");
    await expect(page.locator("[data-family-board]")).toBeVisible();
    await expect(page.locator("[data-home-panes]")).toHaveAttribute("data-home-panes", "2");
    await expect(page.locator("[data-header-pin]")).toHaveCount(5);
    await shot(page, "home-with-pinned-header-icons.png");
    const pins = await page.evaluate(() => AeroTizen.settings.getSnapshot().pinnedHeaderIds);
    await page.reload();
    await page.waitForFunction(() => window.AeroTizen?.settings);
    expect(await page.evaluate(() => AeroTizen.settings.getSnapshot().pinnedHeaderIds)).toEqual(pins);
    await expect(page.locator("[data-header-pin]")).toHaveCount(5);
    await expect(page.locator("[data-family-board]")).toHaveAttribute("data-home-panes", "2");
  });
});
