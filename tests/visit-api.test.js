// FRS BBA-167 visit booking API: every acceptance scenario passes on a fresh calendar.
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const src = f => readFileSync(require.resolve('../sprint6/' + f), 'utf8');
const ctx = vm.createContext({structuredClone, console});
vm.runInContext(`const clone=x=>structuredClone(x);const store=(k,s)=>clone(s);const save=()=>{};const esc=String;`, ctx);
for (const f of ['calendar-data.js', 'crm-data.js', 'visit-api.js', 'visit-api-scenarios.js']) vm.runInContext(src(f), ctx);
const m = vm.runInContext('({VISIT_API_SCENARIOS, runScenario, calendarSeed, apiBook, apiGetSlots, crmSeed})', ctx);
const cal = m.calendarSeed();
for (const sc of m.VISIT_API_SCENARIOS) {
  test(sc.id + ' ' + sc.title, () => {
    const r = m.runScenario(sc, cal);
    assert.ok(r.pass, r.checks.filter(c => !c.ok).map(c => c.label + ' [' + c.detail + ']').join('; '));
  });
}
test('Scenarios never change the base data', () => {
  const before = JSON.stringify(cal);
  m.runScenario(m.VISIT_API_SCENARIOS[4], cal);
  assert.equal(JSON.stringify(cal), before);
});
