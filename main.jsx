import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Sun,
  Moon,
  Sunrise,
  ChevronLeft,
  ChevronRight,
  UserRound,
  X,
  Sparkles,
} from 'lucide-react';
import { MoonPhase } from 'astronomy-engine';
import {
  signs,
  phases,
  natal,
  windowFor,
  monthData,
  moon,
  ekadashiFor,
  ekadashiWindows,
  overlaps,
} from './astro';
import { Orb, Sky } from './Art';
import { Button } from './ui';
import './style.css';
const demo = {
  day: '1990-04-04',
  time: '09:30',
  city: ['London, GB', 51.508, -0.126, 'Europe/London'],
};
const fmt = (d, options) => d.toLocaleDateString('en-US', options);
const short = d => fmt(d, { month: 'short', day: 'numeric' });
const clock = d => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
// Full local stamp for fasting windows: weekday, date, and clock time.
const when = d => fmt(d, { weekday: 'short', month: 'short', day: 'numeric' }) + ' · ' + clock(d);
const glyph = i => String.fromCharCode(9800 + i) + '︎';
const same = (a, b) => a.toDateString() == b.toDateString();
const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
function Profile({ p, save, places, placesError }) {
  const [data, set] = useState(p === demo ? { day: '', time: '', city: null } : p),
    [query, type] = useState(p === demo ? '' : p.city[0]),
    [error, warn] = useState('');
  let matches = [];
  if (!data.city && query.trim() && places)
    for (const item of places) {
      if ([item[0], item[4]].some(x => x.toLowerCase().startsWith(query.trim().toLowerCase())))
        matches.push(item);
      if (matches.length == 6) break;
    }
  return (
    <form
      onSubmit={e => {
        e.preventDefault();
        if (!data.city) return warn('Choose a birthplace from the list.');
        if (!natal(data)) return warn('This local time was skipped by a clock change.');
        save(data);
      }}
    >
      <h2>Birth details</h2>
      <p>Use the local time at your birthplace.</p>
      <label>
        Birth date
        <input
          required
          type="date"
          min="1800-01-01"
          max={new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
            .toISOString()
            .slice(0, 10)}
          value={data.day}
          onChange={e => set({ ...data, day: e.target.value })}
        />
      </label>
      <label>
        Birth time
        <input
          required
          type="time"
          value={data.time}
          onChange={e => set({ ...data, time: e.target.value })}
        />
      </label>
      <label>
        Birthplace
        <input
          required
          placeholder="Search for a city"
          value={query}
          onFocus={e => e.target.select()}
          onChange={e => {
            type(e.target.value);
            set({ ...data, city: null });
            warn('');
          }}
        />
      </label>
      {!data.city &&
        query &&
        !placesError &&
        (!places
          ? 'Loading cities…'
          : !matches.length
            ? 'Try a nearby city or its English spelling.'
            : matches.map(item => (
                <button
                  type="button"
                  className="option"
                  key={item.join()}
                  onClick={() => {
                    type(item[0]);
                    set({ ...data, city: item });
                    warn('');
                  }}
                >
                  {item[0]}{' '}
                  <small>
                    {item[1].toFixed(2)}, {item[2].toFixed(2)}
                  </small>
                </button>
              )))}
      <p>{error || placesError || data.city?.[3]}</p>
      <Button variant="default" className="w-full">
        Save birth details
      </Button>
      <p>Saved only in this browser.</p>
    </form>
  );
}
// Theme is applied on <html> so CSS tokens and the pre-paint script stay in sync.
function useTheme() {
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark');
  function toggle() {
    const next = theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = next === 'light' ? '#f4efe8' : '#100f19';
    setTheme(next);
  }
  return [theme, toggle];
}
function App() {
  const [p, profile] = useState(() => JSON.parse(localStorage.getItem('birth') || 'null'));
  const [theme, toggleTheme] = useTheme();
  const [now, tick] = useState(new Date()),
    [view, go] = useState(now),
    [modal, open] = useState(null),
    // null while the one startup request is in flight
    [places, setPlaces] = useState(null),
    [placesError, setPlacesError] = useState('');
  const dialog = useRef();
  useEffect(() => {
    let id = setInterval(() => tick(new Date()), 30000);
    return () => clearInterval(id);
  }, []);
  // Fetch the city list once, as soon as the app mounts. The birth form
  // only reads this result, so opening the dialog does not start another request.
  useEffect(() => {
    fetch('/places.json')
      .then(r => {
        if (!r.ok) throw new Error(r.status);
        return r.json();
      })
      .then(setPlaces)
      .catch(() => setPlacesError('City list unavailable. Reload the page to try again.'));
  }, []);
  useEffect(() => {
    if (modal) dialog.current.showModal();
    else dialog.current.close();
  }, [modal]);
  let birth = p || demo,
    chart = useMemo(() => natal(birth), [birth]),
    sun = chart[0],
    name = signs[sun];
  let y = view.getFullYear(),
    m = view.getMonth(),
    days = useMemo(() => monthData(y, m), [y, m]);
  let [start, end] = useMemo(() => windowFor(now, sun), [now, sun]),
    angle = MoonPhase(now);
  // Current Ekadashi if one is running, otherwise the next tithi window.
  let ek = useMemo(() => ekadashiFor(now), [now]),
    ekWins = useMemo(() => ekadashiWindows(days[0].date, days.at(-1).end), [days]);
  let events = days.filter(d => d.event);
  const match = d => d.from === sun || d.to === sun;
  const ekDay = d => ekWins.some(w => overlaps(d, w));
  function jump(t) {
    go(t);
    open(monthData(t.getFullYear(), t.getMonth())[t.getDate() - 1]);
  }
  const today = monthDataToday(now, days);
  return (
    <>
      <header>
        <nav>
          <strong>
            <Moon size={29} fill="currentColor" />
            Lunara
          </strong>
          <div className="nav-actions">
            <Button
              variant="ghost"
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={toggleTheme}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </Button>
            <Button onClick={() => open('edit')}>
              <UserRound size={16} />
              {p ? 'Birth details' : 'Set birth details'}
            </Button>
          </div>
        </nav>
      </header>
      <main>
        <section className="hero">
          <Sky />
          <div className="orbit">
            <Orb size={150} angle={angle} />
            <span>✦</span>
          </div>
          <div className="current">
            <small>Today · {fmt(now, { month: 'long', day: 'numeric', year: 'numeric' })}</small>
            <h1>{phases[today.phase]}</h1>
            <div>
              {Math.round(50 - 50 * Math.cos((angle * Math.PI) / 180))}% illuminated <i>·</i> Moon
              in {signs[moon(now)]}
            </div>
          </div>
          <div className="hero-events">
            <button className="transit" onClick={() => jump(start)}>
              <small>
                <Sparkles size={16} /> Moon in your Sun sign
              </small>
              <h2>
                {glyph(sun)} {name}
              </h2>
              <div>
                {short(start)} – {short(end)} <ChevronRight size={17} />
              </div>
              <span>
                {start <= now ? 'Active now' : 'Starts ' + clock(start)} · Ends {clock(end)}
              </span>
            </button>
            <button className="transit ekadashi-card" onClick={() => jump(ek.start)}>
              <small>Ekadashi fast</small>
              <h2>{ek.paksha} Ekadashi</h2>
              <div>
                {short(ek.start)} – {short(ek.end)} <ChevronRight size={17} />
              </div>
              <span>
                Starts {when(ek.start)}
                <br />
                Ends {when(ek.end)}
              </span>
            </button>
          </div>
        </section>
        <div className="layout">
          <section className="box calendar">
            <div className="row">
              <h2>{fmt(view, { month: 'long', year: 'numeric' })}</h2>
              <div>
                <Button onClick={() => go(now)}>Today</Button>
                {[-1, 1].map((n, i) => (
                  <Button
                    key={n}
                    variant="ghost"
                    aria-label={i ? 'Next month' : 'Previous month'}
                    onClick={() => go(new Date(y, m + n, 1))}
                  >
                    {i ? <ChevronRight /> : <ChevronLeft />}
                  </Button>
                ))}
              </div>
            </div>
            <div className="grid7">
              {'Mon Tue Wed Thu Fri Sat Sun'.split(' ').map(w => (
                <small key={w}>{w}</small>
              ))}
              {Array.from({ length: (days[0].date.getDay() + 6) % 7 }, (_, i) => (
                <div key={'blank' + i} />
              ))}
              {days.map(d => (
                <button
                  key={+d.date}
                  aria-label={
                    short(d.date) +
                    ' ' +
                    phases[d.phase] +
                    (match(d) ? ' Moon in ' + name : '') +
                    (ekDay(d) ? ' Ekadashi' : '')
                  }
                  className={
                    'day ' +
                    (match(d) ? 'match ' : '') +
                    (ekDay(d) ? 'ekadashi ' : '') +
                    (same(d.date, now) ? 'today' : '')
                  }
                  onClick={() => open(d)}
                >
                  <b>{d.date.getDate()}</b>
                  {match(d) && <em>✦</em>}
                  <Orb angle={d.event ? d.phase * 45 : d.angle} />
                  <span>
                    {d.event
                      ? phases[d.phase]
                      : ekDay(d)
                        ? 'Ekadashi'
                        : signs[moon(new Date(+d.date + 43200000))]}
                  </span>
                </button>
              ))}
            </div>
            <footer>
              <span>✦ &nbsp; Moon in {name}</span> <span>Ekadashi</span> <span>○ &nbsp; Today</span>
            </footer>
          </section>
          <aside>
            <section className="box">
              <div className="row">
                <h2>Your big three</h2>
                <Button variant="ghost" aria-label="Edit profile" onClick={() => open('edit')}>
                  <UserRound />
                </Button>
              </div>
              <p>
                {p
                  ? short(new Date(p.day + 'T12:00')) +
                    ', ' +
                    p.day.slice(0, 4) +
                    ' · ' +
                    p.time +
                    ' · ' +
                    p.city[0]
                  : 'Sample profile'}
              </p>
              {[Sun, Moon, Sunrise].map((Icon, i) => (
                <div className="sign" key={i}>
                  <Icon size={20} />
                  {['Sun', 'Moon', 'Rising'][i]}
                  <strong>
                    {glyph(chart[i])} &nbsp;{signs[chart[i]]}
                  </strong>
                </div>
              ))}
              <Button className="w-full mt-4" onClick={() => open('edit')}>
                {p ? 'Edit birth details' : 'Personalize calendar'}
              </Button>
            </section>
            <section className="box">
              <h2>Moon phases</h2>
              <p>{fmt(view, { month: 'long', year: 'numeric' })}</p>
              {events.map(d => (
                <button className="sign" key={+d.date} onClick={() => open(d)}>
                  <Orb size={27} angle={45 * d.phase} />
                  {phases[d.phase]}
                  <strong>{short(d.date)}</strong>
                </button>
              ))}
            </section>
            <section className="box">
              <h2>Ekadashi</h2>
              <p>Tithi start and end in {zone}. A tithi can cover two civil dates.</p>
              {ekWins.map(w => (
                <button className="sign ek-row" key={+w.start} onClick={() => jump(w.start)}>
                  {w.paksha}
                  <strong>
                    {when(w.start)}
                    <br />
                    {when(w.end)}
                  </strong>
                </button>
              ))}
            </section>
          </aside>
        </div>
        <footer>
          {zone} · Tropical zodiac · City data adapted from{' '}
          <a href="https://www.geonames.org/">GeoNames</a> (
          <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>)
        </footer>
      </main>
      <dialog ref={dialog} onCancel={() => open(null)}>
        <Button
          className="absolute right-4 top-4"
          variant="ghost"
          aria-label="Close"
          onClick={() => open(null)}
        >
          <X />
        </Button>
        {modal === 'edit' ? (
          <>
            <Profile
              p={birth}
              places={places}
              placesError={placesError}
              save={v => {
                localStorage.setItem('birth', JSON.stringify(v));
                profile(v);
                open(null);
              }}
            />
            {p && (
              <Button
                onClick={() => {
                  localStorage.removeItem('birth');
                  profile(null);
                  open(null);
                }}
              >
                Clear profile
              </Button>
            )}
          </>
        ) : (
          modal && <Detail d={modal} sun={sun} ekWins={ekWins} />
        )}
      </dialog>
    </>
  );
}
function monthDataToday(now, days) {
  return (
    days.find(d => same(d.date, now)) ||
    monthData(now.getFullYear(), now.getMonth())[now.getDate() - 1]
  );
}
function Detail({ d, sun, ekWins }) {
  let hit = d.from === sun || d.to === sun;
  let range = hit && windowFor(d.from === sun ? d.date : d.change, sun);
  // Prefer the viewed month's windows; if jump() opened a day from another month, recompute.
  let wins = (ekWins || ekadashiWindows(d.date, d.end)).filter(w => overlaps(d, w));
  return (
    <>
      <Orb size={84} angle={d.angle} />
      <p>{d.date.toDateString()}</p>
      <h2>
        {phases[d.phase]} {d.event && ' · ' + clock(d.event.t)}
      </h2>
      <p>{Math.round(50 - 50 * Math.cos((d.angle * Math.PI) / 180))}% illuminated at noon</p>
      Moon in {signs[d.from]}
      {d.change && ' until ' + clock(d.change) + ', then ' + signs[d.to]}
      {hit && (
        <div className="notice">
          ✦ Moon in your Sun sign · {signs[sun]}
          <br />
          {range.map(t => short(t) + ' ' + clock(t)).join(' – ')}
        </div>
      )}
      {wins.map(w => (
        <div className="notice" key={+w.start}>
          {w.paksha} Ekadashi
          <br />
          Starts {when(w.start)}
          <br />
          Ends {when(w.end)}
        </div>
      ))}
      <p>{zone}</p>
    </>
  );
}
createRoot(document.getElementById('root')).render(<App />);
