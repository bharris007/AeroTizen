// THROWAWAY Spotify feasibility test (not committed to the public repo).
// Authorization Code + PKCE, so no client secret. TV claims a pair code with a secret,
// phone signs in via /api/spotify/start, TV polls /api/spotify/token for an access token.
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

import { decryptJson, encryptJson, randomId, signState, verifyState } from "./tokenCrypto.js";

const AUTHORIZE_URL = "https://accounts.spotify.com/authorize";
const TOKEN_URL = "https://accounts.spotify.com/api/token";
const SCOPES = "streaming user-read-email user-read-private user-read-playback-state user-modify-playback-state";
const PREFIX = "spotify-test/";
const STATE_TTL_MS = 10 * 60 * 1000;
const REFRESH_EARLY_MS = 60 * 1000;
const PAIR_PATTERN = /^[A-Z0-9]{6,16}$/;
const SECRET_PATTERN = /^[a-f0-9]{32,64}$/;

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};
const json = (status, body) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
const html = (status, title, body) =>
  new Response(
    '<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
      title +
      '</title><body style="font-family:system-ui;background:#111;color:#eee;display:grid;place-items:center;min-height:90vh;text-align:center"><div><h1>' +
      title +
      "</h1><p>" +
      body +
      "</p></div>",
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } },
  );
const redirect = (location) => new Response(null, { status: 302, headers: { Location: location, "Cache-Control": "no-store" } });
const hashHex = (v) => createHash("sha256").update(v).digest("hex");
const sameHash = (a, b) => {
  const x = Buffer.from(String(a), "hex");
  const y = Buffer.from(String(b), "hex");
  return x.length === y.length && x.length > 0 && timingSafeEqual(x, y);
};

