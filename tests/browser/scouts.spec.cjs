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
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([]);
});

// The header shortcut, overlay input scope and Back return are the browser-only
// parts. Rank math, pinning and requirement text are covered without a browser.
test("Scouts opens on the trail and a requirement list stays view only", async ({ page }) => {
  await page.goto("/");
  await page.waitForFunction(() => window.AeroTizen && window.Scouts);
  // Radar sits on the weather card, so Up reaches radar and a second Up reaches the header.
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await expect(page.locator('[data-channel="scouts"]')).toHaveAttribute("data-focused", "true");
  await page.keyboard.press("Enter");

  const scouts = page.locator("#scouts");
  await expect(scouts).toBeVisible();
  await expect(scouts).toHaveAttribute("data-scouts-screen", "trail");
  await expect(scouts).toContainText("Huck");
  await expect(scouts).toContainText("Jonah");
  await expect(scouts).toContainText("Arrow of Light");
  await expect(scouts.locator('[data-youth="14440047"] [data-hiker]')).toHaveAttribute("data-adventure", "151");

  await test.step("the remote walks to Bears on Bikes and cannot check a requirement", async () => {
    await page.keyboard.press("ArrowRight");
    await expect(scouts.locator('[data-youth="14440049"] [data-hiker]')).toHaveAttribute("data-adventure", "118");
    await page.keyboard.press("Enter");
    await expect(scouts).toHaveAttribute("data-scouts-screen", "checklist");
    await expect(scouts).toContainText("Show how to properly wear a bicycle helmet.");
    await expect(scouts).toContainText("View only");
    await expect(scouts.locator('[data-requirement="5"]')).toHaveAttribute("data-status", "Completed");
    await page.keyboard.press("Enter");
    await expect(scouts.locator('[data-requirement="5"]')).toHaveAttribute("data-status", "Completed");
  });

  await page.keyboard.press("Escape");
  await expect(scouts).toHaveAttribute("data-scouts-screen", "trail");

  await test.step("the header toggle returns to the card board", async () => {
    for (let step = 0; step < 8; step += 1) {
      await page.keyboard.press("ArrowUp");
    }
    await expect(scouts.locator("[data-scouts-mode]")).toHaveAttribute("data-focused", "true");
    await page.keyboard.press("Enter");
    await expect(scouts).toHaveAttribute("data-scouts-screen", "board");
    await expect(scouts).toContainText("1 of 2 electives");
  });

  await page.keyboard.press("Escape");
  await expect(scouts).toBeHidden();
});
