'use strict';
const NOT_MARKED='Not Marked',attendanceTypes=['Present','Absent'];
const attended=value=>value==='Present';
const markOf=(marks,r)=>attendanceTypes.includes(marks?.[r.id])?marks[r.id]:'';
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
// Only persisted results count. The suggested Present is a draft until Save.
const openSession=t=>{
 // Without a chosen month the tab opens on the latest session held, so a closed or ended class still shows its sessions.
 const all=filters.month?[]:classSessions(t),last=all.filter(day=>day<=today).at(-1)||all[0],now_=today.slice(0,7);
 const month=filters.month||(all.some(day=>day.startsWith(now_))?now_:(last||today).slice(0,7)),dates=sessions(t,month+'-01',monthEnd(month));
 return {month,dates,d:dates.includes(filters.session)?filters.session:dates.filter(day=>day<=today).at(-1)||dates[0]}
};
// An earlier On leave counts as not marked, so recording it again needs no reason.
const savedMark=(t,d,k)=>markOf(db.registers[t.id+':'+d]?.marks,k);
// Attendance remains open for corrections to existing sessions.
const markLocked=(t,d,k)=>!canEditAttendance(t,d);
// Choices that are not saved yet stay when another session or tab is opened.
let markDraft={};
function sessionList(t){
 const {month,dates,d}=openSession(t);
 const picker=field('Month',inp('month',month,'month','data-filter'))+
  field('Session',sel('session',dates.map(day=>[day,sessionLabel(t,day)]),d,dates.length?'data-filter':'disabled'));
 const start='<section class="panel"><div class="bar session-picker">'+picker+'</div>';
 if(!d)return start+note('No sessions this month.')+'</section>';
 const kids=roster(t.id,d),counts=attendanceTotals(t);
 const marks=db.registers[t.id+':'+d]?.marks;
 const bulkable=c=>!markLocked(t,d,c);
 const bulk=kids.some(bulkable),editable=kids.some(c=>!markLocked(t,d,c));
 const rows=kids.map(c=>{
  const locked=markLocked(t,d,c),value=markOf(marks,c,d);
  return [bulkable(c)?'<input type="checkbox" data-pick="'+esc(c.id)+'" aria-label="'+esc(c.child)+'">':'',attendanceChild(c),own(kid(c.child).home),pill(status(c,d)),counts.get(c.child)||0,
   locked?pill(value||NOT_MARKED):sel(c.id,attendanceTypes,markDraft[t.id+':'+d]?.[c.id]||value||'Present','data-mark aria-label="'+esc(c.child)+'"'),
   esc(db.registers[t.id+':'+d]?.reasons?.[c.id]||'—')]
 });
 const head=bulk?'<input type="checkbox" data-all aria-label="Select all">':'';
 const done=kids.filter(k=>markOf(marks,k,d)).length;
 const summary='<div class="session-summary">'+[['Total students',kids.length],['Attendance recorded',done],['Not Marked',kids.length-done]].map(([label,value])=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>').join('')+'</div>';
 return start+summary+(editable&&done<kids.length?note('Present is suggested for unmarked students. Save to record attendance.'):'')+(d>today?note('Attendance opens on the day of the session.'):'')+
  (kids.length?'<form id="session-form" class="register-table" novalidate><div class="bar"><strong class="grow"><span>Students</span> ('+kids.length+')</strong>'+
  '<div data-group hidden><strong data-total></strong> '+sel('bulk',[['','Mark selected as'],...attendanceTypes],'','aria-label="Mark selected as"')+'</div></div>'+
  grid([head,'Child name','Main class','Status','Sessions attended in class','Attendance','Reason for change'],rows)+
  (editable?'<div data-commit hidden><div id="mark-reason" hidden>'+field('Reason for change *',area('reason'))+'</div><div class="bar form-end"><button type="button" data-cancel>Cancel</button><button type="submit" class="primary">Save</button></div></div>':'')+'</form>':note('No students for this session.'))+'</section>'
}
function bindSession(t){
 const {d}=openSession(t),f=$('#session-form');if(!f?.querySelector('select[data-mark]'))return;
 const key=t.id+':'+d,kids=roster(t.id,d),before=Object.fromEntries(kids.map(k=>[k.id,savedMark(t,d,k)]));
 const find=s=>f.querySelector(s),all=find('[data-all]'),boxes=[...f.querySelectorAll('[data-pick]')],e=f.elements;
 const values=()=>Object.fromEntries(kids.map(k=>[k.id,e[k.id].value]));
 function sync(){
  const selected=boxes.filter(b=>b.checked);
  all.checked=selected.length===boxes.length;all.indeterminate=!!selected.length&&!all.checked;
  find('[data-group]').hidden=!selected.length;
  find('[data-total]').textContent=selected.length;
  boxes.forEach(b=>b.closest('tr').classList.toggle('picked',b.checked));
  const changes=kids.filter(k=>before[k.id]!==e[k.id].value);
  find('[data-commit]').hidden=!changes.length;
  find('#mark-reason').hidden=!changes.some(k=>before[k.id])
 }
 find('[data-cancel]').onclick=()=>{delete markDraft[key];render()};
 f.onchange=ev=>{
  if(ev.target===all)boxes.forEach(b=>b.checked=all.checked);
  if(ev.target===e.bulk&&e.bulk.value){
   for(const b of boxes)if(b.checked)e[b.dataset.pick].value=e.bulk.value;
   e.bulk.value=''
  }
  markDraft[key]=values();sync()
 };
 f.onsubmit=ev=>{
  ev.preventDefault();
  saveMarks(t,d,values(),e.reason.value,before,(name,msg)=>fieldError(f,name,msg)?.focus())
 };
 sync()
}
// before: the results on screen when the user started, so another person's change is noticed by save().
function saveMarks(t,d,v,why,before,show){
 const kids=roster(t.id,d),changed=kids.filter(k=>Object.hasOwn(v,k.id)&&v[k.id]!==before[k.id]),edited=changed.filter(k=>before[k.id]);
 if(!sessions(t,d,d).length||changed.some(k=>markLocked(t,d,k)))return toast('Attendance opens on the day of the session.');
 const empty=changed.find(k=>!attendanceTypes.includes(v[k.id]));if(empty)return show(empty.id,'Choose a value from the list.');
 if(!changed.length)return toast(Object.values(before).some(Boolean)?'No changes to save.':'Mark at least one child.');
 why=edited.length?why?.trim()||'':'';
 if(edited.length&&!why)return show('reason','Enter a reason for the change.');
 const item=db.registers[t.id+':'+d]??={marks:{}};
 for(const k of changed){
  item.marks[k.id]=v[k.id];
  (item.reasons??={})[k.id]=why.trim()
 }
 audit(item,edited.length?'Edited':'Taken',[...changed.map(k=>change(k.child,before[k.id],v[k.id])),...(why?['Reason · '+why]:[])].join(' / '));
 delete markDraft[t.id+':'+d];save('Attendance saved.')
}
// ---- Money and holidays ------------------------------------------------------
const currency=(n,c)=>n==null?'—':c+' '+n.toFixed(2);
// Public holidays come from the Public Holidays catalogue (Sprint 6). The fallback is that catalogue's starting data.
const holidayList=()=>read('s6-calendar-v7',null)?.holidays||[{from:'2026-11-08',to:'2026-11-09',countries:['Singapore']},{from:'2026-12-25',to:'2026-12-25',countries:['Singapore','Malaysia']},{from:'2027-02-06',to:'2027-02-08',country:'Singapore'},{from:'2027-02-06',to:'2027-02-07',country:'Malaysia'},{from:'2027-03-26',country:'Singapore'}];
const roundMoney=n=>Math.round(+(n*100).toFixed(6))/100;
function totals(rows){const sums={};for(const r of rows)if(r.amount!=null)sums[r.currency]=(sums[r.currency]||0)+r.amount;return Object.entries(sums).map(([k,n])=>currency(n,k)).join(' · ')||'—'}
const NO_PRICE='No effective price';
