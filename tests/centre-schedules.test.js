const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('../sprint6/centre-schedule-data.js');
const org={
  'Small Wonder Tampines':{country:'Singapore',brand:'Small Wonder'},'Small Wonder Bukit Timah':{country:'Singapore',brand:'Small Wonder'},
  'Small Wonder Kuala Lumpur':{country:'Malaysia',brand:'Small Wonder'},'Agape Little Uni':{country:'Singapore',brand:'Agape'},'Agape Petaling Jaya':{country:'Malaysia',brand:'Agape'}
};
const PJ='Agape Petaling Jaya',KL='Small Wonder Kuala Lumpur',TAM='Small Wonder Tampines',UNI='Agape Little Uni';
const week=(start,end='17:00',days=[1,2,3,4,5])=>({days,start,end});
const fresh=()=>S.upgrade({rows:[],history:[]});
const at='2026-12-23T01:00:00Z';
const set=(db,level,items,start,all)=>S.change(db,org,{level,items,all,hours:[week(start)],by:'HQ Admin',at});
const seen=(db,name)=>{const r=S.resolve(db,org,name);return r.level+' '+r.hours[0].start};

test('school hours need a day, a positive time span and no overlap on a shared day',()=>{
  const code=(...h)=>S.validate(h)?.error;
  for(const days of [[],[0],[8],[1.5]])assert.equal(code(week('08:00','17:00',days)),'days');
  for(const start of ['','24:00','08:60','17:00','17:01'])assert.equal(code(week(start)),'time');
  assert.equal(S.validate([]).error,'days');
  assert.equal(code(week('08:00')),undefined);
  assert.deepEqual(S.validate([week('08:00'),week('16:59','18:00',[5,6])]),{error:'overlap',at:1});
  assert.equal(code(week('08:00'),week('17:00','18:00')),undefined);
  assert.equal(code(week('08:00'),week('08:00','12:00',[6])),undefined);
});
test('a centre takes its own schedule, then the brand, the country and the default',()=>{
  const db=fresh();
  assert.equal(seen(db,PJ),'Default 07:00');
  set(db,'country',['Malaysia'],'07:30');
  assert.equal(seen(db,PJ),'Country 07:30');assert.equal(seen(db,KL),'Country 07:30');assert.equal(seen(db,UNI),'Default 07:00');
  set(db,'brand',['Agape'],'08:00');
  assert.equal(seen(db,PJ),'Brand 08:00');assert.equal(seen(db,UNI),'Brand 08:00');assert.equal(seen(db,KL),'Country 07:30');
  set(db,'centre',[PJ],'09:00');
  assert.equal(seen(db,PJ),'Centre 09:00');assert.equal(seen(db,UNI),'Brand 08:00');
  assert.deepEqual(db.history.slice(0,1).map(h=>[h.centre,h.beforeLevel,h.afterLevel]),[[PJ,'Brand','Centre']]);
});
test('Remove follows the next level; Restore uses the default until a level is saved again',()=>{
  const db=fresh();
  set(db,'country',['Malaysia'],'07:30');set(db,'brand',['Agape'],'08:00');set(db,'centre',[PJ],'09:00');
  S.withdraw(db,org,[PJ],false,'HQ',at);
  assert.equal(seen(db,PJ),'Brand 08:00');assert.equal(db.history[0].note,'Follows the level above');
  S.withdraw(db,org,[PJ],true,'HQ',at);
  assert.equal(seen(db,PJ),'Default 07:00');assert.equal(seen(db,UNI),'Brand 08:00');assert.equal(db.history[0].note,'Restored to default');
  set(db,'country',['Malaysia'],'07:45');
  assert.equal(seen(db,PJ),'Country 07:45');
  set(db,'brand',['Agape'],'08:15');
  assert.equal(seen(db,PJ),'Brand 08:15');
});
test('All is kept for the level and leaves schedules saved by name',()=>{
  const db=fresh();
  set(db,'centre',[TAM],'09:00');
  set(db,'country',['Singapore','Malaysia'],'06:30',true);
  assert.equal(seen(db,TAM),'Centre 09:00');assert.equal(seen(db,KL),'Country 06:30');
  const later={...org,'New centre':{country:'Brunei',brand:'Agape'}};
  assert.equal(S.resolve(db,later,'New centre').hours[0].start,'06:30');
  assert.throws(()=>set(db,'country',['Atlantis'],'08:00'));
  assert.throws(()=>set(db,'cluster',['Singapore'],'08:00'));
});
test('the default only changes centres without a schedule and rejects the same value',()=>{
  const db=fresh();
  set(db,'country',['Malaysia'],'07:30');
  assert.equal(S.setDefault(db,org,S.standard(),'HQ',at),false);
  assert.equal(S.setDefault(db,org,[week('07:15')],'HQ',at),true);
  assert.deepEqual(db.history[0].affected,[TAM,'Small Wonder Bukit Timah',UNI]);
  assert.equal(seen(db,TAM),'Default 07:15');assert.equal(seen(db,KL),'Country 07:30');
});
test('schedules and history saved by the earlier version are kept',()=>{
  const row=(id,centre,days,start,end)=>({id,centre,days,start,end}),a=row(1,TAM,[1,2,3,4,5],'08:00','17:00'),b=row(2,TAM,[6],'08:00','12:00');
  const old={next:3,rows:[b,a],baseline:week('07:15'),history:[
    {action:'baseline',actor:'HQ Admin',at,before:week('07:00'),after:week('07:15'),affected:[KL]},{action:'add',actor:'HQ Curriculum',at,after:b}]};
  const db=S.load(JSON.stringify(old),org),r=S.resolve(db,org,TAM);
  assert.equal(r.level,'Centre');assert.equal(r.by,'HQ Curriculum');
  assert.deepEqual(r.hours,[week('08:00'),week('08:00','12:00',[6])]);
  assert.equal(seen(db,KL),'Default 07:15');
  assert.deepEqual(db.history.map(h=>[h.action,h.level,h.by]),[['Update','default','HQ Admin'],['Setting','centre','HQ Curriculum']]);
  assert.deepEqual(S.load(JSON.stringify(db),org),db);
});
test('sample data shows every level',()=>{
  const all={...org,'Odyssey Orchard':{country:'Singapore',brand:'Odyssey'}},db=S.load(null,all);
  assert.deepEqual([TAM,UNI,KL,'Odyssey Orchard'].map(c=>S.resolve(db,all,c).level),['Centre','Brand','Country','Default']);
  assert.equal(S.resolve(db,all,'Small Wonder Bukit Timah').hours.length,2);
});
