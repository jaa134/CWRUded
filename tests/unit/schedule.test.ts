import { test } from "node:test";
import assert from "node:assert/strict";
import { events } from "../../app/data/events";
import { conflict, conflictingIds, restorePlan, visitId } from "../../app/lib/schedule";

test("conflict check separates adjacent plans and different days", () => {
  const a = events[0]!;
  const b = { ...a, id: "other" };
  assert.ok(conflict(a, b));
  assert.ok(!conflict(a, a));
  assert.ok(!conflict(a, { ...b, start: a.end }));
  assert.ok(!conflict(a, { ...b, day: b.day + 1 }));
});

test("restore old visits once, retain distinct floors and ignore invalid entries", () => {
  const visit = {
    id: "slot-2-10-ksl-30-3rd floor",
    day: 2,
    start: 10,
    end: 10.5,
    location: "ksl",
    title: "Read",
    space: "3rd floor",
  };

  const plan = restorePlan([
    { ...visit, start: 11, end: 12, space: "Basement" },
    visit,
    { ...visit, id: "visit-2-10-10.5-ksl-3rd floor" },
    { ...visit, end: 9 },
    { ...visit, space: "Unknown" },
    { ...visit, day: 7 },
    { ...visit, location: "gone" },
    { ...visit, event: true },
    null,
  ]);

  assert.deepEqual(
    plan.map((s) => s.space),
    ["3rd floor", "Basement"],
  );

  assert.equal(plan[0]!.id, visitId(visit));
  assert.deepEqual(restorePlan(plan), plan);
});

test("overlap detection keeps track of a long visit spanning several shorter ones", () => {
  const visit = { day: 0, location: "ksl", title: "Study" };

  const entries = [
    { ...visit, id: "long", start: 10, end: 14 },
    { ...visit, id: "early", start: 10.5, end: 11 },
    { ...visit, id: "late", start: 12, end: 13 },
    { ...visit, id: "after", start: 14, end: 15 },
    { ...visit, id: "tomorrow", day: 1, start: 10, end: 14 },
  ];

  assert.deepEqual(conflictingIds(entries), new Set(["long", "early", "late"]));
});
