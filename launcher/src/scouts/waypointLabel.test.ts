import { expect, test } from "vitest";

import { placeWaypointLabel } from "./waypointLabel";

const marker = { centerX: 400, centerY: 500, radius: 14 };

test("a label stays centred on its circle and sits to the right when there is room", () => {
  expect(
    placeWaypointLabel({
      gapPx: 14,
      label: { width: 160, height: 30 },
      marker,
      sceneHeight: 827,
      sceneWidth: 846,
    }),
  ).toEqual({ left: 428, side: "right", top: 500 });
});

test("a label flips left when the right edge would clip, and stays on its circle", () => {
  expect(
    placeWaypointLabel({
      gapPx: 14,
      label: { width: 220, height: 30 },
      marker: { centerX: 700, centerY: 240, radius: 14 },
      sceneHeight: 827,
      sceneWidth: 846,
    }),
  ).toEqual({ left: 452, side: "left", top: 240 });
});
