import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";

// Builds from a source archive may have no Git checkout. CI supplies the exact revision.
const commit =
  process.env.GITHUB_SHA || spawnSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).stdout?.trim() || "local";

const release = { commit, builtAt: new Date().toISOString() };
writeFileSync(".output/public/release.json", JSON.stringify(release) + "\n");
