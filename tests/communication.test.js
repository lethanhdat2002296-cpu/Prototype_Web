const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const policy=vm.runInNewContext(fs.readFileSync(require.resolve('../sprint6/communication-policy.js'),'utf8')+'\nCommunication',{crypto:require('node:crypto')});
const centres=['North','South'].map(name=>({name,country:'Singapore'}));
const at='2026-12-21T02:00:00Z';
test('Each setting has an independent baseline and country and centre declarations retain priority',()=>{
  const db={history:[]}, kl={name:'KL',country:'Malaysia'}, all=[...centres,kl];
  policy.change(db,[centres[0]],'download',true,null,'Centre','Admin',at);
  policy.change(db,[{country:'Malaysia',level:'country'}],'download',true,null,'Country','Admin',at);
  policy.setDefault(db,'download',false,null,'HQ',at,all);
  const active=c=>policy.canUse(db,c.name,'download','2026-12-22',c.country);
  assert.deepEqual(all.map(active),[true,false,true]);
  assert.equal(db.history[0].level,'default');
  assert.deepEqual(db.history[0].affected,['South']);
  assert.equal(policy.record(db,'South','reactions','Singapore').value,true);
  assert.equal(policy.record(db,'South','expiry','Singapore').value,7);
  assert.equal(policy.conflict(db,[centres[1]],'download','',all),'');
  policy.change(db,[centres[0]],'download',null,null,null,'Admin',at,true);
  policy.change(db,[{country:'Malaysia',level:'country'}],'download',null,null,null,'Admin',at,true);
  assert.deepEqual(all.map(active),[false,false,false]);
  assert.equal(db.history[0].after,'Off');
});
test('Default toggles retain activation dates and reject redundant changes',()=>{
  const db={history:[]};
  policy.setDefault(db,'reactions',false,null,'HQ',at,centres);
  policy.setDefault(db,'reactions',true,null,'HQ',at,centres);
  assert.equal(policy.canUse(db,'North','reactions','2026-12-20','Singapore'),false);
  assert.equal(policy.canUse(db,'North','reactions','2026-12-21','Singapore'),true);
  assert.equal(policy.setDefault(db,'reactions',true,null,'HQ','2026-12-24T02:00:00Z',centres),false);
  assert.equal(db.history.length,2);
});
test('An updated link default affects only new links and validates the duration',()=>{
  const db={history:[]};
  const link=()=>policy.share(db,'North','Post','HQ','Parent',at,'Singapore');
  const old=link();
  assert.throws(()=>policy.setDefault(db,'expiry',0,'days','HQ',at,centres));
  assert.equal(db.history.length,0);
  policy.setDefault(db,'expiry',3,'hours','HQ',at,centres);
  assert.equal(link().expires,'2026-12-21T05:00:00.000Z');
  assert.equal(old.expires,'2026-12-28T02:00:00.000Z');
});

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
test('A text watermark is optional, validated on enable, and independent of download access',()=>{
  const db={history:[]};
  const set=text=>policy.setDefault(db,'watermark',true,null,'HQ',at,centres,text);
  const download=()=>decodeURIComponent(policy.downloadArtwork(db,'North','Singapore'));
  assert.equal(policy.defaults('watermark',db).value,false);
  assert.throws(()=>set('   '),/required/);
  assert.throws(()=>policy.change(db,centres,'watermark',true,null,'Centre','HQ',at),/required/);
  assert.equal(set('  A & <B>  '),true);
  assert.match(download(),/A &amp; &lt;B&gt;/);
  assert.equal(set('A & <B>'),false);
  assert.equal(set('School'),true);
  assert.equal(db.history[0].before,'On · A & <B>');
  assert.equal(db.history[0].after,'On · School');
  policy.change(db,[centres[0]],'watermark',false,null,'Centre','HQ',at);
  policy.change(db,[centres[0]],'download',false,null,'Centre','HQ',at);
  assert.equal(policy.downloadArtwork(db,'North','Singapore'),policy.artwork());
  assert.equal(policy.conflict(db,[{level:'country',country:'Singapore'}],'watermark','',centres),'centres');
  policy.change(db,[centres[0]],'watermark',null,null,null,'HQ',at,true);
  assert.match(download(),/School/);
  assert.equal(policy.canUse(db,'North','download','2026-12-22','Singapore'),false);
  assert.doesNotMatch(decodeURIComponent(policy.artwork()),/<text/);
});
test('A PNG watermark is validated and rendered only on the downloaded copy',()=>{
  const db={history:[]},image={name:'logo.PNG',src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='};
  const set=mark=>policy.setDefault(db,'watermark',true,null,'HQ',at,centres,mark);
  for(const invalid of [{...image,name:'logo.jpg'},{...image,src:'data:image/png;base64,ZmFrZQ=='},{...image,src:image.src+'"'}]){
    assert.throws(()=>set(invalid),/Invalid PNG/);
  }
  assert.equal(set(image),true);
  assert.equal(set({...image}),false);
  assert.equal(db.history[0].after,'On · PNG · logo.PNG');
  assert.ok(!JSON.stringify(db.history).includes('base64'));
  const copy=()=>policy.downloadArtwork(db,'North','Singapore');
  assert.equal(copy(),policy.artwork(image));
  const svg=decodeURIComponent(copy());
  assert.ok(svg.includes(image.src));
  assert.match(svg,/width="97.5".*xMaxYMax meet.*opacity="0.3"/);
  assert.doesNotMatch(decodeURIComponent(policy.artwork()),/<image /);
  policy.change(db,[centres[0]],'watermark',true,null,'Centre','HQ',at,false,'School');
  assert.equal(copy(),policy.artwork('School'));
  assert.equal(set('New default'),true);
  assert.equal(copy(),policy.artwork('School'));
  policy.change(db,[centres[0]],'watermark',null,null,null,'HQ',at,true);
  assert.equal(copy(),policy.artwork('New default'));
});
