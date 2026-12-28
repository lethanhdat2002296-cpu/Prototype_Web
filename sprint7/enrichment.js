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
 const m=filters.month||today.slice(0,7),dates=sessions(t,m+'-01',monthEnd(m));
 const d=dates.includes(filters.session)?filters.session:dates.filter(day=>day<=today).at(-1)||dates[0];
 const picker=field('Month',inp('month',m,'month','data-filter'))+
  field('Session',sel('session',dates.map(day=>[day,sessionLabel(t,day)]),d,dates.length?'data-filter':'disabled'));
 const start='<section class="panel"><div class="bar session-picker">'+picker;
 if(!d)return start+'</div>'+note('No sessions this month.')+'</section>';
 const record=db.registers[t.id+':'+d],kids=roster(t.id,d),counts=attendanceTotals(t);
 const complete=kids.length&&kids.every(k=>attendanceTypes.includes(record?.marks[k.id]));
 const action=kids.length&&d<=today&&(complete?canEditAttendance(t,d):canMarkAttendance(t))?primary(complete?'Edit attendance':'Take attendance','register',d):'';
 const rows=kids.map(c=>[attendanceChild(c),own(kid(c.child).home),counts.get(c.child)||0,pill(record?.marks[c.id]||'Not taken')]);
 return start+'<span class="grow"></span>'+pill(complete?'Taken':'Not taken')+action+'</div>'+
  (d>today?note('Attendance opens on the day of the session.'):'')+
  (kids.length?grid(['Child name','Main class','Sessions attended in class','Attendance'],rows):note('No students for this session.'))+'</section>'
}
function register(t,d){
 if(!visibleClass(t)||!canMarkAttendance(t)||!Academic.validDate(d)||d>today||!sessions(t,d,d).length)return;
 const id=t.id+':'+d,r=db.registers[id],kids=roster(t.id,d);
 if(!kids.length)return;
 const taken=()=>kids.every(k=>attendanceTypes.includes(db.registers[id]?.marks[k.id]));
 if(taken()&&!canEditAttendance(t,d))return;
 const choices=[['','Not taken'],...attendanceTypes];
 const rows=kids.map(c=>[attendanceChild(c),own(kid(c.child).home),sel(c.id,choices,r?.marks[c.id],'aria-label="'+esc(c.child)+'" data-mark')]);
 const form=openForm('Session register',facts([['Class',t.name],['Session',sessionLabel(t,d)]])+
  '<div class="register-table"><div class="bar"><strong class="grow"><span>Students</span> ('+kids.length+')</strong>'+
  sel('bulk',[['','Mark all as'],...attendanceTypes],'','aria-label="Mark all as"')+'</div>'+
  grid(['Child name','Main class','Attendance'],rows)+'</div>'+
  (r?field('Reason for change *',area('reason','','required data-required="Enter a reason for the change."')):''),'Save',v=>{
   if(taken()&&!canEditAttendance(t,d))return fail('The session has ended. Contact HQ to correct attendance.');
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
    if(!periods.some(p=>p.id===id))periods.push({id,label:new Date(start+'T00:00Z').toLocaleString('en',{month:'long',year:'numeric',timeZone:'UTC'}),from:id+'-01',to});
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
const NO_PRICE='No effective price',PACKAGE='Package pricing needs review';
// Sample Fee Scheme (BBA-1171). A part month or term is prorated by the class days of that period, and days on
// temporary withdrawal are not charged (BBA-128 BR-005, BR-007 and BR-010, BBA-142 BR-020).
const feeScheme=t=>({name:brandOf(t)+' '+Enrichment7.country[t.centre],version:'v1',method:'By school day',leave:'Reduce fees for leave'});
const roundMoney=n=>Math.round(+(n*100).toFixed(6))/100;
function charges(data,p){
 const scope=periodOf(p);if(!scope)return [];
 const {from:first,to:last,term=false}=scope;
 const sent=Object.values(data.sent).filter(x=>x.period===p);
 const rows=data.students.flatMap(r=>{
 const t=room(r.room,data),c=data.courses.find(x=>x.id==t.course),key=p+':'+r.id,{last:end}=Enrichment7.stopInfo(r,t);
 if(term&&(t.term?(t.term.from!==first||t.term.to!==last):p!=='T4'))return [];
 if(data.sent[key]||term!==(c.model==='Per term')||r.start>last||end&&end<first)return [];
 // A monthly or term fee covers the class days up to the end date. A day moved from a holiday adds no extra fee.
 const ratio=term||c.model==='Per month',through=ratio&&t.endDate&&t.endDate<last?t.endDate:last;
 const scheduled=sessions({...t,closed:undefined},first,through),dates=scheduled.filter(d=>d>=r.start&&(!end||d<=end));
 if(!dates.length&&(ratio||t.lastSession))return [];
 const days=dates.filter(d=>!pause(r,d)),quantity=ratio?days.length/scheduled.length:days.length;
 const quote=quoteFor(t,defaultFee(t),first,c.model,pricedAs(t,kid(r.child)),bookOf(data)),unit=quote.amount;
 const reason=c.model==='Per package'?PACKAGE:unit==null?NO_PRICE:'';
 const marks=dates.map(d=>pause(r,d)?'Temporary withdrawal':data.registers[t.id+':'+d]?.marks[r.id]||'Not taken');
 return [{key,child:r.child,ref:r.id,period:p,brand:brandOf(t),centre:t.centre,course:t.programme||c.name,cls:t.name,model:c.model,fee:defaultFee(t),feeName:quote.feeName||feeName(defaultFee(t),bookOf(data)),
  dates,marks,days,scheduled:ratio?scheduled.length:undefined,quantity,unit,quote,reason,currency:moneyCode(t),amount:reason?null:roundMoney(unit*quantity),status:reason?'Needs attention':'To review'}]
 });
 for(const x of rows){
 const old=data.chargeAudit?.[x.key];x.log=old?.log||[{at:date(last)+', 23:55:00',by:'System',action:'Created',info:currency(x.amount,x.currency)+(x.reason?' / '+x.reason:'')}];
 }
 return [...sent,...rows].sort((a,b)=>a.child.localeCompare(b.child))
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
 const prev=old.get(x.key),desc=x=>[currency(x.amount,x.currency),x.fee,x.days.length+' sessions',x.scheduled?'Quantity '+(+x.quantity.toFixed(6)):'',x.reason].filter(Boolean).join(' · ');
 if(prev&&desc(prev)!==desc(x))x.log=[{at:now(),by:'System',action:'Recalculated',info:desc(prev)+' → '+desc(x)},...prev.log];
 db.chargeAudit[x.key]={log:x.log}
 }
 }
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
