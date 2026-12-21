const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {relationshipsFor,pickupSeed}=vm.runInNewContext(
  fs.readFileSync(require.resolve('../sprint6/pickup-data.js'),'utf8')+
  '\n({relationshipsFor,pickupSeed})',
  {pickupActive:r=>['Approved','Pending'].includes(r.status)}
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
  const teacher=relationshipsFor({...profile,manage:false},requests);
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
