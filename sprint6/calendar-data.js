// Shared demo data for Visit calendar (FRS-S6-06) and the Holiday catalog (FRS Danh mục Holiday).
// Both screens read and write the same store, so a Holiday or a cancelled slot shows on both at once.
'use strict';
const CAL_KEY = 's6-calendar-v7';
const CENTRE_INFO = {
  'Small Wonder Tampines': { country: 'Singapore', brand: 'Small Wonder' },
  'Small Wonder Bukit Timah': { country: 'Singapore', brand: 'Small Wonder' },
  'Agape Little Uni': { country: 'Singapore', brand: 'Agape' },
  'Learning Vision Woodlands': { country: 'Singapore', brand: 'Learning Vision' },
  'Small Wonder Kuala Lumpur': { country: 'Malaysia', brand: 'Small Wonder' }
};
const ALL_CENTRES = Object.keys(CENTRE_INFO);
const COUNTRIES = [...new Set(Object.values(CENTRE_INFO).map(c => c.country))];
const brandsIn = country => [...new Set(ALL_CENTRES.filter(c => CENTRE_INFO[c].country === country).map(c => CENTRE_INFO[c].brand))];
const centresOf = (country, brand) => ALL_CENTRES.filter(c => (!country || CENTRE_INFO[c].country === country) && (!brand || CENTRE_INFO[c].brand === brand));
// Centre operating hours (weekday 1 = Monday).
const HOURS = {
  'Small Wonder Tampines': [[1, 2, 3, 4, 5], '07:00', '19:00'], 'Small Wonder Bukit Timah': [[1, 2, 3, 4, 5], '07:30', '18:30'],
  'Agape Little Uni': [[1, 2, 3, 4, 5], '07:00', '18:00'], 'Learning Vision Woodlands': [[1, 2, 3, 4, 5], '07:00', '19:00'], 'Small Wonder Kuala Lumpur': [[1, 2, 3, 4, 5], '07:30', '18:30']
};
const HOSTS = { 'Rachel Goh': 'Small Wonder Tampines', 'Ms Wong (Principal)': 'Small Wonder Tampines', 'Kumar Sela': 'Small Wonder Bukit Timah', 'Mr Lee (Principal)': 'Small Wonder Bukit Timah', 'Siti Rahim': 'Agape Little Uni', 'Mrs Tan (Principal)': 'Agape Little Uni', 'Daniel Lau': 'Learning Vision Woodlands', 'Aminah Yusof': 'Small Wonder Kuala Lumpur' };
// Visit Slot Schedules (BBA-63). All exclude public holidays. One schedule is no longer Active.
const SCHEDULES = [
  { id: 'S-TAM-1', centre: 'Small Wonder Tampines', host: 'Rachel Goh', days: [1, 2, 3, 4, 5], times: [['10:00', '10:45', 'tour', 2], ['11:00', '11:45', 'tour', 2], ['14:00', '14:45', 'tour', 2]], active: true },
  { id: 'S-TAM-2', centre: 'Small Wonder Tampines', host: 'Ms Wong (Principal)', days: [2, 4], times: [['15:30', '16:30', 'tourtrial', 1]], active: true },
  { id: 'S-BT-1', centre: 'Small Wonder Bukit Timah', host: 'Kumar Sela', days: [1, 2, 3, 4, 5], times: [['10:30', '11:15', 'tour', 2], ['14:30', '15:15', 'tour', 2]], active: true },
  { id: 'S-BT-2', centre: 'Small Wonder Bukit Timah', host: 'Mr Lee (Principal)', days: [3], times: [['15:00', '16:00', 'tourtrial', 1]], active: true },
  { id: 'S-BT-OLD', centre: 'Small Wonder Bukit Timah', host: 'Mr Lee (Principal)', days: [2], times: [['09:00', '09:45', 'tour', 1]], active: false },
  { id: 'S-AG-1', centre: 'Agape Little Uni', host: 'Siti Rahim', days: [1, 3, 5], times: [['09:30', '10:15', 'tour', 2], ['13:30', '14:15', 'tour', 2]], active: true },
  { id: 'S-AG-2', centre: 'Agape Little Uni', host: 'Mrs Tan (Principal)', days: [4], times: [['10:30', '11:30', 'tourtrial', 1]], active: true },
  { id: 'S-LV-1', centre: 'Learning Vision Woodlands', host: 'Daniel Lau', days: [2, 4], times: [['10:00', '10:45', 'tour', 2]], active: true },
  { id: 'S-KL-1', centre: 'Small Wonder Kuala Lumpur', host: 'Aminah Yusof', days: [1, 3, 5], times: [['10:00', '10:45', 'tour', 2]], active: true }
];
const VISIT_TYPES = { tour: 'Tour', tourtrial: 'Tour + trial' };
// ---- Dates ---------------------------------------------------------------
const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
const parse = s => new Date(s + 'T00:00:00');
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const monday = d => addDays(d, -((d.getDay() + 6) % 7));
const TODAY = new Date(new Date().toDateString());
const TODAY_ISO = iso(TODAY);
const mins = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const hhmm = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const dmy = s => s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '';
const daysIn = (from, to) => { const out = []; for (let d = parse(from); iso(d) <= (to || from); d = addDays(d, 1)) out.push(iso(d)); return out; };
const hash = s => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const slotPassed = s => parse(s.date).getTime() + mins(s.start) * 6e4 <= Date.now();
// ---- Holidays (BR-002: Country + Brand + Centre add up) --------------------
const holidayApplies = (h, centre) => {
  const c = CENTRE_INFO[centre];
  if (!c) return false;
  if (h.level === 'Country') return h.country === c.country;
  if (h.level === 'Brand') return h.country === c.country && h.brand === c.brand;
  return h.centres.includes(centre);
};
const holidayCentres = h => ALL_CENTRES.filter(c => holidayApplies(h, c));
const holidayAppliesTo = h => h.level === 'Country' ? h.country : h.level === 'Brand' ? h.brand + ' · ' + h.country : h.centres.join(', ');
// A holiday is one-time or yearly. A yearly holiday keeps older definitions in prev (each with startYear / endYear),
// so an edit or a delete applies from the next occurrence and past years stay as they were (BR-014, BR-015).
// Occurrences start at the holiday's first year; there are none before it.
const holidayDefs = h => [...(h.prev || []), { ...h, startYear: h.repeat === 'yearly' ? +(h.from.slice(0, 4)) : null, endYear: h.endYear ?? null }];
function occurrencesOf(h, yFrom, yTo) {
  const out = [];
  for (const def of holidayDefs(h)) {
    const base = { ...def, id: h.id, holiday: h };
    if (def.repeat !== 'yearly') { const y = +def.from.slice(0, 4); if (y <= yTo && +(def.to || def.from).slice(0, 4) >= yFrom) out.push({ ...base, from: def.from, to: def.to || def.from, year: y }); continue; }
    const first = Math.max(def.startYear, yFrom), last = Math.min(def.endYear ?? yTo, yTo);
    const wraps = (def.to || def.from).slice(5) < def.from.slice(5);
    for (let y = first; y <= last; y++) out.push({ ...base, from: y + def.from.slice(4), to: (wraps ? y + 1 : y) + (def.to || def.from).slice(4), year: y });
  }
  return out;
}
const holidaysOn = (db, centre, date) => { const y = +date.slice(0, 4); return db.holidays.flatMap(h => occurrencesOf(h, y - 1, y)).filter(o => date >= o.from && date <= o.to && holidayApplies(o, centre)); };
// Only national holidays are classified as Public holiday on the visit calendar.
const publicHolidaysOn = (db,centre,date) => holidaysOn(db,centre,date).filter(h=>h.level==='Country');
// Occurrences from today up to a horizon, used for duplicate, slot and event checks (BR-005, BR-007, BR-010).
const HORIZON_YEARS = 2;
const futureOccurrences = h => occurrencesOf(h, TODAY.getFullYear(), TODAY.getFullYear() + HORIZON_YEARS).filter(o => o.to >= TODAY_ISO);
const hasStarted = h => occurrencesOf(h, 1990, TODAY.getFullYear() + 1).some(o => o.from <= TODAY_ISO);
// Year of the next occurrence that has not started yet (yearly holidays).
const nextOccurrenceYear = h => { const md = h.from.slice(4); let y = Math.max(+h.from.slice(0, 4), TODAY.getFullYear()); while (y + md <= TODAY_ISO) y++; return y; };
const eventOverlaps = (e, from, to) => e.date <= to && (e.endDate || e.date) >= from;
// ---- Slots -----------------------------------------------------------------
function baseSlots(date) {
  const d = parse(date), out = [];
  for (const s of SCHEDULES) {
    if (!s.active || !s.days.includes(d.getDay())) continue;
    for (const [start, end, type, cap] of s.times) out.push({ id: 'slot|' + s.centre + '|' + date + '|' + start, scheduleId: s.id, centre: s.centre, date, start, end, type, host: s.host, cap });
  }
  return out;
}
// Status of every slot on a date. visible = shown as free on the calendar (BR-002).
function slotsOn(db, date) {
  return baseSlots(date).map(s => {
    const o = db.slots[s.id], h = hash(s.id);
    const manual = h % 23 === 0 ? 'Canceled' : h % 19 === 0 ? 'Pending approve' : '';
    const status = o ? o.status : manual || 'Available';
    const booked = db.visits.filter(v => v.slot === s.id && v.status !== 'Cancelled').length;
    const excluded = holidaysOn(db,s.centre,date).some(h=>h.level==='Country'||!db.kept[s.id]);
    const shown = status === 'Available' && !excluded && booked < s.cap;
    return { ...s, status: status === 'Available' && booked >= s.cap ? 'Booked' : status, booked, excluded, visible: shown && date >= TODAY_ISO };
  });
}
// Slots shown on the calendar for these centres in a date range (BR-010 / Holiday BR-006).
function affectedSlots(db, centres, from, to) {
  if (!from || !centres.length) return [];
  const out = [];
  for (const date of daysIn(from, to && to >= from ? to : from)) {
    if (date < TODAY_ISO) continue;
    out.push(...slotsOn(db, date).filter(s => s.visible && centres.includes(s.centre)));
  }
  return out;
}
// Date-time intervals are continuous, with an exclusive end.
function eventSlots(db, event, from = event.date, to = event.endDate || from) {
  const { centre, allDay, start, end } = event;
  if (!centre || !from || to < from || (!allDay && (!start || !end || (from===to && end <= start)))) return [];
  const slots = affectedSlots(db, [centre], from, to);
  return slots.filter(s=>allDay || ((s.date>from || start<s.end) && (s.date<to || s.start<end)))
    .sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
}
const slotSnapshot = s => ({ id: s.id, scheduleId: s.scheduleId, centre: s.centre, date: s.date, start: s.start, end: s.end, type: s.type, host: s.host });
function cancelSlots(db, slots, cause, by) {
  const at = new Date().toISOString();
  for (const s of slots) {
    db.slots[s.id] = { ...slotSnapshot(s), status: 'Canceled', cause, by, at };
    db.slotHistory.unshift({ slot: s.id, action: 'Canceled', note: 'Canceled by ' + cause.kind + ' ' + cause.name, by, at });
  }
}
// ---- Bookings with parents ------------------------------------------------
// Holiday comes first: booked visits, trials and open days on a holiday of their centre are cancelled.
const BOOKING_KINDS = { visit: 'visits', trial: 'trials', openday: 'opendays' };
const bookingActive = b => !['Cancelled', 'Attended'].includes(b.status);
const bookingType = b => b.kind === 'trial' ? 'Trial' : b.kind === 'openday' ? 'Open day' : VISIT_TYPES[b.type];
const bookingWho = b => b.kind === 'trial' ? b.enquiry : b.kind === 'openday' ? b.title + ' · ' + b.registered + ' registered' : b.parent + ' (' + b.enquiry + ')';
function bookingsIn(db, centres, from, to) {
  if (!from || !centres.length) return [];
  const end = to && to >= from ? to : from;
  return Object.entries(BOOKING_KINDS).flatMap(([kind, key]) => db[key].filter(b => bookingActive(b) && centres.includes(b.centre) && b.date >= from && b.date <= end && b.date >= TODAY_ISO).map(b => ({ ...b, kind })));
}
const uniqueBookings = list => [...new Map(list.map(b => [b.kind + b.id, b])).values()].sort((a, b) => (a.date + a.start + a.centre).localeCompare(b.date + b.start + b.centre));
function cancelBookings(db, list, holiday, by) {
  const at = new Date().toISOString();
  for (const x of list) {
    const b = db[BOOKING_KINDS[x.kind]].find(y => y.id === x.id);
    Object.assign(b, { status: 'Cancelled', cancelReason: 'Overlaps holiday ' + holiday.name, cause: { kind: 'holiday', id: holiday.id, name: holiday.name }, cancelledBy: by, cancelledAt: at });
    db.history.unshift({ action: 'Cancelled booking', item: bookingType(x) + ' · ' + bookingWho(x), centre: x.centre, details: dmy(x.date) + ' ' + x.start + '–' + x.end + ' · Reason: Overlaps holiday ' + holiday.name, by, at });
  }
}
function bookingTable(list) {
  return '<table class="slot-table"><thead><tr><th>Centre</th><th>Type</th><th>Date and time</th><th>Parent / enquiry</th><th>Host</th><th>Status</th></tr></thead><tbody>' +
    list.map(b => '<tr><td>' + esc(b.centre) + '</td><td>' + esc(bookingType(b)) + '</td><td>' + esc(dmy(b.date) + ' ' + b.start + '–' + b.end) + '</td><td>' + esc(bookingWho(b)) + '</td><td>' + esc([].concat(b.host).join(', ')) + '</td><td><span class="badge ' + (b.status === 'Cancelled' ? 'bad' : 'ok') + '">' + esc(b.status) + '</span></td></tr>').join('') + '</tbody></table>';
}
const slotLabel = s => dmy(s.date) + ' ' + s.start + '–' + s.end;
// Table of affected slots.
function slotTable(slots) {
  return '<table class="slot-table"><thead><tr><th>Centre</th><th>Date and time</th><th>Visit type</th><th>Host</th><th>Status</th></tr></thead><tbody>' +
    slots.map(s => '<tr><td>' + esc(s.centre) + '</td><td>' + esc(slotLabel(s)) + '</td><td>' + esc(VISIT_TYPES[s.type]) + '</td><td>' + esc(s.host) + '</td><td><span class="badge ok">' + esc(s.status) + '</span></td></tr>').join('') + '</tbody></table>';
}
// ---- Seed --------------------------------------------------------------------
function calendarSeed() {
  const W0 = monday(TODAY), day = n => iso(addDays(W0, n));
  const stamp = (d, t = '09:00') => d + 'T' + t + ':00';
  const H = (id, name, level, country, brand, centres, from, to, show, note, by, at, repeat = 'once') => ({ id, name, level, country, brand: brand || '', centres: centres || [], from, to: to || from, repeat, show, note: note || '', createdBy: by, updatedBy: by, updatedAt: at });
  const hq = 'HQ Admin · Ang Wei';
  const holidays = [
    H('h1', 'New Year’s Day', 'Country', 'Singapore', '', [], '2026-01-01', '', true, '', hq, '2025-11-20T10:00:00'),
    H('h2', 'Chinese New Year', 'Country', 'Singapore', '', [], '2026-02-17', '2026-02-18', true, '', hq, '2025-11-20T10:00:00'),
    H('h3', 'Good Friday', 'Country', 'Singapore', '', [], '2026-04-03', '', true, '', hq, '2025-11-20T10:00:00'),
    H('h4', 'Labour Day', 'Country', 'Singapore', '', [], '2026-05-01', '', true, '', hq, '2025-11-20T10:00:00', 'yearly'),
    H('h5', 'National Day', 'Country', 'Singapore', '', [], '2026-08-09', '2026-08-10', true, 'Includes the observed day.', hq, '2025-11-20T10:00:00'),
    H('h6', 'Deepavali', 'Country', 'Singapore', '', [], '2026-11-08', '2026-11-09', true, 'Includes the observed day.', hq, '2026-10-02T15:10:00'),
    H('h7', 'Christmas Day', 'Country', 'Singapore', '', [], '2025-12-25', '', true, 'Yearly since 2025.', hq, '2025-11-20T10:00:00', 'yearly'),
    H('h8', 'Chinese New Year', 'Country', 'Singapore', '', [], '2027-02-06', '2027-02-08', true, 'Includes the observed day.', hq, '2026-11-30T09:00:00'),
    H('h9', 'Good Friday', 'Country', 'Singapore', '', [], '2027-03-26', '', true, '', hq, '2026-11-30T09:00:00'),
    H('h10', 'Merdeka Day', 'Country', 'Malaysia', '', [], '2026-08-31', '', true, '', hq, '2025-11-20T10:00:00'),
    H('h11', 'Christmas Day', 'Country', 'Malaysia', '', [], '2026-12-25', '', true, '', hq, '2025-11-20T10:00:00', 'yearly'),
    H('h12', 'Chinese New Year', 'Country', 'Malaysia', '', [], '2027-02-06', '2027-02-07', true, '', hq, '2026-11-30T09:00:00'),
    H('h13', 'Small Wonder Founders’ Day', 'Brand', 'Singapore', 'Small Wonder', [], '2027-01-22', '', false, 'Staff day. Not shown to parents.', hq, '2026-12-01T11:00:00'),
    H('h14', 'Agape staff retreat', 'Brand', 'Singapore', 'Agape', [], '2027-01-29', '', true, '', hq, '2026-12-01T11:05:00'),
    H('h15', 'Power maintenance', 'Centre', 'Singapore', 'Small Wonder', ['Small Wonder Tampines'], '2026-12-22', '2026-12-23', true, 'Building power shutdown.', 'Centre Director · Small Wonder Tampines', '2026-12-08T14:00:00'),
    H('h16', 'Water supply works', 'Centre', 'Singapore', 'Small Wonder', ['Small Wonder Bukit Timah'], '2026-12-29', '', true, 'PUB works on the block.', hq, '2026-12-10T16:30:00'),
    H('h18', 'Year-end closure', 'Centre', 'Singapore', 'Small Wonder', ['Small Wonder Bukit Timah'], '2026-12-31', '2027-01-01', true, '', hq, '2026-12-05T10:00:00'),
    H('h19', 'Tampines staff day', 'Centre', 'Singapore', 'Small Wonder', ['Small Wonder Tampines'], '2026-12-24', '', true, 'Centre closed for staff planning.', 'Centre Director · Small Wonder Tampines', '2026-12-12T09:30:00'),
    H('h17', 'Centre anniversary', 'Centre', 'Singapore', 'Learning Vision', ['Learning Vision Woodlands'], '2027-02-15', '', true, '', hq, '2026-12-02T10:00:00')
  ];
  const holidayHistory = [
    { holiday: 'h6', name: 'Deepavali', action: 'Edited', field: 'Name', before: 'Deepavali (Diwali)', after: 'Deepavali', by: hq, at: '2026-10-02T15:10:00' },
    { holiday: 'h6', name: 'Deepavali', action: 'Edited', field: 'Name', before: 'Diwali', after: 'Deepavali (Diwali)', by: hq, at: '2026-09-18T09:40:00' },
    { holiday: 'h6', name: 'Diwali', action: 'Created', field: '', before: '', after: 'Country · Singapore · 08/11/2026–09/11/2026', by: hq, at: '2025-11-20T10:00:00' },
    { holiday: 'h16', name: 'Water supply works', action: 'Edited', field: 'Dates', before: '22/12/2026', after: '29/12/2026', by: hq, at: '2026-12-10T16:30:00' },
    { holiday: 'h16', name: 'Water supply works', action: 'Edited', field: 'Dates', before: '14/12/2026', after: '22/12/2026', by: hq, at: '2026-12-04T10:00:00' },
    { holiday: 'h16', name: 'Water supply works', action: 'Created', field: '', before: '', after: 'Centre · Small Wonder Bukit Timah · 14/12/2026', by: hq, at: '2026-11-28T09:00:00' },
    { holiday: 'h19', name: 'Tampines staff day', action: 'Created', field: '', before: '', after: 'Centre · Small Wonder Tampines · 24/12/2026 · 3 events handled: 1 kept, 1 moved, 1 pending reschedule', by: 'Centre Director · Small Wonder Tampines', at: '2026-12-12T09:30:00' },
    { holiday: 'h15', name: 'Power maintenance', action: 'Created', field: '', before: '', after: 'Centre · Small Wonder Tampines · 22/12/2026–23/12/2026 · 2 slots canceled', by: 'Centre Director · Small Wonder Tampines', at: '2026-12-08T14:00:00' }
  ];
  const ev = (id, kind, title, date, endDate, start, end, centre, _classes, audience, by, extra = {}) => ({ id, kind, title, date, endDate: endDate || date, start, end, allDay: !start, brand: CENTRE_INFO[centre].brand, centre, audience: kind === 'Staff training' ? 'Staff only' : audience, desc: extra.desc || '', status: 'Active', by, ...(extra.more || {}) });
  const cdT = 'Centre Director · Tampines', cdB = 'Centre Director · Bukit Timah', cdA = 'Centre Director · Agape Little Uni';
  const events = [
    // AC-019 / AC-020 example: event A 28/12–30/12 canceled the free visit slots on those days ("Không").
    ev('eA', 'Other', 'Kitchen renovation', '2026-12-28', '2026-12-30', '', '', 'Small Wonder Tampines', [], 'Staff and parents', cdT, { desc: 'Event A in AC-019 / AC-020. Its free visit slots on 28–30 Dec were canceled and stay Canceled.' }),
    // Event B canceled 2 slots; the 10:00 slot that day was canceled by hand (BBA-65). All stay Canceled.
    ev('eB', 'Staff training', 'Staff wellness afternoon', '2026-12-21', '', '13:00', '17:00', 'Small Wonder Tampines', [], 'Staff only', cdT, { desc: 'Its 2 canceled visit slots stay Canceled, even if the event is cancelled (BR-012).' }),
    ev('e1', 'Event', 'K1 birthday celebration – December', day(4), '', '15:00', '16:00', 'Small Wonder Tampines', ['K1 · Sunflowers'], 'Staff and parents', 'Teacher · Tampines', { desc: 'Cake and snacks in class.' }),
    ev('e2', 'Learning journey', 'Botanic Gardens learning journey', day(9), '', '09:00', '12:00', 'Small Wonder Tampines', ['K1 · Sunflowers'], 'Staff and parents', cdT, { desc: 'Bring a hat and water bottle.' }),
    ev('e3', 'Staff training', 'Staff training – first aid refresher', day(1), '', '17:30', '19:00', 'Small Wonder Tampines', [], 'Staff only', cdT),
    ev('e4', 'Staff training', 'Staff development day', day(24), '', '', '', 'Small Wonder Tampines', [], 'Staff only', cdT),
    ev('e5', 'PTC', 'Parent-teacher conferences', day(2), '', '14:00', '18:00', 'Small Wonder Tampines', ['N2 · Sunbeams'], 'Staff and parents', cdT),
    ev('e6', 'Event', 'Christmas craft morning', day(3), '', '09:30', '10:30', 'Small Wonder Bukit Timah', ['K2 · Explorers'], 'Staff and parents', cdB),
    // Tampines staff day (24/12) handled three events: Year-end concert kept, Parent coffee morning moved, Science week assembly kept.
    ev('e11', 'Event', 'Year-end concert', '2026-12-24', '', '10:00', '12:00', 'Small Wonder Tampines', [], 'Staff and parents', cdT, { desc: 'All classes perform in the hall. Kept when the Tampines staff day was created.' }),
    ev('eM', 'Event', 'Parent coffee morning', '2027-01-05', '', '09:00', '10:00', 'Small Wonder Tampines', [], 'Staff and parents', cdT, { more: { movedFrom: { date: '2026-12-24', holidayId: 'h19', holidayName: 'Tampines staff day' } } }),
    ev('eQ', 'Other', 'Science week assembly', '2026-12-24', '', '14:00', '15:00', 'Small Wonder Tampines', [], 'Staff and parents', cdT),
    ev('e13', 'PTC', 'K2 progress meetings', day(15), '', '13:00', '17:00', 'Small Wonder Bukit Timah', ['K2 · Explorers'], 'Staff and parents', cdB),
    ev('e14', 'Learning journey', 'Science Centre visit', day(22), '', '09:00', '12:30', 'Agape Little Uni', ['K1 · Doves'], 'Staff and parents', cdA),
    ev('e15', 'Staff training', 'Curriculum planning', day(8), '', '16:00', '18:00', 'Agape Little Uni', [], 'Staff only', cdA),
    ev('e16', 'Event', 'N1 snack-making morning', day(-4), '', '10:00', '11:00', 'Small Wonder Tampines', ['N1 · Bumblebees'], 'Staff and parents', 'Teacher · Tampines'),
    ev('e17', 'Event', 'Sports day', day(16), '', '08:30', '11:30', 'Small Wonder Tampines', [], 'Staff and parents', cdT, { more: { status: 'Cancelled', cancelReason: 'Field booking withdrawn by the town council.', cancelledBy: cdT, cancelledAt: stamp(iso(addDays(TODAY, -2))) } }),
    ev('e18', 'Learning journey', 'Library visit', day(-12), '', '09:30', '11:00', 'Small Wonder Bukit Timah', ['N2 · Rainbows'], 'Staff and parents', cdB),
    ev('e19', 'Event', 'Chinese New Year celebration', day(52), '', '09:30', '11:30', 'Agape Little Uni', [], 'Staff and parents', cdA),
    ev('e20', 'Staff training', 'Staff training – child safeguarding', day(23), '', '17:30', '19:00', 'Small Wonder Bukit Timah', [], 'Staff only', cdB),
    ev('e21', 'Other', 'Photographer visit', day(11), '', '09:00', '12:00', 'Learning Vision Woodlands', [], 'Staff and parents', 'Centre Director · Learning Vision Woodlands')
  ];
  const handled = (id, ev, title, kind, action, newDate, status) => ({ id, holidayId: 'h19', holidayName: 'Tampines staff day', eventId: ev, title, kind, centre: 'Small Wonder Tampines', oldDate: '2026-12-24', oldEnd: '2026-12-24', action, newDate, status, by: 'Centre Director · Small Wonder Tampines', at: '2026-12-12T09:30:00' });
  const affected = [handled('a1', 'e11', 'Year-end concert', 'Event', 'Keep', '', 'Kept'), handled('a2', 'eM', 'Parent coffee morning', 'Event', 'Move', '2027-01-05', 'Moved'), handled('a3', 'eQ', 'Science week assembly', 'Other', 'Keep', '', 'Kept')];
  const db = { holidays, holidayHistory, affected, importLog: [], events, slots: {}, kept: {}, slotHistory: [], visits: [], trials: [], opendays: [], history: [], next: 200 };
  const slotAt = (centre, date, start) => baseSlots(date).find(s => s.centre === centre && s.start === start) || SCHEDULES.filter(x => x.centre === centre).flatMap(x => x.times.filter(t => t[0] === start).map(t => ({ id: 'slot|' + centre + '|' + date + '|' + start, scheduleId: x.id, centre, date, start, end: t[1], type: t[2], host: x.host })))[0];
  const cancel = (centre, date, start, cause, by, at) => { const s = slotAt(centre, date, start); db.slots[s.id] = { ...slotSnapshot(s), status: 'Canceled', cause, by, at }; };
  const A = { kind: 'event', id: 'eA', name: 'Kitchen renovation' }, B = { kind: 'event', id: 'eB', name: 'Staff wellness afternoon' };
  ['2026-12-28', '2026-12-29', '2026-12-30'].forEach(d => slotsOn(db, d).filter(s => s.centre === 'Small Wonder Tampines' && s.status === 'Available').forEach(s => cancel(s.centre, d, s.start, A, cdT, '2026-12-11T10:00:00')));
  cancel('Small Wonder Tampines', '2026-12-21', '11:00', B, cdT, '2026-12-09T09:00:00');
  cancel('Small Wonder Tampines', '2026-12-21', '14:00', B, cdT, '2026-12-09T09:00:00');
  cancel('Small Wonder Tampines', '2026-12-21', '10:00', { kind: 'manual', id: 'BBA-65', name: 'manual cancel (BBA-65)' }, 'Rachel Goh', '2026-12-07T08:30:00');
  const P = { kind: 'holiday', id: 'h15', name: 'Power maintenance' }, W = { kind: 'holiday', id: 'h16', name: 'Water supply works' };
  cancel('Small Wonder Tampines', '2026-12-22', '10:00', P, 'Centre Director · Small Wonder Tampines', '2026-12-08T14:00:00');
  cancel('Small Wonder Tampines', '2026-12-22', '11:00', P, 'Centre Director · Small Wonder Tampines', '2026-12-08T14:00:00');
  // Water supply works first covered 14/12, then 22/12, now 29/12; slots it canceled on the earlier dates were never restored.
  cancel('Small Wonder Bukit Timah', '2026-12-14', '10:30', W, hq, '2026-11-28T09:00:00');
  cancel('Small Wonder Bukit Timah', '2026-12-22', '09:00', W, hq, '2026-12-04T10:00:00');
  cancel('Small Wonder Bukit Timah', '2026-12-29', '10:30', W, hq, '2026-12-10T16:30:00');
  cancel('Small Wonder Bukit Timah', '2026-12-29', '14:30', W, hq, '2026-12-10T16:30:00');
  for (const [id, o] of Object.entries(db.slots)) db.slotHistory.push({ slot: id, action: 'Canceled', note: 'Canceled by ' + o.cause.kind + ' ' + o.cause.name, by: o.by, at: o.at });
  // Visits fill free slots from 3 weeks ago to 5 weeks ahead within capacity.
  const PARENTS = ['Rachel Tan', 'Grace Lee', 'Jason Ong', 'Priya Menon', 'Daniel Wong', 'Melissa Koh', 'Kelvin Ng', 'Joanne Lim', 'Farah Rahman', 'Ivy Chua', 'Marcus Goh', 'Sarah Teo', 'Nurul Aziz', 'Amanda Lee', 'Victor Sim', 'Hui Min Ong'];
  let n = 1;
  for (let i = -21; i <= 35; i++) {
    const date = day(i);
    for (const s of slotsOn(db, date)) {
      if (s.status !== 'Available' || s.excluded || db.slots[s.id]) continue;
      const h = hash(s.id) % 7, count = h === 0 ? s.cap : h === 1 || h === 2 ? 1 : 0;
      for (let k = 0; k < count; k++) {
        db.visits.push({ id: 'v' + n, slot: s.id, type: s.type, date, start: s.start, end: s.end, centre: s.centre, host: s.host, parent: PARENTS[(n * 5) % PARENTS.length], enquiry: 'E-' + (2200 + n), status: 'Confirmed' });
        n++;
      }
    }
  }
  db.trials = [
    ['Small Wonder Tampines', 'K1 · Sunflowers', 'Ms Wong (Principal)', 1, '09:30', '11:30', 'Noah Lee (E-2210)'], ['Small Wonder Tampines', 'N2 · Sunbeams', 'Ms Wong (Principal)', 7, '09:00', '11:00', 'Arjun Menon (E-2244)'],
    ['Small Wonder Bukit Timah', 'K2 · Explorers', 'Mr Lee (Principal)', 2, '09:00', '11:00', 'Nora Lee (E-2211)'], ['Small Wonder Bukit Timah', 'N2 · Rainbows', 'Mr Lee (Principal)', 16, '09:30', '11:30', 'Lucas Sim (E-2261)'],
    ['Agape Little Uni', 'K1 · Doves', 'Mrs Tan (Principal)', 3, '09:00', '11:00', 'Aisyah Aziz (E-2270)'], ['Small Wonder Tampines', 'N1 · Bumblebees', 'Ms Wong (Principal)', -5, '09:30', '11:30', 'Max Teo (E-2190)']
  ].map(([centre, klass, host, off, start, end, enquiry], i) => ({ id: 't' + i, date: day(off), start, end, centre, klass, host, enquiry, status: off < 0 ? 'Attended' : 'Scheduled' }));
  db.opendays = [
    ['Small Wonder Tampines', 'December Open Day', -9, ['Rachel Goh', 'Ms Wong (Principal)'], 14], ['Small Wonder Tampines', 'January Open Day', 33, ['Rachel Goh', 'Ms Wong (Principal)'], 6],
    ['Small Wonder Bukit Timah', 'Year-end Open Day', 5, ['Kumar Sela', 'Mr Lee (Principal)'], 9], ['Agape Little Uni', 'Agape Open Morning', 12, ['Siti Rahim', 'Mrs Tan (Principal)'], 7]
  ].map(([centre, title, off, host, registered], i) => ({ id: 'o' + i, date: day(off), start: '09:30', end: '12:30', centre, title, host, registered }));
  const ago = n => addDays(TODAY, n).toISOString();
  db.history = [
    { action: 'Moved by holiday', item: 'Event · Parent coffee morning', centre: 'Small Wonder Tampines', by: 'Centre Director · Small Wonder Tampines', at: '2026-12-12T09:30:00', details: 'Moved from 24/12/2026 to 05/01/2027 by holiday Tampines staff day' },
    { action: 'Kept on holiday', item: 'Other · Science week assembly', centre: 'Small Wonder Tampines', by: 'Centre Director · Small Wonder Tampines', at: '2026-12-12T09:30:00', details: '24/12/2026 · holiday Tampines staff day' },
    { action: 'Cancelled event', item: 'Event · Sports day', centre: 'Small Wonder Tampines', by: cdT, at: ago(-2), details: 'Field booking withdrawn by the town council.' },
    { action: 'Edited event', item: 'Parent-teacher conferences', centre: 'Small Wonder Tampines', by: cdT, at: ago(-3), details: 'Time 13:00–17:00 → 14:00–18:00' },
    { action: 'Canceled visit slots', item: 'Staff training · Staff wellness afternoon', centre: 'Small Wonder Tampines', by: cdT, at: '2026-12-09T09:00:00', details: '2 slots on 21/12/2026 (11:00, 14:00). Slot creator and event creator notified.' },
    { action: 'Canceled visit slots', item: 'Other · Kitchen renovation', centre: 'Small Wonder Tampines', by: cdT, at: '2026-12-11T10:00:00', details: 'Free slots on 28/12, 29/12, 30/12. Slot creator and event creator notified.' },
    { action: 'Added event', item: 'Event · K1 birthday celebration – December', centre: 'Small Wonder Tampines', by: 'Teacher · Tampines', at: ago(-6), details: 'Staff and parents' }
  ];
  return db;
}
// Holiday comes first: a booking still active on a holiday of its centre (data saved before this rule) is cancelled on load.
function enforceHolidays(db) {
  const late = Object.entries(BOOKING_KINDS).flatMap(([kind, key]) => db[key].filter(b => bookingActive(b) && b.date >= TODAY_ISO).map(b => ({ ...b, kind, hol: holidaysOn(db, b.centre, b.date)[0] }))).filter(b => b.hol);
  for (const b of late) cancelBookings(db, [b], { id: b.hol.id, name: b.hol.name }, 'System');
  if (late.length) saveCal(db);
  return db;
}
const loadCal = () => {
  const data = store(CAL_KEY, calendarSeed());
  addReviewExamples(data);
  // Keep records from pre-update browsers visible on their original dates.
  for (const e of data.events) {
    if (!e.host) e.host=e.by;
    if (e.status!=='Pending reschedule')continue;
    e.status='Active';delete e.pending;
    for(const r of data.affected||[])if(r.eventId===e.id&&r.status==='Pending'){
      r.status='Kept';r.action='Keep';
    }
  }
  return enforceHolidays(data);
};
const saveCal = db => save(CAL_KEY, db);

