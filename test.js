import assert from 'node:assert/strict';
import { MoonPhase } from 'astronomy-engine';
import {
  windowFor,
  moon,
  monthData,
  natal,
  tithi,
  ekadashiFor,
  ekadashiWindows,
  overlaps,
} from './astro.js';
for (let m = 0; m < 12; m++) {
  let days = monthData(2026, m);
  for (const d of days) if (d.change) assert(d.change > d.date && d.change < d.end);
  for (let s = 0; s < 12; s++) {
    let [a, b] = windowFor(days.at(-1).date, s);
    assert(b - a > 40 * 36e5 && b - a < 66 * 36e5);
    assert.equal(moon(a), s);
    assert.equal(moon(b), (s + 1) % 12);
  }
}
console.log(windowFor(new Date(2026, 11, 13), 0));
assert.equal(
  natal({
    day: '2026-03-29',
    time: '03:30',
    city: ['Sofia', 42.7, 23.3, 'Europe/Sofia'],
  }),
  null,
);
// Ekadashi windows: two per lunar month, 12° wide, about a day long.
for (let m = 0; m < 12; m++) {
  let from = new Date(2026, m, 1),
    to = new Date(2026, m + 1, 1),
    wins = ekadashiWindows(from, to);
  assert(wins.length >= 2 && wins.length <= 3);
  for (const w of wins) {
    let hours = (w.end - w.start) / 36e5;
    assert(hours > 19 && hours < 27);
    assert.equal(tithi(new Date(+w.start + 60000)), w.paksha == 'Shukla' ? 10 : 25);
    assert.equal(tithi(new Date(+w.end - 60000)), w.paksha == 'Shukla' ? 10 : 25);
    assert.notEqual(tithi(new Date(+w.end + 60000)), w.paksha == 'Shukla' ? 10 : 25);
    let startLon = w.paksha == 'Shukla' ? 120 : 300,
      endLon = w.paksha == 'Shukla' ? 132 : 312;
    assert(Math.abs(MoonPhase(w.start) - startLon) < 0.01);
    assert(Math.abs(MoonPhase(w.end) - endLon) < 0.01);
  }
}
let sample = ekadashiWindows(new Date(2026, 11, 1), new Date(2027, 0, 1))[0],
  mid = new Date((+sample.start + +sample.end) / 2);
assert.equal(+ekadashiFor(mid).start, +sample.start);
assert.equal(+ekadashiFor(new Date(+sample.start - 36e5)).start, +sample.start);
assert(overlaps({ date: sample.start, end: new Date(+sample.start + 86400000) }, sample));
console.log(ekadashiFor(new Date()));
