const assert = require("node:assert/strict");
const path = require("node:path");
const test = require("node:test");
const { pathToFileURL } = require("node:url");

const lib = (name) => import(pathToFileURL(path.join(__dirname, "..", "relay", "calendar", "lib", name)).href);

const BASE = "https://aerotizen-cal.vercel.app";
const SYNC_SECRET = "sync-secret";
const PINS_TOKEN = "pins-token";
const ENV = { SCOUTS_PINS_TOKEN: PINS_TOKEN, SCOUTS_SYNC_SECRET: SYNC_SECRET };

async function setup(env = ENV) {
  const { createRelay } = await lib("app.js");
  const { createMemoryStore } = await lib("store.js");
  const store = createMemoryStore();
  const handler = createRelay({ env, fetchImpl: async () => new Response(""), store });
  const call = (method, route, body, headers = {}) =>
    handler(
      new Request(BASE + "/api/" + route, {
        body: body === undefined ? undefined : JSON.stringify(body),
        headers,
        method,
      }),
    );
  return { call, store };
}

const auth = (token) => ({ authorization: "Bearer " + token });

test("a fresh relay serves the seeded scouts state and sync status", async () => {
  const { call } = await setup();
  const state = await (await call("GET", "scouts")).json();
  assert.equal(state.sync.status, "seed");
  assert.equal(state.sync.syncedAt, null);
  assert.deepEqual(
    state.progress.youth.map((youth) => youth.firstName),
    ["Huck", "Jonah"],
  );
  const huck = state.progress.youth[0].ranks[1];
  assert.equal(huck.rankName, "Arrow of Light");
  assert.equal(huck.percentCompleted, 0.25);
  const bikes = state.progress.youth[1].ranks[1].adventures.find((item) => item.adventureId === "118");
  assert.equal(bikes.requirements.length, 7);
  assert.equal(bikes.requirements[4].dateCompleted, "2026-11-27");
  assert.equal(bikes.requirements[0].requirementName, "Show how to properly wear a bicycle helmet.");

  const pins = await (await call("GET", "scouts/pins")).json();
  assert.deepEqual(pins.youth[0].adventureIds, ["154", "160"]);
  assert.deepEqual(pins.youth[1].adventureIds, ["118"]);
  const sync = await (await call("GET", "scouts/sync")).json();
  assert.deepEqual(sync, { status: "seed", syncedAt: null });
});

test("progress writes need the sync secret and pins writes need the pins token", async () => {
  const { call } = await setup();
  const payload = {
    youth: [
      {
        firstName: "Huck",
        ranks: [{ adventures: [], percentCompleted: 88, rankName: "Arrow of Light", status: "started" }],
        youthId: 14440047,
      },
    ],
  };
  assert.equal((await call("PUT", "scouts/progress", payload)).status, 401);
  assert.equal((await call("PUT", "scouts/progress", payload, auth(PINS_TOKEN))).status, 401);
  assert.equal((await call("PUT", "scouts/pins", { youth: [] }, auth(SYNC_SECRET))).status, 401);

  const unconfigured = await setup({});
  assert.equal((await unconfigured.call("PUT", "scouts/progress", payload, auth(SYNC_SECRET))).status, 503);
  assert.equal((await unconfigured.call("PUT", "scouts/pins", { youth: [] }, auth(PINS_TOKEN))).status, 503);
});

