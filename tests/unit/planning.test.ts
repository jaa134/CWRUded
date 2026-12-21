import assert from "node:assert/strict";
import { test } from "node:test";
import { events } from "../../app/data/events";
import { place, places } from "../../app/data/places";
import { today } from "../../app/lib/time";
import { matchSpot, possibleEvents, nextQuietTime, type Preferences } from "../../app/lib/planning";
import { restorePlan, visitId } from "../../app/lib/schedule";
import { breakdowns } from "../../app/data/spaces";
import { level, crowd } from "../../app/lib/occupancy";

const preferences: Preferences = {
  activity: "Study",
  amenities: ["Outlets"],
  start: 12.5,
  duration: 30,
  from: "ksl",
  to: "nord",
  quiet: true,
  day: 2,
};

const request: Preferences = {
  day: today,
  start: 10,
  duration: 30,
  from: "ksl",
  to: "nord",
  activity: "Any",
  amenities: [],
  quiet: true,
};

test("a quiet visit includes its first minute and excludes the departure minute", () => {
  // Keep demand constant so only the 11:30 clinic can tip the library over the limit.
  const library = { ...place("ksl"), profile: Array(12).fill(39) };
  const beforeClinic = { ...request, start: 11 };
  assert.equal(matchSpot(library, beforeClinic)?.peak, 39);
  assert.equal(matchSpot(library, { ...beforeClinic, duration: 31 }), undefined);
  assert.equal(matchSpot(library, { ...beforeClinic, start: 11.5 }), undefined);
  assert.equal(matchSpot({ ...library, profile: Array(12).fill(40) }, request), undefined);
});

test("a break needs at least ten minutes after both walks", () => {
  const stop = place("thwing");
  const breakTime = { ...request, quiet: false, duration: 21 };
  // KSL to Thwing takes two minutes. Thwing to Nord takes nine.
  const match = matchSpot(stop, breakTime);
  assert.ok(match);
  assert.equal(match.minutes, 10);
  assert.equal(match.start, 10 + 2 / 60);
  assert.equal(match.end, 10 + 12 / 60);
  assert.equal(matchSpot(stop, { ...breakTime, duration: 20 }), undefined);
});

test("the planner checks opening hours at arrival and departure", () => {
  const nord = place("nord");
  const visit = { ...request, from: nord.id, to: nord.id, quiet: false };
  assert.equal(matchSpot(nord, { ...visit, start: nord.open - 0.5 }), undefined);
  assert.equal(matchSpot(nord, { ...visit, start: nord.open })?.before, 0);
  assert.equal(matchSpot(nord, { ...visit, start: nord.close - 0.5 })?.end, nord.close);
  assert.equal(matchSpot(nord, { ...visit, start: nord.close - 0.5, duration: 31 }), undefined);
});

test("events must fit the day, activity, amenities and travel at both ends", () => {
  const workshop = { ...request, quiet: false, start: 15, duration: 60, to: "ksl" };

  assert.deepEqual(
    possibleEvents(workshop).map((e) => e.title),
    ["Study skills workshop"],
  );

  for (const change of [{ from: "nord" }, { to: "nord" }, { day: 0 }, { activity: "Dining" }] as const) {
    assert.deepEqual(possibleEvents({ ...workshop, ...change }), []);
  }

  const lunch = { ...workshop, start: 13, from: "pbl", to: "pbl" };
  assert.equal(possibleEvents({ ...lunch, amenities: ["Outlets", "Wi-Fi"] }).length, 1);
  assert.deepEqual(possibleEvents({ ...lunch, amenities: ["Outlets", "Coffee"] }), []);
});

test("next quiet time uses the selected floor and never repeats the current time", () => {
  const library = place("ksl");
  assert.equal(nextQuietTime(library, today, 12.5), undefined);
  assert.equal(nextQuietTime(library, today, 12.5, "3rd floor"), 23.5);
  assert.equal(nextQuietTime(library, today, 23.5, "3rd floor"), undefined);
});

test("equivalent minute values share one visit ID while distinct destinations stay separate", () => {
  const visit = { day: today, location: "ksl", start: 10 + 7 / 60, end: 10.5 };
  assert.equal(visitId(visit), visitId({ ...visit, start: 10.116667 }));
  assert.notEqual(visitId(visit), visitId({ ...visit, start: visit.start + 1 / 60 }));
  assert.notEqual(visitId(visit), visitId({ ...visit, location: "nord" }));
  assert.notEqual(visitId(visit), visitId({ ...visit, space: "Basement" }));
});

test("reloading a schedule refreshes events from the catalog and sorts across days", () => {
  const event = events.find((e) => e.title === "Study skills workshop")!;
  const visit = { location: "ksl", day: today, start: 16, end: 17, title: "Read" };
  const cached = { id: event.id, event: true, title: "Old title", day: 6 };

  const plan = restorePlan([
    visit,
    cached,
    { ...visit, day: 1, title: "Review" },
    cached,
    { event: true, id: "cancelled" },
  ]);

  assert.deepEqual(
    plan.map((s) => s.title),
    ["Review", event.title, "Read"],
  );

  assert.deepEqual(plan[1], { ...event, event: true });
  assert.deepEqual(restorePlan(null), []);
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

test("a quiet study floor can qualify even when the building is moderate", () => {
  const r = matchSpot(place("ksl"), { ...preferences, duration: 30, start: 10 });
  assert.equal(r?.space, "3rd floor");
  assert.ok(r.peak < 40);
  assert.equal(level(crowd(place("ksl"), 2, 10)), "Moderate");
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
        amenities: [],
        start: p.open,
        quiet,
      };

      assert.equal(matchSpot(p, request), undefined, p.name);
    }
  }
});
