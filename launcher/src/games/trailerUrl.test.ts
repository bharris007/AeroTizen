import { expect, test } from "vitest";

import { isYoutubeVideoId, trailerPageUrl } from "./trailerUrl";

test("a trailer URL is the YouTube embed for that video id", () => {
  expect(isYoutubeVideoId("tzX2x-EAsEE")).toBe(true);
  expect(isYoutubeVideoId("PdT2prbcgBg")).toBe(true);
  expect(isYoutubeVideoId(null)).toBe(false);
  expect(isYoutubeVideoId("short")).toBe(false);
  expect(trailerPageUrl("tzX2x-EAsEE")).toBe(
    "https://www.youtube.com/embed/tzX2x-EAsEE?autoplay=1&rel=0&playsinline=1",
  );
});
