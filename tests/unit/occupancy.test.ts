import assert from "node:assert/strict";
import { test } from "node:test";
import { capacity, crowd, typical, reading, rooms } from "../../app/lib/occupancy";
import { place, places, type Place } from "../../app/data/places";
import { today, now, isForecast, hours, clock, timeAt, timePosition } from "../../app/lib/time";

const library = place("ksl");

test("daily demand interpolates between observations before applying the weekday factor", () => {
  // At 9 AM, halfway between 22% at 8 AM and 43% at 10 AM.
  assert.equal(typical(library, today, 9), 33);
  // Monday at 9:30 uses 37.75 × 0.94. Rounding the profile first would give 36.
  assert.equal(typical(library, 0, 9.5), 35);
  assert.equal(typical(library, today, 11), 58);
});

test("weekend demand falls more at study spaces than at dining halls", () => {
  const study = { ...library, profile: library.profile.map(() => 50) };
  const dining: Place = { ...study, activities: ["Dining"] };

  for (const weekend of [5, 6]) {
    assert.equal(typical(study, weekend, 10), 26);
    assert.equal(typical(dining, weekend, 10), 45);
  }
});

test("the study skills workshop raises the second floor above the first floor", () => {
  // These are the Wednesday forecast and event shown together in the README.
  assert.equal(typical(library, today, 15.5), 66);
  assert.equal(crowd(library, today, 15.5), 76);
  assert.equal(reading(library, today, 15.5, "2nd floor"), 91);
  assert.ok(reading(library, today, 15.5, "2nd floor")! > reading(library, today, 15.5, "1st floor")!);
  assert.equal(crowd(library, today, 16), typical(library, today, 16));
});

test("a full building caps every floor and a closed building reports no occupancy", () => {
  const busy = { ...library, close: 16, profile: library.profile.map(() => 95) };
  assert.equal(crowd(busy, today, 15), 99);

  assert.deepEqual(
    rooms(busy, today, 15).map((room) => room.level),
    [99, 99, 99, 99],
  );

  assert.equal(crowd(busy, today, 16), null);
  assert.equal(reading(busy, today, 16, "3rd floor"), null);
});

test("floors track time, closure and the overall reading", () => {
  const ksl = place("ksl");

  assert.deepEqual(
    rooms(ksl, 2, 12).map((r) => r.name),
    ["Basement", "1st floor", "2nd floor", "3rd floor"],
  );

  assert.equal(rooms(place("think"), 1, 10).length, 7);
  assert.notEqual(reading(ksl, 2, 10, "3rd floor"), reading(ksl, 2, 10, "1st floor"));
  assert.notEqual(reading(ksl, 2, 10, "3rd floor"), reading(ksl, 2, 12, "3rd floor"));

  for (const p of places)
    for (let d = 0; d < 7; d++)
      for (const h of hours) {
        const overall = crowd(p, d, h);
        const rows = rooms(p, d, h);
        if (!rows.length) continue;

        if (overall === null) assert.ok(rows.every((r) => r.level === null));
        else {
          assert.ok(rows.every((r) => r.level !== null && r.level >= 1 && r.level <= 99));
          assert.ok(Math.abs(rows.reduce((sum, row) => sum + row.level!, 0) / rows.length - overall) <= 0.501, p.id);
        }
      }
});

test("forecasts are relative to the simulated week and leave closed places alone", () => {
  assert.equal(isForecast(today - 1, 23.5), false);
  assert.equal(isForecast(today, now - 0.5), false);
  assert.equal(isForecast(today, now), false);
  assert.equal(isForecast(today, now + 0.5), true);
  assert.equal(isForecast(today + 1, 6), true);
  assert.equal(capacity(42, true), "≈\u00a042%");
  assert.equal(capacity(42), "42%");
  assert.equal(capacity(null, true), "Closed");
});

test("timeline positions round-trip at every tick and clamp outside the graph", () => {
  for (const hour of hours) assert.equal(timeAt(parseFloat(timePosition(hour)) / 100), hour);
  assert.equal(timeAt(-0.2), 6);
  assert.equal(timeAt(1.3), 23.5);
  assert.equal(clock(timeAt(0)), "6:00 AM");
});
