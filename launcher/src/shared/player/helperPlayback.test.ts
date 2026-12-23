import { expect, test } from "vitest";

import { helperPlaybackFromMessage, isHelperReadyMessage, YOUTUBE_PLAYER_PLAYING } from "./helperPlayback";

test("the DadTube helper ready message is recognised, and other payloads are not", () => {
  expect(isHelperReadyMessage({ type: "ready" })).toBe(true);
  expect(isHelperReadyMessage({ type: "state", state: YOUTUBE_PLAYER_PLAYING })).toBe(false);
  expect(isHelperReadyMessage("ready")).toBe(false);
});

test("playing is the helper state 1 event, or a named playing message", () => {
  expect(helperPlaybackFromMessage({ type: "state", state: YOUTUBE_PLAYER_PLAYING })).toBe("playing");
  expect(helperPlaybackFromMessage({ type: "playing" })).toBe("playing");
  expect(helperPlaybackFromMessage({ type: "state", state: 3 })).toBe("idle");
  expect(helperPlaybackFromMessage({ type: "buffering" })).toBe("idle");
  expect(helperPlaybackFromMessage({ type: "ready" })).toBeNull();
  expect(helperPlaybackFromMessage({ type: "state" })).toBeNull();
});
