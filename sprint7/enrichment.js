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
 // Without a chosen month the tab opens on the latest session held, so a closed or ended class still shows its sessions.
 const all=filters.month?[]:classSessions(t),last=all.filter(day=>day<=today).at(-1)||all[0],now_=today.slice(0,7);
 const month=filters.month||(all.some(day=>day.startsWith(now_))?now_:(last||today).slice(0,7)),dates=sessions(t,month+'-01',monthEnd(month));
 return {month,dates,d:dates.includes(filters.session)?filters.session:dates.filter(day=>day<=today).at(-1)||dates[0]}
};
const savedMark=(t,d,k)=>db.registers[t.id+':'+d]?.marks[k.id]||'';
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
 const bulkable=c=>!markLocked(t,d,c)&&!Enrichment7.onLeave(c,d)&&status(c,d)!=='Temporary withdrawal';
 const bulk=kids.some(bulkable),editable=kids.some(c=>!markLocked(t,d,c));
 const rows=kids.map(c=>{
  const locked=markLocked(t,d,c),value=markOf(marks,c,d);
  return [bulkable(c)?'<input type="checkbox" data-pick="'+esc(c.id)+'" aria-label="'+esc(c.child)+'">':'',attendanceChild(c),own(kid(c.child).home),pill(status(c,d)),counts.get(c.child)||0,
   locked?pill(value||NOT_MARKED):'<button type="button" class="link" data-mark data-edit-mark="'+esc(c.id)+'">'+pill(value||NOT_MARKED)+'</button>',
   esc(db.registers[t.id+':'+d]?.reasons?.[c.id]||'—'),locked?'':'<button type="button" class="link" data-edit-mark="'+esc(c.id)+'">Edit</button>']
 });
 const head=bulk?'<input type="checkbox" data-all aria-label="Select all">':'';
 const done=kids.filter(k=>markOf(marks,k,d)).length;
 const summary='<div class="session-summary">'+[['Total students',kids.length],['Attendance recorded',done],['Not Marked',kids.length-done]].map(([label,value])=>'<div><span>'+label+'</span><strong>'+value+'</strong></div>').join('')+'</div>';
 return start+summary+(d>today?note('Attendance opens on the day of the session.'):'')+
  (kids.length?'<form id="session-form" class="register-table" novalidate><div class="bar"><strong class="grow"><span>Students</span> ('+kids.length+')</strong>'+
  '<div data-group hidden><strong data-total></strong> '+sel('bulk',[['','Mark selected as'],...attendanceTypes],'','aria-label="Mark selected as"')+'</div></div>'+
  grid([head,'Child name','Main class','Status','Sessions attended in class','Attendance','Reason for change','Actions'],rows)+
  (editable?'<div data-commit hidden><div id="mark-reason" hidden>'+field('Reason for change *',area('reason'))+'</div><div class="bar form-end"><button type="button" data-cancel>Cancel</button><button type="submit" class="primary">Save</button></div></div>':'')+'</form>':note('No students for this session.'))+'</section>'
}
function bindSession(t){
 const {d}=openSession(t),f=$('#session-form');if(!f?.querySelector('[data-edit-mark]'))return;
 const key=t.id+':'+d,kids=roster(t.id,d),before=Object.fromEntries(kids.map(k=>[k.id,savedMark(t,d,k)]));
 const find=s=>f.querySelector(s),all=find('[data-all]'),boxes=[...f.querySelectorAll('[data-pick]')],e=f.elements;
 let editing='';
 function sync(){
  const selected=boxes.filter(b=>b.checked);
  if(all){all.checked=selected.length===boxes.length;all.indeterminate=!!selected.length&&!all.checked}
  find('[data-group]').hidden=!selected.length;
  find('[data-total]').textContent=selected.length;
  if(!selected.length)e.bulk.value='';
  find('[data-commit]').hidden=!selected.length||!e.bulk.value;
  find('#mark-reason').hidden=false;
  f.querySelectorAll('[data-edit-mark]').forEach(b=>b.disabled=!!selected.length);
  boxes.forEach(b=>b.closest('tr').classList.toggle('picked',b.checked))
 }
 function edit(id){
  const button=[...f.querySelectorAll('[data-edit-mark]')].find(b=>b.dataset.editMark===id);
  if(!button)return;
  editing=id;
  const row=button.closest('tr'),child=kids.find(k=>k.id===id);
  row.classList.add('picked');
  row.cells[5].innerHTML=sel(id,[['',NOT_MARKED],...attendanceTypes],markDraft[key]?.[id]??markOf(db.registers[key]?.marks,child,d),'data-mark aria-label="'+esc(child.child)+'"');
  row.cells[6].innerHTML='<input name="correction" aria-label="Reason for change" placeholder="Reason for change *" required>';
  row.cells[7].innerHTML='<button type="submit" class="link accept" aria-label="Save" title="Save">✓</button><button type="button" class="link" data-cancel aria-label="Cancel" title="Cancel">×</button>';
  f.querySelectorAll('[data-edit-mark],[data-pick],[data-all]').forEach(b=>b.disabled=true);
  e[id].focus()
 }
 f.onclick=ev=>{
  const editButton=ev.target.closest('[data-edit-mark]');
  if(editButton)edit(editButton.dataset.editMark);
  if(ev.target.closest('[data-cancel]')){delete markDraft[key];render()}
 };
 f.onchange=ev=>{
  if(ev.target===all)boxes.forEach(b=>b.checked=all.checked);
  if(editing){markDraft[key]={[editing]:e[editing].value};return}
  sync()
 };
 f.oninput=ev=>ev.target.closest('.field,td')?.querySelector('.field-error[role=alert]')?.remove();
 f.onsubmit=ev=>{
  ev.preventDefault();
  const values=editing?{[editing]:e[editing].value}:Object.fromEntries(boxes.filter(b=>b.checked&&e.bulk.value).map(b=>[b.dataset.pick,e.bulk.value]));
  if(editing&&!values[editing])return fieldError(f,editing,'Choose a value from the list.')?.focus();
  saveMarks(t,d,values,e.correction?.value||e.reason.value,before,(name,msg)=>fieldError(f,editing&&name==='reason'?'correction':name,msg)?.focus())
 };
 const resume=Object.keys(markDraft[key]||{})[0];if(resume)edit(resume)
}
// before: the results on screen when the user started, so another person's change is noticed by save().
function saveMarks(t,d,v,why,before,show){
 const kids=roster(t.id,d),changed=kids.filter(k=>Object.hasOwn(v,k.id)&&v[k.id]!==before[k.id]),edited=changed.filter(k=>before[k.id]);
 if(changed.some(k=>markLocked(t,d,k)))return toast('Attendance opens on the day of the session.');
 const empty=edited.find(k=>!v[k.id]);if(empty)return show(empty.id,'Choose a value from the list.');
 if(!changed.length)return toast(Object.values(before).some(Boolean)?'No changes to save.':'Mark at least one child.');
 if(!why?.trim())return show('reason','Enter a reason for the change.');
 const item=db.registers[t.id+':'+d]??={marks:{}};
 for(const k of changed){
  item.marks[k.id]=v[k.id];
  (item.reasons??={})[k.id]=why.trim()
 }
 audit(item,edited.length?'Edited':'Taken',[...changed.map(k=>change(k.child,before[k.id],v[k.id])),'Reason · '+why.trim()].join(' / '));
 delete markDraft[t.id+':'+d];save('Attendance saved.')
}
// ---- Money and holidays ------------------------------------------------------
const currency=(n,c)=>n==null?'—':c+' '+n.toFixed(2);
// Public holidays come from the Public Holidays catalogue (Sprint 6). The fallback is that catalogue's starting data.
const holidayList=()=>read('s6-calendar-v7',null)?.holidays||[{from:'2026-11-08',to:'2026-11-09',countries:['Singapore']},{from:'2026-12-25',to:'2026-12-25',countries:['Singapore','Malaysia']},{from:'2027-02-06',to:'2027-02-08',country:'Singapore'},{from:'2027-02-06',to:'2027-02-07',country:'Malaysia'},{from:'2027-03-26',country:'Singapore'}];
const roundMoney=n=>Math.round(+(n*100).toFixed(6))/100;
function totals(rows){const sums={};for(const r of rows)if(r.amount!=null)sums[r.currency]=(sums[r.currency]||0)+r.amount;return Object.entries(sums).map(([k,n])=>currency(n,k)).join(' · ')||'—'}
const NO_PRICE='No effective price';
