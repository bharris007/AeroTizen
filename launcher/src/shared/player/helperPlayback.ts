// DadTube helper pages report YouTube player events with postMessage:
//   { type: "ready" }
//   { type: "state", state }  YouTube states: 1 playing, 3 buffering
//   { type: "playing" } / { type: "buffering" } if a later helper names the state
export const YOUTUBE_PLAYER_PLAYING = 1;

const messageType = (data: unknown): string | null => {
  if (!data || typeof data !== "object" || !("type" in data) || typeof data.type !== "string") {
    return null;
  }
  return data.type;
};

export const isHelperReadyMessage = (data: unknown): boolean => messageType(data) === "ready";

export const helperPlaybackFromMessage = (data: unknown): "idle" | "playing" | null => {
  const type = messageType(data);
  if (type === "playing") {
    return "playing";
  }
  if (type === "buffering" || type === "paused" || type === "ended") {
    return "idle";
  }
  if (type !== "state" || !data || typeof data !== "object" || !("state" in data) || typeof data.state !== "number") {
    return null;
  }
  return data.state === YOUTUBE_PLAYER_PLAYING ? "playing" : "idle";
};
