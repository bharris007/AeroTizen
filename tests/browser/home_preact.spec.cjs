const { test, expect } = require("./launcher_fixture.cjs");
test.beforeEach(async ({ page }) => {
  await page.route("https://**/*", (route) => route.fulfill({ body: "{}" }));
  await page.route("http://127.0.0.1:47790/**", (route) => route.fulfill({ body: "{}" }));
  await page.addInitScript(() => {
    if (!localStorage.getItem("aerotizen.settings.v1"))
      localStorage.setItem(
        "aerotizen.settings.v1",
        JSON.stringify({
          home: ["demo0", "demo1", "demo2", "demo3"],
          background: "black",
          showWeather: false,
        }),
      );
  });
});
const openWatch = async (page, home = ["demo0", "demo1"]) => {
  await page.goto("/");
  await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
  await page.evaluate((home) => AeroTizen.settings.update({ home }), home);
  await page.locator("#home-tab").click();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator("#grid > [data-id]").first()).toBeFocused();
};
test("Watch short OK launches and held OK pins the header shortcut", async ({ page }) => {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await openWatch(page, ["demo0", "demo1", "demo2", "demo3"]);
  const first = page.locator("#grid > [data-id]").first();
  await page.keyboard.press("Enter");
  await expect(page.locator("#toast")).toContainText("Would open YouTube");
  await page.keyboard.down("Enter");
  await expect(first.locator("[data-pin-badge]")).toBeVisible();
  await page.keyboard.up("Enter");
  await expect(page.locator("#header-pin-demo0")).toBeVisible();
  await expect(page.locator("#toast")).toContainText("Pinned to the top-left header");
  await page.keyboard.down("Enter");
  await expect(first.locator("[data-pin-badge]")).toHaveCount(0);
  await page.keyboard.up("Enter");
  await expect(page.locator("#header-pin-demo0")).toHaveCount(0);
  await page.locator("#gear").click();
  await expect(page.locator("#editor")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(first).toHaveAttribute("data-focused", "true");
  expect(errors).toEqual([]);
});
const openHome = openWatch;
const openActions = async (page) => {
  await page.keyboard.down("Enter");
  await expect(page.getByRole("menu")).toBeVisible();
  await page.keyboard.up("Enter");
};
test("a short OK launches once; holding OK pins the header without launching again", async ({ page }) => {
  await openHome(page);
  await page.evaluate(() => {
    window.appLaunches = [];
    AeroTizen.apps.launch = (app) => window.appLaunches.push(app.id);
  });
  await page.keyboard.down("Enter");
  await page.keyboard.down("Enter");
  expect(await page.evaluate(() => window.appLaunches)).toEqual([]);
  await page.keyboard.up("Enter");
  expect(await page.evaluate(() => window.appLaunches)).toEqual(["demo0"]);
  await page.keyboard.down("Enter");
  await expect(page.locator("#header-pin-demo0")).toBeVisible();
  await page.keyboard.up("Enter");
  expect(await page.evaluate(() => window.appLaunches)).toEqual(["demo0"]);
  await page.keyboard.press("Enter");
  expect(await page.evaluate(() => window.appLaunches)).toEqual(["demo0", "demo0"]);
});
test("All apps actions add and remove a favourite without removing the app card", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => AeroTizen.apps.getSnapshot().ready);
  await page.locator("#gear").click();
  await page.locator("#settings-apps").click();
  await expect(page.getByRole("button", { name: "Add apps" })).toBeFocused();
  await page.keyboard.press("ArrowRight");
  const cards = page.locator("#grid > [data-id]");
  const count = await cards.count();
  const favourite = await cards.first().getAttribute("data-id");
  await page.evaluate((id) => AeroTizen.settings.update({ home: [id] }), favourite);
  await expect(cards.first()).toBeFocused();
  await openActions(page);
  await expect(page.getByRole("menuitem")).toHaveText(["Remove from Home"]);
  await page.keyboard.press("Enter");
  const savedHome = () => page.evaluate(() => AeroTizen.settings.getSnapshot().home);
  expect(await savedHome()).not.toContain(favourite);
  await expect(cards).toHaveCount(count);
  await expect(cards.first()).toBeFocused();
  await openActions(page);
  await expect(page.getByRole("menuitem")).toHaveText(["Add to Home"]);
  await page.keyboard.press("Enter");
  expect(await savedHome()).toContain(favourite);
  await expect(cards).toHaveCount(count);
});
