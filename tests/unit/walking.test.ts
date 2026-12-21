import { test } from "node:test";
import assert from "node:assert/strict";
import { place, places } from "../../app/data/places";
import { alternatives } from "../../app/lib/alternatives";
import { canVisit } from "../../app/lib/access";
import { reading } from "../../app/lib/occupancy";
import { samePath, walkingDistance, walkingMinutes, walkingRoute, type RouteMode } from "../../app/lib/walking";
import { today, now } from "../../app/lib/time";

test("every pair has a path, and break estimates match route times in both directions", () => {
  for (const [index, origin] of places.entries()) {
    assert.equal(walkingMinutes(origin, origin), 0);

    for (const destination of places.slice(index + 1)) {
      const route = walkingRoute({ from: origin.id, to: destination.id, mode: "fastest" }, today, now);
      assert.ok(route, origin.id + " to " + destination.id);
      assert.ok(route.meters > 0 && route.points.length >= 2);
      assert.equal(route.minutes, walkingMinutes(origin, destination));
      assert.equal(route.minutes, walkingMinutes(destination, origin));
    }
  }
});

test("route preferences respect mapped steps and differentiate distance, cover and crowds", () => {
  const walk = (from: string, to: string, mode: RouteMode) => walkingRoute({ from, to, mode }, today, now);
  const short = walk("ksl", "thwing", "fastest")!;
  assert.ok(short.steps);
  assert.equal(short.minutes, 2);
  assert.deepEqual(short.points, walk("thwing", "ksl", "fastest")!.points.reverse());
  assert.equal(walk("ksl", "thwing", "stairs"), undefined);
  assert.equal(walk("ksl", "nord", "stairs")!.steps, false);
  assert.ok(walk("ksl", "wade", "quiet")!.meters > walk("ksl", "wade", "fastest")!.meters);
  assert.ok(walk("fribley", "community", "cover")!.covered > walk("fribley", "community", "fastest")!.covered);
  assert.equal(walk("ksl", "ksl", "fastest"), undefined);
});

test("path equality works for copied points and distance switches to kilometres", () => {
  const trip = walkingRoute({ from: "ksl", to: "nord", mode: "fastest" })!;
  const copy = structuredClone(trip);

  assert.equal(samePath(trip, copy), true);
  copy.points[1]!.x += 1;
  assert.equal(samePath(trip, copy), false);

  assert.equal(walkingDistance(999), "999 m");
  assert.equal(walkingDistance(2045), "2.0 km");
});

test("alternatives use arrival occupancy, suggest public study floors and allow time to stay", () => {
  const library = place("ksl");
  const options = alternatives(library, today, now);
  assert.equal(options.length, 3);
  assert.equal(options[0]?.place.id, "thwing");
  assert.equal(options[0]?.room, "Basement");

  for (const option of options) {
    const { place: p, minutes, arrival, room, value } = option;
    assert.notEqual(p.id, library.id);
    assert.ok(!p.access && p.activities.includes("Study"));
    assert.ok(minutes <= 5 && minutes === walkingMinutes(library, p));
    assert.equal(value, reading(p, today, arrival, room));
    assert.ok(canVisit(p, today, arrival, arrival + 0.25));
    assert.ok(value < reading(library, today, now)!);
  }
});
