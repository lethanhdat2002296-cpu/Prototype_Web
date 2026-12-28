'use strict';
const attendanceTypes=['Present','Absent','Trial','Make-up'];
const attended=value=>attendanceTypes.includes(value)&&value!=='Absent';
const sessionLabel=(t,d)=>date(d)+' · '+sessionTime(t,d);
const attendanceChild=c=>own(c.child)+(kid(c.child).allergy?'<small class="field-error">'+esc(kid(c.child).allergy)+'</small>':'');
function attendanceTotals(t){
 const counts=new Map();
 for(const [key,record] of Object.entries(db.registers)){
  const [id,d]=key.split(':');
  if(id!==t.id||d>today||!sessions(t,d,d).length)continue;
  for(const child of roster(id,d))if(attended(record.marks[child.id]))counts.set(child.child,(counts.get(child.child)||0)+1)
 }
 return counts
}
function sessionList(t){
 const base=t.first>today?t.first:[t.closed,t.lastSession||t.term?.to,today].filter(Boolean).sort()[0];
 const m=filters.month||base.slice(0,7),dates=sessions(t,m+'-01',monthEnd(m));
 const d=dates.includes(filters.session)?filters.session:dates.filter(day=>day<=today).at(-1)||dates[0];
 const picker=field('Month',inp('month',m,'month','data-filter'))+
  field('Session',sel('session',dates.map(day=>[day,sessionLabel(t,day)]),d,dates.length?'data-filter':'disabled'));
 const start='<section class="panel"><div class="bar session-picker">'+picker;
 if(!d)return start+'</div>'+note('No sessions this month.')+'</section>';
 const record=db.registers[t.id+':'+d],kids=roster(t.id,d),counts=attendanceTotals(t);
 const complete=kids.length&&kids.every(k=>attendanceTypes.includes(record?.marks[k.id]));
 const action=kids.length&&d<=today&&canMarkAttendance(t)?primary(complete?'Edit attendance':'Take attendance','register',d):'';
 const rows=kids.map(c=>[attendanceChild(c),own(kid(c.child).home),counts.get(c.child)||0,pill(record?.marks[c.id]||'Not taken')]);
 return start+'<span class="grow"></span>'+pill(complete?'Taken':'Not taken')+action+'</div>'+
  (d>today?note('Attendance opens on the day of the session.'):'')+
  (kids.length?grid(['Child name','Main class','Sessions attended in class','Attendance'],rows):note('No students for this session.'))+'</section>'
}
function register(t,d){
 if(!visibleClass(t)||!canMarkAttendance(t)||!Academic.validDate(d)||d>today||!sessions(t,d,d).length)return;
 const id=t.id+':'+d,r=db.registers[id],kids=roster(t.id,d);
 if(!kids.length)return;
 const choices=[['','Not taken'],...attendanceTypes];
 const rows=kids.map(c=>[attendanceChild(c),own(kid(c.child).home),sel(c.id,choices,r?.marks[c.id],'aria-label="'+esc(c.child)+'" data-mark')]);
 const form=openForm('Session register',facts([['Class',t.name],['Session',sessionLabel(t,d)]])+
  '<div class="register-table"><div class="bar"><strong class="grow"><span>Students</span> ('+kids.length+')</strong>'+
  sel('bulk',[['','Mark all as'],...attendanceTypes],'','aria-label="Mark all as"')+'</div>'+
  grid(['Child name','Main class','Attendance'],rows)+'</div>'+
  (r?field('Reason for change *',area('reason','','required data-required="Enter a reason for the change."')):''),'Save',v=>{
   const missing=kids.filter(k=>!attendanceTypes.includes(v[k.id])).length;
   if(missing)return fail(missing===1?'1 child has no attendance yet.':missing+' children have no attendance yet.');
   const changes=kids.filter(k=>r?.marks[k.id]!==v[k.id]).map(k=>change(k.child,r?.marks[k.id],v[k.id]));
   if(!changes.length)return nothingChanged();
   const item=db.registers[id]??={marks:{}};
   for(const k of kids)item.marks[k.id]=v[k.id];
   audit(item,r?'Edited':'Taken',[...changes,...(v.reason?['Reason · '+v.reason.trim()]:[])].join(' / '));save()
  });
 form.elements.bulk.onchange=()=>{
  const choice=form.elements.bulk.value;
  if(attendanceTypes.includes(choice))form.querySelectorAll('[data-mark]').forEach(input=>input.value=choice);
  form.elements.bulk.value=''
 }
}
// ---- Billing ---------------------------------------------------------------
// Terms come from Academic year & terms; months cover the same school year.
const billingTerm=Academic.yearsOf('Small Wonder','Tampines').flatMap(y=>y.terms.map(t=>({id:'T4',label:t.name+' · '+y.name.match(/\d{4}/)[0],from:t.from,to:t.to,term:true}))).filter(t=>t.from<=today).at(-1);
const periods=[...[['2026-12','December 2026'],['2026-11','November 2026'],['2026-10','October 2026'],['2026-09','September 2026']].map(([id,label])=>({id,label,from:id+'-01',to:monthEnd(id)})),...(billingTerm?[billingTerm]:[])].sort((a,b)=>b.to.localeCompare(a.to));
function syncBillingPeriods(){
 for(const t of rooms()){
  if(!t.term&&!t.lastSession)continue;
  if(courseFor(t.course).model==='Per term'){
   const q=t.term;if(!q)continue;
   if(!periods.some(p=>p.term&&p.from===q.from&&p.to===q.to))periods.push({id:'term-'+q.id,term:true,label:termName(q)+' · '+t.centre,from:q.from,to:q.to});
  }else{
   for(let start=t.first||today;start<=(t.lastSession||t.term.to);){
    const id=start.slice(0,7),to=monthEnd(id);
    if(!periods.some(p=>p.id===id))periods.push({id,label:id,from:id+'-01',to});
    start=Academic.addDays(to,1)
   }
  }
 }
}
const periodOf=id=>periods.find(p=>p.id===id);
// Charges exist once the period has ended.
const isClosed=p=>periodOf(p).to<=today||!!db?.closedPeriods?.includes(p);
const currency=(n,c)=>n==null?'—':c+' '+n.toFixed(2);
// Public holidays come from the Public Holidays catalogue (Sprint 6). The fallback is that catalogue's starting data.
const holidayList=()=>read('s6-calendar-v7',null)?.holidays||[{from:'2026-11-08',to:'2026-11-09',countries:['Singapore']},{from:'2026-12-25',to:'2026-12-25',countries:['Singapore','Malaysia']},{from:'2027-02-06',to:'2027-02-08',country:'Singapore'},{from:'2027-02-06',to:'2027-02-07',country:'Malaysia'},{from:'2027-03-26',country:'Singapore'}];
const holidayOn=(d,centre,holidays=holidayList())=>holidays.some(h=>h.from<=d&&d<=(h.to||h.from)&&(h.countries||[h.country]).includes(Enrichment7.country[centre]));
const NO_PRICE='No effective price',PACKAGE='Package pricing needs review',PART_TERM='The child does not attend the full term',PART_MONTH='Part-month pricing needs review';
// A month is complete when the enrolment covers every regular class day of that month.
function partMonth(t,r,first,last,end){
 const usual=sessions({days:t.days,patterns:t.patterns,excludedDates:t.excludedDates},first,last);
 return usual.some(d=>d<r.start||t.first&&d<t.first||t.closed&&d>t.closed||end&&d>end)
}
// A class with its own dates counts as a full term once the child is enrolled for all of its sessions.
const partTerm=(t,r,first,last,through,end,days)=>t.startDate?days.length<sessions(t,first,through).length:r.start>first||end&&end<last;
function charges(data,p,preview){
 const scope=preview||periodOf(p);if(!scope)return [];
 const {from:first,to:last,term=false}=scope;
 const sent=Object.values(data.sent).filter(x=>x.period===p);
 const rows=data.students.flatMap(r=>{
 const t=room(r.room,data),c=data.courses.find(x=>x.id==t.course),key=p+':'+r.id,{last:end}=Enrichment7.stopInfo(r,t);
 if(term&&(t.term?(t.term.from!==first||t.term.to!==last):p!=='T4'))return [];
 if(data.sent[key]||term!==(c.model==='Per term')||r.start>last||end&&end<first)return [];
 const through=term&&t.lastSession>last?t.lastSession:last;
 const quote=quoteFor(t,r.fee,first,c.model,kid(r.child),bookOf(data)),unit=quote.amount;
 const days=sessions(t,r.start>first?r.start:first,end&&end<through?end:through);
 if(t.lastSession&&!days.length)return [];
 const reason=c.model==='Per package'?PACKAGE:unit==null?NO_PRICE:term&&partTerm(t,r,first,last,through,end,days)?PART_TERM:c.model==='Per month'&&partMonth(t,r,first,last,end)?PART_MONTH:'';
 const marks=days.map(d=>pause(r,d)?'Temporary withdrawal':data.registers[t.id+':'+d]?.marks[r.id]||'Not taken');
 return [{key,child:r.child,ref:r.id,period:p,brand:brandOf(t),centre:t.centre,course:t.programme||c.name,cls:t.name,model:c.model,fee:r.fee,feeName:quote.feeName||feeName(r.fee,bookOf(data)),days,marks,unit,quote,reason,currency:moneyCode(t),amount:reason?null:Math.round(unit*100)*(term||c.model==='Per month'?1:days.length)/100,status:reason?'Needs attention':'To review'}]
 });
 for(const x of rows){
 const old=data.chargeAudit?.[x.key];x.log=old?.log||[{at:date(last)+', 23:55:00',by:'System',action:'Created',info:currency(x.amount,x.currency)+(x.reason?' / '+x.reason:'')}];
 }
 return [...sent,...rows].sort((a,b)=>a.child.localeCompare(b.child))
}
function classCharges(t,month){
 const term=courseFor(t.course).model==='Per term';
 const q=term?(t.term||billingTerm):{from:month+'-01',to:monthEnd(month)};
 if(!q)return [];
 const p=term?periods.find(p=>p.term&&p.from===q.from&&p.to===q.to)?.id||'term-'+q.id:month;
 return charges(db,p,{...q,term}).filter(x=>members(t).some(r=>r.id===x.ref)).map(x=>{
  const r=db.students.find(r=>r.id===x.ref);
  return [own(x.child),date(r.start),date(stopInfo(r).last),x.days.length,own(x.feeName||x.fee),x.reason?pill(x.reason):term||x.model==='Per month'?'1 × '+x.unit:x.days.length+' × '+x.unit,currency(x.amount,x.currency)]
 })
}
function totals(rows){const sums={};for(const r of rows)if(r.amount!=null)sums[r.currency]=(sums[r.currency]||0)+r.amount;return Object.entries(sums).map(([k,n])=>currency(n,k)).join(' · ')||'—'}
function recordCharges(before){
 syncBillingPeriods();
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
 syncBillingPeriods();
 const p=filters.period||periods.find(x=>isClosed(x.id)).id,editable=canManage(),pending=!isClosed(p),label=periodOf(p).label;
 const rows=pending?[]:charges(db,p).filter(x=>(role!=='finance'||x.status==='Sent')&&search(x.child)&&match('brand',x.brand||'Small Wonder')&&match('centre',x.centre)&&match('status',x.status));
 const body=[];
 rows.forEach((r,i)=>{
 body.push([editable&&r.status==='To review'?inp('pick',r.key,'checkbox','aria-label="'+esc(r.child+' '+r.course)+'"'):'',btn(r.child,'charge',r.key,'link'),r.centre,own(r.course),own(r.cls),r.model,r.days.length,r.marks.filter(attended).length,currency(r.unit,r.currency),currency(r.amount,r.currency),pill(r.status)+(r.reason?'<small>'+esc(r.reason)+'</small>':''),actionMenu(r.child+' '+r.cls,r.key,[['View','charge'],r.reason&&(r.reason===NO_PRICE&&bookOf()[r.fee]?['View fee item','feeItem']:['View enrolment','enrolment'])])]);
 if(rows[i+1]?.child!==r.child)body.push('<tr class="total-row"><td></td><td colspan="8">'+esc(r.child)+' · <span>Total</span></td><td colspan="3">'+totals(rows.filter(x=>x.child===r.child))+'</td></tr>')
 });
 main.innerHTML=title('Enrichment billing','Learning · Enrichment',editable?primary('Send to invoicing','send','','hidden'):'')+
 '<div class="panel"><div class="filters">'+inp('q',filters.q,'search','placeholder="Search" aria-label="Search" data-filter')+filter('brand',distinct(rooms().map(brandOf)),'All brands')+filter('centre',distinct(rooms().filter(t=>match('brand',brandOf(t))).map(t=>t.centre)),'All centres')+sel('period',periods.map(x=>[x.id,x.label]),p,'aria-label="Period" data-filter')+filter('status',['To review','Needs attention','Sent'],'All statuses')+btn('Clear filters','clear','','link')+'</div>'+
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
 if(a==='feeItem'&&r&&bookOf()[r.fee]){
  const item=bookOf()[r.fee],prices=item.prices.filter(x=>x.country===Enrichment7.country[r.centre]&&x.brand===r.brand&&(!x.centre||x.centre===r.centre));
  return (modal.open?ask:openForm)('Fee item',facts([['Fee item',item.code+' · '+(r.feeName||r.fee)],['Centre',r.centre],['Price date',date(periodOf(p).from)]])+
   grid(['Scope','Level','From','To','Unit price'],prices.map(x=>[own(x.centre||x.brand),x.level||'—',date(x.from),date(x.to),currency(x.amount,r.currency)]))+
   note('Check the price dates and applicable criteria in the price book.',true),'')
 }
 if(a==='charge'&&r)return openForm('Charge details',facts([['Child',r.child],['Centre',r.centre],['Course',r.course],['Class',r.cls],['Fee item',r.feeName||r.fee],['Period',label],['Price date',date(r.quote?.asOf||periodOf(p).from)],['Unit price',currency(r.unit,r.currency)],['Price source',r.quote?.scope],['Sessions charged',String(r.days.length)],['Amount',currency(r.amount,r.currency)],['Status',r.status]])+(r.reason?'<div class="note warn"><span>'+esc(r.reason)+'</span> '+(r.reason===NO_PRICE&&bookOf()[r.fee]?btn('View fee item','feeItem',id,'link'):btn('View enrolment','enrolment',id,'link'))+'</div>':'')+note('Attendance is for reference only. Charges use scheduled sessions.')+grid(['Date','Attendance','Unit price','Amount'],r.days.map((d,j)=>[date(d)+(holidayOn(d,r.centre)?' '+pill('Public holiday'):''),pill(r.marks[j]),currency(r.unit,r.currency),r.model==='Per session'&&!r.reason?currency(r.unit,r.currency):'—']))+historyBox(r));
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
