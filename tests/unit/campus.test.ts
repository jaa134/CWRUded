import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  activeEvents,
  capacity,
  isForecast,
  today,
  now,
  clock,
  crowd,
  events,
  hours,
  level,
  places,
  place,
} from "../../app/data/campus";
import { conflict, matchSpot, possibleEvents, restorePlan, visitId, type Preferences } from "../../app/lib/planning";
import { locations, walkingDirections } from "../../app/data/locations";
import { photos } from "../../app/data/photos";
import { breakdowns, rooms, reading } from "../../app/data/spaces";
const preferences: Preferences = {
  activity: "Study",
  extras: [0],
  start: 12.5,
  duration: 30,
  from: "ksl",
  to: "nord",
  quiet: true,
  day: 2,
};
test("chart, venues and map data cover every spot", () => {
  const data = JSON.parse(readFileSync("public/campus.json", "utf-8"));
  for (const p of places) {
    if (p.building) {
      const building = data.buildings.find(([id]: [number]) => id === p.building);
      assert.ok(building, p.name);
      const outline: number[] = building[2];
      // A pin inside a U-shaped courtyard can miss the selectable roof.
      // Count intersections of a ray from the pin to the right.
      let inside = false;
      for (let i = 0, j = outline.length - 2; i < outline.length; j = i, i += 2) {
        const x = outline[i]!,
          y = outline[i + 1]!;
        const x2 = outline[j]!,
          y2 = outline[j + 1]!;
        if (y > p.y !== y2 > p.y && p.x < x + ((p.y - y) * (x2 - x)) / (y2 - y)) inside = !inside;
      }
      assert.ok(inside, p.name + " marker falls outside its footprint");
    }
    assert.equal(rooms(p, 2, 12.5).length, breakdowns[p.id]?.spaces.length ?? 0);
    for (let day = 0; day < 7; day++)
      for (const h of hours) {
        const n = crowd(p, day, h);
        if (h >= p.open && h < p.close) assert.ok(n !== null && n > 0 && n < 100);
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
    assert.ok(e.start >= p.open && e.end <= p.close && e.start < e.end);
    assert.ok(activeEvents(p, e.day, e.start).includes(e));
    assert.ok(!activeEvents(p, e.day, e.end).includes(e));
  }
});
test("check quiet threshold, whole interval, amenities and walk allowance", () => {
  assert.ok(matchSpot(place("thwing"), preferences));
  assert.equal(matchSpot(place("ksl"), preferences), undefined);
  assert.equal(matchSpot(place("lagoon"), preferences), undefined);
  assert.equal(matchSpot(place("pbl"), { ...preferences, duration: 120 }), undefined);
  assert.equal(matchSpot(place("nord"), { ...preferences, quiet: false, duration: 15 }), undefined);
  const meeting = matchSpot(place("thwing"), { ...preferences, quiet: false, duration: 45 })!;
  assert.equal(meeting.minutes + meeting.before + meeting.after, 45);
  assert.ok(meeting.before > 0 && meeting.after > 0);
  assert.equal(possibleEvents({ ...preferences, quiet: false, duration: 45 }).length, 0);
  assert.ok(possibleEvents({ ...preferences, quiet: false, duration: 120 }).length);
});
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
test("a quiet study floor can qualify even when the building is moderate", () => {
  const r = matchSpot(place("ksl"), { ...preferences, duration: 30, start: 10 });
  assert.equal(r?.space, "3rd floor");
  assert.ok(r.peak < 40);
  assert.equal(level(crowd(place("ksl"), 2, 10)), "Moderate");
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

test("only public places are suggested for quiet time and breaks", () => {
  for (const p of places) {
    if (p.activities.includes("Housing")) {
      assert.ok(p.access, p.name);
      assert.ok(breakdowns[p.id]?.spaces.length, p.name);
    }
    if (!p.access) continue;
    for (const quiet of [false, true]) {
      const request: Preferences = {
        ...preferences,
        activity: "Any",
        from: p.id,
        to: p.id,
        extras: [],
        start: p.open,
        quiet,
      };
      assert.equal(matchSpot(p, request), undefined, p.name);
    }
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
