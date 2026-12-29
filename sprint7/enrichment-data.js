// Enrichment courses, classes and enrolments. Learning › Enrichment and the child record read the same records.
window.Enrichment7=(()=>{
const key='bba-s7-learning-v3',BASE='2026-12-23';
// The sample records are always built for BASE. Enrichment courses can work on another day.
let today=BASE;
const centreSG='Small Wonder Tampines',centreMY='Small Wonder Kuala Lumpur',bukit='Small Wonder Bukit Timah';
const country={[centreSG]:'Singapore',[bukit]:'Singapore',[centreMY]:'Malaysia'};
// Levels are configured. A centre offers some of them, and a class takes one level or all of them.
const ALL='All levels',allLevels=['Infant Care','Playgroup','Pre-Nursery','Nursery','K1','K2'];
const offered={[centreSG]:['Nursery','K1','K2'],[bukit]:['Nursery','K1','K2'],[centreMY]:['K1','K2']};
const centres=[
 [centreSG,'Small Wonder'],[bukit,'Small Wonder'],[centreMY,'Small Wonder','Malaysia'],['Small Wonder Mountbatten','Small Wonder'],
 ['Agape Little Uni','Agape'],['Agape Clementi','Agape'],['Odyssey Orchard','Odyssey'],['Brighton Campus','Brighton Montessori'],['Learning Vision Woodlands','Learning Vision'],['Bright Path Centre','Bright Path'],['The Schoolhouse East','The Schoolhouse'],['Agape Petaling Jaya','Agape','Malaysia']
].map(([name,brand,nation='Singapore'])=>{country[name]=nation;return {name,brand,country:nation,levels:offered[name]||allLevels}});
const shift=(d,n)=>new Date(Date.parse(d+'T00:00Z')+n*864e5).toISOString().slice(0,10),weekday=d=>new Date(d+'T00:00Z').getUTCDay();
// How a class is charged. It follows from the unit of its fee item (BBA-84).
const models=['Per session','Per term','Per package','Per month'];
const children=[
 ['Emma Tan','K1',centreSG],['Ethan Tan','Nursery',centreSG],['Sofia Ng','K1',centreSG,'2026-12-14'],['Noah Lee','K1',centreSG,'',[['2026-11-15','2026-12-27']]],['Hana Koh','K2',bukit],
 ['Adam Rahman','K1',centreMY],['Chloe Ng','Nursery',centreSG],['Liam Ng','K1',centreSG],['Ryan Ong','K2',bukit],['Grace Ho','K1',centreSG],
 ['Ava Koh','Nursery',centreSG,'',[['2026-12-01','2026-12-31']]],
 ['Oliver Ong','K1',centreSG],['Ella Lim','K1',centreSG],['Leah Chan','K2',centreSG],['Rafael Tan','K2',bukit],['Idris Ali','K1',centreMY],
 ['Emma Wong','K1','Agape Little Uni'],['Adam Lee','K2','Agape Little Uni'],['Ling Li','K1','Odyssey Orchard'],['Sara Lim','K1','Brighton Campus'],
 ['Grace Tan','K2','Small Wonder Mountbatten'],['Rose Chong','K1','Agape Clementi'],['Luke Teo','K1','Learning Vision Woodlands'],['Ari Lim','K1','Agape Little Uni'],['Kai Lin','K2',centreMY],
 ['Sophia Chen','K1',centreSG,'2027-01-31'],
 ...Object.entries(EnrichmentSamples.kids).flatMap(([centre,groups])=>Object.entries(groups).flatMap(([level,names])=>names.map(n=>[n,level,centre,EnrichmentSamples.left[n],EnrichmentSamples.pauses[n]])))
].map(([name,level,centre,left='',pauses=[]],i)=>({name,level,centre,left,pauses,leaves:EnrichmentSamples.leaves[name]||(i>25&&i%3===0?[[shift('2026-10-05',i*7%70),shift('2026-10-05',i*7%70+2)]]:[]),code:'s'+(i+1),home:level+' · '+({K1:'Sunflowers',K2:'Daisies',Nursery:'Tulips'}[level]||'Stars'),allergy:name==='Ethan Tan'?'Milk allergy':EnrichmentSamples.allergy[name]||''}));
// Share student identity and home class with progress reports. N1/N2 are the report codes.
for(const cls of ReportSamples.classes){
 const centre=ReportSamples.full(cls.brand,cls.centre),level=({N1:'Pre-Nursery',N2:'Nursery'})[cls.level]||cls.level;
 for(const name of cls.children){
  const found=children.find(k=>k.name===name);
  if(found){
   if(found.centre===centre&&found.level===level)found.home=level+' · '+cls.name;
   continue
  }
  children.push({name,level,centre,home:level+' · '+cls.name,code:'s'+(children.length+1),left:'',leaves:[],pauses:[],allergy:''});
 }
}
// Class days from the start date, by weekday, moving on when a day is a public holiday (BR-006, BR-007).
const holidays={Singapore:['2026-11-08','2026-11-09','2026-12-25','2027-02-06','2027-02-07','2027-02-08','2027-03-26'],Malaysia:['2026-12-25','2027-02-06','2027-02-07']};
function classDates(t,until='9999'){
 const out=[],stop=[until,t.closed,t.lastSession].filter(Boolean).sort()[0];
 for(let d=t.first||t.startDate;d<=stop&&(!t.count||out.length<t.count);d=shift(d,1))if(t.days.includes(weekday(d))&&!t.excludedDates?.includes(d))out.push(d);
 return out
}
// A sample class holds the same fields as a class saved from the form.
function planned({count,places,...t}){
 const excludedDates=holidays[country[t.centre]],dates=classDates({...t,closed:'',excludedDates,count}),created=shift(t.startDate,-21),stamp=day(created);
 return {...t,course:'c-'+t.id,custom:true,programme:t.name,brand:centres.find(c=>c.name===t.centre).brand,excludedDates,created,places,endDate:t.term.to,first:dates[0],lastSession:dates.at(-1),sessionCount:count,
  schedule:t.days.map(n=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][n]).join(' / ')+' · '+t.time,
  log:[...(t.closed?[{at:day(t.closed)+', 17:30:00',by:'HQ Enrichment team',action:'Class closed',info:day(t.closed)}]:[]),{at:stamp+', 10:15:00',by:'HQ Enrichment team',action:'Edited',info:'Capacity · 6 → '+t.capacity},{at:stamp+', 09:40:00',by:'HQ Enrichment team',action:'Created',info:''}]}
}
const day=x=>x?x.split('-').reverse().join('/'):'—';
// First and last session. Some of these classes go on for a few sessions after their term.
const RUNS={M1:['2026-09-14','2026-12-30'],M2:['2026-09-15','2026-12-29'],S1:['2026-09-18','2027-01-08'],R1:['2026-09-15','2026-12-29'],M3:['2026-09-03','2026-12-31'],A1:['2026-09-17','2026-12-17']};
const classes=[
 ['M1','Mandarin Explorers · A',1,centreSG,'Mei Ling Chua',[1,3],'09:00–10:00',,'Language room'],
 ['M2','Mandarin Explorers · B',1,bukit,'Mei Ling Chua',[2,5],'15:00–16:00'],
 ['S1','Speech & Drama · Stars',2,centreSG,'Mr Daniel Ho',[5],'14:00–15:00',,'Drama studio'],
 ['R1','Robotics · Junior',3,centreSG,'Daniel Wong',[2],'15:30–16:30',,'','K1'],
 ['M3','Mandarin Explorers · KL',1,centreMY,'Amy Lim',[1,4],'10:30–11:30',,'','K1'],
 ['A1','Little Artists',4,centreSG,'Rachel Lee',[4],'11:00–12:00','2026-11-30','','Nursery']
].map(([id,name,course,centre,trainer,days,time,closed,classroom='',level=ALL])=>{
 const term=EnrichmentSamples.terms[centre===centreMY?'sem':'t4'],[first,lastSession]=RUNS[id];
 return {id,name,course,centre,trainer,days,time,closed,classroom,level,term,created:shift(first,-21),startDate:first,endDate:term.to,first,lastSession,schedule:days.map(n=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][n]).join(' / ')+' · '+time}});
