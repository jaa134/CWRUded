import assert from "node:assert/strict";
import { test } from "node:test";
import { today } from "../../app/lib/time";
import { sharedQuietTime, trendSeries } from "../../app/lib/trends";

test("today's solid and dashed lines meet at the same reading", () => {
  const library = trendSeries(["ksl"], today)[0]!;
  const lastSolid = library.past.split(" ").at(-1)!;
  const firstDashed = library.future.split(" ")[0]!;

  assert.match(lastSolid, /^L/);
  assert.match(firstDashed, /^M/);
  assert.equal(lastSolid.slice(1), firstDashed.slice(1));

  assert.equal(trendSeries(["ksl"], today - 1)[0]!.future, "");
  assert.equal(trendSeries(["ksl"], today + 1)[0]!.past, "");
});

test("a dining hall line breaks during the closure between meals", () => {
  const dining = trendSeries(["leutner"], today + 1)[0]!;
  assert.equal(dining.future.match(/M/g)?.length, 2);
});

test("shared quiet suggestions skip closures and require every selection to be quiet", () => {
  const dining = trendSeries(["leutner", "fribley"], today);
  assert.equal(sharedQuietTime(dining, 6), 7);
  assert.equal(sharedQuietTime(dining, 14.5), 16.5);
  assert.equal(sharedQuietTime(dining, 17), undefined);
});
