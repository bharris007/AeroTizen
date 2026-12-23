import { expect, test } from "vitest";

import { createTrailerControls } from "./createTrailerControls";

test("opening a trailer keeps the DadTube helper URL, and a missing id never opens a frame", () => {
  const trailer = createTrailerControls();
  trailer.open("nope");
  expect(trailer.isOpen()).toBe(false);
  expect(trailer.state.getSnapshot().url).toBeNull();
  trailer.open("dQw4w9WgXcQ");
  expect(trailer.isOpen()).toBe(true);
  expect(trailer.state.getSnapshot()).toMatchObject({
    open: true,
    videoId: "dQw4w9WgXcQ",
    url: "https://dadtube.vercel.app/trailer?v=1&id=dQw4w9WgXcQ",
  });
  trailer.close();
  expect(trailer.isOpen()).toBe(false);
  trailer.dispose();
});