test("a sync replaces progress, keeps pins, and accepts page-text shapes", async () => {
  const now = 1_780_000_000_000;
  const { createRelay } = await lib("app.js");
  const { createMemoryStore } = await lib("store.js");
  const store = createMemoryStore();
  const handler = createRelay({
    env: ENV,
    fetchImpl: async () => new Response(""),
    now: () => now,
    store,
  });
  const call = (method, route, body, headers = {}) =>
    handler(
      new Request(BASE + "/api/" + route, {
        body: body === undefined ? undefined : JSON.stringify(body),
        headers,
        method,
      }),
    );
  const written = await (
    await call(
      "PUT",
      "scouts/progress",
      {
        syncStatus: "partial",
        youth: [
          {
            firstName: "Huck",
            ranks: [
              {
                adventures: [
                  {
                    adventureId: 151,
                    adventureName: "Bobcat (AOL)",
                    isRequired: true,
                    percentCompleted: "88%",
                    requirements: [
                      {
                        isCompleted: true,
                        requirementName: "Recite the Scout Oath.",
                        requirementNumber: 1,
                        status: "approved",
                      },
                    ],
                    status: "in progress",
                  },
                  {
                    adventureId: "aol-archery",
                    adventureName: "Archery",
                    requirements: [{ placeholder: true, requirementName: "", status: "not started" }],
                    requirementsHidden: true,
                  },
                ],
                percentCompleted: 0.5,
                rankName: "Arrow of Light",
                status: "Started",
              },
            ],
            youthId: "14440047",
          },
        ],
      },
      auth(SYNC_SECRET),
    )
  ).json();
  assert.equal(written.sync.status, "partial");
  assert.equal(written.sync.syncedAt, new Date(now).toISOString());
  const bobcat = written.progress.youth[0].ranks[0].adventures[0];
  assert.equal(bobcat.adventureId, "151");
  assert.equal(bobcat.percentCompleted, 0.88);
  assert.equal(bobcat.status, "Started");
  assert.equal(bobcat.requirements[0].status, "Approved");
  assert.equal(written.progress.youth[0].ranks[0].adventures[1].requirements[0].placeholder, true);

  const state = await (await call("GET", "scouts")).json();
  assert.equal(state.sync.status, "partial");
  assert.deepEqual(state.pins.youth[0].adventureIds, ["154", "160"]);

  const pins = await (
    await call(
      "PUT",
      "scouts/pins",
      { youth: [{ adventureIds: ["151", "151", "nope!"], youthId: "14440047" }] },
      auth(PINS_TOKEN),
    )
  ).json();
  assert.deepEqual(pins.youth, [{ adventureIds: ["151"], youthId: "14440047" }]);
  const cleared = await (await call("PUT", "scouts/pins", { youth: [] }, auth(PINS_TOKEN))).json();
  assert.deepEqual(cleared.youth, []);
  assert.deepEqual((await (await call("GET", "scouts/pins")).json()).youth, []);
});

test("pins are not capped at two or at forty", async () => {
  const { call } = await setup();
  const many = Array.from({ length: 41 }, (_, index) => "pin" + String(index + 1));
  const stored = await (
    await call("PUT", "scouts/pins", { youth: [{ adventureIds: many, youthId: "14440047" }] }, auth(PINS_TOKEN))
  ).json();
  assert.deepEqual(stored.youth[0].adventureIds, many);
});

test("malformed progress is rejected and does not replace the seed", async () => {
  const { call } = await setup();
  assert.equal((await call("PUT", "scouts/progress", { youth: [] }, auth(SYNC_SECRET))).status, 400);
  assert.equal((await call("PUT", "scouts/progress", "not-json", auth(SYNC_SECRET))).status, 400);
  assert.equal((await call("POST", "scouts")).status, 405);
  const state = await (await call("GET", "scouts")).json();
  assert.equal(state.sync.status, "seed");
  assert.equal(state.progress.youth.length, 2);
});

test("the live Spotify routes answer and stay unconfigured without a client id", async () => {
  const { call } = await setup();
  const health = await (await call("GET", "spotify/health")).json();
  assert.deepEqual(health, { configured: false, ok: true });
  assert.equal((await call("GET", "spotify/token")).status, 503);
});

test("calendar pairing still answers beside the scouts routes", async () => {
  const { call } = await setup();
  const secret = "0123456789abcdef0123456789abcdef";
  const session = await (await call("POST", "session", { secret })).json();
  assert.equal(session.code.length, 8);
  assert.equal((await call("GET", "scouts/missing")).status, 404);
});
