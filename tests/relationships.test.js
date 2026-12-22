const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {relationshipsFor,pickupSeed}=vm.runInNewContext(
  fs.readFileSync(require.resolve('../sprint6/pickup-data.js'),'utf8')+
  '\n'+fs.readFileSync(require.resolve('../sprint6/pickup-form.js'),'utf8')+
  '\n({relationshipsFor,pickupSeed})',
  {document:{addEventListener(){}}}
);
const profile={id:'emma',manage:true,guardians:[['Rachel Tan','Parent',true]],
  otherContacts:[{contactId:'extra',name:'Grace Teo',relation:'Aunt',roles:['Emergency contact']}]};
test('Approval is child-specific and removing pickup leaves other roles intact',()=>{
  const {requests}=pickupSeed();
  const linked=requests.find(r=>r.id==='r25');
  const family=()=>relationshipsFor(profile,requests);
  assert.equal(family().filter(c=>c.name==='Rachel Tan').length,1);
  assert.equal(family()[0].roles.join(','),'Guardian,Pickup person');
  linked.status='Removed';
  assert.equal(family()[0].roles.join(','),'Guardian');
  assert.equal(family()[0].request,undefined);
  requests.push({...linked,id:'r500',status:'Pending',original:linked.id});
  assert.equal(family()[0].request.status,'Pending');
  const teacher=relationshipsFor({...profile,manage:false,teacher:true},requests);
  assert.ok(!teacher.some(c=>c.request?.status==='Pending'));
  assert.ok(teacher.every(c=>!c.request||c.request.child==='emma'));
});
test('Explicit contact links combine roles without merging namesakes or mutating the profile',()=>{
  const a={id:'r40',child:'emma',name:'Grace Teo',relation:'Aunt',status:'Approved',contactId:'extra'};
  const list=relationshipsFor(profile,[a,{...a,id:'r41',contactId:undefined}]);
  assert.equal(list.filter(c=>c.name==='Grace Teo').length,2);
  assert.equal(list[1].roles.join(','),'Emergency contact,Pickup person');
  assert.equal(profile.otherContacts[0].roles.length,1);
});

test('Teacher sees approved pickup roles until the parent confirms removal',()=>{
  const role={...profile,manage:false,teacher:true};
  const person={id:'r50',child:'emma',name:'Grace Teo',relation:'Aunt',contactId:'extra',status:'Approved',removal:{id:'request'}};
  const people=[person,{...person,id:'r51',child:'miatan'},{...person,id:'r52',status:'Pending'}];
  const visible=()=>relationshipsFor(role,people);
  assert.equal(visible().length,1);
  assert.equal(visible()[0].request.id,'r50');
  person.status='Removed';
  assert.equal(visible().length,0);
  assert.equal(relationshipsFor(profile,people).find(c=>c.contactId==='extra').roles[0],'Emergency contact');
});

test('Explicit guardian roles control pickup access and replace previous contact roles',()=>{
  const parent={child:'emma',contactId:'guardian-0',name:'Rachel Tan',relation:'Mother',
    relationshipType:'Parent/guardian',roles:['Billing contact']};
  const saved={rachel:parent};
  const request={...parent,id:'r200',status:'Approved'};
  const family=()=>relationshipsFor({...profile,guardians:[['Rachel Tan','Mother · primary contact']]},[request],saved);
  const teacher=()=>relationshipsFor({...profile,manage:false,teacher:true},[request],saved);
  assert.equal(teacher().length,0);
  assert.equal(family()[0].roles.join(','),'Guardian,Billing contact');
  request.roles=['Billing contact','Pickup'];
  assert.equal(teacher().length,1);
  assert.equal(family()[0].roles.join(','),'Guardian,Billing contact,Pickup person');
  request.status='Removed';
  assert.equal(teacher().length,0);
  assert.equal(family()[0].roles.join(','),'Guardian,Billing contact');
});

test('A child can have several billing contacts next to their other roles',()=>{
  const family={id:'demo',manage:true,guardians:[['Mum','Mother · primary contact',true,['Billing contact']],['Dad','Father',true,['Billing contact']],['Aunt','Aunt',true]]};
  const billing=list=>list.filter(c=>c.roles.includes('Billing contact')).map(c=>c.name).join();
  assert.equal(billing(relationshipsFor(family,[])),'Mum,Dad');
  assert.equal(relationshipsFor(family,[])[0].roles.join(),'Guardian,Primary contact,Billing contact');
});
