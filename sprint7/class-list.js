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
const canMarkAttendance=t=>visibleClass(t)&&(canManage()||!!trainerName());
const clock=()=>page==='enrichment'?testClock().time:new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Singapore',hour:'2-digit',minute:'2-digit'});
const canEditAttendance=(t,d)=>canMarkAttendance(t)&&d<=today;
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
// Everyone in the class on that day. Centre leave is independent.
const roster=(id,d)=>db.students.filter(r=>r.room===id&&(['Inprocess'].includes(status(r,d))||room(id).closed===d&&r.start<=d&&stopInfo(r).last===d)).sort((a,b)=>a.child.localeCompare(b.child));
const defaultQueue=[{id:'req1',room:'M1',child:'Oliver Ong',by:'Centre · Serene Koh',at:'21/12/2026, 09:20:00'},{id:'req2',room:'M1',child:'Ella Lim',by:'Parents App · Sarah Lim',at:'22/12/2026, 15:10:00'}];
const waitingFor=t=>(db.requests||defaultQueue).filter(q=>q.room===t.id&&!q.result);
function decide(q,result){db.requests??=structuredClone(defaultQueue);db.requests.find(x=>x.id===q.id).result=result}
// A class in use has an enrolment or attendance.
const canDeleteClass=t=>!t.closed&&!members(t).length&&!Object.entries(db.registers).some(([key,r])=>key.startsWith(t.id+':')&&Object.values(r.marks||{}).some(Boolean));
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
 const list=(data.programmes||[]).map(x=>({status:'Active',description:'',...x,id:x.id||'p:'+x.centre+'|'+x.name}));
 for(const t of rooms(data)){
  if(list.some(x=>x.id===t.programmeId))continue;
  const c=data.courses.find(x=>x.id==t.course)||{},name=t.programme||c.name;
  if(list.some(x=>programmeSites(x).includes(t.centre)&&x.name===name))continue;
  let id='p:'+t.centre+'|'+name;while(list.some(x=>x.id===id))id+='#';
  list.push({id,centre:t.centre,name,description:t.description??c.description??'',status:c.status||'Active',log:structuredClone(t.custom?(t.log||[]).filter(l=>l.action==='Created').slice(-1):c.log||[])})
 }
 return list
}
const programmeOf=(t,list=programmesOf())=>list.find(x=>x.id===t.programmeId)||list.find(x=>programmeSites(x).includes(t.centre)&&x.name===(t.programme||courseFor(t.course)?.name));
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
// Rules: the name is unique in a centre; the centre is fixed once a class uses the programme; an inactive programme opens
// no new class and keeps the classes it has; only a programme that was never used can be deleted.
let openedProgramme='';
const wasUsed=p=>!!p.used||classesOf(p).length>0;
const programmeSites=p=>p.centres?.length?p.centres:[p.centre];
const siteLabel=p=>programmeSites(p).join(', ');
const siteBrand=centre=>brandOf({centre});
function programmeForm(p){
 const sites=Enrichment7.centres,selected=p?programmeSites(p):[];
 const scope=field('Country',sel('country',[['','All countries'],...distinct(sites.map(c=>c.country))]))+
 field('Brand',sel('brand',[['','All brands'],...distinct(sites.map(c=>c.brand))]))+
 '<div class="wide"><label>Centres *</label> <button type="button" class="link" data-sites>Select matching centres</button><div style="max-height:180px;overflow:auto">'+
 sites.map((c,i)=>'<label class="bar" data-site="'+i+'"><input type="checkbox" name="sites" value="'+esc(c.name)+'" '+(selected.includes(c.name)?'checked':'')+'>'+own(c.name)+'</label>').join('')+'</div><small data-summary></small></div>';
 const f=openForm(p?'Edit enrichment programme':'Add enrichment programme','<div class="two">'+
  field('Programme name *',inp('programmeName',p?.name,'text','required maxlength="150"'))+
  field('Provider',inp('provider',p?.provider,'text','maxlength="150"'))+scope+
  field('Description',area('description',p?.description,'maxlength="500"'),true)+field('Status *',sel('status',['Active','Inactive'],p?.status||'Active','required')+'<small>An inactive programme cannot open new classes.</small>')+'</div>','Save',(v,fd,form)=>{
  if(!canManage())return;
  const name=v.programmeName.trim().replace(/\s+/g,' '),centres=fd.getAll('sites'),centre=centres[0];
  if(!centre)return fail('Select at least one centre.');
  if(p&&classesOf(p).some(t=>!centres.includes(t.centre)))return fail('Keep centres with existing classes.');
  if(programmesOf().some(x=>x.id!==p?.id&&programmeSites(x).some(c=>centres.includes(c))&&plain(x.name)===plain(name)))return fieldError(form,'programmeName','This programme already exists at this centre.')?.focus();
  const next={name,centre,centres,provider:v.provider.trim(),description:v.description.trim(),status:v.status};
  const diff=differences({name:'Programme name',centres:'Centres',provider:'Provider',description:'Description',status:'Status'},p?{...p,centres:siteLabel(p)}:{},{...next,centres:centres.join(', ')});
  if(!diff)return nothingChanged();
  const list=ownProgrammes();let item=list.find(x=>x.id===p?.id);
  if(!item)list.push(item={id:uid()});
  Object.assign(item,next);audit(item,p?'Edited':'Created',p?diff:'');
  for(const t of db.rooms)if(t.programmeId===item.id)t.programme=name;
  if(!p){filters={};pageNo=1}save()
 });
 // The name is checked within the centre, so a new centre clears its message.
 const rows=[...f.querySelectorAll('[data-site]')];
 function refresh(){
  for(const row of rows){
   const c=sites[row.dataset.site];
   row.style.display=['country','brand'].every(key=>!f.elements[key].value||f.elements[key].value===c[key])?'':'none'
  }
  f.querySelector('[data-summary]').textContent=new FormData(f).getAll('sites').join(', ')
 }
 f.querySelector('[data-sites]').onclick=()=>{for(const row of rows)if(!row.style.display)row.querySelector('input').checked=true;refresh()};
 f.onchange=refresh;refresh();
 f.oninput=()=>{const n=f.elements.programmeName;n.removeAttribute('aria-invalid');n.closest('.field').querySelector('.field-error')?.remove()}
}
function programmeAction(a,id){
 if(a==='programmeList'){openedProgramme='';tab='programmes';filters={};pageNo=1;sorted={i:-1,dir:1};return render()}
 const p=catalogue().find(x=>x.id===id);if(!p)return;
 if(a==='programme'){openedProgramme=id;tab='programmes';filters={};pageNo=1;sorted={i:-1,dir:1};return render()}
 if(!canManage())return;
 if(a==='editProgramme')return programmeForm(p);
 const who=facts([['Programme name',p.name],['Centre',siteLabel(p)]]);
 const change_=to=>{const item=ownProgrammes().find(x=>x.id===id),old=item.status;item.status=to;audit(item,'Edited',change('Status',old,to));save()};
 if(a==='stopProgramme'&&p.status==='Active')return openForm('Make programme inactive',who+facts([['Open classes',classesOf(p).filter(t=>!isShut(t)).length]])+note('No new class can be opened from this programme. Its classes, enrolments and attendance continue.',true),'Make inactive',()=>change_('Inactive'));
 if(a==='startProgramme'&&p.status==='Inactive')return openForm('Make programme active',who+note('New classes can be opened from this programme again.'),'Make active',()=>change_('Active'));
 if(a!=='dropProgramme')return;
 if(wasUsed(p))return openForm('Delete programme',who+note('This programme has been used by a class, so it cannot be deleted. Its classes and enrolments must stay readable. Make it inactive to stop new classes.',true),p.status==='Active'?'Make inactive':'',()=>change_('Inactive'));
 openForm('Delete programme',who+note('Delete this programme?',true),'Delete',()=>{
  ownProgrammes();const gone=db.programmes.find(x=>x.id===id);if(wasUsed(gone))return fail('This programme has been used by a class, so it cannot be deleted.');
  db.programmes=db.programmes.filter(x=>x!==gone);
  // The history keeps every line of a deleted programme.
  audit(gone,'Deleted');(db.deletedPrograms??=[]).push({name:gone.name,centre:gone.centre,log:gone.log});openedProgramme='';save('Programme deleted.')
 })
}
const programmeMenu=p=>[['View','programme'],canManage()&&['Edit','editProgramme'],canManage()&&(p.status==='Active'?['Make inactive','stopProgramme']:['Make active','startProgramme']),canManage()&&['Delete','dropProgramme']];
function programmeHistory(items,extra=''){
 const lines=items.flatMap(p=>(p.log||[]).map(l=>({...l,name:p.name,centre:siteLabel(p),sites:programmeSites(p)}))).filter(l=>l.sites.some(c=>match('centre',c))&&match('event',l.action)&&search([l.name,l.by,l.info,l.action].join(' '))).sort((a,b)=>stamp(b.at).localeCompare(stamp(a.at)));
 return list('History',['When',...(openedProgramme?[]:['Programme name','Centre']),'Action','Details','By'],lines.map(l=>[timeCell(l.at),...(openedProgramme?[]:[own(l.name),own(l.centre)]),esc(l.action),'<div class="class-log">'+(l.info||'—').split(' / ').map(logLine).join(' / ')+'</div>',own(l.by)]),extra+filter('event',distinct(items.flatMap(p=>(p.log||[]).map(l=>l.action))),'All actions'))
}
const programmeTabs=first=>tabs([['programmes',first],['programmeHistory','History']]);
const tile=(name,n)=>'<div class="tile"><small>'+name+'</small><div class="stat">'+n+'</div></div>';
function programmePage(){
 const items=catalogue(),p=items.find(x=>x.id===openedProgramme),all=distinct(items.flatMap(programmeSites));
 if(p){
  const mine=classesOf(p).filter(visibleClass),open=mine.filter(t=>!isShut(t));
  const top=btn('‹ All programmes','programmeList','','link')+title(p.name,siteLabel(p),pill(p.status)+(canManage()?btn(p.status==='Active'?'Make inactive':'Make active',p.status==='Active'?'stopProgramme':'startProgramme',p.id)+btn('Edit','editProgramme',p.id):'')).replace('<h1>','<h1 '+RAW+'>')+programmeTabs('Classes');
  if(tab==='programmeHistory'){main.innerHTML=top+programmeHistory([p]);return}
  const rows=mine.filter(t=>match('state',classState(t))&&search([t.name,t.trainer].join(' '))).sort((a,b)=>a.name.localeCompare(b.name)).map(t=>[btn(t.name,'course',t.id,'link',RAW),own(t.centre),esc(termName(classTerm(t))),'<span '+RAW+'>'+esc(classLevel(t))+'</span>',own(t.trainer),weekdays(t),t.time,countStudents(t)+' / '+(t.capacity||12),pill(classState(t)),...createdCells(createdLog(t))]);
  main.innerHTML=top+'<div class="grid">'+tile('Classes',mine.length)+tile('Open classes',open.length)+tile('Students',open.reduce((n,t)=>n+countStudents(t),0))+'</div>'+
   (p.provider?facts([['Provider',p.provider]]):'')+(p.description?'<section class="panel programme-about"><h2>Description</h2><p>'+own(p.description)+'</p></section>':'')+(p.status==='Active'?'':note('An inactive programme cannot open new classes.'))+
   list('Classes',['Class name','Centre','Term','Level','Trainer','Weekdays','Time','Students','Status','Created by','Created on'],rows,filter('state',CLASS_STATES,'All statuses'));return
 }
 openedProgramme='';
 const top=programmeTabs('Programmes')+title('Internal enrichment programmes','Learning · Enrichment',menuLink('Enrichment classes','courses')+(canManage()&&tab==='programmes'?primary('＋ Add programme','newProgramme'):''));
 if(tab==='programmeHistory'){main.innerHTML=top+programmeHistory([...items,...(trainerName()?[]:db.deletedPrograms||[])],filter('centre',all,'All centres'));return}
 const brands=distinct(all.map(siteBrand)),sites=all.filter(c=>match('brand',siteBrand(c)));
 const rows=items.filter(x=>programmeSites(x).some(c=>sites.includes(c)&&match('centre',c))&&match('state',x.status)&&search([x.name,siteLabel(x),x.provider,x.description].join(' '))).sort((a,b)=>a.name.localeCompare(b.name)||a.centre.localeCompare(b.centre)).map(x=>{
  const mine=classesOf(x).filter(visibleClass),open=mine.filter(t=>!isShut(t)).length;
  return [btn(x.name,'programme',x.id,'link',RAW)+(x.description?'<small class="about">'+own(x.description)+'</small>':''),own(distinct(programmeSites(x).map(siteBrand)).join(', ')),own(siteLabel(x)),'<span data-order="'+mine.length+'">'+mine.length+'</span>',String(open),pill(x.status),...createdCells(x.log),actionMenu(x.name+' '+x.centre,x.id,programmeMenu(x))]
 });
 main.innerHTML=top+list('All programmes',['Programme name','Brand','Centre','Classes','Open classes','Status','Created by','Created on','Actions'],rows,filter('brand',brands,'All brands')+filter('centre',sites,'All centres')+filter('state',['Active','Inactive'],'All statuses'))
}
// The side menu opens the courses or the programmes, and the address keeps the choice.
function markMenu(){
 if(page!=='enrichment'||!window.frameElement)return;
 const view=tab.startsWith('programme')?'programmes':'courses';
 parent.document.querySelectorAll('[data-s6nav="enrichment"]').forEach(b=>b.classList.toggle('active',!window.frameElement.hidden&&b.dataset.view===view));
 if(window.frameElement.hidden||!parent.location.protocol.startsWith('http'))return;
 const u=new URL(parent.location.href);if(view==='programmes')u.searchParams.set('list',view);else u.searchParams.delete('list');
 parent.history.replaceState(null,'',u)
}
if(page==='enrichment'&&window.frameElement)window.addEventListener('fee-view',e=>{closeAll();openedRoom=openedProgramme='';previousList=null;dispatch('tab',e.detail)});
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
  openedRoom='';if(!['courses','history',...(page==='enrichment'?['programmes','programmeHistory']:[]),...(invoiceScreen()?['invoices']:[])].includes(tab))tab=invoiceScreen()?'invoices':'courses';
  markMenu();
  if(tab.startsWith('programme'))return programmePage();
  if(tab==='invoices')return invoicePage();
  const brands=distinct(all.map(brandOf)),group=all.filter(t=>match('brand',brandOf(t)));
  const loc=group.filter(t=>match('centre',t.centre));
  const extra=filter('brand',brands,'All brands')+filter('centre',distinct(group.map(t=>t.centre)),'All centres')+filter('term',distinct(loc.map(t=>termName(classTerm(t)))),'All terms');
  const subset=loc.filter(t=>match('term',termName(classTerm(t))));
  const head=courseTabs()+title('Enrichment classes','Learning · Enrichment',menuLink('Internal enrichment programmes','programmes')+(canManage()&&tab==='courses'?primary('＋ Create course','create'):''))+testBar();
  if(tab==='history'){main.innerHTML=head+historyList(subset,extra);return bindTestBar()}
  const rows=subset.filter(t=>search([t.name,t.trainer,t.centre,brandOf(t),t.classroom].join(' '))&&match('state',classState(t))&&(!filters.level||classLevel(t).split(', ').includes(filters.level))).sort((a,b)=>a.name.localeCompare(b.name)).map(t=>{
   const [from,to]=t.time.split('–');
   return [btn(t.name,'course',t.id,'link',RAW),own(t.centre)+'<small>'+esc(brandOf(t))+'</small>',own(t.classroom),esc(termName(classTerm(t))),weekdays(t)+(Object.keys(t.sessionTimes||{}).length?'<small>Custom times</small>':''),from,to,own(t.trainer),classSessions(t).length,String(countStudents(t)),pill(classState(t)),...createdCells(createdLog(t)),actionMenu(t.name,t.id,[['View','course'],canManage()&&['Duplicate class','duplicate'],canManage()&&!t.closed&&['Close class','shut'],canManage()&&canDeleteClass(t)&&['Delete class','deleteClass']])]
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
 const held=classSessions(t);
 const info=grid(['Class name','Programme name','Course type','Brand','Centre','Level','Classroom','Trainer','Description','Created by','Created on'],[
  [own(t.name),own(programme(t)),'Enrichment',own(brandOf(t)),own(t.centre),'<span '+RAW+'>'+classLevel(t)+'</span>',own(t.classroom),own(t.trainer),own(describe(t)),...createdCells(createdLog(t))]
 ]);
 return '<section class="panel class-info"><h2>Class details</h2>'+info+'</section><section class="panel class-schedule"><h2>Class schedule</h2>'+
  (held.length?grid(['Session','Date','Weekdays','From','To'],held.map((d,i)=>[i+1,date(d),days7[new Date(d+'T00:00Z').getUTCDay()],...sessionTime(t,d).split('–')])):note('There are no sessions in this date range.'))+'</section>'
}
function studentsTab(t){
 const edit=canManage()&&!isShut(t),counts=attendanceTotals(t);
 const rows=members(t).filter(r=>match('status',status(r))&&search(r.child+' '+kid(r.child).code)).sort((a,b)=>a.child.localeCompare(b.child)).map(r=>{
 const k=kid(r.child),end=stopInfo(r),can=edit&&!ended(r);
 return [btn(r.child,'student',r.id,'link',RAW)+'<small>'+k.code+'</small>',own(k.home),dayCell(r.start),dayCell(end.last),counts.get(r.child)||0,pill(status(r))+(ended(r)?'<small>'+esc(end.reason)+'</small>':''),...createdCells(r.log),actionMenu(r.child,r.id,[['View','student'],can&&['Edit','enrol'],can&&['Transfer class','transfer'],can&&['End enrolment','end']])]
 });
 return '<div class="bar"><h2 class="grow"><span>Students</span> ('+countStudents(t)+' / '+(t.capacity||12)+')</h2>'+(edit?btn('Import','import')+primary('＋ Add child','enrol'):'')+'</div>'+
 list('All enrolments',['Child name','Main class','Start date','End date','Sessions attended in class','Status','Created by','Created on','Actions'],rows,filter('status',['Not start','Inprocess','Withdrawn','Finished'],'All statuses'))
}
