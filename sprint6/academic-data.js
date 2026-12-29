// Academic years, terms and school hours (FRS Academic Year - Term). Dates and rules only, no screen code.
'use strict';
const ACADEMIC_KEY = 'academic-years-v1';
// Centres used by the Learning screens but not by the visit calendar.
const ACADEMIC_CENTRES = {
  'Agape Clementi':{country:'Singapore',brand:'Agape'}, 'Agape Petaling Jaya':{country:'Malaysia',brand:'Agape'},
  'The Schoolhouse East':{country:'Singapore',brand:'The Schoolhouse'},
  'Small Wonder Mountbatten': { country: 'Singapore', brand: 'Small Wonder' }, 'Odyssey Orchard': { country: 'Singapore', brand: 'Odyssey' },
  'Brighton Campus': { country: 'Singapore', brand: 'Brighton Montessori' }, 'Bright Path Centre': { country: 'Singapore', brand: 'Bright Path' }
};
const Academic = (() => {
  const pad = n => String(n).padStart(2, '0');
  const utc = s => { const [y, m, d] = s.split('-').map(Number); return new Date(Date.UTC(y, m - 1, d)); };
  const iso = d => d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  const addDays = (s, n) => { const d = utc(s); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
  const addMonths = (s, n) => {
    const d = utc(s), day = d.getUTCDate(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
    d.setUTCDate(Math.min(day, new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate()));
    return iso(d);
  };
  const daysBetween = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
  const validDate = s => /^\d{4}-\d\d-\d\d$/.test(s || '') && !Number.isNaN(+utc(s)) && iso(utc(s)) === s;
  const weekday = s => utc(s).getUTCDay() || 7; // 1 = Monday, 7 = Sunday
  const crosses = (a, b) => a.from <= b.to && a.to >= b.from;
  const byDate = (a, b) => a.from.localeCompare(b.from);

  const status = (y, today) => today < y.from ? 'Upcoming' : today > y.to ? 'Completed' : 'Ongoing';
  // A term locks when it reaches its end date, or with its academic year.
  const locked = (y, t, today) => today >= t.to || today > y.to;
  const sameScope = (a, b) => a.country === b.country && a.brand === b.brand && a.centre === b.centre;

  // Equal parts: whole months when the year is a whole number of months, otherwise by days.
  function split(from, to, count) {
    if (!validDate(from) || !validDate(to) || to < from || !(count > 0) || daysBetween(from, to) + 1 < count) return [];
    let months = 1;
    while (addMonths(from, months) <= to) months++;
    const whole = addDays(addMonths(from, months), -1) === to && months >= count;
    const total = daysBetween(from, to) + 1;
    const start = i => i === count ? addDays(to, 1) : whole ? addMonths(from, Math.round(months * i / count)) : addDays(from, Math.round(total * i / count));
    return Array.from({ length: count }, (_, i) => ({ name: 'Term ' + (i + 1), from: start(i), to: addDays(start(i + 1), -1) }));
  }

  // Errors are codes; the screen turns them into text.
  function yearErrors(y, years, today, old) {
    const e = {};
    if (!y.country) e.country = ['required'];
    if (!y.brand) e.brand = ['required'];
    if (!y.name.trim()) e.name = ['required'];
    if (!validDate(y.from)) e.from = [y.from ? 'date' : 'required'];
    if (!validDate(y.to)) e.to = [y.to ? 'date' : 'required'];
    else if (!e.from && y.to < y.from) e.to = ['order'];
    if (e.from || e.to) return e;
    const clash = years.find(x => x.id !== y.id && sameScope(x, y) && crosses(x, y));
    if (clash) { e.from = ['yearOverlap', clash]; return e; }
    if (old) {
      const terms = fitTerms(old, y, today);
      const bad = terms.find((t, i) => t.from < y.from || t.to > y.to || t.to < t.from ||
        (t.to !== old.terms[i].to && locked(old, old.terms[i], today)));
      if (bad) e.to = ['termOutside', bad];
    }
    return e;
  }
  // The first and last terms move with the academic year when they matched its dates.
  function fitTerms(old, y) {
    return old.terms.map((t, i) => ({ ...t,
      from: i === 0 && t.from === old.from ? y.from : t.from,
      to: i === old.terms.length - 1 && t.to === old.to ? y.to : t.to }));
  }
  function termErrors(t, y, today) {
    const e = {}, others = y.terms.filter(x => x.id !== t.id);
    if (!t.name.trim()) e.name = ['required'];
    else if (others.some(x => x.name.trim().toLowerCase() === t.name.trim().toLowerCase())) e.name = ['duplicate'];
    if (!validDate(t.from)) e.from = [t.from ? 'date' : 'required'];
    else if (t.from < y.from || t.from > y.to) e.from = ['outside', y];
    if (!validDate(t.to)) e.to = [t.to ? 'date' : 'required'];
    else if (!e.from && t.to < t.from) e.to = ['order'];
    else if (t.to > y.to || t.to < y.from) e.to = ['outside', y];
    else if (t.to <= today) e.to = ['ended'];
    if (!e.from && !e.to) { const clash = others.find(x => crosses(x, t)); if (clash) e.from = ['termOverlap', clash]; }
    return e;
  }
  // One row per session: name, weekdays and time. Full day and half day may share the same hours.
  function hourErrors(hours) {
    if (!hours.length) return { all: ['noHours'] };
    const e = {};
    hours.forEach((h, i) => {
      const name = h.name.trim().toLowerCase();
      if (!name) e[i] = ['sessionName'];
      else if (!h.days.length) e[i] = ['noDays'];
      else if (![h.start, h.end].every(t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))) e[i] = ['noTime'];
      else if (h.end <= h.start) e[i] = ['timeOrder'];
      else if (hours.some((x, j) => j < i && x.name.trim().toLowerCase() === name && x.days.some(d => h.days.includes(d)))) e[i] = ['sessionTwice'];
    });
    return e;
  }
  // '' when the terms cover the academic year from first day to last.
  function gap(y) {
    if (!y.terms.length) return 'none';
    const terms = [...y.terms].sort(byDate);
    return terms[0].from !== y.from ? 'start' : terms.at(-1).to !== y.to ? 'end' : '';
  }
  // Weekdays in the school hours, without public holidays.
  function schoolDays(t, holidays) {
    const open = new Set(t.hours.flatMap(h => h.days));
    let days = 0, off = 0;
    for (let d = t.from; d <= t.to; d = addDays(d, 1)) if (open.has(weekday(d))) holidays.some(h => d >= h.from && d <= h.to) ? off++ : days++;
    return { days, off };
  }
  // A centre's own academic year replaces any brand year it overlaps.
  function forCentre(years, centre, info) {
    const match = years.filter(y => y.country === info.country && y.brand === info.brand), own = match.filter(y => y.centre === centre);
    return [...own, ...match.filter(y => !y.centre && !own.some(o => crosses(o, y)))].sort(byDate);
  }
  const inYear = (y, calendarYear) => crosses(y, { from: calendarYear + '-01-01', to: calendarYear + '-12-31' });
  // ---- For Release calendar and Progress reports, which keep the centre name without its brand ----
  const centreName = (brand, centre) => centre.startsWith(brand.split(' ')[0]) ? centre : brand + ' ' + centre;
  // Saved years, or the samples when nothing was saved yet. Read again each time, so other screens follow changes.
  function read() {
    try { const db = JSON.parse(localStorage.getItem(ACADEMIC_KEY)); if (Array.isArray(db?.years)) return db; } catch { /* use the samples */ }
    return seed();
  }
  const yearsOf = (brand, centre, country = /Kuala Lumpur|Petaling Jaya/.test(centre)?'Malaysia':'Singapore') => forCentre(read().years, centreName(brand, centre), { country, brand });
  // The year chosen earlier. If the centre has since moved to its own year, that year takes over.
  function pickYear(years, id, name) {
    const found = years.find(y => y.id === id) || (!id && (years.find(y => y.name === name) || years.find(y => y.from.startsWith(name + '-'))));
    if (found) return found;
    const old = id && read().years.find(y => y.id === id);
    return (old && years.find(y => crosses(y, old))) || null;
  }
  // Data saved before terms were shared used the sample names. Move it to the term ids.
  function byTermId(records, brand, pattern) {
    const terms = seed().years.find(y => y.name === '2026' && y.country === 'Singapore' && y.brand === brand)?.terms || [];
    return Object.fromEntries(Object.entries(records).map(([k, r]) => {
      const m = k.match(pattern), t = m && terms.find(x => x.name === m[2]);
      return t ? [m[1] + t.id, { ...r, label: k.slice(m[1].length) }] : [k, r];
    }));
  }
  // Data saved for a period, by term id. When the centre moved to another year, match the same name once,
  // but never a term that still exists under a new name.
  function savedFor(records, id, label, ids, prefix = '') {
    if (records[prefix + id]) return records[prefix + id];
    return Object.entries(records).find(([k, r]) => k.startsWith(prefix) && !ids.includes(k.slice(prefix.length)) && r.label === label)?.[1];
  }
  function currentTerm(y, today) {
    const terms = [...y.terms].sort(byDate);
    return terms.find(t => t.to >= today) || terms.at(-1);
  }

  function seed(year = 2026) {
    const all = (start, end) => [{ name: 'Full day', days: [1, 2, 3, 4, 5], start, end }];
    const halves = (start, noon, end) => [...all(start, end), { name: 'Half day AM', days: [1, 2, 3, 4, 5], start, end: noon }, { name: 'Half day PM', days: [1, 2, 3, 4, 5], start: noon, end }];
    let id = 1;
    const Y = (y, country, brand, centre, dates, hours, unit = 'Term') => {
      const terms = dates.map(([a, b], i) => ({ id: 't' + id++, name: unit + ' ' + (i + 1), from: y + a, to: y + b, hours: structuredClone(hours(i)) }));
      return { id: 'y' + id++, name: String(y), country, brand, centre, from: terms[0].from, to: terms.at(-1).to, terms,
        createdBy: 'HQ Curriculum · Priya Nair', createdAt: (y - 1) + '-11-16T09:00:00' };
    };
    const quarters = [['-01-01', '-03-31'], ['-04-01', '-06-30'], ['-07-01', '-09-30'], ['-10-01', '-12-31']];
    const school = [['-01-02', '-03-13'], ['-03-23', '-05-29'], ['-06-29', '-09-04'], ['-09-14', '-12-18']];
    const next = [['-01-04', '-03-12'], ['-03-22', '-05-28'], ['-06-28', '-09-03'], ['-09-13', '-12-17']];
    const SG = 'Singapore', MY = 'Malaysia', n = year + 1;
    const vision = Y(n, SG, 'Learning Vision', '', [['-01-04', '-12-17']], () => all('07:00','17:00'));

    const years = [
      Y(year, SG, 'Agape', 'Agape Little Uni', quarters, i => i === 3 ? all('08:00', '17:00') : halves('07:30', '12:30', '18:00')),
      Y(year, SG, 'Odyssey', '', [['-01-01', '-03-01'], ['-03-02', '-05-31'], ['-06-01', '-09-01'], ['-09-02', '-12-31']], () => all('07:00', '19:00')),
      Y(year, MY, 'Small Wonder', '', [['-01-02', '-06-12'], ['-06-29', '-12-31']], () => halves('07:30', '12:30', '18:30'), 'Semester'),
      Y(year, SG, 'Small Wonder', '', school, () => halves('07:00', '13:00', '19:00')),
      Y(year, SG, 'Brighton Montessori', '', [['-01-05', '-03-13'], ...school.slice(1)], () => all('07:30', '18:30')),
      Y(n, SG, 'Small Wonder', '', next, () => halves('07:00', '13:00', '19:00')),
      Y(n, SG, 'Small Wonder', 'Small Wonder Bukit Timah', next, () => [...halves('07:30', '12:30', '18:30'), { name: 'Saturday', days: [6], start: '08:00', end: '12:00' }]),
      vision
    ];
    for(const [brand,country] of [['Agape',SG],['Agape',MY],['Bright Path',SG],['Brighton Montessori',SG],['The Schoolhouse',SG],['Learning Vision',SG],['Odyssey',SG],['Small Wonder',MY]]){
      for(const y of [year,n]){
        if(!years.some(x=>x.name===String(y)&&x.country===country&&x.brand===brand&&!x.centre))
          years.push(Y(y,country,brand,'',quarters,()=>all('07:00','17:00')))
      }
    }
    return { years, next: 100, history: years.map(y => ({ year: y.id, name: y.name, country: y.country, brand: y.brand, centre: y.centre, item: 'Academic year', action: 'Created', by: y.createdBy, at: y.createdAt })) };
  }
  return { addDays, daysBetween, validDate, byDate, status, locked, split, yearErrors, fitTerms, termErrors, hourErrors, gap, schoolDays, forCentre, inYear, yearsOf, pickYear, byTermId, savedFor, read, currentTerm, seed };
})();
