import { expect, test } from "vitest";

import type { ScoutsStorage } from "./cache";
import { createScoutsClient } from "./createScoutsClient";
import type { JsonResult, ScoutsRequestOptions } from "./request";
import { SCOUTS_SEED_PINS, SCOUTS_SEED_PROGRESS } from "./seed";

const memoryStorage = (): ScoutsStorage => {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => {
      items.set(key, value);
    },
  };
};

test("a failed refresh keeps the seed and a later sync replaces it", async () => {
  let response: JsonResult | null = null;
  const calls: ScoutsRequestOptions[] = [];
  const client = createScoutsClient({
    request: (options) => {
      calls.push(options);
      return Promise.resolve(response);
    },
    storage: memoryStorage(),
  });
  await client.refresh();
  expect(client.getSnapshot().offline).toBe(true);
  expect(client.getSnapshot().progress.syncStatus).toBe("seed");

  response = {
    body: {
      pins: { schemaVersion: 1, youth: [{ adventureIds: ["160"], youthId: "14440047" }] },
      progress: {
        ...SCOUTS_SEED_PROGRESS,
        syncStatus: "ok",
        syncedAt: "2026-11-29T18:00:00.000Z",
      },
    },
    status: 200,
  };
  await client.refresh();
  expect(client.getSnapshot().offline).toBe(false);
  expect(client.getSnapshot().progress.syncedAt).toBe("2026-11-29T18:00:00.000Z");
  expect(client.getSnapshot().pins.youth[0].adventureIds).toEqual(["160"]);

  client.togglePin("14440047", "154");
  expect(client.getSnapshot().pins.youth[0].adventureIds).toEqual(["160", "154"]);
  expect(calls.some((call) => call.method === "PUT")).toBe(false);

  client.setEndpoint("https://scouts.example/api/scouts", "pin-token");
  expect(client.getSnapshot().apiBaseUrl).toBe("https://scouts.example");
  client.togglePin("14440047", "154");
  await Promise.resolve();
  const put = calls.find((call) => call.method === "PUT");
  expect(put?.url).toBe("https://scouts.example/api/scouts/pins");
  expect(put?.token).toBe("pin-token");
  expect(JSON.parse(put?.body ?? "{}")).toMatchObject({
    youth: [{ adventureIds: ["160"], youthId: "14440047" }],
  });
});

test("a refresh that lands during a pin keeps the pin", async () => {
  let release: (result: JsonResult) => void = () => undefined;
  const client = createScoutsClient({
    request: (options) =>
      options.method === "GET"
        ? new Promise((resolve) => {
            release = resolve;
          })
        : Promise.resolve({ body: SCOUTS_SEED_PINS, status: 200 }),
    storage: memoryStorage(),
  });
  const pending = client.refresh();
  client.togglePin("14440049", "118");
  release({
    body: { pins: SCOUTS_SEED_PINS, progress: SCOUTS_SEED_PROGRESS },
    status: 200,
  });
  await pending;
  expect(client.getSnapshot().pins.youth.find((item) => item.youthId === "14440049")?.adventureIds).toEqual([]);
});
