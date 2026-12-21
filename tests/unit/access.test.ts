import { test } from "node:test";
import assert from "node:assert/strict";
import { place, places } from "../../app/data/places";
import { accessHours, canVisit, accessNotice } from "../../app/lib/access";
import { reading, crowd } from "../../app/lib/occupancy";
import { insights, noise } from "../../app/lib/insights";
import { matchSpot, type Preferences } from "../../app/lib/planning";
import { restorePlan } from "../../app/lib/schedule";
import { today, now, days } from "../../app/lib/time";
import { initialFilters, searchPlaces } from "../../app/lib/directory";
import { hasLayer, matchesLayers, layerNames } from "../../app/data/layers";

test("access windows are ordered, positive and aligned with the timeline", () => {
  for (const p of places) {
    for (const day of days.keys()) {
      let last = 6;

      for (const [start, end] of accessHours(p, day)) {
        assert.ok(start >= last && end > start && end <= 24, p.name);
        assert.ok(Number.isInteger(start * 2) && Number.isInteger(end * 2));
        assert.notEqual(crowd(p, day, start), null);
        assert.equal(crowd(p, day, end), null);
        last = end;
      }
    }
  }
});

test("midday gaps disallow visits that start and finish in different windows", () => {
  const p = place("leutner");
  assert.equal(canVisit(p, today, 14, 14.5), true);
  assert.equal(canVisit(p, today, 14, 17), false);
  assert.equal(canVisit(p, today, 14.5, 16.5), false);
  assert.equal(canVisit(p, today, 16.5, 17), true);

  assert.equal(accessNotice(p, today, 13), "");
  assert.match(accessNotice(p, today, 13.5), /Closes in 60 min/);
  assert.equal(accessNotice(p, today, 15), "Opens 4:30 PM");

  const invalid = { location: p.id, day: today, start: 14, end: 17, title: "Lunch" };
  assert.deepEqual(restorePlan([invalid]), []);

  const prefs: Preferences = {
    day: today,
    start: 14,
    duration: 180,
    from: p.id,
    to: p.id,
    activity: "Dining",
    amenities: [],
    quiet: false,
  };

  assert.equal(matchSpot(p, prefs), undefined);
});

test("weekend closures affect floors, overnight lookahead and planning", () => {
  const library = place("ksl");
  assert.equal(reading(library, 5, 8.5, "Basement"), null);
  assert.equal(canVisit(library, 5, 20.5, 21), true);
  assert.equal(canVisit(library, 5, 20.5, 21.5), false);
  assert.equal(accessNotice(library, 5, 22), "Opens Sun 10:00 AM");
  assert.equal(accessNotice(place("cafe"), 5, 12), "Opens Mon 7:30 AM");
});

test("trends compare the same space with its previous slot and event-free baseline", () => {
  const library = place("ksl");
  const current = insights(library, today, now);
  assert.equal(current.change, 8);
  assert.equal(current.difference, 14);
  assert.equal(current.baseline, 82);

  const floor = insights(library, today, 15.5, "2nd floor");
  assert.equal(floor.value, 91);
  assert.ok(floor.baseline! < floor.value!);
  assert.equal(insights(library, today, 16, "2nd floor").difference, 0);
  assert.equal(insights(library, 5, 9).change, null);
  assert.equal(insights(library, 5, 8.5).sound, "Closed");
});

test("low noise can be required independently of low occupancy", () => {
  const gym = place("veale");
  assert.equal(noise(gym, today, now, 32), "Moderate");
  assert.equal(noise(place("ksl"), today, 10, 32), "Quiet");

  const prefs: Preferences = {
    day: today,
    start: now,
    duration: 15,
    from: gym.id,
    to: gym.id,
    activity: "Fitness",
    amenities: [],
    quiet: true,
  };

  assert.ok(matchSpot(gym, prefs));
  assert.equal(matchSpot(gym, { ...prefs, lowNoise: true }), undefined);
});

test("layers and typed search filters use the same place set", () => {
  const filters = { ...initialFilters(), search: "ksl" };
  const read = () => null;
  assert.equal(searchPlaces(filters, read, ["Parking nearby"]).length, 0);
  assert.deepEqual(searchPlaces(filters, read, ["Parking nearby", "Printers"]), [place("ksl")]);
  assert.equal(searchPlaces(initialFilters(), read, ["Water fountains"]).length, 16);
});

test("layers combine by union and clearing the selection restores every place", () => {
  for (const layer of layerNames)
    assert.ok(
      places.some((p) => hasLayer(p, layer)),
      layer,
    );
  assert.ok(places.every((p) => matchesLayers(p, [])));
  assert.equal(matchesLayers(place("ksl"), ["Dining", "Printers"]), true);
  assert.equal(matchesLayers(place("lagoon"), ["Dining", "Printers"]), false);
});
