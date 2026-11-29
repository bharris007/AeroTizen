import { expect, test } from "vitest";

import { revealFocused } from "./revealFocused";

const frame = { bottom: 200, left: 0, right: 400, top: 0 };

test("a focused row keeps its ring inside the scrollport", () => {
  expect(revealFocused(frame, { bottom: 48, left: 0, right: 180, top: 0 }, 0, 0)).toEqual({ left: -12, top: -12 });
  expect(revealFocused(frame, { bottom: 80, left: 20, right: 200, top: 20 }, 0, 0)).toEqual({ left: 0, top: 0 });
  expect(revealFocused(frame, { bottom: 210, left: 20, right: 200, top: 160 }, 40, 0)).toEqual({ left: 0, top: 62 });
});
