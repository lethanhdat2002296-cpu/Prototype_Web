'use strict';
const {centreSG,centreMY,bukit,models,children,classes:classes7,fees,kid,room,createData,stopInfo,pause,status}=Enrichment7;
const levels=['Infant Care','Playgroup','Pre-Nursery','Nursery','K1','K2'];
const courseFor=id=>db.courses.find(x=>x.id==id),canManage=()=>['team','hq'].includes(role);
const ended=r=>['Finished','Withdrawn'].includes(status(r));
const hasCourse=c=>classes7.some(t=>t.course==c.id)||db.students.some(x=>room(x.room).course==c.id);
function learningPage(){
 if(!tab)tab=role==='trainer'?'sessions':'courses';
 const nav=role==='trainer'?[]:[['courses','Courses'],['students','Students']];
 const top=tabs([...nav,['sessions','Attendance']]);act=learningAction;
 if(tab==='sessions'){main.innerHTML=top+sessionList();return}
 const courses=db.courses.slice().sort((a,b)=>a.name.localeCompare(b.name));
 if(tab==='courses'){
 const rows=courses.filter(c=>search(c.name+' '+c.provider)&&(!filters.level||c.levels.includes(filters.level))&&match('model',c.model)&&match('status',c.status)).map(c=>[btn(c.name,'course',c.id,'link',RAW),own(c.provider),esc(c.levels.join(', ')),pill(c.model),pill(c.status),actionMenu(c.name,c.id,[['View','course'],canManage()&&['Edit','edit'],canManage()&&['Delete','delete']])]);
 main.innerHTML=top+title('Enrichment courses','Learning · Enrichment',canManage()?primary('＋ Create course','edit'):'')+list('All courses',['Course name','Provider','Levels','Price model','Status','Actions'],rows,filter('level',levels,'All levels')+filter('model',models,'All price models')+filter('status',['Active','Inactive'],'All statuses'));return
 }
 const rows=db.students.slice().sort((a,b)=>a.child.localeCompare(b.child)).flatMap(r=>{
 const k=kid(r.child),t=room(r.room),c=courseFor(t.course),s=status(r),end=stopInfo(r),edit=canManage()&&!ended(r);
 if(!search(r.child)||!match('centre',k.centre)||!match('course',c.id)||!match('room',t.id)||!match('status',s))return [];
 return [[btn(r.child,'student',r.id,'link'),esc(k.centre),own(c.name),own(t.name),r.weekly,esc(r.fee),dayCell(r.start),dayCell(end.last),pill(s)+(ended(r)?'<small>'+end.reason+'</small>':''),actionMenu(r.child+' · '+t.name,r.id,[['View','student'],edit&&['Edit','enrol'],edit&&['End enrolment','end']])]]
 });
 main.innerHTML=top+title('Enrichment students','Learning · Enrichment',canManage()?primary('＋ Add child','enrol'):'')+list('All enrolments',['Child name','Home centre','Course','Class','Sessions per week','Fee item','Start date','End date','Status','Actions'],rows,filter('centre',[centreSG,bukit,centreMY],'All centres')+filter('course',courses.map(c=>[c.id,c.name,1]),'All courses')+filter('room',classes7.map(c=>[c.id,c.name,1]),'All classes')+filter('status',['Not start','Inprocess','Temporary withdrawal','Withdrawn','Finished'],'All statuses'))
}
const COURSE_FIELDS={name:'Course name',provider:'Provider',levels:'Levels',model:'Price model',description:'Description',status:'Status'};
const ENROL_FIELDS={start:'Start date',end:'End date',fee:'Fee item',weekly:'Sessions per week'};
// Old and new value of every field that really changed.
const differences=(names,before,after,show=x=>x)=>Object.keys(names).filter(k=>String(before[k]??'')!==String(after[k]??'')).map(k=>change(names[k],show(before[k],k),show(after[k],k))).join(' / ');
const nothingChanged=()=>{closeAll();toast('No changes to save.')};
function learningAction(a,id){
 const c=courseFor(id),r=db.students.find(x=>x.id===id);
 if(a==='course'&&c)return openForm(c.name,facts([['Course name',c.name],['Provider',c.provider],['Levels',c.levels.join(', ')],['Price model',c.model],['Description',c.description],['Status',c.status]])+historyBox(c),'',null,false,canManage()?primary('Edit','edit',id):'');
 if(a==='student'&&r){const end=stopInfo(r);return openForm(r.child,facts([['Home centre',kid(r.child).centre],['Course',courseFor(room(r.room).course).name],['Class',room(r.room).name],['Schedule',room(r.room).schedule],['Start date',date(r.start)],['End date',date(end.last)],['Status',status(r)],...(ended(r)?[['Reason',end.reason]]:[]),['Fee item',r.fee],['Sessions per week',String(r.weekly)]])+historyBox(r),'',null,false,canManage()&&!ended(r)?primary('Edit','enrol',id):'')}
 if(a==='register'||a==='editRegister')return register(id,a==='editRegister');
 if(!canManage())return;
 if(a==='delete'&&c)return openForm('Delete course','<p>Remove this course from the catalogue?</p>'+facts([['Course name',c.name]]),'Delete',()=>{
  if(hasCourse(c))return fail('This course is in use and cannot be deleted. Set its status to Inactive to stop using it.');
  db.courses=db.courses.filter(x=>x!==c);audit(db,'Deleted',c.name);save('Course deleted.')});
 if(a==='edit'){
 const prev=c||{levels:[],status:'Active'};
 return openForm(c?'Edit course':'Create course','<div class="two">'+field('Course name *',inp('name',prev.name,'text','required maxlength="150"'))+field('Provider',inp('provider',prev.provider))+
 '<div class="wide group" data-required="levels"><strong>Levels *</strong><div class="checks">'+levels.map(l=>'<label>'+inp('levels',l,'checkbox',prev.levels.includes(l)?'checked':'')+' '+esc(l)+'</label>').join('')+'</div></div>'+
 field('Price model *',sel('model',[['','Choose'],...models],prev.model,'required'))+field('Status *',sel('status',['Active','Inactive'],prev.status,'required'))+field('Description',area('description',prev.description),true)+'</div>','Save',(v,fd,form)=>{
 v.name=v.name.trim();v.provider=v.provider.trim();v.levels=fd.getAll('levels');
 if(db.courses.some(x=>x!==c&&x.name.toLowerCase()===v.name.toLowerCase()&&x.provider.toLowerCase()===v.provider.toLowerCase()))return showErrors(form,[['name','This course is already in the catalogue.']]);
 const diff=differences(COURSE_FIELDS,prev,v,x=>Array.isArray(x)?x.join(', '):x);
 if(c&&!diff)return nothingChanged();
 const next=c||{id:uid()};Object.assign(next,v);if(!c)db.courses.push(next);audit(next,c?'Edited':'Created',diff);save()})}
 if(a==='end'&&r&&!ended(r))return openForm('End enrolment',facts([['Child',r.child],['Course',courseFor(room(r.room).course).name],['Class',room(r.room).name]])+note('The end date is the last day of class.')+field('End date *',inp('end',r.end,'date','required')),'Confirm',(v,fd,form)=>{
  if(v.end<r.start)return showErrors(form,[['end',END_BEFORE]]);
  if(v.end===r.end)return nothingChanged();
  const info=change('End date',date(r.end),date(v.end))+' / Removed from the class';r.end=v.end;audit(r,'End enrolment',info);save()});
 if(a==='enrol'&&(!r||!ended(r)))enrolForm(r)
}
const END_BEFORE='The end date cannot be before the start date.';
function enrolForm(r){
 const x=r||{},blank=[['','Choose']],f=openForm(r?'Edit enrolment':'Add child','<div class="two">'+
 (r?'<div class="wide">'+facts([['Child',r.child],['Course',courseFor(room(r.room).course).name],['Class',room(r.room).name]])+'</div>':
 field('Child *',inp('child','','search','required list="childlist" autocomplete="off"')+'<datalist id="childlist">'+opts(children.filter(c=>!c.left||c.left>=today).map(k=>[k.name,k.level+' · '+k.centre]))+'</datalist>',true)+field('Course *',sel('course',blank,'','required'))+field('Class *',sel('room',blank,'','required')))+
 field('Start date *',inp('start',x.start,'date','required'))+field('End date',inp('end',x.end,'date'))+field('Fee item *',sel('fee',[...blank,...Object.keys(fees)],x.fee,'required'))+field('Sessions per week *',inp('weekly',x.weekly,'number','min="1" step="1" required'))+'</div>','Save',(v,fd,form)=>{
 const rec=r||{id:uid(),room:v.room,child:v.child,end:''},errors=[];
 const k=kid(rec.child);
 if(!k||k.left&&k.left<today)errors.push(['child','Choose a child from the list.']);
 if(v.end&&v.end<v.start)errors.push(['end',END_BEFORE]);
 if(!/^\d+$/.test(v.weekly)||+v.weekly<1)errors.push(['weekly','Enter a whole number of 1 or more.']);
 if(!errors.length&&db.students.some(t=>t!==r&&t.child===rec.child&&t.room===rec.room&&(!stopInfo(t).last||stopInfo(t).last>=v.start)&&(!v.end||t.start<=v.end)))errors.push([r?'start':'room','This child is already in this class.']);
 if(!showErrors(form,errors))return;
 const next={start:v.start,end:v.end,fee:v.fee,weekly:+v.weekly},diff=differences(ENROL_FIELDS,rec,next,(value,key)=>['start','end'].includes(key)?date(value):value);
 if(r&&!diff)return nothingChanged();
 Object.assign(rec,next);if(!r)db.students.push(rec);audit(rec,r?'Edited':'Enrolled',diff);save()
 });
 if(r)return;
 const fields=f.elements;
 fields.child.oninput=()=>{let k=kid(fields.child.value);fields.course.innerHTML=opts([...blank,...db.courses.filter(c=>k&&c.status==='Active'&&c.levels.includes(k.level)).map(c=>[c.id,c.name,1])]);fields.course.onchange()};
 fields.course.onchange=()=>{const list=classes7.filter(t=>!t.closed&&t.course==fields.course.value);fields.room.innerHTML=opts([...blank,...list.map(t=>[t.id,t.name+' · '+t.centre+' · '+t.schedule])]);clearErrors(f);if(!list.length&&fields.course.value)fieldError(f,'room','No active class for this course.')};
}
const sessions=(t,start,end)=>{
 const out=[];for(let dt=new Date(start+'T00:00Z');dt.toISOString().slice(0,10)<=end;dt.setUTCDate(dt.getUTCDate()+1)){
 const d=dt.toISOString().slice(0,10);if(t.days.includes(dt.getUTCDay())&&(!t.closed||d<=t.closed))out.push(d)
 }return out
};
const monthEnd=m=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).toISOString().slice(0,10);
const roster=(id,d)=>db.students.filter(r=>r.room===id&&status(r,d)==='Inprocess').sort((a,b)=>a.child.localeCompare(b.child));
const clock=()=>new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Singapore',hour:'2-digit',minute:'2-digit'});
function sessionList(){
 const allRooms=classes7.filter(t=>role!=='trainer'||t.trainer==='Mei Ling Chua'),rooms=allRooms.filter(t=>match('centre',t.centre)),t=rooms.find(x=>x.id===filters.room)||rooms[0],m=filters.month||today.slice(0,7);
 const next=sessions(t,today,Academic.addDays(today,90)).find(d=>d>today||t.time.slice(0,5)>clock());
 const rows=sessions(t,m+'-01',monthEnd(m)).map(d=>{
 const id=t.id+':'+d,r=db.registers[id],count=k=>r?roster(t.id,d).filter(x=>r.marks[x.id]===k).length:'—';
 return [btn(date(d),'register',id,'link'),t.time,own(t.name),t.trainer,count('Present'),count('Absent'),pill(r?'Taken':'Not taken'),actionMenu(t.name+' '+date(d),id,[['View','register'],r&&['trainer','hq'].includes(role)&&['Edit','editRegister']])]
 });
 return title('Enrichment sessions','Learning · Enrichment')+'<div class="panel"><div class="filters">'+filter('centre',[...new Set(allRooms.map(t=>t.centre))],'All centres')+sel('room',rooms.map(c=>[c.id,c.name,1]),t.id,'aria-label="Class" data-filter')+inp('month',m,'month','aria-label="Month" data-filter')+'<span class="grow"></span><strong>Next session</strong>'+pill(next?date(next)+' · '+t.time:'—')+'</div>'+grid(['Date','Time','Class','Trainer','Present','Absent','Status','Actions'],rows)+'</div>'
}
function register(id,editing=false){
 const [rid,d]=id.split(':'),t=room(rid),r=db.registers[id],kids=roster(rid,d),permitted=kids.length&&['trainer','hq'].includes(role),edit=permitted&&(!r||editing);
 if(d>today)return openForm('Session register',note('Attendance opens on the day of the session.',true));
 if(role==='trainer'&&t.trainer!=='Mei Ling Chua')return;
 const form=openForm('Session register',facts([['Class',t.name],['Date',date(d)+' · '+t.time],['Trainer',t.trainer]])+(edit?'<div class="bar">'+btn('Mark all present','markAll')+'</div>':'')+grid(['Child name','Present','Absent'],kids.map(c=>[esc(c.child),...['Present','Absent'].map(v=>inp(c.id,v,'radio','aria-label="'+esc(c.child)+' '+v+'" '+(r?.marks[c.id]===v?'checked ':'')+(edit?'':'disabled')))]))+(edit&&r?field('Reason for change *',area('reason','','required data-required="Enter a reason for the change."')):'')+historyBox(r||{}),edit?'Save':'',v=>{
 if(!edit)return;
 const missing=kids.filter(k=>!v[k.id]).length;if(missing)return fail(missing===1?'1 child has no attendance yet.':missing+' children have no attendance yet.');
 const changes=kids.filter(k=>r?.marks[k.id]!==v[k.id]).map(k=>change(k.child,r?.marks[k.id],v[k.id]));
 if(r&&!changes.length)return nothingChanged();
 const item=db.registers[id]??={marks:{}};for(const k of kids)item.marks[k.id]=v[k.id];
 audit(item,r?'Edited':'Taken',[...changes,...(v.reason?['Reason · '+v.reason.trim()]:[])].join(' / '));save()
 },false,!edit&&permitted?primary('Edit','editRegister',id):'');
 form.querySelector('[data-act=markAll]')?.addEventListener('click',()=>form.querySelectorAll('[value=Present]').forEach(n=>n.checked=true))
}
// ---- Billing ---------------------------------------------------------------
// Terms come from Academic year & terms; months cover the same school year.
const billingTerm=Academic.yearsOf('Small Wonder','Tampines').flatMap(y=>y.terms.map(t=>({id:'T4',label:t.name+' · '+y.name.match(/\d{4}/)[0],from:t.from,to:t.to,term:true}))).filter(t=>t.from<=today).at(-1);
const periods=[...[['2026-12','December 2026'],['2026-11','November 2026'],['2026-10','October 2026'],['2026-09','September 2026']].map(([id,label])=>({id,label,from:id+'-01',to:monthEnd(id)})),billingTerm].sort((a,b)=>b.to.localeCompare(a.to));
const periodOf=id=>periods.find(p=>p.id===id);
// Charges exist once the period has ended.
const isClosed=p=>periodOf(p).to<=today||!!db?.closedPeriods?.includes(p);
const currency=(n,c)=>n==null?'—':c+' '+n.toFixed(2);
// Public holidays come from the Public Holidays catalogue (Sprint 6). The fallback is that catalogue's starting data.
const holidayOn=(d,centre)=>(read('s6-calendar-v7',null)?.holidays||[{from:'2026-11-08',to:'2026-11-09',countries:['Singapore']},{from:'2026-12-25',to:'2026-12-25',countries:['Singapore','Malaysia']}]).some(h=>h.from<=d&&d<=(h.to||h.from)&&(h.countries||[h.country]).includes(Enrichment7.country[centre]));
const NO_PRICE='No effective price',PACKAGE='Package pricing needs review',PART_TERM='The child does not attend the full term';
function charges(data,p){
 const {from:first,to:last,term=false}=periodOf(p);
 const sent=Object.values(data.sent).filter(x=>x.period===p);
 const rows=data.students.flatMap(r=>{
 const t=room(r.room),c=data.courses.find(x=>x.id==t.course),key=p+':'+r.id,{last:end}=stopInfo(r);
 if(data.sent[key]||term!==(c.model==='Per term')||r.start>last||end&&end<first)return [];
 const fee=fees[r.fee],unit=fee?.from>first?null:fee?.[t.centre]??null,days=sessions(t,r.start>first?r.start:first,end&&end<last?end:last);
 const reason=c.model==='Per package'?PACKAGE:unit==null?NO_PRICE:term&&(r.start>first||end&&end<last)?PART_TERM:'';
 const marks=days.map(d=>pause(r,d)?'Temporary withdrawal':data.registers[t.id+':'+d]?.marks[r.id]||'Not taken');
 return [{key,child:r.child,ref:r.id,period:p,brand:'Small Wonder',centre:t.centre,course:c.name,cls:t.name,model:c.model,fee:r.fee,days,marks,unit,reason,currency:t.centre===centreMY?'MYR':'SGD',amount:reason?null:unit*(term?1:days.length),status:reason?'Needs attention':'To review'}]
 });
 for(const x of rows){
 const old=data.chargeAudit?.[x.key];x.log=old?.log||[{at:date(last)+', 23:55:00',by:'System',action:'Created',info:currency(x.amount,x.currency)+(x.reason?' / '+x.reason:'')}];
 }
 return [...sent,...rows].sort((a,b)=>a.child.localeCompare(b.child))
}
function totals(rows){const sums={};for(const r of rows)if(r.amount!=null)sums[r.currency]=(sums[r.currency]||0)+r.amount;return Object.entries(sums).map(([k,n])=>currency(n,k)).join(' · ')||'—'}
function recordCharges(before){
 db.chargeAudit??={};
 for(const {id:p} of periods){
 if(!isClosed(p))continue;
 const old=new Map(charges(before,p).map(x=>[x.key,x]));
 for(const x of charges(db,p)){
 if(x.status==='Sent')continue;
 const prev=old.get(x.key),desc=x=>[currency(x.amount,x.currency),x.fee,x.days.length+' sessions',x.reason].filter(Boolean).join(' · ');
 if(prev&&desc(prev)!==desc(x))x.log=[{at:now(),by:'System',action:'Recalculated',info:desc(prev)+' → '+desc(x)},...prev.log];
 db.chargeAudit[x.key]={log:x.log}
 }
 }
}
function billingPage(){
 const p=filters.period||periods.find(x=>isClosed(x.id)).id,editable=canManage(),pending=!isClosed(p),label=periodOf(p).label;
 const rows=pending?[]:charges(db,p).filter(x=>(role!=='finance'||x.status==='Sent')&&search(x.child)&&match('brand',x.brand||'Small Wonder')&&match('centre',x.centre)&&match('status',x.status));
 const body=[];
 rows.forEach((r,i)=>{
 body.push([editable&&r.status==='To review'?inp('pick',r.key,'checkbox','aria-label="'+esc(r.child+' '+r.course)+'"'):'',btn(r.child,'charge',r.key,'link'),r.centre,own(r.course),own(r.cls),r.model,r.days.length,r.marks.filter(x=>x==='Present').length,currency(r.unit,r.currency),currency(r.amount,r.currency),pill(r.status)+(r.reason?'<small>'+esc(r.reason)+'</small>':''),actionMenu(r.child+' '+r.cls,r.key,[['View','charge'],r.reason&&(r.reason===NO_PRICE?['View fee item','feeItem']:['View enrolment','enrolment'])])]);
 if(rows[i+1]?.child!==r.child)body.push('<tr class="total-row"><td></td><td colspan="8">'+esc(r.child)+' · <span>Total</span></td><td colspan="3">'+totals(rows.filter(x=>x.child===r.child))+'</td></tr>')
 });
 main.innerHTML=title('Enrichment billing','Learning · Enrichment',editable?primary('Send to invoicing','send','','hidden'):'')+
 '<div class="panel"><div class="filters">'+inp('q',filters.q,'search','placeholder="Search" aria-label="Search" data-filter')+filter('brand',['Small Wonder'],'All brands')+filter('centre',[centreSG,bukit,centreMY],'All centres')+sel('period',periods.map(x=>[x.id,x.label]),p,'aria-label="Period" data-filter')+filter('status',['To review','Needs attention','Sent'],'All statuses')+btn('Clear filters','clear','','link')+'</div>'+
 (pending?note('Charges are generated on the last day of the period.'):'')+grid([editable&&!pending?inp('pickAll','1','checkbox','aria-label="Select all"'):'','Child','Centre','Course','Class','Price model','Sessions charged','Sessions attended','Unit price','Amount','Status','Actions'],body)+'</div>'+
 (pending&&editable?demo(btn('Simulate period end','periodEnd')):'');
 const picks=()=>$$('[name=pick]:checked').map(el=>rows.find(r=>r.key===el.value));
 const sync=()=>{const checked=picks().length,count=$$('[name=pick]').length,all=$('[name=pickAll]');if(!all)return;all.checked=!!count&&checked===count;all.indeterminate=checked>0&&checked<count;all.disabled=!count;$('[data-act=send]').hidden=!checked};
 main.onchange=e=>{if(e.target.name==='pickAll')$$('[name=pick]').forEach(el=>el.checked=e.target.checked);sync()};sync();
 act=(a,id)=>{
 const r=rows.find(x=>x.key===id);
 if(a==='periodEnd'&&editable){
  (db.closedPeriods??=[]).push(p);
  notify('charges',['hq','team'],'Enrichment charges created',label+' · '+countOf(charges(db,p)),p);return save('Period closed.')
 }
 if(a==='enrolment'&&r)return openEnrolment(r.ref);
 if(a==='feeItem'&&r)return (modal.open?ask:openForm)('Fee item',facts([['Fee item',r.fee],['Group','Enrichment'],['Effective from',date(fees[r.fee].from)],...Object.keys(Enrichment7.country).filter(c=>fees[r.fee][c]).map(c=>[c,currency(fees[r.fee][c],c===centreMY?'MYR':'SGD')])])+note(label+' starts on '+date(periodOf(p).from)+', before this price takes effect.',true),'');
 if(a==='charge'&&r)return openForm('Charge details',facts([['Child',r.child],['Centre',r.centre],['Course',r.course],['Class',r.cls],['Fee item',r.fee],['Period',label],['Sessions charged',String(r.days.length)],['Amount',currency(r.amount,r.currency)],['Status',r.status]])+(r.reason?'<div class="note warn"><span>'+esc(r.reason)+'</span> '+(r.reason===NO_PRICE?btn('View fee item','feeItem',id,'link'):btn('View enrolment','enrolment',id,'link'))+'</div>':'')+note('Attendance is for reference only. Charges use scheduled sessions.')+grid(['Date','Attendance','Unit price','Amount'],r.days.map((d,j)=>[date(d)+(holidayOn(d,r.centre)?' '+pill('Public holiday'):''),pill(r.marks[j]),currency(r.unit,r.currency),r.model==='Per session'&&!r.reason?currency(r.unit,r.currency):'—']))+historyBox(r));
 if(a==='send'&&editable&&!pending){
 const chosen=picks();if(!chosen.length)return;
 openForm('Send to invoicing',facts([['Children',String(new Set(chosen.map(r=>r.child)).size)],['Charges',String(chosen.length)],['Total',totals(chosen)]])+grid(['Child','Course','Amount'],chosen.map(r=>[esc(r.child),own(r.course),currency(r.amount,r.currency)])),'Confirm',()=>sendCharges(chosen,p,label))
 }
 }
}
function openEnrolment(ref){
 if(window.s7Screen)return toast('Open Learning › Enrichment to view this enrolment.');
 top.location.href=new URL('../index.html?sprint=7&tab=enrichment&student='+ref,location.href).href
}
// A charge that changed or was already sent stays behind with its reason. The others are sent.
function sendCharges(chosen,p,label){
 db=read(storageKey,null)||createData();
 const current=charges(db,p),good=[],held=[];
 for(const r of chosen){
  const x=current.find(x=>x.key===r.key);
  if(x?.status==='Sent')held.push([r,x,'This charge has already been sent.']);
  else if(!x||x.status!=='To review'||x.amount!==r.amount)held.push([r,x,'This charge has just changed. Check the new amount.']);
  else good.push(x)
 }
 for(const x of good){x.status='Sent';x.group=p+':'+x.child;audit(x,'Sent',label+' · '+x.child+' · '+currency(x.amount,x.currency));db.sent[x.key]=x}
 if(good.length)save('Sent to invoicing.');else{closeAll();render()}
 if(held.length)openForm('Charges not sent',grid(['Child','Course','Previous amount','Latest amount','Reason'],held.map(([r,x,why])=>[esc(r.child),own(r.course),currency(r.amount,r.currency),x?currency(x.amount,x.currency):'—','<span class="wrap">'+why+'</span>'])))
}
