import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";

function write(path, body) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, body);
}

// Exercise the real publisher against a local bare remote, including the first
// release where production doesn't exist yet. Never contact GitHub or Hostinger.
function checkout(t) {
  const dir = mkdtempSync(join(tmpdir(), "cwruded-release-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));

  const remote = join(dir, "remote.git");
  const cwd = join(dir, "source");
  const release = join(cwd, ".output/public");
  const output = join(dir, "outputs");

  const env = {
    PATH: process.env.PATH,
    HOME: dir,
    GIT_AUTHOR_NAME: "Test",
    GIT_AUTHOR_EMAIL: "test@example.com",
    GIT_COMMITTER_NAME: "Test",
    GIT_COMMITTER_EMAIL: "test@example.com",
    GITHUB_OUTPUT: output,
  };

  const git = (...args) => execFileSync("git", args, { cwd, env, encoding: "utf8" }).trim();

  mkdirSync(cwd);
  git("init", "-q", "--bare", "-b", "main", remote);
  git("init", "-q", "-b", "main");
  git("remote", "add", "origin", "file://" + remote);

  cpSync("hosting", join(cwd, "hosting"), { recursive: true });
  write(join(cwd, ".gitignore"), ".output/\n");
  write(join(cwd, "package.json"), "{}");

  const html =
    '<script src="/_nuxt/main.js"></script><link href="/_nuxt/main.css"><title>CWRUded</title>buildId:"build1"';

  const files = {
    "index.html": html,
    "404.html": html,
    "200.html": html,
    "_payload.json": "{}",
    "campus.json": '{"layers":{}}',
    "site.webmanifest": "{}",
    "spots/ksl.webp": "photo",
    "spots/thumbs/ksl.webp": "thumbnail",
    "social-preview.png": "link preview",
    "_nuxt/builds/latest.json": '{"id":"build1"}',
    "_nuxt/builds/meta/build1.json": '{"id":"build1"}',
    "_nuxt/main.js": "console.log(1)",
    "_nuxt/main.css": "body{}",
  };

  for (const [file, body] of Object.entries(files)) {
    write(join(release, file), body);

    if (!file.startsWith("_nuxt/") && !file.endsWith(".html")) {
      write(join(cwd, "public", file), body);
    }
  }

  git("add", ".");
  git("commit", "-qm", "Source");
  git("push", "-q", "origin", "HEAD:main");

  files["release.json"] = JSON.stringify({ commit: git("rev-parse", "HEAD"), builtAt: new Date().toISOString() });
  write(join(release, "release.json"), files["release.json"]);

  const publish = (sha = git("rev-parse", "HEAD")) => {
    rmSync(output, { force: true });

    return spawnSync("bash", ["hosting/publish-production.sh"], {
      cwd,
      env: { ...env, GITHUB_SHA: sha },
      encoding: "utf8",
      timeout: 15000,
    });
  };

  const production = (...args) => git("--git-dir", remote, ...args, "production");

  return { git, publish, production, files, release, output };
}

test("production starts with only the verified static files and no source history", (t) => {
  const { git, publish, production, files, output } = checkout(t);
  const source = git("rev-parse", "HEAD");
  const result = publish();

  assert.equal(result.status, 0, result.stderr);
  assert.equal(readFileSync(output, "utf8").trim(), "production_sha=" + production("rev-parse"));
  assert.deepEqual(production("ls-tree", "-r", "--name-only").split("\n"), Object.keys(files).sort());
  assert.equal(production("log", "-1", "--format=%P"), "");
  assert.match(production("log", "-1", "--format=%B"), new RegExp(source));
  assert.equal(git("status", "--porcelain"), "");
  assert.equal(git("rev-parse", "HEAD"), source);
});

test("a repeat is a no-op and a new release appends history and drops obsolete chunks", (t) => {
  const { publish, production, release, output } = checkout(t);
  const chunk = join(release, "_nuxt/old.js");

  write(chunk, "old");

  assert.equal(publish().status, 0);

  const first = production("rev-parse");
  assert.equal(publish().status, 0);
  assert.equal(readFileSync(output, "utf8").trim(), "production_sha=" + production("rev-parse"));
  assert.equal(production("rev-parse"), first);

  rmSync(chunk);
  const result = publish();

  assert.equal(result.status, 0, result.stderr);
  assert.equal(production("log", "-1", "--format=%P"), first);
  assert(!production("ls-tree", "-r", "--name-only").includes("old.js"));
  assert.equal(readFileSync(output, "utf8").trim(), "production_sha=" + production("rev-parse"));
});

test("a mismatched checkout or outdated main cannot publish", (t) => {
  const { git, publish, production } = checkout(t);
  assert.equal(publish().status, 0);

  const previous = production("rev-parse");

  assert.match(publish("wrong").stderr, /differs from the tested commit/);

  git("commit", "-qm", "Newer source", "--allow-empty");
  git("push", "-q", "origin", "HEAD:main");
  git("checkout", "-q", "--detach", "HEAD~");

  assert.match(publish().stderr, /newer commit/);
  assert.equal(production("rev-parse"), previous);
});

test("an existing source branch is never replaced with a static build", (t) => {
  const { git, publish, production } = checkout(t);
  git("push", "-q", "origin", "HEAD:production");

  assert.match(publish().stderr, /contains source code/);
  assert.equal(production("rev-parse"), git("rev-parse", "HEAD"));
});

test("the publisher refuses unexpected files, symlinks, missing assets and stale build metadata", (t) => {
  const { publish, release, production, files } = checkout(t);
  assert.equal(publish().status, 0);

  const first = production("rev-parse");

  for (const file of [".env", "_nuxt/.hidden/file.js", "app.vue", "package.json", "icons/unlisted.png"]) {
    write(join(release, file), "unapproved");
    assert.notEqual(publish().status, 0);

    rmSync(join(release, file.startsWith("_nuxt/") ? "_nuxt/.hidden" : file), { recursive: true });
  }

  const link = join(release, "spots/linked.webp");
  symlinkSync("ksl.webp", link);

  assert.notEqual(publish().status, 0);

  rmSync(link);

  for (const file of [
    "spots/ksl.webp",
    "site.webmanifest",
    "social-preview.png",
    "campus.json",
    "spots/thumbs/ksl.webp",
    "_nuxt/main.js",
    "_nuxt/main.css",
  ]) {
    const path = join(release, file);
    rmSync(path);

    assert.notEqual(publish().status, 0);

    write(path, files[file]);
  }

  write(join(release, "_nuxt/builds/latest.json"), '{"id":"stale"}');

  assert.notEqual(publish().status, 0);
  assert.equal(production("rev-parse"), first);
});

test("the publisher refuses a different build even when the checkout is current", (t) => {
  const { publish, release } = checkout(t);
  const other = { commit: "a".repeat(40), builtAt: new Date().toISOString() };

  writeFileSync(join(release, "release.json"), JSON.stringify(other));

  const result = publish();

  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /different source commit/);
});
