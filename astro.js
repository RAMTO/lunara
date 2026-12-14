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