export const createSpotify = ({ env, fetchImpl, now, store, cryptoKeys, publicUrl }) => {
  const clientId = env.SPOTIFY_CLIENT_ID;
  const ready = () => Boolean(clientId && env.CALENDAR_TOKEN_KEY);
  const redirectUri = publicUrl + "/api/spotify/callback";
  const pairPath = (pair) => PREFIX + pair + "/pair.json";
  const readPair = (pair) => store.read(pairPath(pair));
  const writePair = (pair, value) => store.write(pairPath(pair), value, { expires: true, overwrite: true });

  const tokenRequest = async (params) => {
    const response = await fetchImpl(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ client_id: clientId, ...params }).toString(),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok || !body.access_token) {
      const error = new Error("spotify token " + response.status + " " + (body.error || ""));
      error.kind = body.error || "http-" + response.status;
      throw error;
    }
    return body;
  };

  // TV: first call claims the pair with its secret; later calls return status/token.
  const token = async (url) => {
    if (!ready()) return json(503, { error: "not configured" });
    const pair = String(url.searchParams.get("pair") || "").toUpperCase();
    const secret = String(url.searchParams.get("secret") || "");
    if (!PAIR_PATTERN.test(pair) || !SECRET_PATTERN.test(secret)) return json(400, { error: "bad-pair" });
    let record = await readPair(pair);
    if (!record) {
      await writePair(pair, { secretHash: hashHex(secret), createdAt: now() });
      return json(200, { status: "pending" });
    }
    if (!sameHash(record.secretHash, hashHex(secret))) return json(403, { error: "forbidden" });
    if (!record.sealed) return json(200, { status: "pending", error: record.error || undefined });
    const data = decryptJson(cryptoKeys(), record.sealed);
    if (!data) return json(500, { error: "unreadable" });
    if (data.accessToken && data.expiresAt - REFRESH_EARLY_MS > now()) {
      return json(200, { status: "ok", access_token: data.accessToken, expires_at: data.expiresAt, scope: data.scope });
    }
    try {
      const grant = await tokenRequest({ grant_type: "refresh_token", refresh_token: data.refreshToken });
      const next = {
        accessToken: grant.access_token,
        refreshToken: grant.refresh_token || data.refreshToken,
        expiresAt: now() + (grant.expires_in || 3600) * 1000,
        scope: grant.scope || data.scope,
      };
      await writePair(pair, { ...record, sealed: encryptJson(cryptoKeys(), next) });
      return json(200, { status: "ok", access_token: next.accessToken, expires_at: next.expiresAt, scope: next.scope });
    } catch (error) {
      console.error("spotify refresh failed", error.kind);
      return json(502, { error: "refresh-failed", kind: error.kind });
    }
  };

  // Phone (from QR): stores a PKCE verifier and redirects to Spotify.
  const start = async (url) => {
    if (!ready()) return json(503, { error: "not configured" });
    const pair = String(url.searchParams.get("pair") || "").toUpperCase();
    if (!PAIR_PATTERN.test(pair)) return html(400, "Bad link", "Scan the QR code on the TV again.");
    const record = await readPair(pair);
    if (!record) return html(404, "Code not found", "Open the Spotify Test app on the TV and scan its QR code.");
    const verifier = randomBytes(48).toString("base64url");
    const challenge = createHash("sha256").update(verifier).digest("base64url");
    const nonce = randomId();
    await store.write(PREFIX + pair + "/verifier-" + nonce + ".json", { sealed: encryptJson(cryptoKeys(), { verifier }) }, { expires: true });
    const state = signState(cryptoKeys(), { spotifyPair: pair, nonce, exp: now() + STATE_TTL_MS });
    const params = new URLSearchParams({
      client_id: clientId,
      response_type: "code",
      redirect_uri: redirectUri,
      scope: SCOPES,
      code_challenge_method: "S256",
      code_challenge: challenge,
      state,
      show_dialog: "true",
    });
    return redirect(AUTHORIZE_URL + "?" + params.toString());
  };

  const callback = async (url) => {
    if (!ready()) return json(503, { error: "not configured" });
    const state = verifyState(cryptoKeys(), url.searchParams.get("state"));
    if (!state || !state.spotifyPair || !state.nonce || typeof state.exp !== "number" || state.exp < now()) {
      return html(400, "Sign-in expired", "Scan the QR code on the TV again.");
    }
    const pair = state.spotifyPair;
    const record = await readPair(pair);
    if (!record) return html(404, "Code not found", "Open the Spotify Test app on the TV and scan again.");
    if (url.searchParams.get("error")) {
      await writePair(pair, { ...record, error: String(url.searchParams.get("error")).slice(0, 60) });
      return html(400, "Sign-in cancelled", "Spotify said: " + String(url.searchParams.get("error")).replace(/[<>&"]/g, "").slice(0, 60));
    }
    const vpath = PREFIX + pair + "/verifier-" + state.nonce + ".json";
    const stored = await store.read(vpath);
    const v = stored && decryptJson(cryptoKeys(), stored.sealed);
    if (!v) return html(400, "Sign-in expired", "Scan the QR code on the TV again.");
    try {
      const grant = await tokenRequest({
        grant_type: "authorization_code",
        code: url.searchParams.get("code") || "",
        redirect_uri: redirectUri,
        code_verifier: v.verifier,
      });
      const data = {
        accessToken: grant.access_token,
        refreshToken: grant.refresh_token,
        expiresAt: now() + (grant.expires_in || 3600) * 1000,
        scope: grant.scope,
      };
      await writePair(pair, { secretHash: record.secretHash, createdAt: record.createdAt, sealed: encryptJson(cryptoKeys(), data) });
      await store.remove([vpath]).catch(() => {});
      return html(200, "Done, look at your TV", "Spotify is connected to the test app. You can close this page.");
    } catch (error) {
      console.error("spotify exchange failed", error.kind);
      await writePair(pair, { ...record, error: "exchange:" + error.kind });
      return html(502, "Spotify sign-in failed", "Error: " + String(error.kind).replace(/[<>&"]/g, ""));
    }
  };

  // Remote diagnostics: TV posts its on-screen log (no tokens), readable by pair code.
  const logPath = (pair) => PREFIX + pair + "/log.json";
  const postLog = async (request) => {
    let body = {};
    try {
      const text = await request.text();
      body = text.length > 64 * 1024 ? {} : JSON.parse(text);
    } catch {
      body = {};
    }
    const pair = String(body.pair || "").toUpperCase();
    if (!PAIR_PATTERN.test(pair) || !SECRET_PATTERN.test(String(body.secret || ""))) return json(400, { error: "bad-pair" });
    const record = await readPair(pair);
    if (!record || !sameHash(record.secretHash, hashHex(String(body.secret)))) return json(403, { error: "forbidden" });
    const lines = Array.isArray(body.lines) ? body.lines.slice(-300).map((l) => String(l).slice(0, 500)) : [];
    await store.write(logPath(pair), { at: now(), lines }, { expires: true, overwrite: true });
    return json(200, { ok: true });
  };
  const getLog = async (url) => {
    const pair = String(url.searchParams.get("pair") || "").toUpperCase();
    if (!PAIR_PATTERN.test(pair)) return json(400, { error: "bad-pair" });
    const log = await store.read(logPath(pair));
    return log ? json(200, log) : json(404, { error: "none" });
  };

  return async (path, method, url, request) => {
    if (method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    if (path === "spotify/log" && method === "POST") return postLog(request);
    if (path === "spotify/log" && method === "GET") return getLog(url);
    if (method !== "GET") return json(405, { error: "method" });
    if (path === "spotify/start") return start(url);
    if (path === "spotify/callback") return callback(url);
    if (path === "spotify/token") return token(url);
    if (path === "spotify/health") return json(200, { ok: true, configured: ready() });
    return json(404, { error: "not-found" });
  };
};
