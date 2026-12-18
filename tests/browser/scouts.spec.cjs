const fs = require("node:fs");
const { test, expect } = require("./launcher_fixture.cjs");

const errors = new WeakMap();
const shots = process.env.SCOUTS_SHOTS;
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
  if (shots) fs.mkdirSync(shots, { recursive: true });
});
test.afterEach(async ({ page }) => {
  expect(errors.get(page)).toEqual([]);
});

const shot = async (page, name) => {
  if (shots) await page.screenshot({ path: shots + "/" + name });
};

const hikerBox = (locator) => locator.boundingBox();

// Remote focus across the two-pane trail, the full-screen trail, and Back needs a
// real browser: the hiker's painted position and the pane ring are layout, and the
// header shortcut is the only way Scouts opens.
test("Scouts trail focus stays on the pane until Down, and OK opens one scout", async ({ page }) => {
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
  const huckPane = scouts.locator('[data-trail-pane="14440047"]');
  const jonahPane = scouts.locator('[data-trail-pane="14440049"]');
  const huckHiker = scouts.locator('[data-youth="14440047"] [data-hiker]');
  const jonahHiker = scouts.locator('[data-youth="14440049"] [data-hiker]');
  await expect(scouts).toBeVisible();
  await expect(scouts).toHaveAttribute("data-scouts-screen", "trail");
  await expect(scouts).toContainText("Huck");
  await expect(scouts).toContainText("Jonah");
  await expect(huckPane).toHaveAttribute("data-focused", "true");
  await expect(jonahPane).not.toHaveAttribute("data-focused", "true");
  await expect(scouts.locator("[data-trail-waypoint][data-focused='true']")).toHaveCount(0);
  await expect(huckHiker).toHaveAttribute("data-adventure", "151");
  await expect(jonahHiker).toHaveAttribute("data-adventure", "119");
  await shot(page, "scouts-trail-two-pane.png");

  await test.step("Left and Right move the pane ring, and Up reaches Cards | Trail", async () => {
    await page.keyboard.press("ArrowRight");
    await expect(jonahPane).toHaveAttribute("data-focused", "true");
    await expect(huckPane).not.toHaveAttribute("data-focused", "true");
    await expect(scouts.locator("[data-trail-waypoint][data-focused='true']")).toHaveCount(0);
    await expect(huckHiker).toHaveAttribute("data-adventure", "151");
    await page.keyboard.press("ArrowLeft");
    await expect(huckPane).toHaveAttribute("data-focused", "true");
    await page.keyboard.press("ArrowUp");
    await expect(scouts.locator("[data-scouts-mode]")).toHaveAttribute("data-focused", "true");
    await page.keyboard.press("ArrowDown");
    await expect(huckPane).toHaveAttribute("data-focused", "true");
    await expect(scouts.locator("[data-scouts-mode]")).not.toHaveAttribute("data-focused", "true");
  });

  await test.step("Down highlights the parked adventure and further moves leave the hiker", async () => {
    const parked = await hikerBox(huckHiker);
    await page.keyboard.press("ArrowDown");
    await expect(scouts.locator('[data-trail-waypoint="151"]')).toHaveAttribute("data-focused", "true");
    await expect(huckPane).not.toHaveAttribute("data-focused", "true");
    await expect(huckHiker).toHaveAttribute("data-adventure", "151");
    expect(await hikerBox(huckHiker)).toEqual(parked);
    await page.keyboard.press("ArrowUp");
    await expect(scouts.locator('[data-trail-waypoint="162"]')).toHaveAttribute("data-focused", "true");
    await expect(huckHiker).toHaveAttribute("data-adventure", "151");
    expect(await hikerBox(huckHiker)).toEqual(parked);
    await page.keyboard.press("ArrowRight");
    await expect(
      scouts.locator('[data-youth="14440049"] [data-trail-waypoint="bear-paws-for-action"]'),
    ).toHaveAttribute("data-focused", "true");
    await expect(jonahHiker).toHaveAttribute("data-adventure", "119");
    await page.keyboard.press("ArrowLeft");
    await expect(scouts.locator('[data-trail-waypoint="162"]')).toHaveAttribute("data-focused", "true");
  });

  await test.step("OK opens requirements and Back returns to that adventure, then the pane", async () => {
    await page.keyboard.press("Enter");
    await expect(scouts).toHaveAttribute("data-scouts-screen", "checklist");
    await expect(scouts).toContainText("View only");
    await page.keyboard.press("Enter");
    await expect(scouts).toHaveAttribute("data-scouts-screen", "checklist");
    await page.keyboard.press("Escape");
    await expect(scouts).toHaveAttribute("data-scouts-screen", "trail");
    await expect(scouts.locator('[data-trail-waypoint="162"]')).toHaveAttribute("data-focused", "true");
    await page.keyboard.press("Escape");
    await expect(huckPane).toHaveAttribute("data-focused", "true");
    await expect(scouts.locator("[data-trail-waypoint][data-focused='true']")).toHaveCount(0);
  });

  await test.step("OK on a pane opens that scout full screen and the hiker stays parked", async () => {
    await page.keyboard.press("Enter");
    await expect(scouts).toHaveAttribute("data-scouts-screen", "trail-detail");
    await expect(scouts.locator('[data-trail-variant="panorama"]')).toBeVisible();
    await expect(scouts.locator('[data-trail-waypoint="151"]')).toHaveAttribute("data-focused", "true");
    const fullHiker = scouts.locator("[data-hiker]");
    await expect(fullHiker).toHaveAttribute("data-adventure", "151");
    await expect(scouts).toContainText("to both scouts");
    const stacking = await scouts.locator('[data-trail-variant="panorama"]').evaluate((scene) => {
      const z = (selector) => Number(getComputedStyle(scene.querySelector(selector)).zIndex);
      return {
        hiker: z("[data-hiker]"),
        label: z("[data-trail-waypoint]"),
        marker: z("[data-trail-marker]"),
        trail: z("svg"),
      };
    });
    expect(stacking.hiker).toBeGreaterThan(stacking.trail);
    expect(stacking.hiker).toBeGreaterThan(stacking.marker);
    expect(stacking.label).toBeGreaterThan(stacking.hiker);
    await shot(page, "scouts-trail-fullscreen-huck.png");
    const parked = await hikerBox(fullHiker);
    await page.keyboard.press("ArrowUp");
    await expect(scouts.locator('[data-trail-waypoint="162"]')).toHaveAttribute("data-focused", "true");
    await expect(fullHiker).toHaveAttribute("data-adventure", "151");
    expect(await hikerBox(fullHiker)).toEqual(parked);
    await shot(page, "scouts-trail-fullscreen-focused.png");
    await page.keyboard.press("Enter");
    await expect(scouts).toHaveAttribute("data-scouts-screen", "checklist");
    await page.keyboard.press("Escape");
    await expect(scouts).toHaveAttribute("data-scouts-screen", "trail-detail");
    await expect(scouts.locator('[data-trail-waypoint="162"]')).toHaveAttribute("data-focused", "true");
    await page.keyboard.press("Escape");
    await expect(scouts).toHaveAttribute("data-scouts-screen", "trail");
    await expect(huckPane).toHaveAttribute("data-focused", "true");
    await expect(scouts.locator("[data-trail-waypoint][data-focused='true']")).toHaveCount(0);
  });

  await test.step("Jonah's pane opens his own full-screen trail", async () => {
    await page.keyboard.press("ArrowRight");
    await page.keyboard.press("Enter");
    await expect(scouts).toHaveAttribute("data-scouts-screen", "trail-detail");
    await expect(scouts.locator("[data-youth='14440049'] [data-hiker]")).toHaveAttribute("data-adventure", "119");
    await expect(scouts.locator('[data-trail-waypoint="119"]')).toHaveAttribute("data-focused", "true");
    await shot(page, "scouts-trail-fullscreen-jonah.png");
    await page.keyboard.press("Escape");
    await expect(jonahPane).toHaveAttribute("data-focused", "true");
  });

  await test.step("the header toggle returns to the card board", async () => {
    await page.keyboard.press("ArrowUp");
    await expect(scouts.locator("[data-scouts-mode]")).toHaveAttribute("data-focused", "true");
    await page.keyboard.press("Enter");
    await expect(scouts).toHaveAttribute("data-scouts-screen", "board");
    await expect(scouts).toContainText("1 of 2 electives");
  });

  await page.keyboard.press("Escape");
  await expect(scouts).toBeHidden();
});
