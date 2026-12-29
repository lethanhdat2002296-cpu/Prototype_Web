// Shared demo data: authorised pickup requests (BBA-181, BBA-169, BBA-182).
// Read by Authorised pickup and by the Relationship tab of the child record.
'use strict';
const PICKUP_KEY = 's6-pickup-v1';
const PICKUP_CENTRES = ['Small Wonder Tampines', 'Small Wonder Bukit Timah'];
const PICKUP_CHILDREN = [
  { id: 'ava-tam', name:'Ava Koh', centre:'Small Wonder Tampines', klass:'N2 · Sunbeams', parent:'Melissa Koh' },
  { id: 'baby', name:'Baby of Joanne Lim', centre:'Small Wonder Tampines', klass:'Infant care · Little Sprouts', parent:'Joanne Lim' },
  { id: 'miatan', name: 'Mia Tan', centre: 'Small Wonder Tampines', klass: 'Infant care · Little Sprouts', parent: 'Rachel Tan' },
  { id: 'adam', name: 'Adam Rahman', centre: 'Small Wonder Kuala Lumpur', klass: 'K1 · Stars', parent: 'Nur Rahman' },
  { id: 'emma', name: 'Emma Tan', centre: 'Small Wonder Tampines', klass: 'K1 · Sunflowers', parent: 'Rachel Tan' },
  { id: 'ethan', name: 'Ethan Tan', centre: 'Small Wonder Tampines', klass: 'N2 · Sunbeams', parent: 'Serena Lim' },
  { id: 'mia', name: 'Mia Wong', centre: 'Small Wonder Tampines', klass: 'K1 · Sunflowers', parent: 'Daniel Wong' },
  { id: 'noah', name: 'Noah Lee', centre: 'Small Wonder Tampines', klass: 'K1 · Sunflowers', parent: 'Grace Lee' },
  { id: 'liam', name: 'Liam Ng', centre: 'Small Wonder Tampines', klass: 'K1 · Sunflowers', parent: 'Kelvin Ng' },
  { id: 'chloe', name: 'Chloe Lim', centre: 'Small Wonder Tampines', klass: 'N1 · Bumblebees', parent: 'Joanne Lim' },
  { id: 'ava', name: 'Ava Koh', centre: 'Small Wonder Bukit Timah', klass: 'K2 · Explorers', parent: 'Melissa Koh' },
  { id: 'ben', name: 'Ben Ong', centre: 'Small Wonder Bukit Timah', klass: 'K2 · Explorers', parent: 'Jason Ong' },
  { id: 'zoe', name: 'Zoe Chua', centre: 'Small Wonder Bukit Timah', klass: 'N2 · Rainbows', parent: 'Ivy Chua' }
];
function pickupSeed() {
  const p = (id, child, name, relation, idNo, phone, at, status, extra = {}) =>
    ({ id, child, name, relation, idType: idNo.startsWith('9') ? 'MyKad' : 'NRIC', idNo, phone, submittedAt: at, status, decidedBy: '', decidedAt: '', reason: '', ...extra });
  const requests = [
    p('r1', 'emma', 'Lim Siew Hoon', 'Grandmother', 'S5012345A', '+65 9123 4501', '2026-11-03T08:15:00', 'Approved', { decidedBy: 'Centre Director · Tampines', decidedAt: '2026-11-03T10:02:00' }),
    p('r2', 'emma', 'Tan Wei Ming', 'Uncle', 'S8123456B', '+65 9234 5502', '2026-12-01T19:40:00', 'Pending'),
    p('r3', 'emma', 'Ng Mei Ling', 'Helper', 'G1234567X', '+65 9345 6603', '2026-10-12T09:00:00', 'Removed', { decidedBy: 'Centre Director · Tampines', decidedAt: '2026-10-12T11:00:00', removedAt: '2026-11-20T07:45:00' }),
    p('r4', 'ethan', 'Lim Boon Kiat', 'Grandfather', 'S4812345C', '+65 9456 7704', '2026-12-02T07:55:00', 'Pending'),
    p('r5', 'ethan', 'Serena Lim', 'Mother', 'S8812345D', '+65 9567 8805', '2026-08-01T09:30:00', 'Approved', { decidedBy: 'School Admin · Tampines', decidedAt: '2026-08-01T12:10:00' }),
    p('r6', 'mia', 'Wong Ah Kow', 'Grandfather', 'S4412345E', '+65 9678 9906', '2026-12-03T18:20:00', 'Pending'),
    p('r7', 'mia', 'Chan Li Na', 'Aunt', 'S8512345F', '+65 9789 1107', '2026-11-18T13:05:00', 'Rejected', { decidedBy: 'Centre Director · Tampines', decidedAt: '2026-11-19T09:10:00', reason: 'Photo does not show the face clearly.' }),
    p('r8', 'noah', 'Lee Chong Wei', 'Father', 'S8012345G', '+65 9890 2208', '2026-07-21T08:00:00', 'Approved', { decidedBy: 'School Admin · Tampines', decidedAt: '2026-07-21T09:00:00' }),
    p('r9', 'noah', 'Maria Santos', 'Helper', 'G7654321K', '+65 8123 3309', '2026-12-04T08:40:00', 'Pending'),
    p('r10', 'liam', 'Ng Kok Leong', 'Grandfather', 'S4912345H', '+65 8234 4410', '2026-12-05T17:10:00', 'Pending'),
    p('r11', 'liam', 'Kelvin Ng', 'Father', 'S8212345J', '+65 8345 5511', '2026-06-30T10:00:00', 'Approved', { decidedBy: 'Centre Director · Tampines', decidedAt: '2026-06-30T15:00:00' }),
    p('r12', 'chloe', 'Joanne Lim', 'Mother', 'S9012345K', '+65 8456 6612', '2026-11-11T09:20:00', 'Approved', { decidedBy: 'School Admin · Tampines', decidedAt: '2026-11-11T11:40:00' }),
    p('r13', 'chloe', 'Lim Ah Hock', 'Grandfather', 'S4712345L', '+65 8567 7713', '2026-12-06T09:00:00', 'Pending'),
    p('r14', 'ava', 'Koh Siew Lan', 'Grandmother', 'S5112345M', '+65 8678 8814', '2026-12-02T12:00:00', 'Pending'),
    p('r15', 'ava', 'Melissa Koh', 'Mother', 'S8712345N', '+65 8789 9915', '2026-05-02T08:00:00', 'Approved', { decidedBy: 'Centre Director · Bukit Timah', decidedAt: '2026-05-02T09:30:00' }),
    p('r16', 'ben', 'Ong Teck Seng', 'Grandfather', 'S4612345P', '+65 8890 1116', '2026-12-07T08:30:00', 'Pending'),
    p('r17', 'zoe', 'Ivy Chua', 'Mother', 'S8912345Q', '+65 8901 2217', '2026-09-09T09:00:00', 'Approved', { decidedBy: 'Centre Director · Bukit Timah', decidedAt: '2026-09-09T10:15:00' })
  ];
  // Extra older approved records so the list spans more than one page.
  const extra = [['emma', 'Tan Kah Hui', 'Grandfather'], ['ethan', 'Lim Poh Choo', 'Grandmother'], ['mia', 'Daniel Wong', 'Father'], ['mia', 'Wong Mei Fen', 'Mother'], ['noah', 'Grace Lee', 'Mother'], ['liam', 'Tan Hui Min', 'Mother'], ['chloe', 'Marcus Lim', 'Father'], ['emma', 'Rachel Tan', 'Mother'], ['ethan', 'Alvin Tan', 'Father'], ['noah', 'Lee Ah Ma', 'Grandmother']];
  extra.forEach(([child, name, relation], i) => requests.push(p('r' + (18 + i), child, name, relation, 'S7' + (100000 + i * 731) + 'Z', '+65 9' + (100 + i) + ' ' + (4000 + i * 37), '2026-0' + (1 + (i % 6)) + '-1' + i + 'T08:00:00', 'Approved', { decidedBy: 'School Admin · Tampines', decidedAt: '2026-0' + (1 + (i % 6)) + '-1' + i + 'T10:00:00' })));
  const history = [];
  for (const r of requests) {
    history.push({ req: r.id, action: 'Added', by: 'Parent · ' + PICKUP_CHILDREN.find(c => c.id === r.child).parent, at: r.submittedAt, reason: '' });
    if (r.status !== 'Pending') history.push({ req: r.id, action: r.status === 'Rejected' ? 'Rejected' : 'Approved', by: r.decidedBy, at: r.decidedAt, reason: r.reason });
    if (r.status === 'Removed') history.push({ req: r.id, action: 'Removed', by: 'Parent · ' + PICKUP_CHILDREN.find(c => c.id === r.child).parent, at: r.removedAt, reason: '' });
  }
  history.sort((a, b) => b.at.localeCompare(a.at));
  return { requests, history, exports: [], next: 40 };
}
// Illustrations only for the original fictional parent submissions.
function samplePortrait(r){
  const i=Number(r.id.slice(1)),hair=r.relation.startsWith('Grand')?'#77716d':'#352932';
  const shirt=['#486891','#637449','#74537a','#92524a'][i%4];
  const bg=['#e7edf8','#e4efe3','#eee4f1','#f7eae4'][i%4];
  const skin=['#dfaa84','#edc4a5','#c78361'][i%3];
  const long=['Mother','Grandmother','Aunt','Helper'].includes(r.relation);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80">
    <rect width="80" height="80" fill="${bg}"/>
    <rect x="17" y="9" width="46" height="${long?54:33}" rx="20" fill="${hair}"/>
    <path d="M7 82Q9 58 40 58T73 82" fill="${shirt}"/>
    <rect x="33" y="46" width="14" height="20" rx="7" fill="${skin}"/>
    <ellipse cx="40" cy="37" rx="19" ry="22" fill="${skin}"/>
    <path d="M20 32Q20 8 41 10Q61 10 60 32Q50 30 44 21Q36 30 20 32" fill="${hair}"/>
    <g fill="#332e30"><circle cx="32" cy="37" r="2"/><circle cx="48" cy="37" r="2"/></g>
    <g fill="none" stroke="#533237" stroke-width="1.5"><path d="M35 47Q40 51 45 47"/>
    ${i%2?'<circle cx="32" cy="37" r="6"/><circle cx="48" cy="37" r="6"/><path d="M38 37h4"/>':''}</g></svg>`;
  return 'data:image/svg+xml,'+encodeURIComponent(svg);
}
function loadPickup(){
  const data=store(PICKUP_KEY,pickupSeed());
  for(const r of data.requests)if(!r.photo&&!r.source&&Number(r.id.slice(1))<40)r.photo=samplePortrait(r);
  return data;
}
const childOf = id => PICKUP_CHILDREN.find(c => c.id === id);

// A guardian can hold a separate pickup authorisation. Link the original demo records
// by ID, never by name. A re-submission can refer back to the same contact.
const familyPickupLinks = {
  ethan: ['r5', 'r26', 'r19'], emma: ['r25'], mia: ['r20'], chloe: ['r12'],
  liam: ['r11'], noah: ['r22'], ava: ['r15'], zoe: ['r17']
};
function profileGuardians(profile) {
  const links = familyPickupLinks[profile.id] || [];
  return profile.guardians.map(([name, label, , extra = []], i) => {
    const [relation, primary] = label.split(' · ');
    const roles = ['Guardian'];
    if (primary === 'primary contact') roles.push('Primary contact');
    roles.push(...extra);
    return {name, relation, roles, linked: links[i], contactId:'guardian-'+i};
  });
}
function relationshipsFor(profile, requests, guardians={}) {
  const records = requests.filter(r => r.child === profile.id);
  const byId = new Map(records.map(r => [r.id, r]));
  const contacts = profileGuardians(profile);
  for (const contact of profile.otherContacts || []) contacts.push({...contact,roles:[...contact.roles]});
  for(const record of Object.values(guardians)){
    if(record.child!==profile.id)continue;
    const linked=contacts.find(x=>x.contactId===record.contactId);
    const contact={...record,roles:[...new Set(['Guardian',...record.roles.filter(role=>role!=='Pickup')])]};
    if(linked)Object.assign(linked,contact);else contacts.push(contact);
  }
  for (const request of records) {
    if (!pickupActive(request) || (!profile.manage && request.status !== 'Approved')) continue;
    const seen = new Set();
    let current = request, contactId = request.contactId;
    while (current && !seen.has(current.id)) {
      seen.add(current.id);
      contactId ||= current.contactId;
      current = byId.get(current.original);
    }
    const match = contacts.find(c => {
      if (c.request) return false;
      if (contactId) return c.contactId === contactId;
      if (c.contactId && records.some(r=>r.contactId===c.contactId && r.idNo && r.idNo===request.idNo)) return true;
      if (!c.linked) return false;
      const original = byId.get(c.linked);
      return seen.has(c.linked) || (original?.idNo && original.idNo === request.idNo);
    });
    if (match) {
      match.request = request;
      if(request.relationshipType==='Parent/guardian'&&Array.isArray(request.roles))match.roles=['Guardian',...request.roles.filter(role=>role!=='Pickup')];
      match.roles.push('Pickup person');
      match.name = request.name;
      match.relation = request.relation;
    } else {
      const roles=request.relationshipType==='Parent/guardian'?['Guardian',...(request.roles||[]).filter(role=>role!=='Pickup')]:[];
      contacts.push({name:request.name, relation:request.relation, roles:[...roles,'Pickup person'], request});
    }
  }
  // Older records may have several recipients. Prefer a saved selection over the demo default.
  const billing=contacts.filter(c=>c.roles.includes('Billing contact'));
  const recipient=billing.find(c=>c.child===profile.id || c.request?.roles?.includes('Billing contact')) || billing[0];
  for(const c of billing)if(c!==recipient)c.roles=c.roles.filter(role=>role!=='Billing contact');
  return profile.teacher ? contacts.filter(c=>c.request?.status==='Approved') : contacts;
}

function saveGuardian(db,profile,fields){
  const {child,contactId,roles}=fields;
  db.guardians??={};
  const current=relationshipsFor(profile,db.requests,db.guardians).find(c=>c.roles.includes('Billing contact'));
  if(roles.includes('Billing contact') || current?.contactId===contactId){
    // Clear previous assignments on both records. Remember a cleared default even after pickup ends.
    for(const guardian of profileGuardians(profile)){
      if(guardian.roles.includes('Billing contact'))db.guardians[child+':'+guardian.contactId]??={...guardian,child};
    }
    for(const record of [...Object.values(db.guardians),...db.requests.filter(pickupActive)]){
      if(record.child===child && record.contactId!==contactId && record.roles?.includes('Billing contact')){
        record.roles=record.roles.filter(role=>role!=='Billing contact');
      }
    }
  }
  db.guardians[child+':'+contactId]={...fields,roles:roles.filter(role=>role!=='Pickup')};
}
