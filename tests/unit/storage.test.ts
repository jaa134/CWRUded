import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCampusData } from "../../app/lib/storage";

test("malformed or partial storage leaves the directory usable", () => {
  for (const raw of [null, "{broken", "null", "[]", "true", '{"saved":42,"plan":{}}']) {
    assert.deepEqual(parseCampusData(raw), { saved: [], plan: [] });
  }
});

test("missing places and damaged visits do not displace valid bookmarks or plans", () => {
  const visit = { location: "ksl", start: 9, end: 10, day: 2, title: "Review" };

  const result = parseCampusData(
    JSON.stringify({
      saved: ["thwing", null, ["ksl"], "gone", "thwing", 1, "ksl"],
      plan: [null, { ...visit, title: " " }, { ...visit, location: "gone" }, visit],
    }),
  );

  assert.deepEqual(result.saved, ["thwing", "ksl"]);

  assert.deepEqual(
    result.plan.map((item) => item.title),
    ["Review"],
  );

  assert.deepEqual(parseCampusData(JSON.stringify(result)), result);
});