classes.push(...EnrichmentSamples.classes.map(planned));
// A course with a real academic term and a matching roster for each uncovered centre.
for(const site of centres){
 if(classes.some(t=>t.centre===site.name))continue;
 const cls=ReportSamples.classes.find(c=>ReportSamples.full(c.brand,c.centre)===site.name&&c.level==='K1');
 const y=Academic.forCentre(Academic.seed().years,site.name,site).find(y=>y.name==='2026');
 const term={...y.terms.at(-1),year:y.name},id='ART'+site.name.replaceAll(' ','');
 const child=children.find(k=>k.centre===site.name&&k.level===cls.level);
 EnrichmentSamples.extra[id]=[child.name];
 classes.push(planned({id,name:'Creative arts · '+site.name,centre:site.name,level:cls.level,trainer:cls.leads[0],classroom:'Art room',days:[3],time:'14:00–15:00',fee:'Creative arts',model:'Per session',term,startDate:'2026-10-07',count:12,places:1,capacity:12,description:'Drawing and painting.'}))
}
// BBA-84 demo price book. Existing registration keys stay stable across price versions.
const price=(centre,amount,from='2026-01-01',to='',criteria={})=>({
 country:country[centre],brand:centres.find(c=>c.name===centre).brand,centre,amount,from,to,...criteria
});
const item=(code,prices,other={})=>({code,group:'Enrichment',unit:'Session',active:true,prices,...other});
const fees={
 'Mandarin tuition':item('ENR-001',[
  price(centreSG,32,undefined,'',{centre:null}),
  price(centreSG,30,undefined,'2027-01-31'),price(centreSG,35,'2027-02-01'),
  price(bukit,35),price(centreMY,65)
 ]),
 'Drama term':item('ENR-002',[price(centreSG,480)],{unit:'Term'}),
 'Creative arts':item('ENR-003',centres.filter((c,i)=>centres.findIndex(b=>b.brand===c.brand&&b.country===c.country)===i)
   .map(c=>price(c.name,c.country==='Malaysia'?70:36,undefined,'',{centre:null}))),
 'Robotics kit':item('ENR-004',[price(centreSG,220)],{unit:'Package'}),
 'New tariff':item('ENR-005',[price(centreSG,42,'2026-12-01')],{owner:centreSG}),
 'Music & movement':item('ENR-006',['Nursery','K1','K2'].map((level,i)=>price(centreSG,22+i*2,undefined,'',{level})),{owner:centreSG}),
 'Junior science':item('ENR-007',[price(centreSG,39,'2027-02-01')],{owner:centreSG}),
 'Monthly club':item('ENR-008',[price(centreSG,120,undefined,'',{centre:null}),price(centreMY,260,undefined,'',{centre:null})],{unit:'Month'}),
 'Swimming Enrichment':item('ENR-009',[price(centreSG,50,undefined,'',{centre:null}),price(centreMY,85,undefined,'',{centre:null})]),
 'Ballet monthly':item('ENR-010',[price(centreSG,160,undefined,'',{centre:null}),price(bukit,150)],{unit:'Month'}),
 'Phonics':item('ENR-011',[price(centreSG,32,undefined,'',{centre:null}),price('Agape Little Uni',38,undefined,'',{centre:null}),price('Odyssey Orchard',42,undefined,'',{centre:null})]),
 'Coding club':item('ENR-012',[price('Agape Little Uni',180,undefined,'',{centre:null}),price('Odyssey Orchard',195,undefined,'',{centre:null})],{unit:'Month'}),
 'Gym tots':item('ENR-013',[price(centreSG,28,undefined,'',{centre:null})],{active:false})
};
// Keep registrations keyed by an immutable identifier, even after a rename.
function feeAt(key,asOf=today,book=fees){
 const f=book[key];
 if(!f||!Object.hasOwn(book,key))return;
 if(!f.versions)return {...f,name:key,version:1,from:'2026-01-01'};
 const current=f.versions.filter(v=>v.from<=asOf).at(-1);
 return current&&{...current,code:f.code,prices:f.prices}
}
// A class can use every active fee item in the Enrichment category, whatever its unit.
const feeChoices=(centre,book=fees)=>Object.keys(book).filter(key=>{
 const f=feeAt(key,today,book);
 if(!f)return false;
 return country[centre]&&f.active&&f.group==='Enrichment'&&(!f.owner||f.owner===centre)
});
// A missing child dimension must not cause a silent fallback to a cheaper price.
function resolvePrice(key,centre,asOf,student,unit='Session',book=fees){
 const f=feeAt(key,asOf,book),site=centres.find(c=>c.name===centre),missing={amount:null,reason:'No effective price'};
 if(!site||!asOf||!f?.active||(unit&&(f.unit!==unit||f.group!=='Enrichment'))||(f.owner&&f.owner!==centre))return missing;
 const criteria=['level','programmeType','citizenship'];
 const matches=f.prices.filter(p=>p.country===site.country&&p.brand===site.brand&&(!p.centre||p.centre===centre)
  &&p.from<=asOf&&(!p.to||asOf<=p.to)&&criteria.every(k=>!p[k]||!student?.[k]||student[k]===p[k]));
 const local=matches.filter(p=>p.centre);
 const rows=local.length?local:matches;
 if(rows.some(p=>criteria.some(k=>p[k]&&!student?.[k])))return student&&!student.anyChild?missing:{amount:null,reason:'Varies by child'};
 if(rows.length!==1||!Number.isFinite(rows[0].amount)||rows[0].amount<0)return missing;
 const p=rows[0];
 return {amount:p.amount,priceId:p.id,version:f.version,feeName:f.name,scope:p.centre?'Centre':'Brand',from:p.from,to:p.to,code:f.code,asOf}
}
const kid=name=>children.find(x=>x.name===name),room=id=>classes.find(x=>x.id===id);
function baseData(){
 const team='HQ Enrichment team',made=(at,info='')=>({at,by:team,action:'Created',info});
 const courses=['Mandarin Explorers','Speech & Drama','Robotics Lab','Art Studio','Creative Movement','Music & Me'].map((name,i)=>({name,id:String(i+1),provider:['Little Scholars','Stage Kids','Tech Lab','Art House','In-house','Music Lab'][i],description:['Language, songs and stories.','Expression and drama.','Build and explore.','Watercolour and collage.','',''][i],levels:i===3?['Nursery','K1']:i<2?['Nursery','K1','K2']:['K1','K2'],model:models[i<3?i:0],status:i===3?'Inactive':'Active',log:[made('02/06/2026, 09:'+(10+i)+':00')]}));
 courses[0].log.unshift({at:'15/06/2026, 14:20:00',by:team,action:'Edited',info:'Description · Language and songs. → Language, songs and stories.'});
 courses[3].log.unshift({at:'30/11/2026, 17:05:00',by:team,action:'Edited',info:'Status · Active → Inactive'});
 const students=[[0,'M1'],[1,'M1'],[2,'M1'],[3,'M1'],[4,'M2'],[5,'M3'],[0,'S1'],[1,'S1','2026-11-12'],[7,'R1'],[6,'A1'],[9,'M1'],[10,'M1']].map(([i,r,start=room(r).first],j)=>{
  const rec={id:'en'+j,child:children[i].name,room:r,start,end:''};
  rec.log=[{at:day(start)+', 08:30:00',by:team,action:'Enrolled',info:'Start date · '+day(start)}];
  const stop=stopInfo(rec);if(stop.last)rec.log.unshift({at:day(stop.last)+', 23:59:00',by:'System',action:['Class closed','Term ended'].includes(stop.reason)?'Finished':'Withdrawn',info:'End date · — → '+day(stop.last)+' / '+stop.reason});
  return rec
 });
 const registers={};
 for(const d of ['2026-11-02','2026-12-07','2026-12-21']){
  // Noah and Ava were on temporary withdrawal in December.
  const away=d>'2026-12-01'?'Absent':'Present',marks={en0:'Present',en1:'Absent',en2:'Present',en3:away,en10:'Present',en11:away};
  registers['M1:'+d]={marks,log:[{action:'Taken',at:day(d)+', 10:00:00',by:'Mei Ling Chua',info:''}]}
 }
 return {courses,students,registers,reports:{},rev:0}
}
// More classes, enrolments and attendance on top of the first records. The same input always gives the same data.
function createData(){
 const data=baseData(),team='HQ Enrichment team',S=EnrichmentSamples,spread=x=>[...x].reduce((n,c)=>(n*31+c.charCodeAt(0))%9973,7);
 const minutes=t=>t.time.split('–');
 const busy=(child,t)=>data.students.some(r=>{const x=room(r.room),[a,b]=minutes(x),[c,d]=minutes(t);return r.child===child&&x!==t&&x.lastSession>=t.first&&x.first<=t.lastSession&&x.days.some(n=>t.days.includes(n))&&a<d&&c<b});
 classes.forEach((t,n)=>{
  const dates=classDates(t,'2027-12-31'),fresh=children.filter(k=>S.kids[t.centre]?.[k.level]?.includes(k.name)&&k.centre===t.centre&&(t.level===ALL||k.level===t.level));
  if(t.custom)data.courses.push({id:t.course,name:t.name,levels:[],status:'Active',provider:'',description:t.description});
  const names=[...(S.extra[t.id]||[]),...fresh.map((k,i)=>fresh[(i+n)%fresh.length].name)].filter(x=>!busy(x,t)).slice(0,t.places||S.more[t.id]);
  names.forEach((child,i)=>{
   // Most children start with the class. Some join later, and some leave before the end.
   const gone=kid(child).left,late=i%4===2&&dates.length>8,start=late?dates[3+n%3]:dates[0],quit=i===3&&dates[9]&&dates[9]<BASE&&!gone?dates[8]:'';
   if(gone&&gone<start)return;
   const rec={id:t.id+'-'+i,child,room:t.id,start,end:quit},on=day(start<BASE?start:shift(BASE,-1-i));
   rec.log=[...(quit?[{at:day(quit)+', 16:20:00',by:team,action:'End enrolment',info:'End date · — → '+day(quit)+' / Removed from the class'}]:[]),{at:on+', 08:45:00',by:team,action:i%3?'Enrolled':'Imported',info:'Start date · '+day(start)}];
   const stop=stopInfo(rec,t);
   if(!quit&&stop.last&&stop.last<BASE)rec.log.unshift({at:day(stop.last)+', 23:59:00',by:'System',action:['Class closed','Term ended'].includes(stop.reason)?'Finished':'Withdrawn',info:'End date · — → '+day(stop.last)+' / '+stop.reason});
   data.students.push(rec)
  })
 });
 for(const t of classes){
  const dates=classDates(t,shift(BASE,-1)),trainer=t.trainer,end=t.time.split('–')[1];
  dates.forEach((d,n)=>{
   const id=t.id+':'+d,kids=data.students.filter(r=>r.room===t.id&&['Inprocess','Temporary withdrawal'].includes(status(r,d,t)));
   // A few sessions wait for their attendance.
   const saved=data.registers[id];
   if(!kids.length||!saved&&(spread(id)%17===0||n===dates.length-1&&spread(t.id)%3===0))return;
   const marks=Object.fromEntries(kids.map(r=>[r.id,onLeave(r,d)?'On leave':pause(r,d)||spread(r.id+d)%9===0?'Absent':'Present']));
   if(saved){saved.marks={...marks,...saved.marks};return}
   const log=[{action:'Taken',at:day(d)+', '+end+':00',by:trainer,info:kids.map(r=>r.child+' · — → '+marks[r.id]).join(' / ')}],fixed=kids.find(r=>marks[r.id]==='Present');
   if(fixed&&spread(id)%13===1)log.unshift({action:'Edited',at:day(d)+', '+end+':40',by:team,info:fixed.child+' · Absent → Present / Reason · Arrived late.'});
   data.registers[id]={marks,log}
  })
 }
 data.samples=SAMPLES;
 return data
}
const SAMPLES=2;
// Data saved in this browser with the earlier, larger samples: take those samples out and keep what the user added.
const OLD_CLASSES=['T1','T2','T3','T5','T6','T8','B1','B2','B3','K1','N1','N2','G2','O1','O2','H1'];
function trim(){
 try{
  const db=JSON.parse(localStorage.getItem(key));
  if(!db||db.samples===SAMPLES)return;
  const fresh=createData(),keep=new Set(fresh.students.map(r=>r.id)),mine=id=>!OLD_CLASSES.includes(id),sampled=new RegExp('^('+[...classes.map(t=>t.id),...OLD_CLASSES].join('|')+')-\\d+$');
  if(db.rooms)db.rooms=db.rooms.filter(t=>mine(t.id)).map(t=>t.term?t:{...classes.find(x=>x.id===t.id),...t});
  db.courses=db.courses.filter(c=>mine(String(c.id).replace(/^c-/,'')));
  db.students=db.students.filter(r=>mine(r.room)&&(keep.has(r.id)||!sampled.test(r.id)));
  const left=new Set(db.students.map(r=>r.id));
  for(const [id,r] of Object.entries(db.registers)){
   if(!mine(id.split(':')[0])){delete db.registers[id];continue}
   for(const k in r.marks)if(!left.has(k))delete r.marks[k]
  }
  db.samples=SAMPLES;localStorage.setItem(key,JSON.stringify(db))
 }catch{}
}
// Records kept in this browser before the new samples: keep them, add what is missing, and use the four attendance statuses.
function upgrade(){
 try{
  const old=JSON.parse(localStorage.getItem('bba-s7-learning-v2'));
  if(!old||localStorage.getItem(key))return;
  const fresh=createData(),add=(list,more)=>list.push(...more.filter(x=>!list.some(y=>y.id===x.id)));
  if(old.rooms)add(old.rooms,classes.filter(t=>t.custom));
  add(old.courses,fresh.courses.filter(c=>String(c.id).startsWith('c-')));add(old.students,fresh.students);
  for(const r of Object.values(old.registers))for(const k in r.marks)if(['Trial','Make-up'].includes(r.marks[k]))r.marks[k]='Present';
  old.registers={...fresh.registers,...old.registers};
  localStorage.setItem(key,JSON.stringify(old))
 }catch{}
}
// An extra session may extend attendance without changing the academic term.
const enrolmentEnd=t=>t.startDate&&t.lastSession?t.lastSession:[t.term?.to,t.lastSession].filter(Boolean).sort().at(-1);
function stopInfo(r,t=room(r.room)){
 const end=[[r.end,'Removed from the class'],[kid(r.child).left,'Left the school'],[t.closed,'Class closed'],[enrolmentEnd(t),'Term ended']].filter(x=>x[0]).sort((a,b)=>a[0].localeCompare(b[0]))[0]||[];
 return {last:end[0]||'',reason:end[1]||''}
}
// A day with an approved leave request is On leave (BBA-77 BR-004, BBA-67 BR-014).
// A sample class can add its own leave and temporary withdrawal, so both can be tried on any date.
const onLeave=(r,d)=>[...kid(r.child).leaves,...(r.leaves||[])].some(([from,to])=>from<=d&&d<=to);
const pause=(r,d)=>[...kid(r.child).pauses,...(r.pauses||[])].some(([from,to])=>from<=d&&d<=to);
function status(r,d=today,t=room(r.room)){const {last,reason}=stopInfo(r,t);return reason==='Class closed'&&d>=last?'Finished':d<r.start?'Not start':last&&d>last?['Class closed','Term ended'].includes(reason)?'Finished':'Withdrawn':pause(r,d)?'Temporary withdrawal':'Inprocess'}
function load(){try{return JSON.parse(localStorage.getItem(key))||createData()}catch{return createData()}}
// Rows for the Enrichment tab of the child record. An older entry for a course managed here is replaced, never repeated.
function forChild(name,older=[]){
 const db=load(),rows=db.students.filter(r=>r.child===name).map(r=>{
  const t=(db.rooms||classes).find(x=>x.id===r.room),c=db.courses.find(x=>x.id==t.course),{last,reason}=stopInfo(r,t);
  return {cls:t.name,prog:t.programme||c.name,sched:t.schedule,trainer:t.trainer,start:r.start,end:last,left:!last?undefined:['Class closed','Term ended'].includes(reason)?'finished':'withdrawn',how:last&&last<today?reason:''}
 });
 return [...rows,...older.filter(e=>!rows.some(r=>r.prog===e.cls))]
}
upgrade();trim();
return {key,baseData,onLeave,ALL,allLevels,centres,holidays,get today(){return today},setToday(d){today=d},centreSG,centreMY,bukit,country,models,children,classes,fees,feeAt,feeChoices,resolvePrice,kid,room,createData,enrolmentEnd,stopInfo,pause,status,forChild}
})();
