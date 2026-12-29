'use strict';
const {centreSG,centreMY,bukit,children,classes:classes7,fees,kid,createData,pause}=Enrichment7;
const rooms=(data=db)=>data.rooms||classes7,room=(id,data=db)=>rooms(data).find(t=>t.id===id);
const stopInfo=r=>Enrichment7.stopInfo(r,room(r.room)),status=(r,d=today)=>Enrichment7.status(r,d,room(r.room));
const courseFor=id=>db.courses.find(x=>x.id==id),canManage=()=>['team','hq'].includes(role);
const ended=r=>['Finished','Withdrawn'].includes(status(r));
const days7=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const weekdays=t=>t.days.map(n=>days7[n].slice(0,3)).join(' / ');
const brandOf=t=>t.brand||Enrichment7.centres.find(c=>c.name===t.centre)?.brand||'Small Wonder';
const moneyCode=t=>Enrichment7.country[t.centre]==='Malaysia'?'MYR':'SGD';
const distinct=values=>[...new Set(values)];
const programme=t=>programmeOf(t).name;
const termName=t=>t?t.name+' · '+t.year:'—';
function availableTerms(centre){
 const profile=Enrichment7.centres.find(x=>x.name===centre);
 if(!profile)return [];
 return Academic.forCentre(Academic.read().years,centre,profile).flatMap(y=>y.terms.map(q=>({id:q.id,name:q.name,year:y.name,from:q.from,to:q.to}))).sort(Academic.byDate)
}
// Pre-S7 sample classes ran across terms. Preserve existing registers and locate
// them in the latest applicable academic term without truncating old records.
const classTerm=t=>t.term||availableTerms(t.centre).filter(q=>q.from<=(t.closed||today)).at(-1);
// One status for the list, the filter and the class page. A class that was closed stays Closed after its last session.
const CLASS_STATES=['Not started','In progress','Ended','Closed'];
const lastClassDay=t=>classSessions(t).at(-1)||Enrichment7.enrolmentEnd(t);
const classState=t=>t.closed&&t.closed<=today?'Closed':today<(t.startDate||t.first||classTerm(t)?.from||'')?'Not started':lastClassDay(t)<today?'Ended':'In progress';
const isShut=t=>['Closed','Ended'].includes(classState(t));
const trainerName=()=>role==='trainer'?'Mei Ling Chua':role?.startsWith('trainer-')?trainers[+role.slice(8)]:'';
const visibleClass=t=>!!t&&(!trainerName()||t.trainer===trainerName());
const canMarkAttendance=t=>visibleClass(t);
const clock=()=>page==='enrichment'?testClock().time:new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Singapore',hour:'2-digit',minute:'2-digit'});
const canEditAttendance=(t,d)=>visibleClass(t)&&d<=today;
const members=t=>db.students.filter(r=>r.room===t.id);
const presentSeats=(t,d)=>members(t).filter(r=>r.start<=d&&(!stopInfo(r).last||stopInfo(r).last>=d)).length;
const countStudents=t=>members(t).filter(r=>!ended(r)).length;
const bookOf=(data=db)=>data?.feeBook?{...fees,...data.feeBook}:fees;
const feeName=(key,book=bookOf())=>Enrichment7.feeAt(key,today,book)?.name||book[key]?.versions?.at(-1)?.name||key;
const defaultFee=t=>t.fee||({'1':'Mandarin tuition','2':'Drama term','3':'Robotics kit','4':'Creative arts'}[t.course]||'Class fee');
// 'Per month' and the unit Month say the same thing. A fee item without a unit has neither.
const unitFor=model=>model==null?'Session':model&&model[4].toUpperCase()+model.slice(5);
// Manual amounts belong only to unmigrated prototype records. Never override a linked fee.
function quoteFor(t,key,asOf,model,student,book=bookOf()){
 if(!t.fee&&Object.hasOwn(t,'price'))return {amount:t.price,scope:'Legacy fee',asOf};
 return Enrichment7.resolvePrice(key,t.centre,asOf,student,unitFor(model),book)
}
// The price in effect today. The date itself is not shown.
function displayFee(t,model){
 const key=defaultFee(t),q=!t.fee&&Object.hasOwn(t,'price')?quoteFor(t,key,today,model):levelQuote(key,t.centre,model,classLevel(t));
 return (q.reason||currency(q.amount,moneyCode(t)))+(q.scope?'<small>'+q.scope+'</small>':'')
}
const modelFor=key=>{const unit=Enrichment7.feeAt(key,today,bookOf())?.unit;return unit?'Per '+unit.toLowerCase():''};
const modelOf=(t,data=db)=>t.model??data.courses.find(x=>x.id==t.course)?.model;
const feeTitle=model=>model?'Fee p'+model.slice(1):'Fee';
const sessions=(t,start,end)=>{
 const from=t.first&&t.first>start?t.first:start,to=[end,t.closed,t.lastSession||t.term?.to].filter(Boolean).sort()[0],dates=[];
 if(!from||!to||from>to)return dates;
 for(let d=from;d<=to;d=Academic.addDays(d,1)){
  const pattern=t.patterns?.filter(p=>p.from<=d).at(-1)||t;
  if(!t.excludedDates?.includes(d)&&pattern.days.includes(new Date(d+'T00:00Z').getUTCDay()))dates.push(d)
 }
 return dates
};
const sessionTime=(t,d)=>t.sessionTimes?.[d]||t.patterns?.filter(p=>p.from<=d).at(-1)?.time||t.time;
const monthEnd=m=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).toISOString().slice(0,10);
// Everyone in the class on that day. A child on temporary withdrawal stays in the list with that status (BR-027).
const roster=(id,d)=>db.students.filter(r=>r.room===id&&(['Inprocess','Temporary withdrawal'].includes(status(r,d))||room(id).closed===d&&r.start<=d&&stopInfo(r).last===d)).sort((a,b)=>a.child.localeCompare(b.child));
const defaultQueue=[{id:'req1',room:'M1',child:'Oliver Ong',by:'Centre · Serene Koh',at:'21/12/2026, 09:20:00'},{id:'req2',room:'M1',child:'Ella Lim',by:'Parents App · Sarah Lim',at:'22/12/2026, 15:10:00'}];
const waitingFor=t=>(db.requests||defaultQueue).filter(q=>q.room===t.id&&!q.result);
function decide(q,result){db.requests??=structuredClone(defaultQueue);db.requests.find(x=>x.id===q.id).result=result}
// A class in use has an enrolment or attendance.
const inUse=t=>members(t).length>0||waitingFor(t).length>0||Object.keys(db.registers).some(k=>k.startsWith(t.id+':'));
const ownRoom=t=>{db.rooms??=structuredClone(classes7);return room(t.id)};
function historyRows(t){
 const lines=[];
 const collect=(item,what)=>{for(const x of item.log||[])lines.push({...x,what,cls:t.name,centre:t.centre})};
 if(!t.custom)collect(courseFor(t.course),programme(t));
 collect(t,t.name);for(const r of members(t))collect(r,r.child);
 for(const [key,r] of Object.entries(db.registers))if(key.startsWith(t.id+':'))collect(r,date(key.split(':')[1]));
 return lines
}
// The first sample classes took over the creation of their course.
const createdLog=t=>(t.log||[]).some(l=>l.action==='Created')?t.log:t.custom?[]:courseFor(t.course)?.log;
let openedRoom='',previousList=null;
// ---- Programmes ------------------------------------------------------------
// A programme belongs to a centre and can open many classes. Classes keep its id, so a rename or a stop never breaks the link.
// Older classes have no id yet: their programme is read from the class until something is saved.
function programmesOf(data=db){
 const list=(data.programmes||[]).map(x=>({status:'Active',provider:'',description:'',level:'',fee:'',...x,id:x.id||'p:'+x.centre+'|'+x.name}));
 for(const t of rooms(data)){
  if(list.some(x=>x.id===t.programmeId))continue;
  const c=data.courses.find(x=>x.id==t.course)||{},name=t.programme||c.name;
  if(list.some(x=>x.centre===t.centre&&x.name===name))continue;
  let id='p:'+t.centre+'|'+name;while(list.some(x=>x.id===id))id+='#';
  list.push({id,centre:t.centre,name,provider:c.provider||'',description:t.description??c.description??'',level:t.custom?classLevel(t):(c.levels||[]).join(', '),fee:t.fee||(Object.hasOwn(t,'price')?'':defaultFee(t)),status:c.status||'Active',log:t.custom?[]:structuredClone(c.log||[])})
 }
 return list
}
const programmeOf=(t,list=programmesOf())=>list.find(x=>x.id===t.programmeId)||list.find(x=>x.centre===t.centre&&x.name===(t.programme||courseFor(t.course)?.name));
const classesOf=p=>{const list=programmesOf();return rooms().filter(t=>programmeOf(t,list)?.id===p.id)};
const describe=t=>t.description??programmeOf(t).description;
// Writes the programmes and the link of every class before the first change.
function ownProgrammes(){
 const list=structuredClone(programmesOf());db.rooms??=structuredClone(classes7);
 for(const t of db.rooms){
  const p=programmeOf(t,list);t.programmeId=p.id;p.used=true;
  if(t.description===p.description)delete t.description
 }
 return db.programmes=list
}
const catalogue=()=>programmesOf().filter(p=>!trainerName()||classesOf(p).some(visibleClass));
function programmeForm(p){
 const linked=p?classesOf(p):[],used=!!p&&(p.used||linked.length>0);
 const f=openForm(p?'Edit enrichment programme':'Add enrichment programme','<div class="two course-editor">'+
  field('Programme name *',inp('programmeName',p?.name,'text','required maxlength="150"'))+
  field('Centre *',sel('centre',[['','Choose'],...Enrichment7.centres.map(x=>[x.name,x.name,1])],p?.centre||'','required '+(used?'disabled':'')))+
  field('Provider',inp('provider',p?.provider,'text','maxlength="150"'))+field('Status *',sel('status',['Active','Inactive'],p?.status||'Active','required'))+
  field('Description',area('description',p?.description),true)+pickField('Level','level','findLevel','Search levels',[],[])+
  field('Default fee item',sel('fee',[]))+'<div class="field"><span>Fee type</span><output id="programme-unit">—</output></div></div>','Save',(v,fd,form)=>{
  const name=v.programmeName.trim(),centre=used?p.centre:v.centre;
  if(programmesOf().some(x=>x.id!==p?.id&&x.centre===centre&&plain(x.name)===plain(name)))return fieldError(form,'programmeName','This programme already exists at this centre.')?.focus();
  const next={name,centre,provider:v.provider.trim(),status:v.status,description:v.description.trim(),level:picksOf(form,'level').join(', '),fee:v.fee};
  const diff=differences({name:'Programme name',centre:'Centre',provider:'Provider',status:'Status',description:'Description',level:'Level',fee:'Default fee item'},p||{},next,(x,k)=>k==='fee'&&x?feeName(x):x);
  if(!diff)return nothingChanged();
  const list=ownProgrammes();let item=list.find(x=>x.id===p?.id);
  if(!item)list.push(item={id:uid()});
  Object.assign(item,next);audit(item,p?'Edited':'Created',p?diff:'');
  for(const t of db.rooms)if(t.programmeId===item.id)t.programme=name;
  if(!p){filters={};pageNo=1}save()
 },true);
 const e=f.elements,picks=bindPicks(f,'level',()=>{},ALL);
 const unit=()=>{f.querySelector('#programme-unit').textContent=e.fee.value?modelFor(e.fee.value)||'—':'—'};
 function sync(){
  const centre=e.centre.value,open=levelsOf(centre),values=open.length?[ALL,...open]:[],own=p?.centre===centre,keys=centre?Enrichment7.feeChoices(centre,bookOf()):[];
  // A stopped fee item stays readable on the programme that has it.
  if(own&&p.fee&&!keys.includes(p.fee))keys.unshift(p.fee);
  e.findLevel.disabled=!values.length;e.findLevel.placeholder=values.length?'Search levels':'Select a centre first';
  picks.fill(values.map(x=>[x,x]),own?p.level.split(', '):[]);
  e.fee.disabled=!centre;e.fee.innerHTML=opts([['',centre?'—':'Select a centre first'],...keys.map(k=>[k,itemLabel(k,keys),1])],own?p.fee:'');unit()
 }
 e.centre.oninput=sync;e.fee.oninput=unit;sync()
}
function programmeAction(a,id){
 const p=catalogue().find(x=>x.id===id);if(!p)return;
 const linked=classesOf(p).filter(visibleClass);
 if(a==='programme')return openForm(p.name,facts([['Centre',p.centre],['Provider',p.provider],['Description',p.description],['Level',p.level],['Default fee item',p.fee&&feeName(p.fee)]])+facts([['Fee type',p.fee&&modelFor(p.fee)],['Status',p.status]])+facts([['Classes',linked.map(t=>t.name).join(', ')]])+historyBox(p),'',null,false,canManage()?primary('Edit','editProgramme',id):'');
 if(!canManage())return;
 if(a==='editProgramme')return programmeForm(p);
 if(a!=='dropProgramme')return;
 const who=facts([['Programme name',p.name],['Centre',p.centre]]);
 if(p.used||classesOf(p).length)return openForm('Delete programme',who+note('This programme has been used by a class, so it cannot be deleted. Its classes and enrolments must stay readable. Make it inactive to stop new classes.',true),p.status==='Active'?'Make inactive':'',()=>{
  const item=ownProgrammes().find(x=>x.id===id);item.status='Inactive';audit(item,'Edited',change('Status','Active','Inactive'));save()
 });
 openForm('Delete programme',who+note('Delete this programme?',true),'Delete',()=>{ownProgrammes();db.programmes=db.programmes.filter(x=>x.id!==id);save('Programme deleted.')})
}
// The side menu opens the courses or the programmes, and the address keeps the choice.
function markMenu(){
 if(page!=='enrichment'||!window.frameElement)return;
 const view=tab==='programmes'?tab:'courses';
 parent.document.querySelectorAll('[data-s6nav="enrichment"]').forEach(b=>b.classList.toggle('active',!window.frameElement.hidden&&b.dataset.view===view));
 if(window.frameElement.hidden||!parent.location.protocol.startsWith('http'))return;
 const u=new URL(parent.location.href);if(view==='programmes')u.searchParams.set('list',view);else u.searchParams.delete('list');
 parent.history.replaceState(null,'',u)
}
if(page==='enrichment'&&window.frameElement)window.addEventListener('fee-view',e=>{closeAll();openedRoom='';previousList=null;dispatch('tab',e.detail)});
// The side menu is hidden on small screens.
const menuLink=(name,view)=>page==='enrichment'?btn(name,'tab',view,'link menu-link'):'';
const courseTabs=()=>tabs([['courses','Courses'],...(invoiceScreen()?[['invoices','Invoices']]:[]),['history','History']]);
function enterClass(id,section='overview',period=''){
 if(id&&!visibleClass(room(id)))return;
 if(id&&!openedRoom)previousList={filters,pageNo,sorted,tab};
 openedRoom=id;tab=section;filters=period?{period}:{};pageNo=1;sorted={i:-1,dir:1};
 if(!id&&previousList){({filters,pageNo,sorted,tab}=previousList);previousList=null}
 render()
}
function learningPage(){
 act=learningAction;main.onchange=null;
 if(!tab&&page==='enrichment'&&window.frameElement&&new URLSearchParams(parent.location.search).get('list')==='programmes')tab='programmes';
 const all=rooms().filter(visibleClass),t=all.find(x=>x.id===openedRoom);
 if(!t){
  openedRoom='';if(!['courses','history','programmes',...(invoiceScreen()?['invoices']:[])].includes(tab))tab=invoiceScreen()?'invoices':'courses';
  markMenu();
  if(tab==='programmes'&&page==='enrichment'){
   const items=catalogue();
   main.innerHTML=title('Internal enrichment programmes','Learning · Enrichment',menuLink('Enrichment courses','courses')+(canManage()?primary('＋ Add programme','newProgramme'):''))+list('Programmes',['Programme name','Centre','Provider','Level','Default fee item','Status','Actions'],items.filter(x=>match('centre',x.centre)&&match('state',x.status)&&search([x.name,x.centre,x.provider].join(' '))).map(x=>[btn(x.name,'programme',x.id,'link',RAW),own(x.centre),own(x.provider),esc(x.level||'—'),x.fee?own(feeName(x.fee))+'<small>'+esc(modelFor(x.fee))+'</small>':'—',pill(x.status),actionMenu(x.name,x.id,[['View','programme'],canManage()&&['Edit','editProgramme'],canManage()&&['Delete','dropProgramme']])]),filter('centre',distinct(items.map(x=>x.centre)),'All centres')+filter('state',['Active','Inactive'],'All statuses'));return
  }
  if(tab==='invoices')return invoicePage();
  const brands=distinct(all.map(brandOf)),group=all.filter(t=>match('brand',brandOf(t)));
  const loc=group.filter(t=>match('centre',t.centre));
  const extra=filter('brand',brands,'All brands')+filter('centre',distinct(group.map(t=>t.centre)),'All centres')+filter('term',distinct(loc.map(t=>termName(classTerm(t)))),'All terms');
  const subset=loc.filter(t=>match('term',termName(classTerm(t))));
  const head=courseTabs()+title('Enrichment courses','Learning · Enrichment',menuLink('Internal enrichment programmes','programmes')+(canManage()&&tab==='courses'?primary('＋ Create course','create'):''))+testBar();
  if(tab==='history'){main.innerHTML=head+historyList(subset,extra);return bindTestBar()}
  const rows=subset.filter(t=>search([t.name,t.trainer,t.centre,brandOf(t),t.classroom].join(' '))&&match('state',classState(t))&&(!filters.level||classLevel(t).split(', ').includes(filters.level))).sort((a,b)=>a.name.localeCompare(b.name)).map(t=>{
   const open=!isShut(t),[from,to]=t.time.split('–');
   return [btn(t.name,'course',t.id,'link',RAW),own(t.centre)+'<small>'+esc(brandOf(t))+'</small>',own(t.classroom),esc(termName(classTerm(t))),weekdays(t)+(Object.keys(t.sessionTimes||{}).length?'<small>Custom times</small>':''),from,to,own(t.trainer),classSessions(t).length,String(countStudents(t)),pill(classState(t)),...createdCells(createdLog(t)),actionMenu(t.name,t.id,[['View','course'],canManage()&&open&&['Close class','shut']])]
  });
  main.innerHTML=head+'<div class="course-list">'+list('All courses',['Class name','Centre','Classroom','Term','Weekdays','From','To','Trainer','Sessions','Students','Status','Created by','Created on','Actions'],rows,extra+filter('state',CLASS_STATES,'All statuses')+filter('level',[ALL,...levels].map(x=>[x,x,1]),'Any level'))+'</div>';return bindTestBar()
 }
 if(!['overview','students','sessions','history'].includes(tab))tab='overview';
 const bar=btn('‹ All courses','back','','link')+title(t.name,[t.centre,termName(classTerm(t))].join(' · '),pill(classState(t))+(canManage()&&!isShut(t)?btn('Edit','edit',t.id):'')).replace('<h1>','<h1 '+RAW+'>')+
 tabs([['overview','Overview'],['students','Students'],['sessions','Attendance'],['history','History']])+testBar(t);
 main.innerHTML=bar+(tab==='overview'?overviewTab(t):tab==='students'?studentsTab(t):tab==='sessions'?sessionList(t):historyList([t],''));
 bindTestBar();if(tab==='sessions')bindSession(t);
}
const {ALL,allLevels:levels}=Enrichment7;
// Classes saved before a class had one level keep it only when a single level was picked.
const classLevel=t=>t.level||(t.levels?.length===1?t.levels[0]:ALL);
const levelsOf=centre=>Enrichment7.centres.find(c=>c.name===centre)?.levels||[];
const levelQuote=(key,centre,model,level,asOf=today)=>Enrichment7.resolvePrice(key,centre,asOf,level===ALL||level.includes(', ')?undefined:{level,anyChild:true},unitFor(model),bookOf());
// A class of one level is priced by that level. A class for all levels is priced by the level of each child.
const pricedAs=(t,k)=>classLevel(t)===ALL||classLevel(t).includes(', ')?k:{...k,level:classLevel(t)};
function historyList(group,extra){
 const events=[...group.flatMap(historyRows),...(!openedRoom&&invoiceScreen()&&!filters.term?invoiceHistory():[])];
 return list('History',['When',...(openedRoom?[]:['Centre','Class name']),'Record','Action','Details','By'],events.filter(x=>match('event',x.action)&&search([x.cls,x.what,x.by,x.info,x.action].join(' '))).sort((a,b)=>stamp(b.at).localeCompare(stamp(a.at))).map(x=>[timeCell(x.at),...(openedRoom?[]:[own(x.centre),own(x.cls)]),own(x.what),esc(x.action),'<div class="class-log">'+(x.info||'—').split(' / ').map(logLine).join(' / ')+'</div>',esc(x.by)]),extra+filter('event',distinct(events.map(x=>x.action)),'All actions'))
}
// Older sample classes have no term of their own: they run to the end of their last term, or to today.
const classEnd=t=>t.lastSession||t.term?.to||t.closed||[classTerm(t)?.to,today].filter(Boolean).sort().at(-1);
// Every class day from the first to the last session. The list and the overview show the same number.
function classSessions(t){
 return sessions(t,t.first||classTerm(t)?.from||today,classEnd(t))
}
function overviewTab(t){
 const term=classTerm(t);
 const [from,to]=t.time.split('–'),held=classSessions(t);
 const info=grid(['Class name','Programme name','Course type','Brand','Centre','Level','Classroom','Trainer','Description','Created by · date'],[
  [own(t.name),own(programme(t)),'Enrichment',own(brandOf(t)),own(t.centre),'<span '+RAW+'>'+classLevel(t)+'</span>',own(t.classroom),own(t.trainer),own(describe(t)),createdCell(createdLog(t))]
 ]);
 const schedule=grid(['Term','Start date','End date','Weekdays','From','To','Sessions','Students'],[
  [esc(termName(term)),date(t.startDate||term?.from),date(t.closed||t.endDate||term?.to),weekdays(t),from,to,held.length+(held.at(-1)>(t.endDate||term?.to)?'<small><span>Last session</span> '+date(held.at(-1))+'</small>':''),countStudents(t)+' / '+(t.capacity||12)]
 ]);
 return '<section class="panel class-info"><h2>Class details</h2>'+info+'</section><section class="panel class-schedule"><h2>Class schedule</h2>'+schedule+(held.length?'<details class="session-hours" '+(Object.keys(t.sessionTimes||{}).length?'open':'')+'><summary>Session times</summary>'+grid(['Session','Date','Weekdays','From','To'],held.map((d,i)=>[i+1,date(d),days7[new Date(d+'T00:00Z').getUTCDay()],...sessionTime(t,d).split('–')]))+'</details>':'')+'</section>'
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
