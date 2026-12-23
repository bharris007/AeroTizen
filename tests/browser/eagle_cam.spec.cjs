const { expect, test } = require("@playwright/test");

test("the eagle player is warmed in the background, the icon reveals it, and Back returns focus to the icon", async ({
  page,
}) => {
  // The stream itself is not fetched in tests; a stub page stands in and records the launcher's commands.
  await page.route("https://dadtube.vercel.app/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: `<!doctype html><title>stub</title><script>
        window.commands = [];
        addEventListener("message", (event) => {
          commands.push(event.data.type);
          if (event.data.type === "show" || event.data.type === "prime") {
            parent.postMessage({ type: "state", state: 1 }, "*");
          }
        });
        parent.postMessage({ type: "ready" }, "*");
      </script>`,
    }),
  );
  await page.goto("/");
  await page.waitForFunction(() => window.AeroTizen?.settingsUi && window.Eagle);
  await page.evaluate(() => AeroTizen.settings.update({ home: [] }));
  const tile = page.locator('[data-channel="eagles"]');
  const order = await page.evaluate(() =>
    [...document.querySelector("[data-header-shortcuts]").children].map((node) => node.id).filter(Boolean),
  );
  expect(order).toEqual(["gear"]);

  // The hidden player appears on its own shortly after launch, out of sight.
  const mode = page.locator("#eagle-mode");
  await expect(mode).toHaveAttribute("data-open", "false", { timeout: 15000 });
  await expect(mode).toHaveCSS("opacity", "0");
  const commands = () =>
    page
      .frames()
      .find((frame) => frame.url().includes("/eagle"))
      ?.evaluate(() => window.commands);

  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowUp");
  await expect(page.locator("#family-tab")).toHaveAttribute("data-focused", "true");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("ArrowRight");
  await expect(tile).toHaveAttribute("data-focused", "true");
  await expect(tile).toHaveAttribute("aria-label", "Eagle Cam");
  // Focus on the icon starts the stream muted.
  await expect.poll(commands).toContain("prime");
  await page.keyboard.press("Enter");

  await expect(mode).toHaveAttribute("data-open", "true");
  await expect(mode).toHaveCSS("opacity", "1");
  await expect.poll(commands).toContain("show");
  expect(await mode.boundingBox()).toMatchObject({ x: 0, y: 0 });
  await expect(page.locator("[data-player-splash]")).toHaveCount(0, { timeout: 5000 });

  // Remote keys stay with the launcher while the stream is open.
  await page.keyboard.press("ArrowRight");
  await expect(mode).toHaveAttribute("data-open", "true");
  await page.keyboard.press("Escape");
  await expect(mode).toHaveAttribute("data-open", "false");
  await expect.poll(commands).toContain("sleep");
  await expect(tile).toHaveAttribute("data-focused", "true");

  await tile.click();
  await expect(mode).toHaveAttribute("data-open", "true");
  await mode.locator("[data-eagle-close]").click();
  await expect(mode).toHaveAttribute("data-open", "false");
});
