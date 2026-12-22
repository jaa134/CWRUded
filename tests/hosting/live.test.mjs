import assert from "node:assert/strict";
import test from "node:test";
import { readRelease, verifyLive } from "../../hosting/verify-live.mjs";

const marker = { commit: "a".repeat(40), builtAt: "2026-01-01T00:00:00Z" };
const site = "https://example.com/";
const read = (path) => Buffer.from(path === "release.json" ? JSON.stringify(marker) : path);
const ok = (body) => new Response(body, { headers: { "content-type": "text/html" } });

function fixture(t, respond) {
  let elapsed = 0;
  const calls = [];
  const delays = [];

  t.mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(options.cache, "no-store");
    assert.equal(options.redirect, "error");
    assert(options.signal instanceof AbortSignal);
    assert(!calls.includes(url.href));

    options.signal.throwIfAborted();
    calls.push(url.href);

    return respond(url.pathname, calls.length);
  });

  const run = (overrides) =>
    verifyLive({
      site,
      read,
      assets: ["app.js", "image.png"],
      now: () => elapsed,
      sleep: async (delay) => {
        elapsed += delay;
        delays.push(delay);
      },
      ...overrides,
    });

  return { run, calls, delays };
}

test("a stale release, network error and mixed assets recover without repeating verified files", async (t) => {
  const { run, calls, delays } = fixture(t, (path, n) => {
    if (n === 1) return ok("old release");
    if (n === 3) throw new Error("fetch failed", { cause: { code: "ETIMEDOUT" } });
    if (n === 7) return ok("old image");
    return ok(read(path === "/" ? "index.html" : path.slice(1)));
  });

  await run();

  assert.deepEqual(delays, [5000, 10000, 20000]);

  assert.deepEqual(
    calls.map((url) => new URL(url).pathname),
    [
      "/release.json",
      "/release.json",
      "/",
      "/release.json",
      "/",
      "/app.js",
      "/image.png",
      "/release.json",
      "/",
      "/image.png",
    ],
  );
});

test("a stale homepage never passes even with a matching marker", async (t) => {
  const { run, delays } = fixture(t, (path) => ok(path === "/" ? "old homepage" : read("release.json")));

  await assert.rejects(run({ timeoutMs: 68_000 }), /68000 ms: \/ — Content differs/);
  assert.deepEqual(delays, [5000, 10000, 20000, 30000, 3000]);
});

test("a failed deployment identifies the file and HTTP status at the deadline", async (t) => {
  const { run } = fixture(t, (path) =>
    path === "/app.js" ? new Response(null, { status: 503 }) : ok(read(path === "/" ? "index.html" : path.slice(1))),
  );

  await assert.rejects(run({ timeoutMs: 1000 }), /app\.js.*HTTP 503/);
});

test("persistent connectivity failures exhaust the budget and fail verification", async (t) => {
  const { run } = fixture(t, () => {
    throw new Error("fetch failed", { cause: { code: "ETIMEDOUT" } });
  });

  await assert.rejects(run({ timeoutMs: 120_000 }), /120000 ms: \/release.json.*ETIMEDOUT/);
});

test("a release must belong to the tested source and target an HTTPS root", async (t) => {
  assert.throws(() => readRelease(read, "b".repeat(40)), /different source/);
  assert.throws(() => readRelease(() => "{}"), /Invalid release commit/);

  const { run, calls } = fixture(t, () => ok("unexpected"));

  for (const url of ["http://example.com/", "https://example.com/subpath"]) {
    await assert.rejects(run({ site: url }), /HTTPS site root/);
  }

  assert.equal(calls.length, 0);
});

test("an invalid timeout fails before making a network request", async (t) => {
  const { run, calls } = fixture(t, () => ok("unexpected response"));

  for (const timeoutMs of [0, -1, NaN, Infinity]) {
    await assert.rejects(run({ timeoutMs }), /positive verification timeout/);
  }

  assert.equal(calls.length, 0);
});

test("custom status, MIME type and content checks must all match", async (t) => {
  const { run } = fixture(t, (path) => {
    if (path === "/missing") {
      return new Response("missing", { status: 404, headers: { "content-type": "text/html; charset=utf-8" } });
    }

    return ok(read(path === "/" ? "index.html" : path.slice(1)));
  });

  const missing = {
    path: "/missing",
    types: ["text/html"],
    status: 404,
    validate: (body) => assert(body.includes("missing")),
  };

  await run({ assets: [missing] });
});

test("slow requests use the smaller of 15 seconds and the remaining budget", async (t) => {
  const limits = [];

  t.mock.method(AbortSignal, "timeout", (limit) => {
    limits.push(limit);
    return AbortSignal.abort(new DOMException("Request timed out", "TimeoutError"));
  });

  const { run } = fixture(t, () => ok("unexpected response"));

  await assert.rejects(run({ timeoutMs: 16_000 }), /Request timed out/);
  assert.deepEqual(limits, [15_000, 11_000, 1000]);
});

test("an HTTP 200 with the wrong content type cannot confirm the homepage", async (t) => {
  const { run } = fixture(t, (path) => (path === "/" ? new Response(read("index.html")) : ok(read("release.json"))));

  await assert.rejects(run({ timeoutMs: 5000 }), /Unexpected content type/);
});
