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
  assert.equal(policy.setDefault(db,'download',false,null,'HQ',at,all),false);
  policy.setDefault(db,'download',true,null,'HQ',at,all);
  policy.setDefault(db,'download',false,null,'HQ',at,all);
  const active=c=>policy.canUse(db,c.name,'download','2026-12-22',c.country);
  assert.deepEqual(all.map(active),[true,false,true]);
  assert.equal(db.history[0].level,'default');
  assert.deepEqual(db.history[0].affected,['South']);
  assert.equal(policy.record(db,'South','reactions','Singapore').value,false);
  assert.equal(policy.record(db,'South','expiry','Singapore').value,7);
  assert.equal(policy.record(db,'North','download','Singapore').scope,'Centre');
  policy.change(db,[centres[0]],'download',null,null,null,'Admin',at,true);
  policy.change(db,[{country:'Malaysia',level:'country'}],'download',null,null,null,'Admin',at,true);
  assert.deepEqual(all.map(active),[false,false,false]);
  assert.equal(db.history[0].after,'Off');
});
test('Default toggles retain activation dates and reject redundant changes',()=>{
  const db={history:[]};
  policy.setDefault(db,'reactions',true,null,'HQ',at,centres);
  assert.equal(policy.canUse(db,'North','reactions','2026-12-20','Singapore'),false);
  assert.equal(policy.canUse(db,'North','reactions','2026-12-21','Singapore'),true);
  assert.equal(policy.setDefault(db,'reactions',true,null,'HQ','2026-12-24T02:00:00Z',centres),false);
  assert.equal(db.history.length,1);
});
test('An updated default affects only new posts and validates the duration',()=>{
  const db={history:[]};
  const link=()=>policy.share(db,'North','Post','HQ','Parent',at,'Singapore');
  const old=link();
  assert.throws(()=>policy.setDefault(db,'expiry',0,'days','HQ',at,centres));
  assert.equal(db.history.length,0);
  policy.setDefault(db,'expiry',3,'hours','HQ',at,centres);
  assert.equal(link().downloadUntil,'2026-12-21T05:00:00.000Z');
  assert.equal(old.downloadUntil,'2026-12-28T02:00:00.000Z');
});

