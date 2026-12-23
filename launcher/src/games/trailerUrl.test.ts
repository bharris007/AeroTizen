import { expect, test } from "vitest";

import { isYoutubeVideoId, TRAILER_PAGE_ORIGIN, trailerPageUrl } from "./trailerUrl";

test("a trailer URL is the DadTube helper page for that video id", () => {
  expect(isYoutubeVideoId("tzX2x-EAsEE")).toBe(true);
  expect(isYoutubeVideoId("PdT2prbcgBg")).toBe(true);
  expect(isYoutubeVideoId(null)).toBe(false);
  expect(isYoutubeVideoId("short")).toBe(false);
  expect(TRAILER_PAGE_ORIGIN).toBe("https://dadtube.vercel.app");
  expect(trailerPageUrl("tzX2x-EAsEE")).toBe("https://dadtube.vercel.app/trailer?v=1&id=tzX2x-EAsEE");
  expect(trailerPageUrl("PdT2prbcgBg")).toBe("https://dadtube.vercel.app/trailer?v=1&id=PdT2prbcgBg");
});
