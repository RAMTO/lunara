import {
  MoonPhase,
  EclipticGeoMoon,
  SunPosition,
  SiderealTime,
  SearchMoonPhase,
} from 'astronomy-engine';
import { TZDate } from '@date-fns/tz';
export const signs =
  'Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.split(
    ' ',
  );
export const phases =
  'New Moon|Waxing Crescent|First Quarter|Waxing Gibbous|Full Moon|Waning Gibbous|Last Quarter|Waning Crescent'.split(
    '|',
  );
export const moon = d => Math.floor(EclipticGeoMoon(d).lon / 30);
export function natal({ day, time, city }) {
  const [, lat, lon, tz] = city;
  const [y, m, d, h, i] = (day + '-' + time).split(/[-:]/).map(Number);
  const local = new TZDate(y, m - 1, d, h, i, tz);
  if (local.getHours() != h || local.getMinutes() != i) return null;
  const t = new Date(+local),
    r = Math.PI / 180,
    L = (SiderealTime(t) * 15 + lon) * r,
    e = (23.43929 - (0.013 * (+t - Date.UTC(2000, 0, 1))) / 3155760000000) * r;
  const asc =
    Math.atan2(Math.cos(L), -Math.sin(L) * Math.cos(e) - Math.tan(lat * r) * Math.sin(e)) / r;
  return [Math.floor(SunPosition(t).elon / 30), moon(t), Math.floor(((asc + 360) % 360) / 30)];
}
export function crossing(t, dir = 1) {
  const s = moon(t);
  let a = +t,
    b = a + dir * 86400000;
  while (moon(new Date(b)) == s) b += dir * 86400000;
  while (Math.abs(b - a) > 500) {
    let m = (a + b) / 2;
    if (moon(new Date(m)) == s) a = m;
    else b = m;
  }
  return new Date(Math.max(a, b) + 600);
}
export function windowFor(t, s) {
  let start = moon(t) == s ? crossing(t, -1) : t;
  while (moon(start) != s) start = crossing(start);
  return [start, crossing(start)];
}
export function monthData(year, month) {
  let first = new Date(year, month, 1),
    last = new Date(year, month + 1, 1);
  let events = [];
  for (let q = 0; q < 4; q++) {
    let t = SearchMoonPhase(q * 90, first, 32)?.date;
    while (t && t < last) {
      events.push({ t, q: q * 2 });
      t = SearchMoonPhase(q * 90, new Date(+t + 86400000), 32)?.date;
    }
  }
  return Array.from({ length: new Date(year, month + 1, 0).getDate() }, (_, j) => {
    let date = new Date(year, month, j + 1),
      mid = new Date(year, month, j + 1, 12),
      end = new Date(year, month, j + 2);
    let change = moon(date) != moon(new Date(+end - 1)) ? crossing(date) : null;
    let event = events.find(e => e.t >= date && e.t < end),
      angle = MoonPhase(mid);
    return {
      date,
      end,
      angle,
      event,
      change,
      from: moon(date),
      to: moon(new Date(+end - 1)),
      phase: event?.q ?? 2 * Math.floor(angle / 90) + 1,
    };
  });
}
// A tithi is 12° of Moon-Sun elongation. Ekadashi is the 11th tithi of each paksha.
// Shukla (waxing): 120°–132°. Krishna (waning): 300°–312°.
const EKADASHI = [
  { startLon: 120, endLon: 132, paksha: 'Shukla' },
  { startLon: 300, endLon: 312, paksha: 'Krishna' },
];
// SearchMoonPhase returns AstroTime; .date is the JS instant of that elongation.
function moonAt(lon, from, limitDays) {
  const hit = SearchMoonPhase(lon, from, limitDays);
  if (!hit) throw new Error('Moon phase ' + lon + ' not found');
  return hit.date;
}
// Tithi index 0–29. Ekadashi is 10 (Shukla) or 25 (Krishna).
export const tithi = d => Math.floor(MoonPhase(d) / 12);
function ekadashiKind(t) {
  const angle = MoonPhase(t);
  if (angle >= 120 && angle < 132) return EKADASHI[0];
  if (angle >= 300 && angle < 312) return EKADASHI[1];
  return null;
}
function windowFromStart(kind, start) {
  // End is 12° later, about one day after the start.
  return { paksha: kind.paksha, start, end: moonAt(kind.endLon, start, 3) };
}
// Current Ekadashi if one is running, otherwise the next one.
export function ekadashiFor(t) {
  const current = ekadashiKind(t);
  if (current) return windowFromStart(current, moonAt(current.startLon, t, -3));
  let next = null;
  for (const kind of EKADASHI) {
    const win = windowFromStart(kind, moonAt(kind.startLon, t, 40));
    if (!next || win.start < next.start) next = win;
  }
  return next;
}
// Every Ekadashi window that overlaps [from, to). Includes a tithi that began earlier.
export function ekadashiWindows(from, to) {
  const out = [];
  for (const kind of EKADASHI) {
    let start = moonAt(kind.startLon, from, -40);
    while (start < to) {
      const win = windowFromStart(kind, start);
      if (win.end > from) out.push(win);
      // Step past this start so the next search finds the following month.
      start = moonAt(kind.startLon, new Date(+start + 86400000), 40);
    }
  }
  return out.sort((a, b) => a.start - b.start);
}
// Civil days can overlap a tithi that starts or ends at any clock time.
export const overlaps = (d, win) => win.start < d.end && win.end > d.date;
