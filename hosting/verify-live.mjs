import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";

const requestTimeoutMs = 15_000;
const maxBackoffMs = 30_000;

export function readRelease(read, expectedCommit) {
  const marker = JSON.parse(read("release.json"));

  assert.match(marker.commit, /^(?:[a-f0-9]{40}|local)$/, "Invalid release commit");
  assert(Number.isFinite(Date.parse(marker.builtAt)), "Invalid release timestamp");

  if (expectedCommit) {
    assert.equal(marker.commit, expectedCommit, "Release belongs to a different source commit");
  }

  return marker;
}

// Keep each HTTP request and each backoff inside the same wall-clock budget.
export async function verifyLive({
  site,
  read,
  assets,
  timeoutMs = Number(process.env.VERIFY_TIMEOUT_MS || 480_000),
  sleep = wait,
  now = Date.now,
}) {
  const root = new URL(site);
  assert(root.protocol === "https:" && root.href === root.origin + "/", "HOSTINGER_URL must be an HTTPS site root");
  assert(Number.isSafeInteger(timeoutMs) && timeoutMs > 0, "Expected a positive verification timeout in milliseconds");

  const { commit } = readRelease(read);
  const pending = new Set(assets);

  const start = now();
  const remaining = () => timeoutMs - (now() - start);

  let attempt = 0;
  let lastError;

  async function check(file) {
    const { path, types, status = 200, validate } = typeof file === "string" ? { path: file } : file;

    const url = new URL(path, root);
    assert.equal(url.origin, root.origin, "Asset must belong to this site");

    url.searchParams.set("release", commit);
    url.searchParams.set("attempt", start + "-" + attempt);

    try {
      const budget = Math.min(requestTimeoutMs, remaining());
      if (budget <= 0) throw new Error("Verification deadline reached");

      const response = await fetch(url, {
        cache: "no-store",
        redirect: "error",
        signal: AbortSignal.timeout(budget),
      });

      if (response.status !== status) {
        await response.body?.cancel();
        throw new Error("HTTP " + response.status + ", expected " + status);
      }

      const mime = response.headers.get("content-type")?.split(";")[0];

      if (types && !types.includes(mime)) {
        await response.body?.cancel();
        throw new Error("Unexpected content type " + mime);
      }

      const body = Buffer.from(await response.arrayBuffer());

      if (validate) {
        validate(body);
      } else {
        const expected = read(path === "/" ? "index.html" : path);
        assert(body.equals(expected), "Content differs from production");
      }
    } catch (error) {
      throw new Error(url.pathname + " — " + (error.cause?.code ?? error.message), { cause: error });
    }
  }

  while (remaining() > 0) {
    attempt++;

    try {
      // Always recheck identity before resuming a partially verified release.
      await check("release.json");
      await check({ path: "/", types: ["text/html"] });

      for (const file of pending) {
        await check(file);
        pending.delete(file);
      }

      console.log(`Verified ${commit} and ${assets.length} live assets in ${now() - start} ms.`);
      return;
    } catch (error) {
      lastError = error;
      console.warn(`Attempt ${attempt} after ${now() - start} ms: ${error.message}`);

      const delay = Math.min(5_000 * 2 ** (attempt - 1), maxBackoffMs, remaining());
      if (delay > 0) await sleep(delay);
    }
  }

  throw new Error(`Live verification failed after ${now() - start} ms: ${lastError?.message ?? "deadline reached"}`);
}
