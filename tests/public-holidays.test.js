const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const vm = require('node:vm');
const source = readFileSync(require.resolve('../sprint6/calendar-data.js'),'utf8');
const model = vm.runInNewContext(source + `
  ({baseSlots, slotsOn, calendarSeed, upgradeHolidays, publicImpact, applyPublicHoliday,
    holidaysOn, overlap, TODAY_ISO, iso, monday, addDays, TODAY})`);
const date = model.iso(model.addDays(model.monday(model.TODAY), 71)); // Tuesday
const holiday = {id:'h301',name:'Test day',countries:['Singapore'],from:date,to:date};
function setup(){
  const db = model.calendarSeed();
  db.holidays = [];
  db.slots = {};
  db.visits = [];
  return db;
}

test('A shared country and even one shared day count as overlap', () => {
  const a={countries:['Malaysia','Singapore'],from:'2027-02-17',to:'2027-02-18'};
  const b={countries:['Malaysia'],from:'2027-02-18',to:'2027-02-19'};
  assert.ok(model.overlap(a,b));
  assert.ok(!model.overlap({...a,countries:['Singapore']},b));
  assert.ok(!model.overlap({...a,to:'2027-02-17'},b));
});

test('Preview deduplicates booked slots, ignores pending/canceled and preserves overlapping events', () => {
  const db=setup();
  const [available,booked,pending,canceled]=model.baseSlots(date).filter(s=>s.centre==='Small Wonder Tampines');
  for(const [i,s] of [available,booked,pending,canceled].entries()){
    db.slots[s.id]={...s,status:['Available','Booked','Pending approve','Canceled'][i]};
  }
  db.visits=[booked,booked,pending].map((s,i)=>({...s,slot:s.id,id:'v'+i,status:'Confirmed'}));
  db.events=[{centre:booked.centre,id:'multi',date:'2020-01-01',endDate:date,status:'Active'},
    {centre:booked.centre,id:'canceled',date,status:'Cancelled'},
    {centre:'Small Wonder Kuala Lumpur',id:'outside',date,status:'Active'}];
  const before=JSON.stringify(db);
  const {slots,events}=model.publicImpact(db,[holiday,{...holiday,id:'h302'}]);
  assert.equal(JSON.stringify(db),before);
  assert.deepEqual(Array.from(events,e=>e.id),['multi']);
  assert.deepEqual(Array.from(slots.filter(s=>s.centre===booked.centre),s=>s.id),[available.id,booked.id]);
  assert.ok(slots.every(s=>s.holidayId===holiday.id));
  db.holidays.push(holiday);
  const log=model.applyPublicHoliday(db,holiday,slots,'HQ Admin','2026-12-17');
  assert.equal(log.visitIds.length,2);
  db.holidays=[];
  for(const s of [available,booked])assert.equal(db.slots[s.id].status,'Canceled');
  assert.equal(db.slots[pending.id].status,'Pending approve');
  assert.equal(db.visits[2].status,'Confirmed');
  assert.equal(db.visits[1].cause.id,holiday.id);
  assert.equal(db.visits[0].status,'Cancelled');
  for(const key of ['trials','opendays','events'])assert.equal(JSON.stringify(db[key]),JSON.stringify(JSON.parse(before)[key]));
  assert.equal(model.publicImpact(db,[holiday]).slots.length,0);
});

test('Only schedules with exclusion switched off still generate on a public holiday', () => {
  const db=setup();
  db.holidays.push(holiday);
  const slots=model.slotsOn(db,date).filter(s=>s.centre==='Small Wonder Tampines');
  assert.ok(slots.some(s=>s.excluded&&s.scheduleId==='S-TAM-1'));
  assert.ok(slots.some(s=>!s.excluded&&s.scheduleId==='S-TAM-2'));
  assert.equal(model.holidaysOn(db,'Small Wonder Kuala Lumpur',date).length,0);
});

test('Legacy centre closures become events once and yearly holidays stop repeating', () => {
  const db=setup();
  delete db.publicHolidayVersion;
  db.holidays=[{level:'Centre',centres:['Small Wonder Tampines'],id:'h250',from:date,to:date,name:'Closure'},
    {level:'Country',country:'Singapore',id:'h280',from:date,to:date,repeat:'yearly',name:'Public'}];
  assert.equal(model.upgradeHolidays(db),true);
  assert.equal(model.upgradeHolidays(db),false);
  assert.equal(db.holidays.length,1);
  assert.equal(db.events.filter(e=>e.legacyHoliday==='h250').length,1);
  const next=(Number(date.slice(0,4))+1)+date.slice(4);
  assert.equal(model.holidaysOn(db,'Small Wonder Tampines',next).length,0);
});

test('Keep preserves bookings and free places on the holiday', () => {
  const db=setup();
  const slots=model.publicImpact(db,[holiday]).slots;
  db.visits=[{id:'demo',slot:slots[0].id,status:'Confirmed'}];
  const snapshot=()=>JSON.stringify(model.slotsOn(db,date).map(s=>[s.id,s.status,s.booked,s.visible]));
  const before=snapshot();
  db.holidays.push(holiday);
  const log=model.applyPublicHoliday(db,holiday,slots,'HQ Admin',model.TODAY_ISO,true);
  assert.equal(log.keptIds.length,slots.length);
  assert.equal(log.visitIds.length,0);
  assert.equal(db.visits[0].status,'Confirmed');
  assert.equal(snapshot(),before);
});

test('Extending a kept holiday reviews existing slots, while previous cancellations stay final', () => {
  const db=setup();
  const first=model.publicImpact(db,[holiday]).slots;
  assert.ok(first.length);
  const booked=first[0];
  db.visits.push({slot:booked.id,id:'visit',status:'Confirmed'});
  db.holidays.push(holiday);
  model.applyPublicHoliday(db,holiday,first,'HQ Admin',model.TODAY_ISO,true);
  const extension={...holiday,to:model.iso(model.addDays(new Date(date+'T00:00:00'),1))};
  const expanded=model.publicImpact(db,[extension]).slots;
  assert.ok(expanded.some(s=>s.id===booked.id));
  assert.ok(expanded.some(s=>s.date===extension.to));
  const decision=model.applyPublicHoliday(db,extension,expanded,'HQ Admin',model.TODAY_ISO,false);
  assert.ok(decision.visitIds.includes('visit'));
  db.holidays=[];
  assert.equal(model.publicImpact(db,[extension]).slots.length,0);
  assert.equal(db.visits[0].status,'Cancelled');
  assert.equal(db.visits[0].cause.id,holiday.id);
});
