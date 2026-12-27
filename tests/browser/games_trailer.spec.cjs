const { expect, test } = require("@playwright/test");

const trailerFrame = (page) => page.locator("[data-trailer-frame]");

test("Games trailers open the DadTube helper, and Escape returns to the poster", async ({ page }) => {
  // The helper page is not fetched in tests; a stub stands in and records the launcher's commands.
  await page.route("https://dadtube.vercel.app/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><title>stub</title><script>
        window.commands = [];
        addEventListener("message", (event) => {
          commands.push(event.data.type);
          if (event.data.type === "show") {
            setTimeout(() => parent.postMessage({ type: "state", state: 1 }, "*"), 2000);
          }
        });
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
  if ((await page.locator("#games-tab").count()) === 0) {
    await expect(page.locator("[data-games-library]")).toHaveCount(0);
    await expect(page.locator("[data-game]")).toHaveCount(0);
    await expect(page.locator("#track-tab")).toHaveAttribute("data-focused", "true");
    await page.keyboard.press("Enter");
    await expect(page.locator("#track-tab")).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator("[data-game]")).toHaveCount(0);
    return;
  }
  await expect(page.locator("#games-tab")).toHaveAttribute("data-focused", "true");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  const wakebreak = page.locator('[data-game="wakebreak"]');
  await expect(wakebreak).toHaveAttribute("data-focused", "true");
  await page.keyboard.press("Enter");

  const mode = page.locator("#trailer-mode");
  await expect(mode).toHaveAttribute("data-open", "true");
  const splash = page.locator("[data-player-splash]");
  await expect(splash).toHaveAttribute("data-player-splash", "loading");
  await expect(page.locator("[data-player-poster]")).toHaveAttribute("src", "assets/games/wakebreak.png");
  await expect(page.locator("[data-player-spinner]")).toBeVisible();
  await expect(splash).toHaveCSS("width", "1920px");
  await expect(splash).toHaveCSS("height", "1080px");
  await expect(trailerFrame(page)).toHaveAttribute("src", "https://dadtube.vercel.app/trailer?v=1&id=tzX2x-EAsEE");
  await expect(trailerFrame(page)).toHaveAttribute("tabindex", "-1");
  const commands = () =>
    page
      .frames()
      .find((frame) => frame.url().includes("/trailer"))
      ?.evaluate(() => window.commands);
  await expect.poll(commands).toContain("show");

  await page.keyboard.press("Escape");
  await expect(mode).toHaveCount(0);
  await expect(wakebreak).toHaveAttribute("data-focused", "true");

  await page.keyboard.press("Enter");
  await expect(mode).toHaveAttribute("data-open", "true");
  await expect(page.locator("[data-player-splash]")).toHaveAttribute("data-player-splash", "loading");
  await expect(page.locator("[data-player-splash]")).toHaveCount(0, { timeout: 5000 });

  await page.keyboard.press("ArrowRight");
  await expect(mode).toHaveAttribute("data-open", "true");
  await page.keyboard.press("Escape");
  await expect(mode).toHaveCount(0);
  await expect(wakebreak).toHaveAttribute("data-focused", "true");

  await page.keyboard.press("ArrowDown");
  const moonshot = page.locator('[data-game="moonshot"]');
  await expect(moonshot).toHaveAttribute("data-focused", "true");
  await moonshot.click();
  await expect(page.locator("[data-player-poster]")).toHaveAttribute("src", "assets/games/moonshot.png");
  await expect(trailerFrame(page)).toHaveAttribute("src", "https://dadtube.vercel.app/trailer?v=1&id=PdT2prbcgBg");
  await page.keyboard.press("Escape");
  await expect(page.locator("#trailer-mode")).toHaveCount(0);
  await expect(moonshot).toHaveAttribute("data-focused", "true");

  await page.keyboard.press("ArrowDown");
  const moonAliens = page.locator('[data-game="moon-aliens"]');
  await expect(moonAliens).toHaveAttribute("data-focused", "true");
  await moonAliens.click();
  await expect(page.locator("#trailer-mode")).toHaveAttribute("data-open", "true");
  await expect(page.locator("[data-player-splash]")).toHaveAttribute("data-player-splash", "loading");
  await expect(page.locator("[data-player-poster]")).toHaveAttribute("src", "assets/games/moon-aliens.png");
  await expect(page.locator("[data-player-spinner]")).toBeVisible();
  await expect(page.locator("[data-player-splash]")).toHaveCSS("width", "1920px");
  await expect(page.locator("[data-player-splash]")).toHaveCSS("height", "1080px");
  await expect(trailerFrame(page)).toHaveAttribute("src", "https://dadtube.vercel.app/trailer?v=1&id=kdzLyWEC_cs");
  await expect.poll(commands).toContain("show");
  await page.keyboard.press("Escape");
  await expect(page.locator("#trailer-mode")).toHaveCount(0);
  await expect(moonAliens).toHaveAttribute("data-focused", "true");

  await page.keyboard.press("ArrowDown");
  const islandRun = page.locator('[data-game="island-run"]');
  await expect(islandRun).toHaveAttribute("data-focused", "true");
  await islandRun.click();
  await expect(page.locator("#trailer-mode")).toHaveAttribute("data-open", "true");
  await expect(page.locator("[data-player-splash]")).toHaveAttribute("data-player-splash", "loading");
  await expect(page.locator("[data-player-poster]")).toHaveAttribute("src", "assets/games/island-run.png");
  await expect(page.locator("[data-player-spinner]")).toBeVisible();
  await expect(page.locator("[data-player-splash]")).toHaveCSS("width", "1920px");
  await expect(page.locator("[data-player-splash]")).toHaveCSS("height", "1080px");
  await expect(trailerFrame(page)).toHaveAttribute("src", "https://dadtube.vercel.app/trailer?v=1&id=Y6OLKKtkons");
  await expect.poll(commands).toContain("show");
  await page.keyboard.press("Escape");
  await expect(page.locator("#trailer-mode")).toHaveCount(0);
  await expect(islandRun).toHaveAttribute("data-focused", "true");

  await page.keyboard.press("ArrowDown");
  const reboundKing = page.locator('[data-game="rebound-king"]');
  await expect(reboundKing).toHaveAttribute("data-focused", "true");
  await expect(reboundKing).toBeVisible();
  await expect(reboundKing.locator("img")).toHaveAttribute("src", "assets/games/rebound-king.png");
  await reboundKing.click();
  await expect(page.locator("#trailer-mode")).toHaveAttribute("data-open", "true");
  await expect(page.locator("[data-player-splash]")).toHaveAttribute("data-player-splash", "loading");
  await expect(page.locator("[data-player-poster]")).toHaveAttribute("src", "assets/games/rebound-king.png");
  await expect(page.locator("[data-player-spinner]")).toBeVisible();
  await expect(page.locator("[data-player-splash]")).toHaveCSS("width", "1920px");
  await expect(page.locator("[data-player-splash]")).toHaveCSS("height", "1080px");
  await expect(trailerFrame(page)).toHaveAttribute("src", "https://dadtube.vercel.app/trailer?v=1&id=gKqB7yz0LiM");
  await expect.poll(commands).toContain("show");
  await page.keyboard.press("Escape");
  await expect(page.locator("#trailer-mode")).toHaveCount(0);
  await expect(reboundKing).toHaveAttribute("data-focused", "true");

  await page.keyboard.press("ArrowDown");
  const quest = page.locator('[data-game="quest-of-the-full-send"]');
  await expect(quest).toHaveAttribute("data-focused", "true");
  await expect(quest).toBeVisible();
  await expect(quest.locator("img")).toHaveAttribute("src", "assets/games/quest-of-the-full-send.png");
  await expect(quest.locator("[data-coming-soon]")).toHaveText("COMING SOON");
  await quest.click();
  await expect(page.locator("#trailer-mode")).toHaveCount(0);
  await expect(page.locator("#toast")).toHaveText("No trailer yet — Coming Soon");
  await expect(page.locator("#toast")).toBeVisible();

  await page.keyboard.press("ArrowDown");
  const captain = page.locator('[data-game="captain-black-feather"]');
  await expect(captain).toHaveAttribute("data-focused", "true");
  await expect(captain).toBeVisible();
  await expect(captain.locator("img")).toHaveAttribute("src", "assets/games/captain-black-feather.png");
  await expect(captain.locator("[data-coming-soon]")).toHaveCount(0);
  await captain.click();
  await expect(page.locator("#trailer-mode")).toHaveCount(0);
  await expect(page.locator("#toast")).toHaveText("Live on harrisgames.com — trailer coming soon");
  await expect(page.locator("#toast")).toBeVisible();

  await page.keyboard.press("ArrowDown");
  const willow = page.locator('[data-game="willow-puppy-world"]');
  await expect(willow).toHaveAttribute("data-focused", "true");
  await expect(willow).toBeVisible();
  await expect(willow.locator("img")).toHaveAttribute("src", "assets/games/willow-puppy-world.png");
  await expect(willow.locator("[data-coming-soon]")).toHaveCount(0);
  await willow.click();
  await expect(page.locator("#trailer-mode")).toHaveCount(0);
  await expect(page.locator("#toast")).toHaveText("Live on harrisgames.com — trailer coming soon");
  await expect(page.locator("#toast")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#toast")).toBeHidden();
  await expect(page.locator("#family-tab")).toHaveAttribute("data-focused", "true");
});
