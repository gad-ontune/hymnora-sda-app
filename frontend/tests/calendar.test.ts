/**
 * The events calendar's arithmetic.
 *
 * A day filter that quietly drops an event on the wrong side of midnight is
 * worse than no filter, so the boundary rules are pinned here.
 */

import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { DAY_MS, dayKey, dayLabel, parseStart, withinWindow } from "../src/lib/calendar.ts";

describe("a calendar day is a local date, not a UTC instant", () => {
  it("pads the month and the day", () => {
    assert.equal(dayKey(new Date(2026, 0, 5)), "2026-01-05");
    assert.equal(dayKey(new Date(2026, 11, 19)), "2026-12-19");
  });

  it("keeps two days apart by one day", () => {
    const first = new Date(2026, 11, 19, 23, 59);
    const second = new Date(2026, 11, 20, 0, 1);
    assert.notEqual(dayKey(first), dayKey(second));
    assert.equal(second.getTime() - first.getTime() <= DAY_MS, true);
  });
});

describe("an API timestamp is checked before it is trusted", () => {
  it("reads a real timestamp", () => {
    const date = parseStart("2026-12-19T09:00:00.000Z");
    assert.ok(date);
    assert.equal(date?.toISOString(), "2026-12-19T09:00:00.000Z");
  });

  it("refuses the missing and the impossible", () => {
    assert.equal(parseStart(undefined), null);
    assert.equal(parseStart(null), null);
    assert.equal(parseStart(""), null);
    assert.equal(parseStart("not a date"), null);
  });
});

describe("a day reads the way a person says it", () => {
  it("names the weekday and the month", () => {
    assert.match(dayLabel("2026-12-19"), /Sat/);
    assert.match(dayLabel("2026-12-19"), /19/);
    assert.match(dayLabel("2026-12-19"), /Dec/);
  });
});

describe("this week includes what is already under way", () => {
  const now = new Date(2026, 11, 16, 12, 0);

  it("keeps all of yesterday, today and the last day of the window", () => {
    assert.equal(withinWindow(new Date(2026, 11, 15, 0, 1), now), true);
    assert.equal(withinWindow(new Date(2026, 11, 15, 23, 59), now), true);
    assert.equal(withinWindow(now, now), true);
    assert.equal(withinWindow(new Date(2026, 11, 23, 23, 59), now), true);
  });

  it("drops what ended before the window and what starts after it", () => {
    assert.equal(withinWindow(new Date(2026, 11, 14, 23, 59), now), false);
    assert.equal(withinWindow(new Date(2026, 11, 24, 0, 1), now), false);
  });
});