for(const key of ['download','reactions'])test(key+' respects the latest activation for each centre',()=>{
  const db={history:[]};
  const change=(targets,on,time)=>{
    const assigned=targets.filter(t=>db.communication?.[t.name]?.[key]);
    if(assigned.length)policy.change(db,assigned,key,null,null,null,'HQ',time,true);
    policy.change(db,targets,key,on,null,'Centre','HQ',time);
  };
  const can=(date,name='North')=>policy.canUse(db,name,key,date);
  assert.equal(can('2026-12-20'),false);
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
test('only the download expires at the exact deadline',()=>{
  const db={history:[]};
  const share=type=>policy.share(db,'North',type,'HQ','Teacher',at);
  const post=share('Post');
  policy.change(db,centres,'expiry',48,'hours','Country','HQ',at);
  const file=share('Download'),other=share('Other');
  assert.notEqual(file.id,other.id);
  assert.equal(post.downloadUntil,'2026-12-28T02:00:00.000Z');
  assert.equal(file.downloadUntil,'2026-12-23T02:00:00.000Z');
  assert.equal(policy.expired(file,Date.parse(file.downloadUntil)-1),false);
  assert.equal(policy.expired(file,file.downloadUntil),false);
  assert.equal(policy.postAccess(db,file,file.downloadUntil).elapsed,true);
  assert.equal(policy.expired(post,file.downloadUntil),false);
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
    assert.equal(h.action,'Setting');
  }
  for(const name of ['North','South'])assert.equal(policy.canUse(db,name,'download','2026-12-22','Singapore'),false);
  assert.equal(policy.canUse(db,'KL','download','2026-12-22','Malaysia'),false);
  assert.equal(policy.share(db,'North','Post','HQ','Parent',at,'Singapore').downloadUntil,'2026-12-23T02:00:00.000Z');
  assert.equal(policy.share(db,'KL','Post','HQ','Parent',at,'Malaysia').downloadUntil,'2026-12-28T02:00:00.000Z');
});

const sg={level:'country',country:'Singapore',centres:['North','South']};
const my={level:'country',country:'Malaysia',centres:['KL']};
const logo={name:'logo.PNG',src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII='};
for(const k of ['download','reactions','expiry','watermark']){
  test(k+' overwrites at the same level and respects the closest rule',()=>{
    const db={history:[]},on=k==='expiry'?4:true,off=k==='expiry'?2:false;
    const save=(t,v)=>policy.change(db,[t],k,v,'hours',null,'HQ',at,false,logo);
    const get=name=>policy.record(db,name,k,'Singapore');
    save(sg,on);save(sg,off);
    assert.equal(get('North').value,off);
    save(centres[0],off);
    assert.equal(db.history[0].beforeLevel,'Country');
    assert.equal(db.history[0].afterLevel,'Centre');
    const count=db.history.length;
    save(sg,on);save(sg,on);
    assert.equal(db.history.length,count+1);
    assert.equal(get('North').value,off);
    assert.equal(get('South').value,on);
    save(centres[0],on);save(centres[0],off);
    assert.equal(get('North').value,off);
    assert.equal(get('North').scope,'Centre');
    assert.equal(Object.keys(db.communication).length,1);
    policy.withdraw(db,[centres[0]],k,'HQ',at,false);
    assert.equal(get('North').scope,'Country');
    assert.equal(get('North').value,on);
    policy.withdraw(db,[centres[0]],k,'HQ',at,true);
    assert.equal(get('North').scope,'Default');
    assert.equal(get('South').scope,'Country');
    save(sg,on);
    assert.equal(get('North').scope,'Country');
  });
}
test('All applies to future items and never replaces a specific item at its level',()=>{
  const db={history:[]};
  const set=(targets,v,all=false)=>policy.change(db,targets,'expiry',v,'days',null,'HQ',at,false,null,all);
  const days=(name,country='Singapore')=>policy.record(db,name,'expiry',country).value;
  set([sg],3);set([sg,my],5,true);set([sg,my],8,true);
  assert.equal(days('Future'),3);
  assert.equal(days('New','Thailand'),8);
  set([centres[0]],2);set(centres,4,true);
  assert.equal(days('Future'),4);
  assert.equal(days('North'),2);
  policy.withdraw(db,[centres[0]],'expiry','HQ',at,false);
  assert.equal(days('North'),3);
  policy.withdraw(db,[centres[1]],'expiry','HQ',at,true);
  assert.equal(days('South'),7);
  policy.setDefault(db,'expiry',9,'days','HQ',at,centres);
  assert.deepEqual(db.history[0].affected,['South']);
  assert.equal(days('South'),9);
  set([sg],6);
  assert.equal(days('South'),6);
  set(centres,1,true);
  assert.equal(days('North'),1);
});
test('Saving an active setting again preserves its activation date and has no spurious log',()=>{
  const db={history:[]};
  policy.change(db,centres,'download',true,null,null,'HQ',at);
  policy.change(db,centres,'download',true,null,null,'HQ','2026-12-28T00:00:00Z');
  assert.equal(db.history.length,2);
  assert.equal(policy.canUse(db,'North','download','2026-12-21','Singapore'),true);
});
test('Watermarks require a PNG and ignore old text without deleting history or changing download rights',()=>{
  const db={history:[{before:'Off',after:'On · School'}],communicationDefaults:{watermark:{value:true,text:'School'}}};
  assert.equal(policy.defaults('watermark',db).value,false);
  assert.equal(policy.downloadArtwork(db,'North','Singapore'),policy.artwork());
  assert.throws(()=>policy.setDefault(db,'watermark',true,null,'HQ',at,centres,'School'),/Invalid PNG/);
  assert.throws(()=>policy.change(db,centres,'watermark',true,null,'Centre','HQ',at,false,'School'),/Invalid PNG/);
  assert.equal(db.history.length,1);
  assert.equal(db.history[0].after,'On · School');
  policy.change(db,[centres[0]],'watermark',false,null,'Centre','HQ',at);
  assert.equal(policy.record(db,'North','watermark','Singapore').scope,'Centre');
  policy.change(db,[centres[0]],'download',false,null,'Centre','HQ',at);
  policy.change(db,[centres[0]],'watermark',null,null,null,'HQ',at,true);
  assert.equal(policy.canUse(db,'North','download','2026-12-22','Singapore'),false);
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
  policy.change(db,[centres[0]],'watermark',true,null,'Centre','HQ',at,false,{...image,name:'centre.png'});
  assert.equal(copy(),policy.artwork(image));
  policy.setDefault(db,'watermark',false,null,'HQ',at,centres);
  assert.equal(copy(),policy.artwork(image));
  policy.change(db,[centres[0]],'watermark',null,null,null,'HQ',at,true);
  assert.equal(copy(),policy.artwork());
});
test('A country change is one record with a history entry for each centre',()=>{
  const db={history:[]},sg={level:'country',country:'Singapore',centres:['North','South']};
  policy.change(db,[sg],'reactions',true,null,null,'HQ',at);
  assert.deepEqual(Object.keys(db.countryCommunication),['Singapore']);
  assert.deepEqual(db.history.map(h=>[h.centre,h.level,h.before,h.after]),[['North','country','Off','On'],['South','country','Off','On']]);
  policy.change(db,[sg],'reactions',null,null,null,'HQ',at,true);
  assert.deepEqual(db.history.slice(0,2).map(h=>[h.action,h.centre,h.before,h.after]),[['Update','North','On','Off'],['Update','South','On','Off']]);
});
test('A download link follows the current download rule without changing its expiry',()=>{
  const db={history:[]},set=(on,time)=>{
    if(db.communication?.North?.download)policy.change(db,[centres[0]],'download',null,null,null,'HQ',time,true);
    policy.change(db,[centres[0]],'download',on,null,null,'HQ',time);
  };
  const share=(post,time)=>policy.share(db,'North','Download','HQ','Parent',time,'Singapore',post);
  set(true,'2026-12-20T02:00:00Z');
  const link=share({title:'A',content:'',publishedAt:at},at),old=share({title:'B',content:'',published:'2026-12-19'},at);
  assert.equal(policy.canDownload(db,link,at),true);
  assert.equal(policy.canDownload(db,old,at),false);
  set(false,'2026-12-24T02:00:00Z');
  assert.equal(policy.canDownload(db,link,at),false);
  assert.equal(policy.expired(link,'2026-12-24T03:00:00Z'),false);
  set(true,'2026-12-26T02:00:00Z');
  assert.equal(policy.canDownload(db,link,at),false);
  assert.equal(policy.canDownload(db,share(undefined,'2026-12-26T04:00:00Z'),'2026-12-26T04:00:00Z'),true);
  assert.equal(link.downloadUntil,'2026-12-28T02:00:00.000Z');
});
test('Demo posts include active and elapsed deadlines and keep links people created',()=>{
  const db={history:[]},all=['Small Wonder Tampines','Small Wonder Bukit Timah','Agape Little Uni','Agape Clementi'].map(name=>({name,country:'Singapore'}))
    .concat(['Small Wonder Kuala Lumpur','Agape Petaling Jaya'].map(name=>({name,country:'Malaysia'})));
  policy.change(db,[all[3]],'expiry',48,'hours',null,'HQ',at);
  const own=policy.share(db,all[0].name,'Post','HQ','Parent',at,'Singapore');
  for(const now of ['2026-12-23T03:00:00Z','2027-02-10T15:30:00Z','2027-02-10T16:05:00Z','2027-02-11T15:59:00Z']){
    const links=policy.demoLinks(db,[own],all,now);
    assert.ok(links.includes(own));
    assert.equal(policy.demoLinks(db,links,all,now),links);
    assert.equal(new Set(links.map(l=>l.id)).size,links.length);
    for(const c of all){
      const demo=links.filter(l=>l.demo&&l.centre===c.name);
      assert.deepEqual([...new Set(demo.map(l=>policy.postAccess(db,l,now).elapsed))].sort(),[false,true],c.name);
      assert.ok(demo.every(l=>l.at<=new Date(now).toISOString()));
      assert.ok(demo.every(l=>l.published<=policy.day(l.at)),c.name);
    }
  }
});

test('Multi-country saves can combine existing and new country settings',()=>{
  const db={history:[]};
  policy.change(db,[sg],'expiry',3,'days','Country','HQ',at);
  policy.change(db,[sg,my],'expiry',4,'days','Country','HQ',at);
  assert.equal(db.history.length,5);
  assert.equal(policy.record(db,'North','expiry','Singapore').value,4);
  assert.equal(policy.record(db,'KL','expiry','Malaysia').value,4);
  const before=JSON.stringify(db);
  assert.throws(()=>policy.change(db,[sg,centres[0]],'expiry',6,'days',null,'HQ',at));
  assert.equal(JSON.stringify(db),before);
});

const day=d=>'2026-12-'+d+'T04:00:00Z';
for(const key of ['download','reactions'])test(key+' keeps the activation date of the centre across levels',()=>{
  const start=()=>({history:[]}),set=(db,t,v,d)=>policy.change(db,[t],key,v,null,null,'HQ',day(d));
  const on=(db,name='North')=>policy.record(db,name,key,'Singapore').enabledOn;
  let db=start();set(db,sg,true,20);set(db,centres[0],true,25);
  assert.equal(on(db),'2026-12-20');
  policy.withdraw(db,[centres[0]],key,'HQ',day(26),false);
  assert.equal(on(db),'2026-12-20');
  db=start();set(db,sg,true,20);set(db,centres[0],false,21);policy.withdraw(db,[centres[0]],key,'HQ',day(25),false);
  assert.equal(on(db),'2026-12-25');assert.equal(on(db,'South'),'2026-12-20');
  assert.equal(policy.canUse(db,'North',key,'2026-12-22','Singapore'),false);
  db=start();policy.setDefault(db,key,true,null,'HQ',day(20),centres);set(db,centres[0],false,21);policy.withdraw(db,[centres[0]],key,'HQ',day(25),true);
  assert.equal(on(db),'2026-12-25');assert.equal(on(db,'Future'),'2026-12-20');
  db=start();set(db,centres[0],true,20);set(db,centres[0],false,21);policy.setDefault(db,key,true,null,'HQ',day(22),centres);policy.withdraw(db,[centres[0]],key,'HQ',day(23),true);
  assert.equal(on(db),'2026-12-23');assert.equal(on(db,'South'),'2026-12-22');
});
test('Watermarks resolve Centre, Brand, Country, then the default (AC-037 to AC-039)',()=>{
  const db={history:[],centreBrands:{C1:'B1',C2:'B1',C3:'B2',M1:'B1'}},c1={name:'C1',country:'Singapore'};
  const country={level:'country',country:'Singapore',centres:['C1','C2','C3']};
  const brand={level:'brand',brand:'B1',centres:[c1,{name:'C2',country:'Singapore'},{name:'M1',country:'Malaysia'}]};
  const set=(t,name,all=false)=>policy.change(db,[t],'watermark',!!name,null,null,'HQ',at,false,name&&{...logo,name},all);
  const get=name=>{const r=policy.record(db,name,'watermark',name==='M1'?'Malaysia':'Singapore');return (r.image?.name||'Off')+' '+r.scope};
  set(country,'bba.png');set(brand,'b1.png');set(c1,'c1.png');
  assert.deepEqual(['C1','C2','C3','M1'].map(get),['c1.png Centre','b1.png Brand','bba.png Country','b1.png Brand']);
  policy.withdraw(db,[c1],'watermark','HQ',at,false);
  assert.equal(get('C1'),'b1.png Brand');
  assert.deepEqual([db.history[0].action,db.history[0].note,db.history[0].afterLevel],['Update','Follows the level above','Brand']);
  const count=db.history.length;set(country,'new.png');
  assert.deepEqual(db.history.slice(0,db.history.length-count).map(h=>h.centre),['C3']);
  policy.withdraw(db,[c1],'watermark','HQ',at,true);
  assert.equal(get('C1'),'Off Default');assert.equal(db.history[0].note,'Restored to default');
  set(country,'again.png');
  assert.equal(get('C1'),'again.png Country');assert.equal(get('C2'),'b1.png Brand');
  set(brand,'b1b.png');assert.equal(get('C1'),'b1b.png Brand');
  policy.change(db,[brand],'download',true,null,null,'HQ',at);
  assert.equal(policy.record(db,'M1','download','Malaysia').scope,'Brand');
});
test('Selecting every country overwrites each one, while All keeps specific settings',()=>{
  const db={history:[]},set=(targets,v,all)=>policy.change(db,targets,'download',v,null,null,'HQ',at,false,null,all);
  const on=()=>policy.record(db,'North','download','Singapore').value;
  set([sg],false);set([sg,my],true,true);assert.equal(on(),false);
  set([sg,my],true,false);assert.equal(on(),true);
});

test('Web parent preview follows centre activation dates, inherited watermark and snapshots',()=>{
  const db={history:[],centreBrands:{North:'Acorn'}},c=centres[0];
  const set=(t,k,v)=>policy.change(db,[t],k,v,'hours',null,'HQ',at,false,logo);
  set(sg,'download',true);
  set(c,'reactions',true);
  set({level:'brand',brand:'Acorn',centres:[c]},'watermark',true);
  set(c,'expiry',2);
  const post={...policy.posts[0],centre:c.name,country:c.country,publishedAt:at};
  const link=policy.share(db,c.name,'Post','HQ','Parent',at,c.country,post);
  const status=p=>policy.postAccess(db,p,at);
  const old={...post,publishedAt:'2026-12-20T01:00:00Z'};
  assert.equal(status(old).downloads,false);
  assert.equal(status(old).watermarked,false);
  assert.equal(status(old).likes,false);
  assert.equal(status(post).likes,true);
  assert.equal(status(post).watermarked,true);
  assert.equal(status(post).likeKey,status(link).likeKey);
  assert.notEqual(status(post).likeKey,status(old).likeKey);
  assert.equal(status(link).downloads,policy.canDownload(db,link,at));
  assert.equal(policy.downloadArtwork(db,c.name,c.country),policy.artwork(logo));
  set(c,'download',false);set(c,'expiry',1);
  assert.equal(status(link).downloads,false);
  assert.equal(status(link).watermarked,false);
  assert.equal(status(link).likes,true);
  assert.equal(link.downloadUntil,'2026-12-21T04:00:00.000Z');
  assert.equal(policy.share(db,c.name,'Post','HQ','Parent',at,c.country,post).downloadUntil,'2026-12-21T03:00:00.000Z');
});

test('BBA-180: sharing, removing and restoring never extend an old photo deadline',()=>{
  const c=centres[0],db={history:[],centreBrands:{North:'B'}};
  const brand={level:'brand',brand:'B',centres:[c]};
  const pub='2026-12-23T14:00:00+08:00',end='2026-12-24T06:00:00.000Z';
  const post={centre:c.name,country:c.country,publishedAt:pub,title:'Test'};
  for(const k of ['download','reactions'])policy.change(db,[brand],k,true,null,null,'HQ',at);
  policy.change(db,[brand],'expiry',2,'hours',null,'HQ',at);
  policy.change(db,[c],'expiry',1,'days',null,'HQ',at);
  policy.withdraw(db,[c],'expiry','HQ','2026-12-23T07:00:00Z',false);
  assert.equal(policy.record(db,c.name,'expiry',c.country).scope,'Brand');
  policy.withdraw(db,[c],'expiry','HQ','2026-12-23T08:00:00Z',true);
  policy.setDefault(db,'expiry',3,'days','HQ','2026-12-23T09:00:00Z',centres);
  assert.equal(policy.postAccess(db,post,Date.parse(end)-1).downloads,true);
  const shared=policy.share(db,c.name,'Post','HQ','Parent',end,c.country,post);
  assert.equal(shared.downloadUntil,end);
  assert.equal(policy.postAccess(db,shared,end).downloads,false);
  assert.equal(policy.postAccess(db,shared,end).likes,true);
  assert.equal(policy.expired(shared,end),false);
  assert.equal(policy.share(db,c.name,'Post','HQ','Parent',end,c.country).downloadUntil,'2026-12-27T06:00:00.000Z');
});
