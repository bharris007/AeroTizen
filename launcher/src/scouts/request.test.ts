import { expect, test } from "vitest";

import { requestJson } from "./request";

test("a pins write sends the bearer token to the scouts pins route", async () => {
  let authorization = "";
  let method = "";
  let url = "";
  const request = {
    onload: null as (() => void) | null,
    responseText: '{"schemaVersion":1,"youth":[]}',
    status: 200,
    open(nextMethod: string, nextUrl: string) {
      method = nextMethod;
      url = nextUrl;
    },
    send() {
      this.onload?.();
    },
    setRequestHeader(name: string, value: string) {
      if (name === "Authorization") {
        authorization = value;
      }
    },
  };
  const result = await requestJson(() => request as unknown as XMLHttpRequest, {
    body: "{}",
    method: "PUT",
    token: "build-pins-token",
    url: "https://aerotizen-cal.vercel.app/api/scouts/pins",
  });
  expect(method).toBe("PUT");
  expect(url).toBe("https://aerotizen-cal.vercel.app/api/scouts/pins");
  expect(authorization).toBe("Bearer build-pins-token");
  expect(result?.status).toBe(200);
});
