import { expect, test } from "vitest";

import {
  DEFAULT_PINNED_HOME_IDS,
  HEADER_PIN_LIMIT,
  normalizePinnedHomeIds,
  orderedHomePanes,
  resolvePinnedHomeIds,
  toggleHeaderPin,
  toggleHomePin,
  trackChannelIds,
  watchTileIds,
} from "./channelRegistry";

test("watch tiles keep streaming apps and add Eagles; track is the internal set", () => {
  expect(watchTileIds(["youtube", "netflix"])).toEqual(["youtube", "netflix", "eagles"]);
  expect(watchTileIds(["eagles", "netflix"])).toEqual(["eagles", "netflix"]);
  expect(trackChannelIds()).toEqual(["scouts", "christmas", "weather", "calendar"]);
});

test("home panes stay weather then calendar, and only those two are eligible", () => {
  expect(orderedHomePanes(["calendar", "weather"])).toEqual(["weather", "calendar"]);
  expect(orderedHomePanes(["calendar"])).toEqual(["calendar"]);
  expect(orderedHomePanes([])).toEqual([]);
  expect(normalizePinnedHomeIds(undefined)).toBeNull();
  expect(normalizePinnedHomeIds(["eagles", "weather", "calendar", "weather"])).toEqual(["weather", "calendar"]);
  expect(resolvePinnedHomeIds(null, false)).toEqual([...DEFAULT_PINNED_HOME_IDS]);
  expect(resolvePinnedHomeIds([], true)).toEqual([]);
});

test("header pins toggle until the cap, and home pins ignore other channels", () => {
  const pinned = toggleHeaderPin([], "scouts");
  expect(pinned).toEqual({ status: "pinned", ids: ["scouts"] });
  expect(toggleHeaderPin(pinned.ids, "scouts")).toEqual({ status: "unpinned", ids: [] });
  const full = ["a", "b", "c", "d", "e"];
  expect(full).toHaveLength(HEADER_PIN_LIMIT);
  expect(toggleHeaderPin(full, "f")).toEqual({ status: "limit", ids: full });
  expect(toggleHomePin(["calendar", "weather"], "weather").ids).toEqual(["calendar"]);
  expect(toggleHomePin(["calendar"], "scouts")).toEqual({ status: "ignored", ids: ["calendar"] });
  expect(toggleHomePin(["calendar"], "weather").ids).toEqual(["calendar", "weather"]);
});
