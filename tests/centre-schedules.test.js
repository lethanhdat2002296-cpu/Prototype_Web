const test = require('node:test');
const assert = require('node:assert/strict');
const {seed,change,validate} = require('../sprint6/centre-schedule-data.js');
const org = {'Small Wonder Tampines':{country:'Singapore'}, 'Agape Petaling Jaya':{country:'Malaysia'}};
const db=seed(), first=db.rows[0], sample={...first,id:undefined};

test('school schedules require a matching country, centre, days and a positive time span',()=>{
  const check=(over,country='Singapore')=>validate(org,[],{...sample,...over},country);
  assert.equal(check({},''),'country');
  assert.equal(check({},'Malaysia'),'centre');
  assert.equal(check({centre:'Unknown'}),'centre');
  for(const days of [[],[0],[8],[1.5]])assert.equal(check({days}),'days');
  for(const start of ['','24:00','08:60','17:00','17:01'])assert.equal(check({start}),'time');
  assert.equal(check({}),'');
});
test('only overlapping times on a shared weekday at the same centre conflict',()=>{
  const check=over=>validate(org,db.rows,{...sample,...over},'Singapore');
  assert.equal(check({}),'overlap');
  assert.equal(check({days:[5,6],start:'16:59',end:'18:00'}),'overlap');
  assert.equal(check({days:[6,7]}),'');
  assert.equal(check({start:'17:00',end:'18:00'}),'');
  assert.equal(check({start:'07:00',end:'08:00'}),'');
  assert.equal(check({id:first.id}),'');
  assert.equal(validate(org,db.rows,{...sample,centre:'Agape Petaling Jaya'},'Malaysia'),'');
});
test('create, edit and delete keep independent audit snapshots and leave other schedules intact',()=>{
  const run=(before,action,id,changes={})=>change(before,org,{action,id,actor:'HQ Admin',country:'Singapore',fields:{...sample,days:[6],...changes}});
  const added=run(db,'add').db;
  const id=added.rows[0].id;
  assert.equal(run(added,'edit',id,{days:[1]}).error,'overlap');
  const edited=run(added,'edit',id,{start:'09:00'}).db;
  const removed=run(edited,'delete',id).db;
  assert.deepEqual(removed.rows,db.rows);
  assert.deepEqual(removed.history.map(h=>h.action),['delete','edit','add']);
  assert.equal(removed.history[0].before.start,'09:00');
  assert.equal(removed.history[1].before.start,'08:00');
  assert.equal(removed.history[2].after.start,'08:00');
  assert.equal(run(removed,'delete',id).error,'stale');
});
