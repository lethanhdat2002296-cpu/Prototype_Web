const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {randomUUID}=require('node:crypto');
const names='contactDirectory,contactChildren,linkedContacts,createContact,useContact,syncContact,pickupSeed,crmSeed,loadCrm';
function load(){
  const box={};
  const context={document:{addEventListener(){}},crypto:{randomUUID},clone:structuredClone,esc:String,
    store:(key,seed)=>box[key]?JSON.parse(box[key]):seed,save:(key,data)=>{box[key]=JSON.stringify(data)}};
  const code=['pickup-data','pickup-form','crm-data','pickup-contacts'].map(f=>fs.readFileSync(require.resolve('../sprint6/'+f+'.js'),'utf8')).join('\n');
  return {box,...vm.runInNewContext(code+'\n({'+names+'})',context)};
}
const at=(list,name)=>list.filter(c=>c.name===name);

test('The contact list joins Contacts and pickup records by ID number',()=>{
  const m=load(),db=m.pickupSeed(),crm=m.crmSeed();
  const grandma=db.requests.find(r=>r.id==='r1');
  db.requests.push({...grandma,id:'r90',child:'ava',photo:'x'});
  crm.contacts.push({id:'C-2000',fullName:'Lim Siew Hoon',phone:'+6591234501',idType:'NRIC',idNumber:'s5012345-a',centres:['Agape Little Uni']});
  const [found,...more]=at(m.contactDirectory(db,crm),'Lim Siew Hoon');
  assert.equal(more.length,0);
  assert.equal(found.crmId,'C-2000');
  assert.equal(found.photo,'x');
  assert.equal([...found.centres].sort().join(),'Agape Little Uni,Small Wonder Bukit Timah,Small Wonder Tampines');
  assert.equal(crm.contacts.at(-1).centres.length,1);
});
test('Choosing a contact shares the centre and fills blanks without changing its details',()=>{
  const m=load(),crm=m.crmSeed(),pick=n=>m.contactDirectory({requests:[]},crm).find(c=>c.name===n);
  const count=crm.contacts.length,tan=crm.contacts.find(c=>c.id==='C-0903'),nurul=crm.contacts.find(c=>c.id==='C-0902');
  m.useContact(crm,pick('Tan Bee Hoon'),{idType:'NRIC',idNo:'S7423456F',phone:'90000000',photo:''},'Small Wonder Tampines');
  assert.equal(tan.phone,'+6583334455');
  assert.equal(tan.centres.join(),'Agape Little Uni,Small Wonder Tampines');
  m.useContact(crm,pick('Nurul Huda'),{idType:'NRIC',idNo:'S8111111A',phone:'90000000',photo:'p'},'Small Wonder Tampines');
  assert.equal([nurul.idNumber,nurul.phone,nurul.photo].join(),'S8111111A,+6582223344,p');
  assert.equal(crm.contacts.length,count);
});
test('Editing personal details updates the contact and active records of other children only',()=>{
  const m=load(),db=m.pickupSeed(),crm=m.crmSeed(),r1=db.requests.find(r=>r.id==='r1');
  const sibling={...r1,id:'r90',child:'ethan'},old={...r1,id:'r91',child:'ethan',status:'Removed'};
  db.requests.push(sibling,old);
  const fields={name:'Lim Siew Hoon',idType:'NRIC',idNo:'S5012345A',phone:'98765432',photo:''};
  m.createContact(crm,{...fields,phone:'91234501'},'Small Wonder Tampines','2026-12-22T00:00:00Z');
  m.syncContact(db,crm,r1,{...r1},fields,'Director');
  assert.equal(sibling.phone,'98765432');
  assert.equal(sibling.status,'Approved');
  assert.equal(old.phone,'+65 9123 4501');
  assert.equal(crm.contacts[0].phone,'98765432');
  assert.equal(db.history.filter(h=>h.action==='Edited').map(h=>h.req).join(),'r90');
});
test('Saved Contacts data gains the sample contacts once and keeps its own records',()=>{
  const m=load(),seed=m.crmSeed();
  Object.assign(seed,{leads:[{id:'L-3001'}],enquiries:[],relationships:[],refLogs:[]});
  seed.contacts=seed.contacts.filter(c=>c.id==='C-1001');
  m.box['s6-crm-v1']=JSON.stringify(seed);
  const crm=m.loadCrm();
  assert.equal(crm.contacts.map(c=>c.id).join(),'C-1001,C-0901,C-0902,C-0903,C-0904');
  assert.equal(Object.keys(crm).sort().join(),'contacts,next');
});
test('People already in the relationships of the child are recognised by ID number',()=>{
  const m=load(),db=m.pickupSeed();
  const ids=m.linkedContacts(db,[{linked:'r5'},{request:{idNo:'S5012345A'}},{name:'No ID'}]);
  assert.equal([...ids].join(),'S8812345D,S5012345A');
});
test('A contact lists its children by ID number, with one stable Contact ID',()=>{
  const m=load(),db=m.pickupSeed(),crm=m.crmSeed(),r1=db.requests.find(r=>r.id==='r1');
  db.requests.push({...r1,id:'r90',child:'ava',submittedAt:'2026-12-20T00:00:00',status:'Pending'},{...r1,id:'r91',child:'zoe',status:'Rejected'});
  const list=m.contactDirectory(db,crm),of=n=>m.contactChildren(db,list.find(c=>c.name===n));
  const siew=list.find(c=>c.name==='Lim Siew Hoon');
  assert.equal(siew.code,'C-2001');
  assert.equal(siew.createdAt,r1.submittedAt);
  assert.equal(of('Lim Siew Hoon').map(x=>x.child.id+' '+x.status).join(),'emma Approved,ava Pending');
  assert.equal(of('Serena Lim').map(x=>x.child.id+' '+x.type).join(),'ethan Parent/guardian');
  assert.equal(of('Jason Ong').length,0);
  assert.equal(new Set(list.map(c=>c.code)).size,list.length);
});
