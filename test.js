import assert from 'node:assert/strict';
import { windowFor, moon, monthData, natal } from './astro.js';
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
