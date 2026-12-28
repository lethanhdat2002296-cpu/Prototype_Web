// Enrichment courses, classes and enrolments. Learning › Enrichment and the child record read the same records.
window.Enrichment7=(()=>{
const key='bba-s7-learning-v2',today='2026-12-23';
const centreSG='Small Wonder Tampines',centreMY='Small Wonder Kuala Lumpur',bukit='Small Wonder Bukit Timah';
const country={[centreSG]:'Singapore',[bukit]:'Singapore',[centreMY]:'Malaysia'};
// Levels are configured. A centre offers some of them, and a class takes one level or all of them.
const ALL='All levels',allLevels=['Infant Care','Playgroup','Pre-Nursery','Nursery','K1','K2'];
const offered={[centreSG]:['Nursery','K1','K2'],[bukit]:['Nursery','K1','K2'],[centreMY]:['K1','K2']};
const centres=[
 [centreSG,'Small Wonder'],[bukit,'Small Wonder'],[centreMY,'Small Wonder','Malaysia'],['Small Wonder Mountbatten','Small Wonder'],
 ['Agape Little Uni','Agape'],['Agape Clementi','Agape'],['Odyssey Orchard','Odyssey'],['Brighton Campus','Brighton Montessori'],['Learning Vision Woodlands','Learning Vision']
].map(([name,brand,nation='Singapore'])=>{country[name]=nation;return {name,brand,country:nation,levels:offered[name]||allLevels}});
// How a class is charged. It follows from the unit of its fee item (BBA-84).
const models=['Per session','Per term','Per package','Per month'];
const children=[
 ['Emma Tan','K1',centreSG],['Ethan Tan','Nursery',centreSG],['Sofia Ng','K1',centreSG,'2026-12-14'],['Noah Lee','K1',centreSG,'',[['2026-11-15','2026-12-27']]],['Hana Koh','K2',bukit],
 ['Adam Rahman','K1',centreMY],['Chloe Ng','Nursery',centreSG],['Liam Ng','K1',centreSG],['Ryan Ong','K2',bukit],['Grace Ho','K1',centreSG],
 ['Ava Koh','Nursery',centreSG,'',[['2026-12-01','2026-12-31']]],
 ['Oliver Ong','K1',centreSG],['Ella Lim','K1',centreSG],['Leah Chan','K2',centreSG],['Rafael Tan','K2',bukit],['Idris Ali','K1',centreMY],
 ['Emma Wong','K1','Agape Little Uni'],['Adam Lee','K2','Agape Little Uni'],['Ling Li','K1','Odyssey Orchard'],['Sara Lim','K1','Brighton Campus'],
 ['Grace Tan','K2','Small Wonder Mountbatten'],['Rose Chong','K1','Agape Clementi'],['Luke Teo','K1','Learning Vision Woodlands'],['Ari Lim','K1','Agape Little Uni'],['Kai Lin','K2',centreMY],
 ['Sophia Chen','K1',centreSG,'2027-01-31']
].map(([name,level,centre,left='',pauses=[]],i)=>({name,level,centre,left,pauses,code:'s'+(i+1),home:level+' · '+({K1:'Sunflowers',K2:'Daisies',Nursery:'Tulips'}[level]||'Stars'),allergy:name==='Ethan Tan'?'Milk allergy':''}));
const classes=[
 ['M1','Mandarin Explorers · A',1,centreSG,'Mei Ling Chua',[1,3],'09:00–10:00',,'Language room'],
 ['M2','Mandarin Explorers · B',1,bukit,'Mei Ling Chua',[2,5],'15:00–16:00'],
 ['S1','Speech & Drama · Stars',2,centreSG,'Mr Daniel Ho',[5],'14:00–15:00',,'Drama studio'],
 ['R1','Robotics · Junior',3,centreSG,'Daniel Wong',[2],'15:30–16:30',,'','K1'],
 ['M3','Mandarin Explorers · KL',1,centreMY,'Amy Lim',[1,4],'10:30–11:30',,'','K1'],
 ['A1','Little Artists',4,centreSG,'Rachel Lee',[4],'11:00–12:00','2026-11-30','','Nursery']
].map(([id,name,course,centre,trainer,days,time,closed,classroom='',level=ALL])=>({id,name,course,centre,trainer,days,time,closed,classroom,level,schedule:days.map(n=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][n]).join(' / ')+' · '+time}));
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
 'Monthly club':item('ENR-008',[price(centreSG,120,undefined,'',{centre:null}),price(centreMY,260,undefined,'',{centre:null})],{unit:'Month'})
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
const day=x=>x?x.split('-').reverse().join('/'):'—';
const kid=name=>children.find(x=>x.name===name),room=id=>classes.find(x=>x.id===id);
function createData(){
 const team='HQ Enrichment team',made=(at,info='')=>({at,by:team,action:'Created',info});
 const courses=['Mandarin Explorers','Speech & Drama','Robotics Lab','Art Studio','Creative Movement','Music & Me'].map((name,i)=>({name,id:String(i+1),provider:['Little Scholars','Stage Kids','Tech Lab','Art House','In-house','Music Lab'][i],description:['Language, songs and stories.','Expression and drama.','Build and explore.','Watercolour and collage.','',''][i],levels:i===3?['Nursery','K1']:i<2?['Nursery','K1','K2']:['K1','K2'],model:models[i<3?i:0],status:i===3?'Inactive':'Active',log:[made('02/06/2026, 09:'+(10+i)+':00')]}));
 courses[0].log.unshift({at:'15/06/2026, 14:20:00',by:team,action:'Edited',info:'Description · Language and songs. → Language, songs and stories.'});
 courses[3].log.unshift({at:'30/11/2026, 17:05:00',by:team,action:'Edited',info:'Status · Active → Inactive'});
 const students=[[0,'M1'],[1,'M1','2026-07-01'],[2,'M1'],[3,'M1'],[4,'M2'],[5,'M3'],[0,'S1'],[1,'S1','2026-11-12'],[7,'R1'],[6,'A1'],[9,'M1'],[10,'M1','2026-07-01']].map(([i,r,start='2026-09-01'],j)=>{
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
// An extra session may extend attendance without changing the academic term.
const enrolmentEnd=t=>t.startDate&&t.lastSession?t.lastSession:[t.term?.to,t.lastSession].filter(Boolean).sort().at(-1);
function stopInfo(r,t=room(r.room)){
 const end=[[r.end,'Removed from the class'],[kid(r.child).left,'Left the school'],[t.closed,'Class closed'],[enrolmentEnd(t),'Term ended']].filter(x=>x[0]).sort((a,b)=>a[0].localeCompare(b[0]))[0]||[];
 return {last:end[0]||'',reason:end[1]||''}
}
const pause=(r,d)=>kid(r.child).pauses.some(([from,to])=>from<=d&&d<=to);
function status(r,d=today,t=room(r.room)){const {last,reason}=stopInfo(r,t);return d<r.start?'Not start':last&&d>last?['Class closed','Term ended'].includes(reason)?'Finished':'Withdrawn':pause(r,d)?'Temporary withdrawal':'Inprocess'}
function load(){try{return JSON.parse(localStorage.getItem(key))||createData()}catch{return createData()}}
// Rows for the Enrichment tab of the child record. An older entry for a course managed here is replaced, never repeated.
function forChild(name,older=[]){
 const db=load(),rows=db.students.filter(r=>r.child===name).map(r=>{
  const t=(db.rooms||classes).find(x=>x.id===r.room),c=db.courses.find(x=>x.id==t.course),{last,reason}=stopInfo(r,t);
  return {cls:t.name,prog:t.programme||c.name,sched:t.schedule,trainer:t.trainer,start:r.start,end:last,left:!last?undefined:['Class closed','Term ended'].includes(reason)?'finished':'withdrawn',how:last&&last<today?reason:''}
 });
 return [...rows,...older.filter(e=>!rows.some(r=>r.prog===e.cls))]
}
return {key,ALL,allLevels,centres,today,centreSG,centreMY,bukit,country,models,children,classes,fees,feeAt,feeChoices,resolvePrice,kid,room,createData,enrolmentEnd,stopInfo,pause,status,forChild}
})();
