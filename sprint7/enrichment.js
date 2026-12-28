'use strict';
// The same statuses as the daily attendance of the centre (BBA-73, BBA-77).
const NOT_MARKED='Not Marked',attendanceTypes=['Present','Absent','On leave'];
const attended=value=>value==='Present';
// A child with an approved leave request is On leave until the trainer records something else.
const markOf=(marks,r,d)=>marks?.[r.id]||(Enrichment7.onLeave(r,d)?'On leave':'');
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
 const rows=kids.map(c=>[attendanceChild(c),own(kid(c.child).home),pill(status(c,d)),counts.get(c.child)||0,pill(markOf(record?.marks,c,d)||NOT_MARKED)]);
 return start+'<span class="grow"></span>'+pill(complete?'Taken':'Not taken')+action+'</div>'+
  (d>today?note('Attendance opens on the day of the session.'):'')+
  (kids.length?grid(['Child name','Main class','Status','Sessions attended in class','Attendance'],rows):note('No students for this session.'))+'</section>'
}
function register(t,d){
 if(!visibleClass(t)||!canMarkAttendance(t)||!Academic.validDate(d)||d>today||!sessions(t,d,d).length)return;
 const id=t.id+':'+d,r=db.registers[id],kids=roster(t.id,d);
 if(!kids.length)return;
 const taken=()=>kids.every(k=>attendanceTypes.includes(db.registers[id]?.marks[k.id]));
 if(taken()&&!canEditAttendance(t,d))return;
 const choices=[['',NOT_MARKED],...attendanceTypes];
 const rows=kids.map(c=>[attendanceChild(c),own(kid(c.child).home),pill(status(c,d)),sel(c.id,choices,markOf(r?.marks,c,d),'aria-label="'+esc(c.child)+'" data-mark')]);
 const form=openForm('Session register',facts([['Class',t.name],['Session',sessionLabel(t,d)]])+
  '<div class="register-table"><div class="bar"><strong class="grow"><span>Students</span> ('+kids.length+')</strong>'+
  sel('bulk',[['','Mark all as'],...attendanceTypes],'','aria-label="Mark all as"')+'</div>'+
  grid(['Child name','Main class','Status','Attendance'],rows)+'</div>'+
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
  if(attendanceTypes.includes(choice))form.querySelectorAll('[data-mark]').forEach((input,i)=>input.value=Enrichment7.onLeave(kids[i],d)?'On leave':choice);
  form.elements.bulk.value=''
 }
}
// ---- Money and holidays ------------------------------------------------------
const currency=(n,c)=>n==null?'—':c+' '+n.toFixed(2);
// Public holidays come from the Public Holidays catalogue (Sprint 6). The fallback is that catalogue's starting data.
const holidayList=()=>read('s6-calendar-v7',null)?.holidays||[{from:'2026-11-08',to:'2026-11-09',countries:['Singapore']},{from:'2026-12-25',to:'2026-12-25',countries:['Singapore','Malaysia']},{from:'2027-02-06',to:'2027-02-08',country:'Singapore'},{from:'2027-02-06',to:'2027-02-07',country:'Malaysia'},{from:'2027-03-26',country:'Singapore'}];
const roundMoney=n=>Math.round(+(n*100).toFixed(6))/100;
function totals(rows){const sums={};for(const r of rows)if(r.amount!=null)sums[r.currency]=(sums[r.currency]||0)+r.amount;return Object.entries(sums).map(([k,n])=>currency(n,k)).join(' · ')||'—'}
const NO_PRICE='No effective price';
