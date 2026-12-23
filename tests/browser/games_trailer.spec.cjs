const { expect, test } = require("@playwright/test");

const trailerFrame = (page) => page.locator("[data-trailer-frame]");

test("Wakebreak and Moonshot open the DadTube trailer helper, and Escape returns to the poster", async ({ page }) => {
  // The helper page is not fetched in tests; a stub stands in and records the launcher's commands.
  await page.route("https://dadtube.vercel.app/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><title>stub</title><script>
        window.commands = [];
        addEventListener("message", (event) => commands.push(event.data.type));
        parent.postMessage({ type: "ready" }, "*");
      </script>`,
    }),
  );
  await page.goto("/");
  await page.waitForFunction(() => window.AeroTizen?.settingsUi && window.Trailer);
  await page.evaluate(() => AeroTizen.settings.update({ home: [] }));

  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#games-tab")).toHaveAttribute("data-focused", "true");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  const wakebreak = page.locator('[data-game="wakebreak"]');
  await expect(wakebreak).toHaveAttribute("data-focused", "true");
  await page.keyboard.press("Enter");

  const mode = page.locator("#trailer-mode");
  await expect(mode).toHaveAttribute("data-open", "true");
  await expect(trailerFrame(page)).toHaveAttribute("src", "https://dadtube.vercel.app/trailer?v=1&id=tzX2x-EAsEE");
  await expect(trailerFrame(page)).toHaveAttribute("tabindex", "-1");
  const commands = () =>
    page
      .frames()
      .find((frame) => frame.url().includes("/trailer"))
      ?.evaluate(() => window.commands);
  await expect.poll(commands).toContain("show");

  await page.keyboard.press("ArrowRight");
  await expect(mode).toHaveAttribute("data-open", "true");
  await page.keyboard.press("Escape");
  await expect(mode).toHaveCount(0);
  await expect(wakebreak).toHaveAttribute("data-focused", "true");

  await page.keyboard.press("ArrowDown");
  const moonshot = page.locator('[data-game="moonshot"]');
  await expect(moonshot).toHaveAttribute("data-focused", "true");
  await moonshot.click();
  await expect(trailerFrame(page)).toHaveAttribute("src", "https://dadtube.vercel.app/trailer?v=1&id=PdT2prbcgBg");
  await page.keyboard.press("Escape");
  await expect(page.locator("#trailer-mode")).toHaveCount(0);
  await expect(moonshot).toHaveAttribute("data-focused", "true");

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowDown");
  await expect(page.locator('[data-game="island-run"]')).toHaveAttribute("data-focused", "true");
  await page.keyboard.press("Enter");
  await expect(page.locator("#trailer-mode")).toHaveCount(0);
  await expect(page.getByText("Trailer coming soon")).toBeVisible();
});
