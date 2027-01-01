"use strict";
/* Progress-sync outbox + per-kit leaderboard regression tests.
   app.js is a browser script, so the sync block and the leaderboard
   fetcher are extracted by their markers and run in a vm with stubs. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const appSrc = fs.readFileSync(path.join(root, "app.js"), "utf8");
const indexSrc = fs.readFileSync(path.join(root, "index.html"), "utf8");
const swSrc = fs.readFileSync(path.join(root, "sw.js"), "utf8");

function sliceBetween(src, start, end) {
  const a = src.indexOf(start);
  const b = src.indexOf(end, a);
  assert.ok(a >= 0 && b > a, `markers not found: ${start} .. ${end}`);
  return src.slice(a, b);
}
const syncBlock = sliceBetween(appSrc,
  "/* ---------- progress sync (honest outbox) ----------",
  "/* ---------- end progress sync ---------- */");
const leaderboardFn = sliceBetween(appSrc,
  "async function fetchGlobalLeaderboard()",
  "\nfunction showAchievements()");

function makeHarness(fetchHandler) {
  const store = new Map();
  const elements = new Map();
  const heading = { textContent: "" };
  const el = id => {
    if (!elements.has(id)) {
      elements.set(id, { style: {}, textContent: "", innerHTML: "", value: "",
        querySelector: () => heading });
    }
    return elements.get(id);
  };
  const calls = [];
  const timers = [];
  let uuid = 0;
  const ctx = {
    console,
    API_BASE: "https://example.test",
    isDemo: false,
    accessCode: "",
    state: {
      team: "Keepers", kitId: "KIT-1", solved: [1], hintsUsed: 0, scare: "cozy",
      cleanSolves: 1, stopAttempts: {}, stopTimes: {}, arrivedVia: {},
      progressToken: "tok-1", progressTokenKit: "KIT-1",
      runId: null, runKey: null, syncSeq: 0
    },
    localStorage: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
      removeItem: k => store.delete(k)
    },
    $: el,
    esc: s => String(s).replace(/[&<>"]/g, ""),
    save: () => {},
    validateCode: async () => null,
    crypto: { randomUUID: () => `uuid-${++uuid}` },
    setTimeout: (fn, delay) => { timers.push({ fn, delay }); return timers.length; },
    clearTimeout: () => {},
    fetch: async (url, opts) => { calls.push({ url, opts }); return fetchHandler(url, opts, calls); }
  };
  vm.createContext(ctx);
  const api = vm.runInContext(
    `${leaderboardFn}\n${syncBlock}\n` +
    "({ syncProgress, flushSyncOutbox, captureProgressToken, ensureRunIdentity, fetchGlobalLeaderboard })",
    ctx);
  return { ctx, api, calls, timers, store, el, heading };
}
const okJson = data => ({ ok: true, status: 200, json: async () => data });
const fail = status => ({ ok: false, status, json: async () => ({}) });
const outbox = h => JSON.parse(h.store.get("lantern-sync-outbox") || "null");

test("cache bumped to lantern-v31 and sync status element exists", () => {
  assert.match(swSrc, /const CACHE = "lantern-v31";/);
  assert.doesNotMatch(swSrc + appSrc + indexSrc, /lantern-v30/);
  assert.match(indexSrc, /id="sync-status" role="status" aria-live="polite"/);
  // Retry triggers wired: online event flushes, finale awaits sync before board fetch.
  assert.match(appSrc, /addEventListener\("online"[\s\S]*?flushSyncOutbox\(\)/);
  const finale = sliceBetween(appSrc, "function finale()", "window.addEventListener(\"pagehide\"");
  assert.ok(finale.indexOf("syncProgress(true)") < finale.indexOf("fetchGlobalLeaderboard()"));
  // Token capture wired into both validate and kit responses.
  assert.match(appSrc, /captureProgressToken\(data, data\.kit\)/);
  assert.match(appSrc, /captureProgressToken\(bundle, kitId\)/);
});

test("failed sync queues latest payload with runId/seq/token, then flush delivers", async () => {
  let healthy = false;
  const h = makeHarness(async () => (healthy ? okJson({}) : fail(500)));
  assert.equal(await h.api.syncProgress(false), false);
  let entry = outbox(h);
  assert.equal(entry.payload.seq, 1);
  assert.equal(entry.payload.runId, "uuid-1");
  assert.equal(entry.payload.progressToken, "tok-1");
  assert.match(h.el("sync-status").textContent, /sync pending/);
  assert.equal(h.timers.at(-1).delay, 5000);

  // Next solve supersedes the queue with a higher seq, same run.
  assert.equal(await h.api.syncProgress(false), false);
  entry = outbox(h);
  assert.equal(entry.payload.seq, 2);
  assert.equal(entry.payload.runId, "uuid-1");

  healthy = true;
  assert.equal(await h.api.flushSyncOutbox(), true);
  assert.equal(outbox(h), null);
  assert.equal(h.el("sync-status").textContent, "");
});

test("backoff grows and payload stays queued after max attempts", async () => {
  const h = makeHarness(async () => { throw new Error("offline"); });
  assert.equal(await h.api.syncProgress(true), false);
  assert.equal(outbox(h).payload.finished, true);
  assert.equal(await h.api.flushSyncOutbox(), false); // attempt 2
  assert.equal(h.timers.at(-1).delay, 15000);
  const entry = outbox(h);
  entry.attempts = 6;
  h.store.set("lantern-sync-outbox", JSON.stringify(entry));
  const timerCount = h.timers.length;
  assert.equal(await h.api.flushSyncOutbox(), false);
  assert.ok(outbox(h), "payload remains queued");
  assert.equal(h.timers.length, timerCount, "no further timer past max attempts");
  assert.match(h.el("sync-status").textContent, /will retry when connection returns/);
});

test("403 triggers one in-memory re-validate and retries with fresh token, same seq", async () => {
  let posts = 0;
  const h = makeHarness(async () => (++posts === 1 ? fail(403) : okJson({})));
  h.el("access-code").value = "CODE";
  h.ctx.validateCode = async code => {
    assert.equal(code, "CODE");
    h.ctx.state.progressToken = "tok-2";
    h.ctx.state.progressTokenKit = "KIT-1";
    return { valid: true, kit: "KIT-1" };
  };
  assert.equal(await h.api.syncProgress(false), true);
  const bodies = h.calls.map(c => JSON.parse(c.opts.body));
  assert.equal(bodies.length, 2);
  assert.equal(bodies[0].progressToken, "tok-1");
  assert.equal(bodies[1].progressToken, "tok-2");
  assert.equal(bodies[1].seq, bodies[0].seq);
  assert.equal(bodies[1].runId, bodies[0].runId);
  assert.equal(outbox(h), null);
});

test("403 without a retained access code queues honestly, no re-validate", async () => {
  const h = makeHarness(async () => fail(403));
  let validateCalls = 0;
  h.ctx.validateCode = async () => { validateCalls++; return null; };
  assert.equal(await h.api.syncProgress(false), false);
  assert.equal(validateCalls, 0);
  assert.ok(outbox(h));
});

test("403 re-validate for another kit does not clobber this kit's token", async () => {
  const h = makeHarness(async () => fail(403));
  h.el("access-code").value = "OTHER";
  h.ctx.validateCode = async () => {
    h.ctx.state.progressToken = "tok-other";
    h.ctx.state.progressTokenKit = "KIT-2";
    return { valid: true, kit: "KIT-2" };
  };
  assert.equal(await h.api.syncProgress(false), false);
  assert.equal(h.ctx.state.progressToken, "tok-1");
  assert.equal(h.ctx.state.progressTokenKit, "KIT-1");
  assert.equal(outbox(h).payload.progressToken, "tok-1");
});

test("demo mode never fetches or queues", async () => {
  const h = makeHarness(async () => okJson({ teams: [] }));
  h.ctx.isDemo = true;
  assert.equal(await h.api.syncProgress(true), true);
  assert.equal(await h.api.flushSyncOutbox(), false);
  await h.api.fetchGlobalLeaderboard();
  assert.equal(h.calls.length, 0);
  assert.equal(outbox(h), null);
});

test("per-kit leaderboard preferred, global board is the failure fallback", async () => {
  const h = makeHarness(async url => url.endsWith("/leaderboard/KIT-1")
    ? okJson({ kit: "KIT-1", count: 1, leaderboard: [{ team: "Alpha", mins: 42, hintsUsed: 1 }] })
    : okJson({ teams: [{ team: "GlobalTeam", mins: 50, hintsUsed: 2 }] }));
  await h.api.fetchGlobalLeaderboard();
  assert.deepEqual(h.calls.map(c => c.url),
    ["https://example.test/api/lantern/leaderboard/KIT-1"]);
  assert.match(h.el("global-leaderboard-list").innerHTML, /Alpha — 42m · 1 hints/);
  assert.match(h.heading.textContent, /Kit Leaderboard/);

  const h2 = makeHarness(async url => url.endsWith("/leaderboard/KIT-1")
    ? fail(404)
    : okJson({ teams: [{ team: "GlobalTeam", mins: 50, hintsUsed: 2 }] }));
  await h2.api.fetchGlobalLeaderboard();
  assert.deepEqual(h2.calls.map(c => c.url), [
    "https://example.test/api/lantern/leaderboard/KIT-1",
    "https://example.test/api/lantern/leaderboard"
  ]);
  assert.match(h2.el("global-leaderboard-list").innerHTML, /GlobalTeam/);
  assert.match(h2.heading.textContent, /Global Leaderboard/);
});

test("token capture binds to kit; run identity regenerates on team change", () => {
  const h = makeHarness(async () => okJson({}));
  h.api.captureProgressToken({ progress_token: "tok-9" }, "KIT-9");
  assert.equal(h.ctx.state.progressToken, "tok-9");
  assert.equal(h.ctx.state.progressTokenKit, "KIT-9");
  h.api.ensureRunIdentity();
  const first = h.ctx.state.runId;
  h.api.ensureRunIdentity();
  assert.equal(h.ctx.state.runId, first, "stable within kit+team");
  h.ctx.state.team = "Other Team";
  h.api.ensureRunIdentity();
  assert.notEqual(h.ctx.state.runId, first);
  assert.equal(h.ctx.state.syncSeq, 0);
});
