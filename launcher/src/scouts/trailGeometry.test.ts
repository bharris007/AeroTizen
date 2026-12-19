import { expect, test } from "vitest";

import {
  MIN_WAYPOINT_Y_GAP,
  PANE_CURVE,
  PANE_SUMMIT,
  PANORAMA_CURVE,
  PANORAMA_SUMMIT,
  placeWaypoints,
  trailStroke,
} from "./trailGeometry";

test("waypoints climb the pane and the stroke changes colour with the bands", () => {
  const points = placeWaypoints(PANE_CURVE, 4);
  expect(points).toHaveLength(4);
  for (let index = 1; index < points.length; index += 1) {
    expect(points[index].y).toBeLessThan(points[index - 1].y);
  }
  const stroke = trailStroke(PANE_CURVE, ["complete", "complete", "progress", "upcoming"]);
  expect(stroke.complete.length).toBeGreaterThan(1);
  expect(stroke.progress.length).toBeGreaterThan(1);
  expect(stroke.upcoming.length).toBeGreaterThan(1);
  expect(stroke.complete[stroke.complete.length - 1]).toEqual(stroke.progress[0]);
  expect(stroke.progress[stroke.progress.length - 1]).toEqual(stroke.upcoming[0]);
});

test("a finished trail is green all the way to the summit", () => {
  const stroke = trailStroke(PANE_CURVE, ["complete", "complete"]);
  expect(stroke.progress).toEqual([]);
  expect(stroke.upcoming).toEqual([]);
  expect(stroke.complete.length).toBeGreaterThan(1);
});

test("the painted paths stop just below each golden peak", () => {
  expect(PANE_CURVE[PANE_CURVE.length - 1].y).toBeGreaterThan(PANE_SUMMIT.y);
  expect(PANORAMA_CURVE[PANORAMA_CURVE.length - 1].y).toBeGreaterThan(PANORAMA_SUMMIT.y);
  expect(PANE_SUMMIT).toEqual({ x: 61.5, y: 15.5 });
  expect(PANORAMA_SUMMIT).toEqual({ x: 67.5, y: 20.5 });
});

test("an empty trail is the blue path up to the summit", () => {
  const stroke = trailStroke(PANE_CURVE, []);
  expect(stroke.complete).toEqual([]);
  expect(stroke.progress).toEqual([]);
  expect(stroke.upcoming.length).toBeGreaterThan(1);
});

test("nine pane waypoints keep enough vertical room for their labels", () => {
  const points = placeWaypoints(PANE_CURVE, 9);
  expect(points).toHaveLength(9);
  for (let index = 1; index < points.length; index += 1) {
    expect(points[index - 1].y - points[index].y).toBeGreaterThanOrEqual(MIN_WAYPOINT_Y_GAP - 0.05);
    expect(points[index].y).toBeLessThan(points[index - 1].y);
  }
  expect(points[points.length - 1].y).toBeGreaterThan(PANE_SUMMIT.y);
});