// Add examples to existing browsers as well as new ones, without replacing saved edits.
function addReviewExamples(db) {
  if (db.reviewExamples) return db;
  const date = n => iso(addDays(monday(TODAY), n));
  const available = (centre, n) => {
    while (holidaysOn(db, centre, date(n)).length || [0,6].includes(parse(date(n)).getDay())) n++;
    return date(n);
  };
  // Keep these closures clear of existing events, bookings and user-defined holidays.
  const closures = [
    ['Learning Vision planning day',3,'2026-12-18',1,false],
    ['Agape centre maintenance',2,'2026-12-22',2,true],
    ['Annual staff retreat',4,'2027-01-14',1,false],
    ['Tampines facilities upgrade',0,'2027-02-18',2,true],
    ['Bukit Timah staff conference',1,'2027-03-15',1,false],
    ['Learning Vision training day',3,'2027-04-16',1,false],
    ['Agape mid-year break',2,'2027-06-10',2,true],
    ['Tampines centre anniversary',0,'2027-09-03',1,true]
  ];
  closures.forEach(([name,index,from,length,show],i)=>{
    const centre=ALL_CENTRES[index], to=iso(addDays(parse(from),length-1));
    if(daysIn(from,to).some(day=>holidaysOn(db,centre,day).length ||
      db.events.some(e=>e.centre===centre && e.date<=day && e.endDate>=day) ||
      Object.values(BOOKING_KINDS).some(key=>db[key].some(b=>b.centre===centre && b.date===day)))) return;
    db.holidays.push({id:'demo-closure-'+i,name,level:'Centre',...CENTRE_INFO[centre],centres:[centre],
      from,to,show,repeat:'once',note:'Demo centre closure',createdBy:'HQ Admin',updatedBy:'HQ Admin',updatedAt:'2026-12-10T10:00:00'});
  });
  const examples = [
    [-7,0,'Event','Family reading circle','08:15','09:00'],
    [-3,1,'PTC','K1 family consultations','16:00','17:30'],
    [0,1,'Staff training','New staff orientation','08:00','09:30'],
    [1,0,'Learning journey','Community garden walk','09:15','11:30'],
    [2,1,'Other','Class photographs','11:30','12:15'],
    [3,0,'Event','Family music workshop','16:45','18:00'],
    [4,3,'Learning journey','Aquarium visit','08:30','12:00'],
    [7,4,'PTC','Parent welcome sessions','16:15','17:15'],
    [8,1,'Learning journey','Local library tour','08:30','10:15'],
    [9,2,'Staff training','Classroom safety workshop','16:00','17:30'],
    [11,1,'Event','Puppet theatre','15:00','16:00'],
    [14,0,'Other','Playground inspection','08:00','09:00'],
    [17,1,'PTC','Nursery check-in','13:00','14:00'],
    [21,3,'Event','Family sports morning','08:00','10:00'],
    [25,4,'Staff training','Team planning','15:00','17:00'],
    [29,0,'Learning journey','Art museum visit','09:00','12:30']
  ];
  examples.forEach(([offset,index,kind,title,start,end], i) => {
    const centre = ALL_CENTRES[index], day = available(centre,offset);
    db.events.push({id:'demo-event-'+i, centre, brand:CENTRE_INFO[centre].brand, kind, title, date:day, endDate:day,
      start,end,allDay:false,status:'Active',desc:'',audience:kind==='Staff training'?'Staff only':'Staff and parents',by:'Centre Director · '+centre});
  });
  for (const [i,centre] of ALL_CENTRES.entries()) {
    const hosts = Object.keys(HOSTS).filter(h => HOSTS[h] === centre);
    const day = available(centre, [3,1,9,15,24][i]);
    db.trials.push({id:'demo-trial-'+i, centre, date:day, start:'12:30',end:'13:30',host:hosts.at(-1),klass:'N2 · Rainbows',
      enquiry:['Nina Lim','Kai Lee','Jo Tan','Arya Sim','Min Lau'][i]+' (E-24'+i+'0)',status:day<TODAY_ISO?'Attended':'Scheduled'});
    let off = [5,12,19,26,33][i];
    while (holidaysOn(db,centre,date(off)).length || db.opendays.some(o=>o.centre===centre && o.date===date(off))) off+=7;
    db.opendays.push({id:'demo-open-'+i,centre,date:date(off),start:'09:00',end:'11:30',host:hosts,title:'Open day · '+centre,registered:5+i*2});
  }
  db.reviewExamples = true;
  return db;
}

