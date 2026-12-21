import assert from "node:assert/strict";
import { test } from "node:test";
import { crowd, place, today, typical, type Place } from "../../app/data/campus";
import { reading, rooms } from "../../app/data/spaces";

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
