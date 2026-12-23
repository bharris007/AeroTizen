import { expect, test } from "vitest";

import { isYoutubeVideoId, trailerPageUrl } from "./trailerUrl";

test("a trailer URL is the DadTube helper with the YouTube video id", () => {
  expect(isYoutubeVideoId("dQw4w9WgXcQ")).toBe(true);
  expect(isYoutubeVideoId(null)).toBe(false);
  expect(isYoutubeVideoId("short")).toBe(false);
  expect(trailerPageUrl("dQw4w9WgXcQ")).toBe("https://dadtube.vercel.app/?tv=1&v=dQw4w9WgXcQ");
});
