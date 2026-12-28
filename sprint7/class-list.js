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
const isShut=t=>!!(t.closed&&t.closed<=today||Enrichment7.enrolmentEnd(t)<today);
const trainerName=()=>role==='trainer'?'Mei Ling Chua':role?.startsWith('trainer-')?trainers[+role.slice(8)]:'';
const visibleClass=t=>!!t&&(!trainerName()||t.trainer===trainerName());
const canMarkAttendance=t=>['hq','team'].includes(role)||trainerName()===t.trainer;
// A trainer corrects saved attendance only until the session ends. HQ can correct it at any time.
const clock=()=>new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Singapore',hour:'2-digit',minute:'2-digit'});
const canEditAttendance=(t,d)=>['hq','team'].includes(role)||trainerName()===t.trainer&&d===today&&clock()<=sessionTime(t,d).split('–')[1];
const members=t=>db.students.filter(r=>r.room===t.id);
const presentSeats=(t,d)=>members(t).filter(r=>r.start<=d&&(!stopInfo(r).last||stopInfo(r).last>=d)).length;
const countStudents=t=>members(t).filter(r=>!ended(r)).length;
const bookOf=(data=db)=>data?.feeBook?{...fees,...data.feeBook}:fees;
const feeName=(key,book=bookOf())=>Enrichment7.feeAt(key,today,book)?.name||book[key]?.versions?.at(-1)?.name||key;
const defaultFee=t=>t.fee||({'1':'Mandarin tuition','2':'Drama term','3':'Robotics kit','4':'Creative arts'}[t.course]||'Class fee');
const unitFor=model=>({'Per month':'Month','Per term':'Term','Per package':'Package'})[model]||'Session';
// Manual amounts belong only to unmigrated prototype records. Never override a linked fee.
function quoteFor(t,key,asOf,model,student,book=bookOf()){
 if(!t.fee&&Object.hasOwn(t,'price'))return {amount:t.price,scope:'Legacy fee',asOf};
 return Enrichment7.resolvePrice(key,t.centre,asOf,student,unitFor(model),book)
}
function displayFee(t,month,model){
 const asOf=model==='Per term'?classTerm(t)?.from:month+'-01',key=defaultFee(t);
 const all=!t.fee&&Object.hasOwn(t,'price')?[{...quoteFor(t,key,asOf,model),levels:[]}]:levelQuotes(key,t.centre,asOf,model,classLevels(t));
 return all.map(q=>'<div>'+quoteText(q,t.centre,all.length>1)+'</div>').join('')+'<small>'+(all[0].scope?'<span>'+all[0].scope+'</span> · ':'')+date(asOf)+'</small>'
}
const feeTitle=model=>model==='Per session'?'Fee per session':model==='Per month'?'Fee per month':model==='Per package'?'Package fee':'Term fee';
const sessions=(t,start,end)=>{
 const from=t.first&&t.first>start?t.first:start,to=[end,t.closed,t.lastSession||t.term?.to].filter(Boolean).sort()[0],dates=[];
 if(!from||!to||from>to)return dates;
 for(let d=from;d<=to;d=Academic.addDays(d,1)){
  const pattern=t.patterns?.filter(p=>p.from<=d).at(-1)||t;
  if(!t.excludedDates?.includes(d)&&pattern.days.includes(new Date(d+'T00:00Z').getUTCDay()))dates.push(d)
 }
 return dates
};
const sessionTime=(t,d)=>t.patterns?.filter(p=>p.from<=d).at(-1)?.time||t.time;
const monthEnd=m=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).toISOString().slice(0,10);
const roster=(id,d)=>db.students.filter(r=>r.room===id&&status(r,d)==='Inprocess').sort((a,b)=>a.child.localeCompare(b.child));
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
function enterClass(id,section='overview',period=''){
 if(id&&!visibleClass(room(id)))return;
 if(id&&!openedRoom)previousList={filters,pageNo,sorted,tab};
 openedRoom=id;tab=section;filters=period?{period}:{};pageNo=1;sorted={i:-1,dir:1};
 if(!id&&previousList){({filters,pageNo,sorted,tab}=previousList);previousList=null}
 render()
}
function learningPage(){
 act=learningAction;main.onchange=null;
 const all=rooms().filter(visibleClass),t=all.find(x=>x.id===openedRoom);
 if(!t){
  openedRoom='';if(!['courses','history'].includes(tab))tab='courses';
  const brands=distinct(all.map(brandOf)),group=all.filter(t=>match('brand',brandOf(t)));
  const loc=group.filter(t=>match('centre',t.centre));
  const extra=filter('brand',brands,'All brands')+filter('centre',distinct(group.map(t=>t.centre)),'All centres')+filter('term',distinct(loc.map(t=>termName(classTerm(t)))),'All terms');
  const subset=loc.filter(t=>match('term',termName(classTerm(t))));
  const head=tabs([['courses','Courses'],['history','History']])+title('Enrichment courses','Learning · Enrichment',canManage()&&tab==='courses'?primary('＋ Create course','create'):'');
  if(tab==='history'){main.innerHTML=head+historyList(subset,extra);return}
  const rows=subset.filter(t=>(!billingScreen()||!filters.bill||hasCharges(t,filters.bill))&&search([t.name,t.trainer,t.centre,brandOf(t),t.classroom].join(' '))&&match('state',isShut(t)?'Closed':'Active')&&match('model',courseFor(t.course).model)).sort((a,b)=>a.name.localeCompare(b.name)).map(t=>{
   const open=!isShut(t),[from,to]=t.time.split('–');
   return [btn(t.name,'course',t.id,'link',RAW),own(t.centre)+'<small>'+esc(brandOf(t))+'</small>',esc(termName(classTerm(t))),weekdays(t),from,to,own(t.trainer),String(countStudents(t)),pill(open?'Active':'Closed'),actionMenu(t.name,t.id,[['View','course'],canManage()&&open&&['Close class','shut'],canManage()&&['Delete','delete']])]
  });
  main.innerHTML=head+list('All courses',['Class name','Centre','Term','Weekdays','From','To','Trainer','Students','Status','Actions'],rows,extra+filter('state',['Active','Closed'],'All statuses')+filter('model',models,'All price models')+(billingScreen()?billingFilter():''));return
 }
 if(!tab)tab='overview';
 const bar=btn('‹ All courses','back','','link')+title(t.name,[t.centre,termName(classTerm(t))].join(' · '),pill(isShut(t)?'Closed':'Active')+(tab==='overview'&&canManage()&&!isShut(t)?btn('Edit','edit',t.id):''))+
 tabs([['overview','Overview'],['students','Students'],['sessions','Attendance'],...(billingScreen()?[['billing','Billing']]:[]),['history','History']]);
 main.innerHTML=bar+(tab==='students'?studentsTab(t):tab==='sessions'?sessionList(t):tab==='history'?historyList([t],''):tab==='billing'&&billingScreen()?billingTab(t):overviewTab(t));
 if(tab==='billing'&&billingScreen())bindBilling(t)
}
// Fee items can have one price per level (BBA-84). A class without a level is open to all of them.
const classLevels=t=>{const own=t.levels||courseFor(t.course).levels;return own.length===levels.length?[]:own};
const levelText=t=>classLevels(t).join(', ')||'All levels';
function levelQuotes(key,centre,asOf,model,picked){
 const find=student=>Enrichment7.resolvePrice(key,centre,asOf,student,unitFor(model),bookOf()),all=find();
 if(all.reason!=='Varies by child'||!picked.length)return [{...all,levels:[]}];
 const out=[];
 for(const level of picked){
  const q=find({level,anyChild:true}),same=out.find(x=>x.amount===q.amount&&x.reason===q.reason);
  same?same.levels.push(level):out.push({...q,levels:[level]})
 }
 return out
}
const quoteText=(q,centre,many)=>(many?q.levels.join(', ')+' · ':'')+(q.reason||currency(q.amount,moneyCode({centre})));
const levels=['Infant Care','Playgroup','Pre-Nursery','Nursery','K1','K2'];
function historyList(group,extra){
 const events=[...group.flatMap(historyRows),...(!openedRoom&&!trainerName()?(db.deletedClasses||[]).filter(x=>match('centre',x.centre)&&match('brand',x.brand)&&match('term',x.term)):[])];
 return list('History',['When','Centre','Class name','Record','Action','Details','By'],events.filter(x=>match('event',x.action)&&search([x.cls,x.what,x.by,x.info,x.action].join(' '))).sort((a,b)=>stamp(b.at).localeCompare(stamp(a.at))).map(x=>[timeCell(x.at),own(x.centre),own(x.cls),own(x.what),esc(x.action),'<div class="class-log">'+(x.info||'—').split(' / ').map(logLine).join(' / ')+'</div>',esc(x.by)]),extra+filter('event',distinct(events.map(x=>x.action)),'All actions'))
}
function overviewTab(t){
 const c=courseFor(t.course),term=classTerm(t),start=t.first||term?.from||today,end=t.lastSession||t.term?.to||t.closed||[term?.to,today].filter(Boolean).sort().at(-1);
 const month=filters.month||(t.first>today?t.first:t.closed||today).slice(0,7);
 const [from,to]=t.time.split('–'),held=sessions(t,start,end);
 const info=grid(['Class name','Course type','Level','Brand','Centre','Classroom','Trainer','Description'],[
  [own(t.name),'Enrichment',levelText(t),own(brandOf(t)),own(t.centre),own(t.classroom),own(t.trainer),own(t.description??c.description)]
 ]);
 const schedule=grid(['Term','Start date','End date','Weekdays','From','To','Sessions','Students','Price model','Fee item',feeTitle(c.model)],[
  [esc(termName(term)),date(t.startDate||term?.from),date(t.endDate||term?.to),weekdays(t),from,to,held.length+(held.at(-1)>(t.endDate||term?.to)?'<small><span>Last session</span> '+date(held.at(-1))+'</small>':''),countStudents(t)+' / '+(t.capacity||12),esc(c.model),own(feeName(defaultFee(t))),displayFee(t,month,c.model)]
 ]);
 return '<section class="panel class-info"><h2>Class details</h2>'+info+'</section><section class="panel class-schedule"><h2>Schedule and fees</h2>'+schedule+'</section>'
}
function studentsTab(t){
 const edit=canManage()&&!isShut(t),counts=attendanceTotals(t);
 const rows=members(t).filter(r=>match('status',status(r))&&search(r.child+' '+kid(r.child).code)).sort((a,b)=>a.child.localeCompare(b.child)).map(r=>{
 const k=kid(r.child),end=stopInfo(r),can=edit&&!ended(r);
 return [btn(r.child,'student',r.id,'link',RAW)+'<small>'+k.code+'</small>',own(k.home),dayCell(r.start),dayCell(end.last),counts.get(r.child)||0,pill(status(r))+(ended(r)?'<small>'+esc(end.reason)+'</small>':''),actionMenu(r.child,r.id,[['View','student'],can&&['Edit','enrol'],can&&['End enrolment','end']])]
 });
 return '<div class="bar"><h2 class="grow"><span>Students</span> ('+countStudents(t)+' / '+(t.capacity||12)+')</h2>'+(edit?btn('Import','import')+primary('＋ Add child','enrol'):'')+'</div>'+
 list('All enrolments',['Child name','Main class','Start date','End date','Sessions attended in class','Status','Actions'],rows,filter('status',['Not start','Inprocess','Temporary withdrawal','Withdrawn','Finished'],'All statuses'))
}
