import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative, resolve } from "node:path";
import { readRelease, verifyLive } from "./verify-live.mjs";

const live = process.argv.includes("--live");
const release = resolve(process.argv.slice(2).find((arg) => !arg.startsWith("--")) ?? ".output/public");
const read = (path) => readFileSync(join(release, path));

const files = new Set();

for (const entry of readdirSync(release, { recursive: true, withFileTypes: true })) {
  const path = relative(release, join(entry.parentPath, entry.name)).replaceAll("\\", "/");

  assert(!entry.isSymbolicLink() && !entry.name.startsWith("."), "Unsafe release path " + path);
  if (entry.isDirectory()) continue;

  const generated = /^_nuxt\/[\w./-]+\.(?:js|css|json|woff2)$/;
  const page = /^(?:index\.html|200\.html|404\.html|_payload\.json|release\.json|campus\.json)$/;

  const asset =
    /^(?:[\w-]+\.(?:png|webmanifest|webp|ico|svg|txt)|licenses\/[\w.-]+\.txt|spots\/(?:thumbs\/)?[\w-]+\.webp)$/;

  assert(
    entry.isFile() && (generated.test(path) || page.test(path) || asset.test(path)),
    "Unexpected release file " + path,
  );

  assert(statSync(join(release, path)).size, "Empty release file " + path);
  files.add(path);
}

const required = [
  "release.json",
  "index.html",
  "200.html",
  "404.html",
  "_payload.json",
  "campus.json",
  "site.webmanifest",
  "spots/ksl.webp",
  "spots/thumbs/ksl.webp",
  "social-preview.png",
];

// A manual live check can target a release older than the source checkout.
if (!live) {
  for (const path of readdirSync("public", { recursive: true })) {
    if (statSync(join("public", path)).isFile()) required.push(path.replaceAll("\\", "/"));
  }
}

for (const path of required) {
  assert(files.has(path), `Missing release file ${path}`);
}

readRelease(read, process.env.RELEASE_SOURCE);
assert(JSON.parse(read("campus.json")).layers, "Invalid campus map");

const home = read("index.html").toString();
const { id } = JSON.parse(read("_nuxt/builds/latest.json"));

assert(id && home.includes(id) && files.has(`_nuxt/builds/meta/${id}.json`), "Stale build metadata");

const script = home.match(/<script[^>]+src="\/(_nuxt\/[\w.-]+\.js)"/)?.[1];
const style = home.match(/href="\/(_nuxt\/[\w.-]+\.css)"/)?.[1];

assert(files.has(script) && files.has(style), "Missing entry script or stylesheet");

console.log(`Verified ${files.size} files for CWRUded build ${id}.`);

if (live) {
  await verifyLive({
    site: process.env.HOSTINGER_URL || "https://cwruded.jacob-alspaw.com/",
    read,
    assets: [
      script,
      style,
      "_payload.json",
      "campus.json",
      "site.webmanifest",
      "spots/ksl.webp",
      "spots/thumbs/ksl.webp",
      "social-preview.png",
    ],
  });
}