// The original seed reserves e/h IDs below 200. Imports share the same sequence.
function cleanCalendar(data) {
  const test = id => /^[eh]\d+$/.test(id) && +id.slice(1) >= 200;
  const removed = data.events.filter(e=>test(e.id)).length + data.holidays.filter(h=>test(h.id)).length;
  data.events = data.events.filter(e=>!test(e.id));
  data.holidays = data.holidays.filter(h=>!test(h.id));
  // Undo effects of test holidays in reverse order, retaining unrelated edits.
  for (const r of [...data.affected].reverse()) {
    if (!test(r.holidayId)) continue;
    const ev = data.events.find(e=>e.id===r.eventId);
    if (!ev) continue;
    const before = r.beforeEvent || {};
    if (ev.pending?.holidayId === r.holidayId) {
      ev.status='Active'; delete ev.pending;
    }
    if (r.status==='Cancelled' && ev.cancelledAt===r.at) {
      ev.status='Active'; delete ev.cancelledAt; delete ev.cancelledBy; delete ev.cancelReason;
    }
    if (ev.movedFrom?.holidayId===r.holidayId) {
      if (ev.date===r.newDate) { ev.date=r.oldDate; ev.endDate=r.oldEnd; }
      if (before.movedFrom) ev.movedFrom=before.movedFrom; else delete ev.movedFrom;
    }
  }
  data.affected=data.affected.filter(r=>!test(r.holidayId) && !test(r.eventId));
  for (const [k,v] of Object.entries(data.kept)) if(test(v)) delete data.kept[k];
  for (const [k,v] of Object.entries(data.slots)) if(test(v.cause?.id)||test(v.cause?.holidayId)) delete data.slots[k];
  for (const key of Object.values(BOOKING_KINDS)) for (const b of data[key]) if(test(b.cause?.id)) {
    if(key==='opendays') delete b.status; else b.status=key==='visits'?'Confirmed':'Scheduled';
    delete b.cause; delete b.cancelledBy; delete b.cancelledAt; delete b.cancelReason;
  }
  return removed;
}
