'use strict';
const {centreSG,centreMY,bukit,models,children,classes:classes7,fees,kid,createData,pause}=Enrichment7;
const rooms=(data=db)=>data.rooms||classes7,room=(id,data=db)=>rooms(data).find(t=>t.id===id);
const stopInfo=r=>Enrichment7.stopInfo(r,room(r.room)),status=(r,d=today)=>Enrichment7.status(r,d,room(r.room));
const courseFor=id=>db.courses.find(x=>x.id==id),canManage=()=>['team','hq'].includes(role);
const ended=r=>['Finished','Withdrawn'].includes(status(r));
const days7=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const weekdays=t=>t.days.map(n=>days7[n].slice(0,3)).join(' / ');
const brandOf=t=>t.brand||Enrichment7.centres.find(c=>c.name===t.centre)?.brand||'Small Wonder';
const moneyCode=t=>Enrichment7.country[t.centre]==='Malaysia'?'MYR':'SGD';
const distinct=values=>[...new Set(values)];
const programme=t=>t.programme||courseFor(t.course).name;
const termName=t=>t?t.name+' · '+t.year:'—';
function availableTerms(centre){
 const profile=Enrichment7.centres.find(x=>x.name===centre);
 if(!profile)return [];
 return Academic.forCentre(Academic.read().years,centre,profile).flatMap(y=>y.terms.map(q=>({id:q.id,name:q.name,year:y.name,from:q.from,to:q.to}))).sort(Academic.byDate)
}
// Pre-S7 sample classes ran across terms. Preserve existing registers and locate
// them in the latest applicable academic term without truncating old records.
const classTerm=t=>t.term||availableTerms(t.centre).filter(q=>q.from<=(t.closed||today)).at(-1);
const isShut=t=>!!(t.closed&&t.closed<=today||t.term?.to<today);
const trainerName=()=>role==='trainer'?'Mei Ling Chua':role?.startsWith('trainer-')?trainers[+role.slice(8)]:'';
const visibleClass=t=>!!t&&(!trainerName()||t.trainer===trainerName());
const canMarkAttendance=t=>role==='hq'||trainerName()===t.trainer;
const members=t=>db.students.filter(r=>r.room===t.id);
const presentSeats=(t,d)=>members(t).filter(r=>r.start<=d&&(!stopInfo(r).last||stopInfo(r).last>=d)).length;
const countStudents=t=>members(t).filter(r=>!ended(r)).length;
const roomFee=t=>t.price??fees[t.fee||({'1':'Mandarin tuition','2':'Drama term','3':'Robotics kit','4':'Creative arts'}[t.course])]?.[t.centre];
const displayFee=t=>currency(roomFee(t),moneyCode(t));
const feeTitle=model=>model==='Per session'?'Fee per session':model==='Per package'?'Package fee':'Term fee';
const sessions=(t,start,end)=>{
 const from=t.first&&t.first>start?t.first:start,to=[end,t.closed,t.term?.to].filter(Boolean).sort()[0],dates=[];
 if(!from||!to||from>to)return dates;
 for(let d=from;d<=to;d=Academic.addDays(d,1)){
  const pattern=t.patterns?.filter(p=>p.from<=d).at(-1)||t;
  if(pattern.days.includes(new Date(d+'T00:00Z').getUTCDay()))dates.push(d)
 }
 return dates
};
const sessionTime=(t,d)=>t.patterns?.filter(p=>p.from<=d).at(-1)?.time||t.time;
const monthEnd=m=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).toISOString().slice(0,10);
const roster=(id,d)=>db.students.filter(r=>r.room===id&&status(r,d)==='Inprocess').sort((a,b)=>a.child.localeCompare(b.child));
const clock=()=>new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Singapore',hour:'2-digit',minute:'2-digit'});
const nextSession=t=>sessions(t,today,t.term?.to||Academic.addDays(today,90)).find(d=>d>today||sessionTime(t,d).slice(0,5)>clock());
const defaultQueue=[{id:'req1',room:'M1',child:'Oliver Ong',by:'Centre · Serene Koh',at:'21/12/2026, 09:20:00'},{id:'req2',room:'M1',child:'Ella Lim',by:'Parents App · Sarah Lim',at:'22/12/2026, 15:10:00'}];
const waitingFor=t=>(db.requests||defaultQueue).filter(q=>q.room===t.id&&!q.result);
function decide(q,result){db.requests??=structuredClone(defaultQueue);db.requests.find(x=>x.id===q.id).result=result}
const ownRoom=t=>{db.rooms??=structuredClone(classes7);return room(t.id)};
function historyRows(t){
 const lines=[];
 const collect=(item,what)=>{for(const x of item.log||[])lines.push({...x,what,cls:t.name,centre:t.centre})};
 if(!t.custom)collect(courseFor(t.course),programme(t));
 collect(t,t.name);for(const r of members(t))collect(r,r.child);
 for(const [key,r] of Object.entries(db.registers))if(key.startsWith(t.id+':'))collect(r,date(key.split(':')[1]));
 return lines
}
let openedRoom='',previousList=null;
function enterClass(id,section='overview'){
 if(id&&!visibleClass(room(id)))return;
 if(id&&!openedRoom)previousList={filters,pageNo,sorted,tab};
 openedRoom=id;tab=section;filters={};pageNo=1;sorted={i:-1,dir:1};
 if(!id&&previousList){({filters,pageNo,sorted,tab}=previousList);previousList=null}
 render()
}
function learningPage(){
 act=learningAction;
 const all=rooms().filter(visibleClass),t=all.find(x=>x.id===openedRoom);
 if(!t){
  openedRoom='';if(!['courses','history'].includes(tab))tab='courses';
  const brands=distinct(all.map(brandOf)),group=all.filter(t=>match('brand',brandOf(t)));
  const loc=group.filter(t=>match('centre',t.centre));
  const extra=filter('brand',brands,'All brands')+filter('centre',distinct(group.map(t=>t.centre)),'All centres')+filter('term',distinct(loc.map(t=>termName(classTerm(t)))),'All terms');
  const subset=loc.filter(t=>match('term',termName(classTerm(t))));
  const head=tabs([['courses','Courses'],['history','History']])+title('Enrichment courses','Learning · Enrichment',canManage()&&tab==='courses'?primary('＋ Create course','create'):'');
  if(tab==='history'){main.innerHTML=head+historyList(subset,extra);return}
  const rows=subset.filter(t=>search([t.name,programme(t),t.trainer,t.centre,brandOf(t)].join(' '))&&match('state',isShut(t)?'Closed':'Active')&&match('model',courseFor(t.course).model)&&(!filters.level||courseFor(t.course).levels.includes(filters.level))).sort((a,b)=>a.name.localeCompare(b.name)).map(t=>{
   const open=!isShut(t),model=courseFor(t.course).model;
   return [btn(t.name,'course',t.id,'link',RAW),own(programme(t)),own(t.centre)+'<small>'+esc(brandOf(t))+'</small>',esc(termName(classTerm(t))),weekdays(t),t.time,esc(t.trainer),model==='Per session'?displayFee(t):'—<small>'+esc(model)+'</small>',String(countStudents(t)),pill(open?'Active':'Closed'),actionMenu(t.name,t.id,[['View','course'],canManage()&&open&&['Edit','edit'],canManage()&&open&&['Close class','shut'],canManage()&&['Delete','delete']])]
  });
  main.innerHTML=head+list('All courses',['Class name','Programme','Centre','Term','Weekdays','Time','Trainer','Fee per session','Students','Status','Actions'],rows,extra+filter('state',['Active','Closed'],'All statuses')+filter('model',models,'All price models')+filter('level',levels,'All levels'));return
 }
 if(!tab)tab='overview';
 const bar=btn('‹ All courses','back','','link')+title(t.name,[programme(t),t.centre,termName(classTerm(t))].join(' · '),pill(isShut(t)?'Closed':'Active')+(canManage()&&!isShut(t)?btn('Edit','edit',t.id):''))+
 tabs([['overview','Overview'],['students','Students'],['sessions','Attendance'],['history','History']]);
 main.innerHTML=bar+(tab==='students'?studentsTab(t):tab==='sessions'?sessionList(t):tab==='history'?historyList([t],''):overviewTab(t))
}
const levels=['Infant Care','Playgroup','Pre-Nursery','Nursery','K1','K2'];
function historyList(group,extra){
 const events=[...group.flatMap(historyRows),...(!openedRoom&&!trainerName()?(db.deletedClasses||[]).filter(x=>match('centre',x.centre)&&match('brand',x.brand)&&match('term',x.term)):[])];
 return list('History',['When','Centre','Class name','Record','Action','Details','By'],events.filter(x=>match('event',x.action)&&search([x.cls,x.what,x.by,x.info,x.action].join(' '))).sort((a,b)=>stamp(b.at).localeCompare(stamp(a.at))).map(x=>[timeCell(x.at),own(x.centre),own(x.cls),own(x.what),esc(x.action),'<div class="class-log">'+esc(x.info||'—')+'</div>',esc(x.by)]),extra+filter('event',distinct(events.map(x=>x.action)),'All actions'))
}
function overviewTab(t){
 const c=courseFor(t.course),term=classTerm(t),next=nextSession(t),start=t.first||term?.from||today,end=t.term?.to||t.closed||[term?.to,today].filter(Boolean).sort().at(-1);
 const month=filters.month||(t.first>today?t.first:t.closed||today).slice(0,7);
 const rows=classCharges(t,month);
 const info=[['Class name',t.name],['Programme',programme(t)],['Course type','Enrichment'],['Brand',brandOf(t)],['Centre',t.centre],['Trainer',t.trainer],['Description',t.description??c.description],['Provider',c.provider],['Levels',c.levels.join(', ')]];
 const schedule=[['Term',termName(term)],['Term dates',term?date(term.from)+' – '+date(term.to):'—'],['Weekdays',weekdays(t)],['Time',t.time],['Sessions',String(sessions(t,start,end).length)],['Next session',next?date(next)+' · '+sessionTime(t,next):'—'],['Students',countStudents(t)+' / '+(t.capacity||12)],['Price model',c.model],[feeTitle(c.model),displayFee(t)]];
 return '<div class="two"><section class="panel"><h2>Class details</h2>'+facts(info)+'</section><section class="panel"><h2>Schedule and fees</h2>'+facts(schedule)+'</section></div>'+
 '<section class="panel"><div class="bar"><h2 class="grow">Charges by child</h2>'+(c.model==='Per term'?pill(termName(term)):inp('month',month,'month','aria-label="Month" data-filter'))+'</div>'+
 grid(['Child','Start date','End date','Sessions charged','Calculation','Amount'],rows)+note('Attendance is for reference only. Charges use scheduled sessions.')+'</section>'
}
function studentsTab(t){
 const edit=canManage()&&!isShut(t),queue=waitingFor(t);
 const rows=members(t).filter(r=>match('status',status(r))&&search(r.child+' '+kid(r.child).code)).sort((a,b)=>a.child.localeCompare(b.child)).map(r=>{
 const k=kid(r.child),end=stopInfo(r),can=edit&&!ended(r);
 return [btn(r.child,'student',r.id,'link',RAW)+'<small>'+k.code+'</small>',own(k.home),dayCell(r.start),dayCell(end.last),r.weekly,esc(r.fee),pill(status(r))+(ended(r)?'<small>'+esc(end.reason)+'</small>':''),actionMenu(r.child,r.id,[['View','student'],can&&['Edit','enrol'],can&&['End enrolment','end']])]
 });
 return '<div class="bar"><h2 class="grow"><span>Students</span> ('+countStudents(t)+' / '+(t.capacity||12)+')</h2>'+(edit?btn('Import','import')+primary('＋ Add child','enrol'):'')+'</div>'+
 list('All enrolments',['Child name','Main class','Start date','End date','Sessions per week','Fee item','Status','Actions'],rows,filter('status',['Not start','Inprocess','Temporary withdrawal','Withdrawn','Finished'],'All statuses'))+
 (queue.length&&!trainerName()?'<section class="panel"><h2>Pending registrations</h2>'+grid(['Child','Main class','Requested by','When','Actions'],queue.map(q=>[own(q.child),own(kid(q.child).home),own(q.by),timeCell(q.at),edit?actionMenu(q.child,q.id,[['Confirm place','accept'],['Decline','decline']]):'']))+'</section>':'')
}
function sessionList(t){
 const m=filters.month||(t.first>today?t.first:t.closed||today).slice(0,7),next=nextSession(t);
 const rows=sessions(t,m+'-01',monthEnd(m)).map(d=>{
 const id=t.id+':'+d,r=db.registers[id],kids=roster(t.id,d),count=k=>r?kids.filter(x=>r.marks[x.id]===k).length:'—',complete=r&&kids.every(k=>r.marks[k.id]);
 return [btn(date(d),'register',id,'link'),sessionTime(t,d),t.trainer,kids.length,count('Present'),count('Absent'),pill(complete?'Taken':'Not taken'),actionMenu(t.name+' '+date(d),id,[['View','register'],r&&canMarkAttendance(t)&&d<=today&&['Edit','editRegister']])]
 });
 return '<section class="panel"><div class="filters">'+inp('month',m,'month','aria-label="Month" data-filter')+'<span class="grow"></span><strong>Next session</strong>'+pill(next?date(next)+' · '+sessionTime(t,next):'—')+'</div>'+grid(['Date','Time','Trainer','Students','Present','Absent','Status','Actions'],rows)+'</section>'
}
