export const SCOUTS_REQUEST_TIMEOUT_MS = 8000;

export interface JsonResult {
  readonly body: unknown;
  readonly status: number;
}

export interface ScoutsRequestOptions {
  readonly body?: string;
  readonly method: "GET" | "PUT";
  readonly token?: string;
  readonly url: string;
}

// Chromium 63 can cancel XMLHttpRequest. fetch has no AbortController there.
export const requestJson = (factory: () => XMLHttpRequest, options: ScoutsRequestOptions): Promise<JsonResult | null> =>
  new Promise((resolve) => {
    const request = factory();
    let settled = false;
    const finish = (result: JsonResult | null) => {
      if (!settled) {
        settled = true;
        resolve(result);
      }
    };
    request.onload = () => {
      try {
        finish({ body: JSON.parse(request.responseText) as unknown, status: request.status });
      } catch {
        finish(null);
      }
    };
    request.onerror = () => finish(null);
    request.ontimeout = () => finish(null);
    request.onabort = () => finish(null);
    try {
      request.open(options.method, options.url);
      request.timeout = SCOUTS_REQUEST_TIMEOUT_MS;
      if (options.token) {
        request.setRequestHeader("Authorization", "Bearer " + options.token);
      }
      if (options.body !== undefined) {
        request.setRequestHeader("Content-Type", "application/json");
        request.send(options.body);
      } else {
        request.send();
      }
    } catch {
      finish(null);
    }
  });
