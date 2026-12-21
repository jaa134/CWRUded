import { test } from "node:test";
import assert from "node:assert/strict";
import { place } from "../../app/data/places";
import { hourAtPointer, hourForKey, weeklyReadings } from "../../app/lib/heatmap";
import { reading } from "../../app/lib/occupancy";
import { days, firstHour, hours, lastHour, now, timeStep, today } from "../../app/lib/time";

test("the week has one Now cell and an independent forecast for each open slot", () => {
  const library = place("ksl");
  const week = weeklyReadings(library, "3rd floor");
  const cells = week.flatMap((row) => row.cells);

  assert.equal(week.length, days.length);
  assert.equal(cells.length, 7 * 36);
  assert.equal(cells.filter((cell) => cell.current).length, 1);

  const current = week[today]!.cells[hours.indexOf(now)]!;
  assert.equal(current.current, true);
  assert.equal(current.future, false);
  assert.match(current.label, /Now/);
  assert.equal(current.value, reading(library, today, now, "3rd floor"));
  assert.notEqual(current.value, reading(library, today, now));

  for (const day of week) {
    for (const cell of day.cells) {
      const afterNow = day.index > today || (day.index === today && cell.hour > now);
      assert.equal(cell.future, cell.value !== null && afterNow);
    }
  }
});

test("meal breaks and all-day closures have no forecast or occupancy shading", () => {
  const lunch = weeklyReadings(place("leutner"))[today]!;
  assert.match(lunch.access, /2:30 PM · 4:30 PM/);
  assert.equal(lunch.cells.find((c) => c.hour === 16.5)?.future, true);

  const weekend = weeklyReadings(place("cafe"))[5]!;
  assert.equal(weekend.access, "Closed all day");

  const gap = lunch.cells.filter((c) => c.hour >= 14.5 && c.hour < 16.5);
  assert.equal(gap.length, 4);

  for (const cell of [...gap, ...weekend.cells]) {
    assert.equal(cell.status, "Closed");
    assert.equal(cell.value, null);
    assert.equal(cell.strength, undefined);
    assert.equal(cell.future, false);
  }
});

test("a drag maps to half-hour blocks at any width and clamps outside the row", () => {
  for (const width of [254, 512.5, 810]) {
    for (const [i, hour] of hours.entries()) {
      assert.equal(hourAtPointer(((i + 0.5) * width) / hours.length, width), hour);
    }

    assert.equal(hourAtPointer(-20, width), firstHour);
    assert.equal(hourAtPointer(width, width), lastHour);
    assert.equal(hourAtPointer(width + 50, width), lastHour);
  }

  assert.equal(hourAtPointer(10, 0), firstHour);
});

test("heatmap keys step, jump and stop at the displayed boundaries", () => {
  assert.equal(hourForKey("Home", now), firstHour);
  assert.equal(hourForKey("End", now), lastHour);
  assert.equal(hourForKey("ArrowRight", now), now + timeStep);
  assert.equal(hourForKey("ArrowLeft", now), now - timeStep);
  assert.equal(hourForKey("ArrowUp", lastHour), lastHour);
  assert.equal(hourForKey("ArrowDown", firstHour), firstHour);
  assert.equal(hourForKey("Tab", now), undefined);
});
