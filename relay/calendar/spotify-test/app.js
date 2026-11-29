/* Throwaway Spotify Web Playback SDK feasibility test for Samsung Tizen. ES2018. */
(function () {
  "use strict";
  var RELAY = "https://aerotizen-cal.vercel.app";
  var DEVICE_NAME = "Living Room TV (test)";
  var TEST_TRACK = "spotify:track:4cOdK2wGLETKBW3PvgPWqT";
  var ALPHABET = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ";
  var lines = [];
  var status = {};
  var player = null;
  var deviceId = null;
  var token = null;
  var tokenExpiresAt = 0;

  function ts() { var d = new Date(); return d.toTimeString().slice(0, 8); }
  function log(msg, cls) {
    var line = ts() + "  " + msg;
    lines.push(line);
    if (lines.length > 400) lines.shift();
    var el = document.getElementById("log");
    var div = document.createElement("div");
    if (cls) div.className = cls;
    div.textContent = line;
    el.appendChild(div);
    while (el.childNodes.length > 60) el.removeChild(el.firstChild);
    el.scrollTop = el.scrollHeight;
    scheduleUpload();
  }
  function setStatus(key, text, cls) {
    status[key] = { text: text, cls: cls };
    var el = document.getElementById("status");
    el.innerHTML = "";
    Object.keys(status).forEach(function (k) {
      var div = document.createElement("div");
      div.className = status[k].cls || "";
      div.textContent = k + ": " + status[k].text;
      el.appendChild(div);
    });
  }

  // --- Pairing identity (persists across relaunches) -------------------------------
  function rand(n, chars) {
    var bytes = new Uint8Array(n); crypto.getRandomValues(bytes);
    var s = ""; for (var i = 0; i < n; i++) s += chars[bytes[i] % chars.length]; return s;
  }
  var HOSTED = RELAY + "/spotify-test/index.html";
  var isHosted = location.protocol === "https:";
  var hashMatch = /^#([A-Z0-9]{8}):([a-f0-9]{40})$/.exec(location.hash || "");
  if (hashMatch) { localStorage.setItem("spt_pair", hashMatch[1]); localStorage.setItem("spt_secret", hashMatch[2]); }
  var pair = localStorage.getItem("spt_pair");
  var secret = localStorage.getItem("spt_secret");
  if (!pair || !secret) {
    pair = rand(8, ALPHABET);
    secret = rand(40, "0123456789abcdef");
    localStorage.setItem("spt_pair", pair);
    localStorage.setItem("spt_secret", secret);
  }
  var shortUrl = RELAY + "/s/" + pair;
  document.getElementById("url").textContent = shortUrl.replace("https://", "");
  try {
    var q = qrcode(0, "M"); q.addData(shortUrl); q.make();
    var n = q.getModuleCount(), m = 2, path = "";
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) path += "M" + (c + m) + " " + (r + m) + "h1v1h-1z";
    document.getElementById("qr").innerHTML = '<svg viewBox="0 0 ' + (n + 2 * m) + " " + (n + 2 * m) + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + path + '" fill="#000"/></svg>';
  } catch (e) { log("QR error " + e, "bad"); }

  // --- Remote log upload (no tokens) -------------------------------------------------
  var uploadTimer = null, paired = false;
  function scheduleUpload() {
    if (!paired || uploadTimer) return;
    uploadTimer = setTimeout(function () {
      uploadTimer = null;
      var st = Object.keys(status).map(function (k) { return "[status] " + k + ": " + status[k].text; });
      fetch(RELAY + "/api/spotify/log", { method: "POST", headers: { "Content-Type": "text/plain" },
        body: JSON.stringify({ pair: pair, secret: secret, lines: st.concat(lines) }) }).catch(function () {});
    }, 1500);
  }

  log("Mode: " + (isHosted ? "HOSTED https page (" + location.origin + ")" : "LOCAL packaged widget (" + location.protocol + ")") + ". Key 3 switches mode.");
  log("Pair code " + pair + "  UA: " + navigator.userAgent);
  try { if (window.tizen) log("Tizen platform " + tizen.systeminfo.getCapability("http://tizen.org/feature/platform.version")); } catch (e) { log("tizen version n/a " + e); }

  // --- EME / Widevine check ----------------------------------------------------------
  function emeCheck() {
    if (!navigator.requestMediaKeySystemAccess) { setStatus("EME", "navigator.requestMediaKeySystemAccess MISSING", "bad"); log("EME API missing", "bad"); return; }
    var tests = [
      ["widevine mp4a SW_SECURE_CRYPTO", "com.widevine.alpha", [{ initDataTypes: ["cenc"], audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"', robustness: "SW_SECURE_CRYPTO" }] }]],
      ["widevine mp4a (no robustness)", "com.widevine.alpha", [{ initDataTypes: ["cenc"], audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"' }] }]],
      ["widevine flac", "com.widevine.alpha", [{ initDataTypes: ["cenc"], audioCapabilities: [{ contentType: 'audio/mp4; codecs="flac"' }] }]],
      ["widevine webm vorbis", "com.widevine.alpha", [{ initDataTypes: ["webm"], audioCapabilities: [{ contentType: 'audio/webm; codecs="vorbis"' }] }]],
      ["playready mp4a", "com.microsoft.playready", [{ initDataTypes: ["cenc"], audioCapabilities: [{ contentType: 'audio/mp4; codecs="mp4a.40.2"' }] }]]
    ];
    var results = [];
    tests.forEach(function (t) {
      navigator.requestMediaKeySystemAccess(t[1], t[2]).then(function (access) {
        return access.createMediaKeys().then(function () {
          results.push(t[0] + " OK"); log("EME " + t[0] + ": SUPPORTED (createMediaKeys ok)", "ok");
        }, function (e) { results.push(t[0] + " access-ok/keys-fail"); log("EME " + t[0] + ": access ok, createMediaKeys FAILED " + e, "bad"); });
      }, function (e) {
        results.push(t[0] + " NO"); log("EME " + t[0] + ": NOT supported (" + (e && e.name) + " " + (e && e.message) + ")", "bad");
      }).then(function () {
        if (results.length === tests.length) setStatus("EME/Widevine", results.join(" | "), results[0].indexOf("OK") > 0 || results[1].indexOf("OK") > 0 ? "ok" : "bad");
      });
    });
    try {
      var a = document.createElement("audio");
      log("canPlayType mp4a=" + a.canPlayType('audio/mp4; codecs="mp4a.40.2"') + " flac=" + a.canPlayType('audio/mp4; codecs="flac"') + " MSE=" + (window.MediaSource ? MediaSource.isTypeSupported('audio/mp4; codecs="mp4a.40.2"') : "none"));
    } catch (e) { log("canPlayType err " + e); }
  }
  emeCheck();

  // --- Token from relay --------------------------------------------------------------
  function fetchToken() {
    return fetch(RELAY + "/api/spotify/token?pair=" + pair + "&secret=" + secret, { cache: "no-store" })
      .then(function (r) { return r.json().then(function (b) { b._status = r.status; return b; }); });
  }
  function getToken(cb) {
    if (token && tokenExpiresAt - 60000 > Date.now()) { cb(token); return; }
    fetchToken().then(function (b) {
      if (b.access_token) { token = b.access_token; tokenExpiresAt = b.expires_at; log("Got fresh access token (scope: " + b.scope + ")"); cb(token); }
      else { log("Token refresh problem: " + JSON.stringify(b), "bad"); }
    }, function (e) { log("Token fetch failed " + e, "bad"); });
  }
  function pollPairing() {
    fetchToken().then(function (b) {
      paired = true;
      if (b.access_token) {
        token = b.access_token; tokenExpiresAt = b.expires_at;
        setStatus("Sign-in", "Spotify connected", "ok");
        log("Spotify sign-in complete, scope: " + b.scope, "ok");
        startPlayer();
      } else {
        if (b.error && b.error !== undefined) setStatus("Sign-in", "waiting (" + JSON.stringify(b) + ")", "wait");
        else setStatus("Sign-in", "waiting for phone sign-in…", "wait");
        if (b._status !== 200) log("Relay: " + b._status + " " + JSON.stringify(b), "bad");
        setTimeout(pollPairing, 3000);
      }
    }, function (e) { log("Relay unreachable " + e, "bad"); setTimeout(pollPairing, 5000); });
  }

  // --- SDK ---------------------------------------------------------------------------
  var sdkReady = false, wantPlayer = false;
  window.onSpotifyWebPlaybackSDKReady = function () {
    sdkReady = true; setStatus("SDK", "loaded", "ok"); log("Spotify Web Playback SDK loaded", "ok");
    if (wantPlayer) startPlayer();
  };
  setStatus("SDK", "loading…", "wait");
  var s = document.createElement("script");
  s.src = "https://sdk.scdn.co/spotify-player.js";
  s.onerror = function () { setStatus("SDK", "FAILED to load script", "bad"); log("SDK script load error", "bad"); };
  document.head.appendChild(s);
  window.addEventListener("error", function (e) { log("window error: " + e.message + " @" + (e.filename || "") + ":" + (e.lineno || ""), "bad"); });
  window.addEventListener("unhandledrejection", function (e) { log("unhandled rejection: " + (e.reason && (e.reason.message || e.reason)), "bad"); });

  function startPlayer() {
    wantPlayer = true;
    if (!sdkReady || player) return;
    setStatus("Player", "connecting…", "wait");
    player = new Spotify.Player({ name: DEVICE_NAME, getOAuthToken: function (cb) { getToken(cb); }, volume: 0.8 });
    player.addListener("ready", function (e) { deviceId = e.device_id; setStatus("Player", "READY device_id=" + e.device_id, "ok"); log("ready: device_id " + e.device_id, "ok"); });
    player.addListener("not_ready", function (e) { setStatus("Player", "not_ready " + e.device_id, "bad"); log("not_ready: " + e.device_id, "bad"); });
    ["initialization_error", "authentication_error", "account_error", "playback_error"].forEach(function (name) {
      player.addListener(name, function (e) { setStatus(name, e.message, "bad"); log(name + ": " + e.message, "bad"); });
    });
    player.addListener("autoplay_failed", function () { log("autoplay_failed (browser blocked autoplay)", "bad"); });
    var lastKey = "";
    player.addListener("player_state_changed", function (st) {
      if (!st) { log("player_state_changed: null (not active device)"); return; }
      var t = st.track_window && st.track_window.current_track;
      var name = t ? t.name + " — " + (t.artists || []).map(function (a) { return a.name; }).join(", ") : "?";
      document.getElementById("track").textContent = (st.paused ? "⏸ " : "▶ ") + name;
      var key = name + st.paused;
      if (key !== lastKey) { lastKey = key; log("state: " + (st.paused ? "PAUSED " : "PLAYING ") + name + " pos=" + Math.round(st.position / 1000) + "s", st.paused ? "" : "ok"); }
    });
    player.connect().then(function (ok) { log("player.connect() -> " + ok, ok ? "ok" : "bad"); });
  }

  // --- Web API helpers ---------------------------------------------------------------
  function api(method, path, body) {
    return new Promise(function (resolve) {
      getToken(function (t) {
        fetch("https://api.spotify.com/v1" + path, { method: method, headers: { Authorization: "Bearer " + t, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined })
          .then(function (r) { return r.text().then(function (txt) { resolve({ status: r.status, text: txt }); }); }, function (e) { resolve({ status: 0, text: String(e) }); });
      });
    });
  }
  function playTest() {
    if (!player || !deviceId) { log("Play test: player not ready yet (device_id missing)", "bad"); return; }
    try { player.activateElement(); } catch (e) { log("activateElement err " + e); }
    log("Play test: PUT /me/player transfer to " + deviceId);
    api("PUT", "/me/player", { device_ids: [deviceId], play: true }).then(function (r) {
      log("transfer -> HTTP " + r.status + " " + r.text.slice(0, 200), r.status < 300 ? "ok" : "bad");
      setTimeout(function () {
        player.getCurrentState().then(function (st) {
          if (st && !st.paused) { log("Playing after transfer", "ok"); return; }
          log("Not playing after transfer; PUT /me/player/play with test track");
          api("PUT", "/me/player/play?device_id=" + deviceId, { uris: [TEST_TRACK] }).then(function (r2) {
            log("play -> HTTP " + r2.status + " " + r2.text.slice(0, 200), r2.status < 300 ? "ok" : "bad");
          });
        });
      }, 2500);
    });
  }

  // --- Visibility / leave-the-app ----------------------------------------------------
  function onHide(source) {
    log("HIDE event (" + source + ") -> player.pause()", "wait");
    if (player) player.pause().then(function () { log("pause() resolved"); }, function (e) { log("pause() failed " + e, "bad"); });
    // Flush log immediately.
    try { navigator.sendBeacon && navigator.sendBeacon(RELAY + "/api/spotify/log", JSON.stringify({ pair: pair, secret: secret, lines: lines.concat([ts() + " (beacon on hide)"]) })); } catch (e) {}
  }
  document.addEventListener("visibilitychange", function () {
    log("visibilitychange: " + document.visibilityState + " hidden=" + document.hidden);
    if (document.hidden) onHide("visibilitychange"); else if (player) player.getCurrentState().then(function (st) { log("visible again; state " + (st ? (st.paused ? "paused" : "playing") : "null")); });
  });
  window.addEventListener("pagehide", function () { onHide("pagehide"); });
  window.addEventListener("blur", function () { log("window blur"); });

  // --- Keys --------------------------------------------------------------------------
  try {
    ["MediaPlayPause", "MediaPlay", "MediaPause", "1", "2", "3"].forEach(function (k) { try { tizen.tvinputdevice.registerKey(k); } catch (e) {} });
  } catch (e) {}
  document.addEventListener("keydown", function (e) {
    var k = e.keyCode;
    if (k === 13) { playTest(); }
    else if (k === 49 || k === 10252 || k === 415 || k === 19) { if (player) player.togglePlay().then(function () { log("togglePlay()"); }); }
    else if (k === 50) { emeCheck(); }
    else if (k === 51) {
      if (player) player.disconnect();
      log("Switching mode…");
      if (isHosted) history.back(); else location.href = HOSTED + "#" + pair + ":" + secret;
    }
    else if (k === 10009 || k === 8) {
      log("Back pressed -> exit");
      if (player) player.pause();
      setTimeout(function () { try { tizen.application.getCurrentApplication().exit(); } catch (err) { log("exit failed " + err + " -> history.back()"); history.back(); } }, 300);
    }
  });

  pollPairing();
})();
