const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const script = name => readFileSync(require.resolve('../sprint6/' + name + '.js'), 'utf8');
const {Academic, attendanceDays, attendanceTotals} = new Function(
  script('academic-data') + '\n' + script('child-attendance') +
  '\nreturn {Academic, attendanceDays, attendanceTotals};'
)();
const day = (date, status = 'Present') => ({date, status});
const years = [{terms: [{from:'2026-09-14', to:'2026-12-18'}, {from:'2027-01-04', to:'2027-03-13'}]}];

test('Attendance counts valid dates once, including check-ins without check-out', () => {
  const child = {breaks:[['2026-12-08','2026-12-09']], days:[
    day('2026-09-12'), day('2026-09-14'), day('2026-11-30'),
    day('2026-12-01'), day('2026-12-01'), day('2026-12-02','On leave'),
    {...day('2026-12-03'), void:{}}, day('2026-12-04','Absent'),
    day('2026-12-08'), day('2026-12-09','Absent'), {...day('2026-12-18'),in:'08:10',out:''},
    day('2026-12-19')
  ]};
  const today = '2026-12-18';
  const totals = attendanceTotals(attendanceDays(child,today),years,today);
  assert.deepEqual(totals,{month:2,term:4,period:years[0].terms[0],absences:1});
});

test('A break keeps the previous term separate from the month, then switches on opening day', () => {
  const days = [day('2026-12-18'),day('2026-12-21'),day('2027-01-04')];
  const count = date => attendanceTotals(attendanceDays({days},date),years,date);
  assert.deepEqual(count('2026-12-22'),{month:2,term:1,period:years[0].terms[0],absences:0});
  assert.deepEqual(count('2027-01-04'),{month:1,term:1,period:years[0].terms[1],absences:0});
});

test('No attendance displays zero counts, with a dash for an unconfigured term', () => {
  const today='2026-12-22', days=attendanceDays({},today);
  assert.equal(attendanceTotals(days,years,today).term,0);
  assert.deepEqual(attendanceTotals(days,[],today),{month:0,term:null,period:undefined,absences:0});
});

test('Small Wonder Singapore and Malaysia use separate academic calendars', () => {
  const days = [day('2026-08-03'),day('2026-12-21')];
  const term = (centre, country) => attendanceTotals(days,Academic.yearsOf('Small Wonder',centre,country),'2026-12-22').term;
  assert.equal(term('Small Wonder Tampines','Singapore'),0);
  assert.equal(term('Small Wonder Kuala Lumpur','Malaysia'),2);
});
