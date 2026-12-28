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
// Attendance is marked in the table itself. Children can be saved one at a time; the others stay Not Marked.
const openSession=t=>{
 const month=filters.month||today.slice(0,7),dates=sessions(t,month+'-01',monthEnd(month));
 return {month,dates,d:dates.includes(filters.session)?filters.session:dates.filter(day=>day<=today).at(-1)||dates[0]}
};
const savedMark=(t,d,k)=>db.registers[t.id+':'+d]?.marks[k.id]||'';
// After the session a trainer still marks the children without a result, but no longer changes a saved one.
const markLocked=(t,d,k)=>d>today||!canMarkAttendance(t)||!!savedMark(t,d,k)&&!canEditAttendance(t,d);
// Choices that are not saved yet stay when another session or tab is opened.
let markDraft={};
function sessionList(t){
 const {month,dates,d}=openSession(t);
 const picker=field('Month',inp('month',month,'month','data-filter'))+
  field('Session',sel('session',dates.map(day=>[day,sessionLabel(t,day)]),d,dates.length?'data-filter':'disabled'));
 const start='<section class="panel"><div class="bar session-picker">'+picker+'</div>';
 if(!d)return start+note('No sessions this month.')+'</section>';
 const kids=roster(t.id,d),counts=attendanceTotals(t),open=kids.filter(k=>!markLocked(t,d,k)),draft=markDraft[t.id+':'+d]||{};
 const choices=[['',NOT_MARKED],...attendanceTypes],marks=db.registers[t.id+':'+d]?.marks;
 const rows=kids.map(c=>[attendanceChild(c),own(kid(c.child).home),pill(status(c,d)),counts.get(c.child)||0,
  markLocked(t,d,c)?pill(markOf(marks,c,d)||NOT_MARKED):sel(c.id,choices,draft[c.id]??markOf(marks,c,d),'data-mark aria-label="'+esc(c.child)+'"')]);
 return start+(d>today?note('Attendance opens on the day of the session.'):'')+
  (kids.length?'<form id="session-form" class="register-table" novalidate><div class="bar"><strong class="grow"><span>Students</span> ('+kids.length+')</strong>'+(open.length?sel('bulk',[['','Mark all as'],...attendanceTypes],'','aria-label="Mark all as"'):'')+'</div>'+
   grid(['Child name','Main class','Status','Sessions attended in class','Attendance'],rows)+
   (open.length?'<div id="mark-reason" hidden>'+field('Reason for change *',area('reason'))+'</div><div class="bar form-end"><span class="grow"></span><button type="submit" class="primary">Save</button></div>':'')+'</form>':note('No students for this session.'))+'</section>'
}
function bindSession(t){
 const {d}=openSession(t),f=$('#session-form');if(!f||!f.querySelector('[data-mark]'))return;
 const key=t.id+':'+d,kids=roster(t.id,d),open=kids.filter(k=>!markLocked(t,d,k)),before=Object.fromEntries(kids.map(k=>[k.id,savedMark(t,d,k)])),e=f.elements;
 const changed=()=>open.filter(k=>e[k.id].value!==before[k.id]),reason=f.querySelector('#mark-reason');
 const sync=()=>{markDraft[key]=Object.fromEntries(open.map(k=>[k.id,e[k.id].value]));reason.hidden=!changed().some(k=>before[k.id])};
 f.addEventListener('change',ev=>{
  if(ev.target.name==='bulk'){
   const choice=ev.target.value;
   // A child on approved leave is On leave, and a child on temporary withdrawal does not need a result (BR-030).
   if(attendanceTypes.includes(choice))for(const k of open)if(Enrichment7.onLeave(k,d))e[k.id].value='On leave';else if(status(k,d)!=='Temporary withdrawal')e[k.id].value=choice;
   ev.target.value=''
  }
  sync()
 });
 // Cleared while typing: clearing on change would move the Save button away under the mouse.
 f.addEventListener('input',ev=>{ev.target.closest('.field,td')?.querySelector('.field-error[role=alert]')?.remove();ev.target.removeAttribute('aria-invalid')});
 f.onsubmit=ev=>{
  ev.preventDefault();saveMarks(t,d,Object.fromEntries(open.map(k=>[k.id,e[k.id].value])),e.reason.value,before,(name,msg)=>fieldError(f,name,msg)?.focus())
 };
 sync()
}
// before: the results on screen when the user started, so another person's change is noticed by save().
function saveMarks(t,d,v,why,before,show){
 const kids=roster(t.id,d),changed=kids.filter(k=>Object.hasOwn(v,k.id)&&v[k.id]!==before[k.id]),edited=changed.filter(k=>before[k.id]);
 if(changed.some(k=>markLocked(t,d,k)))return toast('The session has ended. Contact HQ to correct attendance.');
 const empty=edited.find(k=>!v[k.id]);if(empty)return show(empty.id,'Choose a value from the list.');
 if(!changed.length)return toast(Object.values(before).some(Boolean)?'No changes to save.':'Mark at least one child.');
 if(edited.length&&!why?.trim())return show('reason','Enter a reason for the change.');
 const item=db.registers[t.id+':'+d]??={marks:{}};
 for(const k of changed)item.marks[k.id]=v[k.id];
 audit(item,edited.length?'Edited':'Taken',[...changed.map(k=>change(k.child,before[k.id],v[k.id])),...(edited.length?['Reason · '+why.trim()]:[])].join(' / '));
 delete markDraft[t.id+':'+d];save('Attendance saved.')
}
// ---- Money and holidays ------------------------------------------------------
const currency=(n,c)=>n==null?'—':c+' '+n.toFixed(2);
// Public holidays come from the Public Holidays catalogue (Sprint 6). The fallback is that catalogue's starting data.
const holidayList=()=>read('s6-calendar-v7',null)?.holidays||[{from:'2026-11-08',to:'2026-11-09',countries:['Singapore']},{from:'2026-12-25',to:'2026-12-25',countries:['Singapore','Malaysia']},{from:'2027-02-06',to:'2027-02-08',country:'Singapore'},{from:'2027-02-06',to:'2027-02-07',country:'Malaysia'},{from:'2027-03-26',country:'Singapore'}];
const roundMoney=n=>Math.round(+(n*100).toFixed(6))/100;
function totals(rows){const sums={};for(const r of rows)if(r.amount!=null)sums[r.currency]=(sums[r.currency]||0)+r.amount;return Object.entries(sums).map(([k,n])=>currency(n,k)).join(' · ')||'—'}
const NO_PRICE='No effective price';
