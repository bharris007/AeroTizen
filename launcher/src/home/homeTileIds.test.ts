import { describe, expect, it } from "vitest";

import { isBuiltInTile, withDadTube } from "./homeTileIds";

const config = { DADTUBE_ID: "__dadtube", FIREPLACE_ID: "__fire" };
const apps = [
  { id: "yt.app", name: "YouTube", icon: "" },
  { id: "nf.app", name: "Netflix", icon: "" },
];

describe("withDadTube", () => {
  it("places DadTube right after YouTube", () => {
    expect(withDadTube(["__fire", "yt.app", "nf.app"], apps, config)).toEqual([
      "__fire",
      "yt.app",
      "__dadtube",
      "nf.app",
    ]);
  });
  it("appends DadTube when YouTube is not pinned", () => {
    expect(withDadTube(["nf.app"], apps, config)).toEqual(["nf.app", "__dadtube"]);
  });
  it("keeps a saved DadTube position and never duplicates it", () => {
    const saved = ["__dadtube", "yt.app"];
    const result = withDadTube(saved, apps, config);
    expect(result).toEqual(["__dadtube", "yt.app"]);
    expect(result).not.toBe(saved);
  });
});

describe("isBuiltInTile", () => {
  it("recognises Fireplace and DadTube only", () => {
    expect(isBuiltInTile("__fire", config)).toBe(true);
    expect(isBuiltInTile("__dadtube", config)).toBe(true);
    expect(isBuiltInTile("yt.app", config)).toBe(false);
  });
});
