import { expect, test } from "vitest";

import { createTrailerControls } from "./createTrailerControls";

test("opening a trailer keeps the YouTube embed URL, and a missing id never opens a frame", () => {
  const trailer = createTrailerControls();
  trailer.open("nope");
  expect(trailer.isOpen()).toBe(false);
  expect(trailer.state.getSnapshot().url).toBeNull();
  trailer.open("dQw4w9WgXcQ");
  expect(trailer.isOpen()).toBe(true);
  expect(trailer.state.getSnapshot()).toMatchObject({
    open: true,
    videoId: "dQw4w9WgXcQ",
    url: "https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1&rel=0&playsinline=1",
  });
  trailer.close();
  expect(trailer.isOpen()).toBe(false);
  trailer.dispose();
});
