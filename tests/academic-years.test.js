const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const A = new Function(fs.readFileSync(require.resolve('../sprint6/academic-data.js'), 'utf8') + '\nreturn Academic;')();
const hours = [{ name: 'Full day', days: [1, 2, 3, 4, 5], start: '07:00', end: '19:00' }];
const year = (over = {}) => ({ id: 'y1', name: '2026', country: 'Singapore', brand: 'Small Wonder', centre: '', from: '2026-01-01', to: '2026-12-31',
  terms: A.split('2026-01-01', '2026-12-31', 4).map((t, i) => ({ ...t, id: 't' + i, hours })), ...over });
const code = e => e?.[0];

test('a 12-month year splits into four 3-month terms', () => {
  assert.deepEqual(A.split('2026-01-01', '2026-12-31', 4).map(t => [t.from, t.to]), [['2026-01-01', '2026-03-31'], ['2026-04-01', '2026-06-30'], ['2026-07-01', '2026-09-30'], ['2026-10-01', '2026-12-31']]);
});
test('any split covers the year without gaps or overlaps', () => {
  for (const [from, to, n] of [['2026-01-05', '2026-12-18', 4], ['2026-01-31', '2027-01-30', 12], ['2026-01-01', '2026-12-31', 5], ['2026-01-01', '2026-01-03', 3]]) {
    const list = A.split(from, to, n);
    assert.equal(list.length, n); assert.equal(list[0].from, from); assert.equal(list.at(-1).to, to);
    list.forEach((t, i) => { assert.ok(t.from <= t.to); if (i) assert.equal(t.from, A.addDays(list[i - 1].to, 1)); });
  }
  assert.deepEqual(A.split('2026-01-01', '2026-01-02', 4), []);
});
test('status and lock follow the date, including the boundary days', () => {
  const y = year();
  assert.equal(A.status(y, '2025-12-31'), 'Upcoming'); assert.equal(A.status(y, '2026-01-01'), 'Ongoing');
  assert.equal(A.status(y, '2026-12-31'), 'Ongoing'); assert.equal(A.status(y, '2027-01-01'), 'Completed');
  assert.equal(A.locked(y, y.terms[0], '2026-03-30'), false); assert.equal(A.locked(y, y.terms[0], '2026-03-31'), true);
});
test('years overlap only within the same Country, Brand and Centre', () => {
  const next = year({ id: '', from: '2026-12-31', to: '2027-06-30', terms: [] });
  assert.equal(code(A.yearErrors(next, [year()], '2026-01-01').from), 'yearOverlap');
  assert.deepEqual(A.yearErrors({ ...next, centre: 'Small Wonder Bukit Timah' }, [year()], '2026-01-01'), {});
  assert.deepEqual(A.yearErrors({ ...next, from: '2027-01-01' }, [year()], '2026-01-01'), {});
});
test('changing the year moves the outer terms, but never a locked one', () => {
  const old = year(), today = '2026-08-01';
  const longer = { ...old, to: '2027-01-15' };
  assert.equal(A.fitTerms(old, longer).at(-1).to, '2027-01-15'); assert.deepEqual(A.yearErrors(longer, [old], today, old), {});
  assert.equal(code(A.yearErrors({ ...old, to: '2026-09-15' }, [old], today, old).to), 'termOutside');
  const ended = year({ terms: [{ ...old.terms[0], to: '2026-12-31', from: '2026-01-01' }] });
  assert.equal(code(A.yearErrors({ ...ended, to: '2027-01-05' }, [ended], '2026-12-31', ended).to), 'termOutside');
});
test('terms stay inside the year, unique and apart', () => {
  const y = year({ terms: year().terms.slice(0, 2) }), t = over => A.termErrors({ id: '', name: 'Term 3', from: '2026-07-01', to: '2026-09-30', ...over }, y, '2026-05-01');
  assert.deepEqual(t(), {});
  assert.equal(code(t({ name: ' term 1 ' }).name), 'duplicate'); assert.equal(code(t({ from: '2026-06-30' }).from), 'termOverlap');
  assert.equal(code(t({ to: '2027-01-01' }).to), 'outside'); assert.equal(code(t({ to: '2026-06-30' }).to), 'order');
  assert.equal(code(A.termErrors({ id: '', name: 'X', from: '2026-07-01', to: '2026-07-31' }, y, '2026-07-31').to), 'ended');
  assert.equal(A.gap(y), 'end'); assert.equal(A.gap(year()), ''); assert.equal(A.gap(year({ terms: [] })), 'none');
});
test('school hours need a name, a day and a valid time', () => {
  const h = over => code(A.hourErrors([{ ...hours[0], ...over }])[0]);
  assert.equal(h({}), undefined); assert.equal(h({ name: ' ' }), 'sessionName'); assert.equal(h({ days: [] }), 'noDays');
  assert.equal(h({ start: '' }), 'noTime'); assert.equal(h({ end: '07:00' }), 'timeOrder'); assert.equal(code(A.hourErrors([]).all), 'noHours');
  assert.equal(code(A.hourErrors([hours[0], { ...hours[0], days: [5, 6] }])[1]), 'sessionTwice');
  assert.deepEqual(A.hourErrors([hours[0], { ...hours[0], days: [6], end: '12:00' }, { ...hours[0], name: 'Half day AM' }]), {});
});
test('school days skip closed weekdays and public holidays', () => {
  const t = { from: '2026-05-01', to: '2026-05-10', hours };
  assert.deepEqual(A.schoolDays(t, [{ from: '2026-05-01', to: '2026-05-03' }]), { days: 5, off: 1 });
});
test('a centre year replaces only the brand years it overlaps', () => {
  const own = year({ id: 'y2', centre: 'B' }), next = year({ id: 'y3', from: '2027-01-01', to: '2027-12-31' }), info = { country: 'Singapore', brand: 'Small Wonder' };
  assert.deepEqual(A.forCentre([next, year(), own], 'B', info).map(y => y.id), ['y2', 'y3']);
  assert.deepEqual(A.forCentre([next, year(), own], 'A', info).map(y => y.id), ['y1', 'y3']);
  assert.deepEqual([2026, 2027, 2028].map(n => A.inYear(next, n)), [false, true, false]);
});
test('a chosen year survives renaming and moves to the centre year', () => {
  const y = year({ name: 'AY 2026' });
  assert.equal(A.pickYear([y], 'y1', '2026').id, 'y1'); assert.equal(A.pickYear([y], undefined, '2026').id, 'y1');
  assert.equal(A.pickYear([], undefined, '2026'), null);
  // Without storage the samples apply: the brand 2027 year is replaced by Bukit Timah's own.
  const brand = A.yearsOf('Small Wonder', 'Tampines').at(-1), own = A.yearsOf('Small Wonder', 'Bukit Timah');
  assert.equal(brand.centre, ''); assert.equal(A.pickYear(own, brand.id, brand.name).centre, 'Small Wonder Bukit Timah');
});
test('saved period data follows its term, not a reused name', () => {
  const records = { t1: { released: true, label: 'Term 1' } };
  assert.equal(A.savedFor(records, 't1', 'Autumn', ['t1', 't2']).released, true);
  assert.equal(A.savedFor(records, 't2', 'Term 1', ['t1', 't2']), undefined);
  assert.equal(A.savedFor(records, 't9', 'Term 1', ['t9']).released, true);
  assert.equal(A.savedFor({ 'a|t1': records.t1 }, 't9', 'Term 1', ['t9'], 'b|'), undefined);
  const moved = A.byTermId({ 'sunbeams|Term 3 · 2026': { cells: {} }, 'Half-year 1': {} }, 'Small Wonder', /^(\w+\|)(Term \d) · 2026$/);
  const id = A.seed().years.find(y => y.name === '2026' && y.country === 'Singapore' && y.brand === 'Small Wonder').terms[2].id;
  assert.deepEqual(Object.keys(moved), ['sunbeams|' + id, 'Half-year 1']); assert.equal(moved['sunbeams|' + id].label, 'Term 3 · 2026');
});
test('sample years are valid and both screens read the shared terms', () => {
  const db = A.seed(2026);
  for (const y of db.years) {
    assert.deepEqual(A.yearErrors(y, db.years, '2025-01-01'), {}, y.id);
    for (const t of y.terms) { assert.deepEqual(A.termErrors(t, y, '2025-01-01'), {}, t.id); assert.deepEqual(A.hourErrors(t.hours), {}); }
  }
  for (const file of ['index', 'release-calendar', 'progress-reports']) {
    const html = fs.readFileSync(require.resolve('../' + file + '.html'), 'utf8');
    assert.ok(html.includes('sprint6/academic-data.js'), file); assert.ok(!html.includes('2026-03-13'), file + ' keeps its own term dates');
  }
});
test('typed dates and times must be real', () => {
  assert.equal(code(A.yearErrors(year({ from: '31/02/2026' }), [], '2026-01-01').from), 'date');
  assert.equal(code(A.yearErrors(year({ from: '2026-02-31' }), [], '2026-01-01').from), 'date');
  assert.equal(code(A.hourErrors([{ ...hours[0], end: '25:00' }])[0]), 'noTime');
});
