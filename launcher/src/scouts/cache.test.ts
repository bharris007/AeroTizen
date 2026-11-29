import { expect, test } from "vitest";

import { BUILD_SCOUTS_PINS_TOKEN } from "./buildToken";
import { effectivePinsToken, parseCache } from "./cache";
import { SCOUTS_SEED_PROGRESS } from "./seed";

test("a blank pins token keeps the one from the build, and a saved token overrides it", () => {
  expect(effectivePinsToken("   ", "built-token")).toBe("built-token");
  expect(effectivePinsToken(" override ", "built-token")).toBe("override");
  const cleared = parseCache(
    JSON.stringify({
      apiBaseUrl: "https://aerotizen-cal.vercel.app",
      pinsToken: "   ",
      pins: { schemaVersion: 1, youth: [] },
    }),
  );
  expect(cleared.pinsToken).toBe(BUILD_SCOUTS_PINS_TOKEN);
});

test("a broken cache falls back to the seed and a saved address is kept", () => {
  expect(parseCache("{").progress.youth.map((youth) => youth.firstName)).toEqual(["Huck", "Jonah"]);
  expect(parseCache(null).apiBaseUrl).toBe("https://aerotizen-cal.vercel.app");
  const saved = parseCache(
    JSON.stringify({
      apiBaseUrl: "https://scouts.example/ignored",
      pins: { schemaVersion: 1, youth: [] },
      pinsToken: "  token  ",
      progress: SCOUTS_SEED_PROGRESS,
    }),
  );
  expect(saved.apiBaseUrl).toBe("https://scouts.example");
  expect(saved.pinsToken).toBe("token");
  expect(saved.pins.youth).toEqual([]);
  expect(parseCache(JSON.stringify({ apiBaseUrl: "javascript:alert(1)" })).apiBaseUrl).toBe(
    "https://aerotizen-cal.vercel.app",
  );
});
