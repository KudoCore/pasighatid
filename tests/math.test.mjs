import { test } from "node:test";
import assert from "node:assert/strict";
import { forecast, extremes } from "../lib/metrics.ts";
import { estimate, status, meters } from "../lib/model.ts";
test("planning includes supply and rejects unknowns", () => {
  assert.deepEqual(forecast(45, 5, 28, 90, 2), {
    seats: 23,
    departures: 3,
    fleet: 5,
    additional: 3,
  });
  assert.equal(forecast(45, null, 28, 90, 2), null);
  assert.deepEqual(
    extremes([
      { hr: 8, boarded: 5 },
      { hr: 8, boarded: 4 },
      { hr: 9, boarded: 6 },
    ]),
    { peak: 8, low: 9 },
  );
});
test("capacity boundaries", () =>
  assert.deepEqual(
    [0, 25, 26, 27, 28, null].map((onboard) =>
      status({ capacity: 28, onboard }, 2),
    ),
    ["available", "available", "limited", "limited", "full", "unknown"],
  ));
test("ETA follows remaining route and stale telemetry", () => {
  const s = [
    { id: "a", lat: 14, lng: 121 },
    { id: "b", lat: 14.01, lng: 121 },
  ];
  assert.ok(meters(...s) > 1100);
  const route = { stops: ["a", "b"], minutes: [6, 0] };
  assert.deepEqual(estimate({ ...s[0], stop: "a", tracking: true }, route, s), {
    a: 0,
    b: 6,
  });
  assert.deepEqual(
    estimate({ ...s[0], stop: "a", tracking: false }, route, s),
    { a: null, b: null },
  );
});
