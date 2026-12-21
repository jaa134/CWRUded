import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { activeEvents, events } from "../../app/data/events";
import { crowd, level, rooms, knots } from "../../app/lib/occupancy";
import { clock, hours } from "../../app/lib/time";
import { places, place, amenities } from "../../app/data/places";
import { locations, walkingDirections } from "../../app/data/locations";
import { photos } from "../../app/data/photos";
import { breakdowns } from "../../app/data/spaces";
import { canVisit, accessHours } from "../../app/lib/access";
import { isGeometry } from "../../app/lib/map/geometry";

test("place and building identifiers are unique and every demand profile covers the day", () => {
  const buildings = places.map((place) => place.building).filter(Boolean);
  assert.equal(new Set(buildings).size, buildings.length);
  assert.equal(new Set(places.map((place) => place.id)).size, places.length);

  for (const spot of places) {
    assert.equal(spot.profile.length, knots.length, spot.name);
    assert.ok(spot.profile.every(Number.isFinite));

    assert.equal(new Set(spot.amenities).size, spot.amenities.length, spot.name);

    assert.ok(
      spot.amenities.every((name) => amenities.includes(name)),
      spot.name,
    );
  }
});

test("chart, venues and map data cover every spot", () => {
  const data: unknown = JSON.parse(readFileSync("public/campus.json", "utf-8"));
  assert.ok(isGeometry(data));
  const outlines = new Map(data.buildings.map(([id, , points]) => [id, points]));

  for (const p of places) {
    if (p.building) {
      const outline = outlines.get(p.building);
      assert.ok(outline, p.name);
      // A pin inside a U-shaped courtyard can miss the selectable roof.
      // Count intersections of a ray from the pin to the right.
      let inside = false;

      for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2) {
        const x = outline[i]!;
        const y = outline[i + 1]!;

        const x2 = outline[j]!;
        const y2 = outline[j + 1]!;

        if (y > p.y !== y2 > p.y && p.x < x + ((p.y - y) * (x2 - x)) / (y2 - y)) inside = !inside;
      }

      assert.ok(inside, p.name + " marker falls outside its footprint");
    }

    assert.equal(rooms(p, 2, 12.5).length, breakdowns[p.id]?.spaces.length ?? 0);

    for (let day = 0; day < 7; day++)
      for (const h of hours) {
        const n = crowd(p, day, h);
        if (accessHours(p, day).some(([start, end]) => start <= h && h < end))
          assert.ok(n !== null && n > 0 && n < 100);
        else assert.equal(n, null);
      }
  }

  assert.deepEqual([null, 39, 40, 69, 70].map(level), ["Closed", "Quiet", "Moderate", "Moderate", "Busy"]);
  assert.equal(clock(12.5), "12:30 PM");
  assert.equal(clock(24), "12:00 AM");
});

test("event windows end exclusively and fit the opening hours", () => {
  assert.equal(new Set(events.map((e) => e.id)).size, events.length);

  for (const e of events) {
    const p = place(e.location);
    assert.ok(canVisit(p, e.day, e.start, e.end));
    assert.ok(activeEvents(p, e.day, e.start).includes(e));
    assert.ok(!activeEvents(p, e.day, e.end).includes(e));
  }
});

test("each place has directions and a credited photo", () => {
  assert.deepEqual(Object.keys(locations).sort(), places.map((p) => p.id).sort());

  for (const p of places) {
    const location = locations[p.id]!;
    assert.ok(location.address);
    assert.ok(new URL(walkingDirections(p.id)).searchParams.get("destination")?.startsWith(location.address));
    const photo = photos[p.id];
    assert.ok(photo, p.name);
    assert.match(photo.source, /^https:\/\//);
    assert.ok(photo.credit && photo.link);
  }
});

test("each listed floor has a distinct name and a valid building", () => {
  for (const [id, listing] of Object.entries(breakdowns)) {
    assert.ok(place(id), id);
    assert.ok(listing?.spaces.length, id);
    const names = listing!.spaces.map((s) => s.name);
    assert.equal(new Set(names).size, names.length, id);
    assert.ok(!names.includes("Overall"));
  }
});
