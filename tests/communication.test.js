const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const policy=vm.runInNewContext(fs.readFileSync(require.resolve('../sprint6/communication-policy.js'),'utf8')+'\nCommunication',{crypto:require('node:crypto')});
const centres=['North','South'].map(name=>({name,country:'Singapore'}));
const at='2026-12-21T02:00:00Z';

for(const key of ['download','reactions'])test(key+' respects the latest activation for each centre',()=>{
  const db={history:[]};
  const change=(targets,on,time)=>policy.change(db,targets,key,on,null,targets.length>1?'Country':'Centre','HQ',time);
  const can=(date,name='North')=>policy.canUse(db,name,key,date);
  assert.equal(can('2026-12-20'),true);
  change(centres,false,at);
  assert.equal(db.history.length,2);
  assert.equal(can('2026-12-21','South'),false);
  change([centres[0]],true,at);
  assert.equal(can('2026-12-21','South'),false);
  assert.equal(can('2026-12-20'),false);
  assert.equal(can('2026-12-21'),true);
  change(centres,false,'2026-12-25T02:00:00Z');
  assert.equal(can('2026-12-21'),false);
  change([centres[0]],true,'2026-12-27T02:00:00Z');
  assert.equal(can('2026-12-21'),false);
  assert.equal(can('2026-12-27'),true);
  assert.equal(db.history[0].before,'Off');
  assert.equal(db.history[0].after,'On');
  assert.equal(db.history[0].centre,'North');
});
test('every share locks its own deadline, including the exact expiry instant',()=>{
  const db={history:[]};
  const share=type=>policy.share(db,'North',type,'HQ','Teacher',at);
  const post=share('Post');
  policy.change(db,centres,'expiry',48,'hours','Country','HQ',at);
  const file=share('Download'),other=share('Other');
  assert.notEqual(file.id,other.id);
  assert.equal(post.expires,'2026-12-28T02:00:00.000Z');
  assert.equal(file.expires,'2026-12-23T02:00:00.000Z');
  assert.equal(policy.expired(file,Date.parse(file.expires)-1),false);
  assert.equal(policy.expired(file,file.expires),true);
  assert.equal(policy.expired(post,file.expires),false);
  for(const value of [0,-1,'',1.1,'x'])assert.equal(policy.expiry({value,unit:'days'},at),null);
});
test('a country without centres stores one record that covers every centre of that country',()=>{
  const db={history:[]};
  const sg={level:'country',country:'Singapore'};
  for(const key of ['download','reactions','expiry']){
    policy.change(db,[sg],key,key==='expiry'?48:false,key==='expiry'?'hours':null,'Country','HQ',at);
    assert.deepEqual(Object.keys(db.countryCommunication.Singapore).includes(key),true);
  }
  assert.deepEqual(Object.keys(db.countryCommunication),['Singapore']);
  assert.equal(Object.keys(db.communication).length,0);
  assert.equal(db.history.length,3);
  for(const h of db.history){
    assert.equal(h.level,'country');
    assert.equal(h.centre,'All Centres');
    assert.equal(h.action,'Create');
  }
  for(const name of ['North','South'])assert.equal(policy.canUse(db,name,'download','2026-12-22','Singapore'),false);
  assert.equal(policy.canUse(db,'KL','download','2026-12-22','Malaysia'),true);
  assert.equal(policy.share(db,'North','Post','HQ','Parent',at,'Singapore').expires,'2026-12-23T02:00:00.000Z');
  assert.equal(policy.share(db,'KL','Post','HQ','Parent',at,'Malaysia').expires,'2026-12-28T02:00:00.000Z');
});

for(const k of ['download','reactions','expiry']){
  test(k+' prevents both directions of overlap and duplicate assignments',()=>{
    const db={history:[]},sg={level:'country',country:'Singapore'},my={level:'country',country:'Malaysia'};
    const save=(t,remove=false)=>policy.change(db,[t],k,k==='expiry'?6:false,'hours',t.level?'Country':'Centre','HQ',at,remove);
    save(sg);
    assert.equal(policy.conflict(db,centres,k,'',centres),'country');
    assert.equal(policy.conflict(db,[sg],k,policy.countryId('Singapore'),centres),'');
    assert.equal(policy.conflict(db,[my],k,'',centres),'');
    assert.throws(()=>save(centres[0]),/Overlapping/);
    assert.equal(db.history.length,1);
    save(sg,true);save(centres[0]);
    assert.equal(policy.conflict(db,[sg],k,'',centres),'centres');
    assert.equal(policy.conflict(db,[sg],k,'North',centres),'');
    assert.throws(()=>save(sg),/Overlapping/);
    assert.equal(policy.conflict(db,centres,k,'',centres),'duplicate');
    assert.equal(policy.conflict(db,[centres[1]],k,'',centres),'');
    save(centres[1]);
    assert.equal(policy.conflict(db,[sg],k,'North',centres),'centres');
    assert.equal(policy.conflict(db,[centres[1]],k,'South',centres),'');
    assert.equal(db.history.length,4);
  });
}
test('Old conflicting settings are archived once and never reappear after deletion',()=>{
  const db={history:[{id:1}],countryCommunication:{Singapore:{download:{value:false}}},
    communication:{North:{download:{value:true},reactions:{value:false}},South:{download:{value:true}},KL:{download:{value:true}}}};
  assert.equal(policy.canUse(db,'North','download','2026-12-25','Singapore'),false);
  assert.equal(policy.archiveCovered(db,centres),2);
  assert.equal(policy.archiveCovered(db,centres),0);
  assert.equal(db.commScopeArchive.length,2);
  assert.equal(db.history.length,1);
  assert.equal(db.communication.North.reactions.value,false);
  assert.equal(db.communication.KL.download.value,true);
  assert.equal(db.communication.South,undefined);
  assert.equal(db.communication.North.download,undefined);
  policy.change(db,[{level:'country',country:'Singapore'}],'download',null,null,'Country','HQ',at,true);
  assert.equal(policy.record(db,'North','download','Singapore').scope,'Default');
});

test('Several countries can be saved together, but never with a centre of the same country',()=>{
  const sg={level:'country',country:'Singapore',name:policy.ALL},my={level:'country',country:'Malaysia',name:policy.ALL},north=centres.find(c=>c.country==='Singapore');
  const db={history:[]};
  assert.equal(policy.conflict(db,[sg,my],'download','',centres),'');
  assert.equal(policy.conflict(db,[sg,north],'download','',centres),'centres');
  policy.change(db,[sg,my],'download',false,null,'Country','HQ','2026-12-22T01:00:00Z');
  assert.deepEqual(Object.keys(db.countryCommunication).sort(),['Malaysia','Singapore']);
  assert.equal(db.history.length,2);
});
