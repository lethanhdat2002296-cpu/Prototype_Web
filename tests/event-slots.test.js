const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const vm = require('node:vm');
const source = readFileSync(require.resolve('../sprint6/calendar-data.js'),'utf8');
const model = vm.runInNewContext(source + `
  ({baseSlots, eventSlots, cancelSlots, iso, monday, addDays, TODAY})`);
const centre='Small Wonder Tampines';
const date=model.iso(model.addDays(model.monday(model.TODAY),70));
const event={centre,date,endDate:date,start:'10:30',end:'11:15'};
function setup() {
  const slots={};
  for(const s of model.baseSlots(date))slots[s.id]={...s,status:'Available'};
  return {slots,visits:[],holidays:[],slotHistory:[]};
}
test('Partial overlap counts, but touching start or end boundaries does not',()=>{
  const db=setup();
  const affected=model.eventSlots(db,event);
  assert.deepEqual(Array.from(affected,s=>s.start),['10:00','11:00']);
  assert.ok(affected.every(s=>s.centre===centre));
  assert.equal(model.eventSlots(db,{...event,start:'10:45',end:'11:00'}).length,0);
});
test('A multiday edit never reopens cancelled slots or cancels visits',()=>{
  const db=setup();
  const [a,b]=model.eventSlots(db,event);
  db.slots[b.id].status='Pending approve';
  assert.equal(model.eventSlots(db,event).length,1);
  db.visits.push({slot:a.id,status:'Confirmed'});
  model.cancelSlots(db,[a],{kind:'event',id:'e1',name:'Demo'},'HQ Admin');
  assert.equal(db.slots[a.id].cause.id,'e1');
  assert.equal(db.visits[0].status,'Confirmed');
  const endDate=model.iso(model.addDays(new Date(date+'T00:00:00'),1));
  const next=model.eventSlots(db,{...event,endDate});
  assert.ok(next.every(s=>s.id!==a.id&&s.id!==b.id));
  assert.equal(db.slots[a.id].status,'Canceled');
});
