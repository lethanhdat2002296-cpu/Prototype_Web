// FRS BBA-167 visit booking API: every acceptance scenario passes on a fresh calendar.
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const src = f => readFileSync(require.resolve('../sprint6/' + f), 'utf8');
const ctx = vm.createContext({structuredClone, console, crypto:require('node:crypto')});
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

const {sandbox,pickSlot,booking,publicSlotId,commitDemo} = vm.runInContext(
  '({sandbox,pickSlot,booking,publicSlotId,commitDemo})',ctx);
const centre = 'Small Wonder Tampines';
test('A website booking saves the relationship only on a new contact–lead link',()=>{
  const state=sandbox(cal), slot=pickSlot(state,centre);
  const first=m.apiBook(state,booking(slot,{parent:{relation:'Father'}}));
  assert.equal(first.status,201);
  const {contactId,leadId}=first.crm.lastBooking;
  const linked=r=>r.contactId===contactId && r.leadId===leadId;
  assert.equal(first.crm.relationships.find(linked).relation,'Father');
  const next=m.apiBook(first,booking(pickSlot(first,centre),{parent:{relation:'Guardian'}}));
  assert.equal(next.status,201);
  assert.equal(next.crm.lastBooking.contactId,contactId);
  assert.equal(next.crm.lastBooking.leadId,leadId);
  assert.equal(next.crm.relationships.filter(linked).length,1);
  assert.equal(next.crm.relationships.find(linked).relation,'Father');
});
test('Invalid console types and malformed phone numbers never mutate the calendar', () => {
  const state=sandbox(cal), slot=pickSlot(state,centre), count=state.cal.visits.length;
  for(const patch of [{parent:{fullName:42}},{child:{firstName:['Anna']}},{parent:{phone:'abc+6581112222'}},{notes:{}}]){
    const r=m.apiBook(state,booking(slot,patch));
    assert.equal(r.status,400);
    assert.equal(r.cal.visits.length,count);
  }
});
test('A holiday or cancellation after GET prevents the stale booking', () => {
  for(const reason of ['holiday','cancellation']){
    const state=sandbox(cal), slot=pickSlot(state,centre);
    const listed=()=>m.apiGetSlots(state,{centre:'TAM'}).body.slots.some(s=>s.slotId===publicSlotId(slot));
    assert.ok(listed());
    if(reason==='holiday')state.cal.holidays.push({from:slot.date,to:slot.date,countries:['Singapore']});
    else state.cal.slots[slot.id]={status:'Canceled'};
    assert.equal(listed(),false);
    assert.equal(m.apiBook(state,booking(slot)).status,409);
  }
});
test('A failed calendar write restores both demo stores',()=>{
  const before=new Map([['s6-crm-v1','original CRM'],['s6-calendar-v7','original calendar']]);
  const data=new Map(before);
  ctx.localStorage={getItem:key=>data.get(key),setItem(key,value){
    if(key==='s6-calendar-v7')throw Error('quota');
    data.set(key,value);
  }};
  try{
    assert.throws(()=>commitDemo(m.crmSeed(),cal),/quota/);
    assert.deepEqual(data,before);
  } finally {delete ctx.localStorage}
});
