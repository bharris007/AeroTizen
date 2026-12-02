const { expect, test } = require("@playwright/test");

test("the header eagle icon opens the live stream full screen and Back returns focus to it", async ({ page }) => {
  // The stream itself is not fetched in tests; only the embed address matters.
  await page.route("https://www.youtube.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<!doctype html><title>stub</title>" }),
  );
  await page.goto("/");
  await page.waitForFunction(() => window.AeroTizen?.settingsUi && window.Eagle);
  const icon = page.locator("#eagle-shortcut");
  await expect(icon).toBeVisible();
  await expect(icon).toHaveAttribute("aria-label", "Eagle Cam");
  const order = await page.evaluate(() =>
    [...document.querySelector("[data-header-shortcuts]").children].map((node) => node.id).filter(Boolean),
  );
  expect(order.slice(0, 4)).toEqual(["gear", "eagle-shortcut", "christmas-shortcut", "scouts-shortcut"]);

  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(page.locator("#family-tab")).toHaveAttribute("data-focused", "true");
  for (let step = 0; step < 3; step += 1) {
    await page.keyboard.press("ArrowLeft");
  }
  await expect(icon).toHaveAttribute("data-focused", "true");
  await page.keyboard.press("Enter");

  const mode = page.locator("#eagle-mode");
  await expect(mode).toBeVisible();
  await expect(mode.locator("iframe")).toHaveAttribute(
    "src",
    "https://www.youtube.com/embed/B4-L2nfGcuE?autoplay=1&rel=0&playsinline=1",
  );
  const box = await mode.boundingBox();
  expect(box).toMatchObject({ x: 0, y: 0 });

  // Remote keys stay with the launcher while the stream is open.
  await page.keyboard.press("ArrowRight");
  await expect(mode).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(mode).toBeHidden();
  await expect(icon).toHaveAttribute("data-focused", "true");

  await icon.click();
  await expect(mode).toBeVisible();
  await mode.locator("[data-eagle-close]").click();
  await expect(mode).toBeHidden();
});
