'use strict';
// FRS_Event US-001 & US-004. The list and CSV always use the same scoped rows.
let role=$('#role').value, dialog=null, message='', tab='list';
const defaults=()=>({centre:'',kind:'',from:'',to:'',status:'',q:''});
let filter=defaults();
const persist=()=>saveCal(db);
const eventById=id=>db.events.find(e=>e.id===id&&scopeCentres().includes(e.centre));
const canEditEvent=e=>!!(me().io&&e?.status==='Active'&&e.date>=TODAY_ISO&&me().events.includes(e.kind)&&scopeCentres().includes(e.centre));
const invalidRange=()=>filter.from&&filter.to&&filter.from>filter.to;
const text=(en,vi)=>lang==='vi'?vi:en;
i18nAdd({
 'Event catalogue':'Danh mục sự kiện','Search by title':'Tìm theo tiêu đề','All centres':'Tất cả cơ sở',
 'All types':'Tất cả loại','All statuses':'Tất cả trạng thái','Events':'Sự kiện','From':'Từ ngày','To':'Đến ngày',
 'Date and time':'Ngày giờ','Cancelled by':'Người hủy','Title':'Tiêu đề','Reason':'Lý do',
 'Select an end date on or after the start date.':'Đến ngày phải bằng hoặc sau Từ ngày.',
 'No events match the current filters.':'Không có sự kiện phù hợp với bộ lọc.',
 'Active':'Đang hoạt động','Cancelled':'Đã hủy','Other':'Khác','Staff training':'Đào tạo nội bộ','Learning journey':'Hành trình học tập',
 'Keep the free slots alongside the event, or cancel them. Existing visits are unchanged.':'Chọn giữ hoặc hủy các slot còn trống. Lượt tham quan đã đặt được giữ nguyên.',
 'Back':'Quay lại','Event cancelled.':'Đã hủy sự kiện.','No changes yet.':'Chưa có thay đổi.'
}, [[/^(\d+) visit slots? canceled\.$/,'Đã hủy $1 slot tham quan.']]);
function eventRows(){
  if(invalidRange())return [];
  const q=filter.q.trim().toLocaleLowerCase();
  return db.events.filter(e=>scopeCentres().includes(e.centre)&&
    (!filter.centre||e.centre===filter.centre)&&(!filter.kind||e.kind===filter.kind)&&
    (!filter.status||e.status===filter.status)&&e.title.toLocaleLowerCase().includes(q)&&
    (!filter.to||e.date<=filter.to)&&(!filter.from||(e.endDate||e.date)>filter.from||
      ((e.endDate||e.date)===filter.from&&(e.allDay||e.end!=='00:00'))))
    .sort((a,b)=>(a.date+(a.allDay?'':a.start)).localeCompare(b.date+(b.allDay?'':b.start))||a.title.localeCompare(b.title));
}
function filterBar(){
  const field=(k,label,all,values)=>'<label>'+label+'<select data-filter="'+k+'" id="f-'+k+'"><option value="">'+all+'</option>'+
    values.map(x=>'<option value="'+esc(x)+'"'+(filter[k]===x?' selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>';
  const date=(key,label)=>'<label>'+label+'<input id="f-'+key+'" type="date" data-filter="'+key+'" value="'+esc(filter[key])+'"></label>';
  return '<div class="filters">'+field('centre','Centre','All centres',scopeCentres())+field('kind','Type','All types',EVENT_TYPES)+date('from','From')+date('to','To')+
    field('status','Status','All statuses',['Active','Cancelled'])+'<label class="query">Title<input id="f-q" type="search" placeholder="Search by title" value="'+esc(filter.q)+'"></label>'+btn('Clear filters','clear')+'</div>';
}
function catalogue(){
  const rows=eventRows();
  return '<section class="panel">'+filterBar()+(invalidRange()?'<p role="alert" class="error">Select an end date on or after the start date.</p>':'')+
    '<div class="scroll"><table class="event-table"><thead><tr>'+['Type','Title','Date and time','Centre','Audience','Host','Status','Actions'].map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
    (rows.map(e=>{
      const edit=canEditEvent(e);
      const end=e.endDate&&e.endDate!==e.date;
      return '<tr data-record="'+esc(e.id)+'"><td><span class="type '+eventColour(e.kind)+'">'+esc(e.kind)+'</span></td>'+
      '<td><button class="open-title" data-no-i18n data-action="item" data-id="'+esc(e.id)+'">'+esc(e.title)+'</button></td>'+
      '<td class="dates">'+fmtD(e.date)+(end?' – '+fmtD(e.endDate):'')+'<div class="muted">'+(e.allDay?'All day':esc(e.start+'–'+e.end))+'</div></td>'+
      '<td>'+esc(e.centre)+'</td><td>'+esc(e.audience)+'</td><td>'+esc(e.host||e.by)+'</td><td><span class="badge '+(e.status==='Active'?'ok':'off')+'">'+esc(e.status)+'</span></td><td>'+
      rowMenu(e.title+' · '+e.date,[['View','item',e.id],edit&&['Edit','edit-event',e.id],edit&&['Cancel event','cancel-event',e.id,true]])+'</td></tr>';
    }).join('')||'<tr><td colspan="8" class="empty">No events match the current filters.</td></tr>')+
    '</tbody></table></div></section>';
}
function exportEvents(){
  if(!me().io||invalidRange())return;
  const rows=eventRows();
  const safe=v=>typeof v==='string'&&/^\s*[=+@-]/.test(v)?"'"+v:v;
  const headers=['Type','Title','Start date','End date','Start time','End time','All day','Brand','Centre','Host','Audience','Description','Status','Cancel reason','Created by'];
  download('events-'+(filter.from||'all')+'-to-'+(filter.to||'all')+'.csv',csv([headers,...rows.map(e=>[e.kind,e.title,e.date,e.endDate||e.date,e.allDay?'':e.start,e.allDay?'':e.end,e.allDay?'Yes':'No',e.brand,e.centre,e.host||e.by,e.audience,e.desc,e.status,e.cancelReason,e.by].map(safe))]));
  toast(text('Exported '+rows.length+' events.','Đã xuất '+rows.length+' sự kiện.'));
}
function itemDialog(){return eventDetails(eventById(dialog.id))}
function render(){
  const scroll=dialog?.kind==='event'?$('.dialog-body')?.scrollTop:0;
  const page='<div class="head"><div><h1>Event catalogue</h1><div class="muted">'+esc(me().label)+' · '+esc(scopeCentres().join(', '))+'</div></div><div class="row">'+
    (tab==='list'?((me().io?btn('Export','export','','',invalidRange()?' disabled':''):'')+(me().events.length?btn('＋ Add event','add-event','','primary'):'')):'')+'</div></div>'+
    '<nav class="tabs">'+[['list','Events'],['history','History']].map(([k,l])=>btn(l,'tab',k,tab===k?'active':'')).join('')+'</nav><p class="state" role="status">'+esc(message)+'</p>'+
    (tab==='list'?catalogue():historyView());
  $('#app').innerHTML=dialog?'<div inert>'+page+'</div>'+overlay():page;
  translate($('#app'));
  if(scroll&&$('.dialog-body'))$('.dialog-body').scrollTop=scroll;
}
$('#app').addEventListener('toggle',e=>{
  if(!e.target.matches('details.menu[open]'))return;
  const box=e.target.querySelector('.options'),r=e.target.querySelector('summary').getBoundingClientRect();
  box.style.left=Math.max(6,r.right-box.offsetWidth)+'px';
  box.style.top=(r.bottom+box.offsetHeight+6>innerHeight?Math.max(4,r.top-box.offsetHeight):r.bottom)+'px';
},true);
document.addEventListener('scroll',()=>closeMenus(),true);
window.addEventListener('resize',()=>closeMenus());
function staffFor(centre, original) {
  if (!centre) return [me().label];
  const staff = [me().label, ...Object.keys(HOSTS).filter(name=>HOSTS[name]===centre)];
  for(const id of ['cd','cadmin','teacher'])if(ROLES[id].centres.includes(centre))staff.push(ROLES[id].label);
  if(original?.centre===centre && original.host) staff.push(original.host);
  return [...new Set(staff)];
}
function historyView() {
  const list = db.history.filter(h => scopeCentres().includes(h.centre) && (h.eventId || /event/i.test(h.action)));
  return '<section class="panel"><div class="panel-head"><h2>History</h2><span class="muted">Newest first · cancelled events and slot changes are kept here</span></div><div class="scroll"><table><thead><tr><th>Action</th><th>Item</th><th>Centre</th><th>By</th><th>When</th><th>Details</th></tr></thead><tbody>' +
    (list.length ? list.map(h => '<tr><td>' + esc(h.action) + '</td><td>' + esc(h.item) + '</td><td>' + esc(h.centre) + '</td><td>' + esc(h.by) + '</td><td>' + fmtTime(h.at) + '</td><td>' + esc(h.details || '—') + '</td></tr>').join('') : '<tr><td colspan="6" class="empty">No changes yet.</td></tr>') + '</tbody></table></div></section>';
}
function log(eventId,action,item,centre,details='',slots=[]){
  db.history.unshift({eventId,action,item,centre,details,slotIds:slots.map(s=>s.id),by:me().label,at:new Date().toISOString()});
}
function affectedFor(dlg) {
  const d = dlg.draft;
  const old = dlg.editing && db.events.find(e => e.id === dlg.editing);
  if (old && old.date === d.date && old.endDate === d.endDate && old.centre === d.centre &&
      old.allDay === d.allDay && (d.allDay || (old.start === d.start && old.end === d.end))) return [];
  if (!d.endDate) return [];
  return eventSlots(db, d);
}
function eventImpact(dialog) {
  const d = dialog.draft, affected = affectedFor(dialog);
  return (affected.length ? '<div class="slot-box" id="affected"><h3>Affected visit slots · ' + affected.length + '</h3><div class="muted">Free visit slots on the calendar of ' + esc(d.centre) + ' that overlap the event time. Booked visits are not included. When you save, you choose to keep or cancel them.' + (dialog.editing ? ' Slots this event canceled before stay Canceled.' : '') + '</div>' + slotTable(affected, false) + '</div>' : '');
}
function updateErrors(d){
  if(!dialog.errors)return;
  const errors=validateEvent(d,dialog);
  for(const key of Object.keys(dialog.errors)){
    if(!errors[key])delete dialog.errors[key];
    else dialog.errors[key]=errors[key];
  }
}
function clearInlineError(t){
  t.classList.remove('invalid');
  const hint=t.closest('label')?.querySelector('.error');
  if(hint)hint.textContent='';
}
function eventDialog() {
  updateErrors(dialog.draft);
  const d = dialog.draft, err = dialog.errors || {};
  const brands = [...new Set(me().centres.map(c => CENTRE_INFO[c].brand))];
  const centres = me().centres.filter(c => !d.brand || CENTRE_INFO[c].brand === d.brand);
  const hosts = staffFor(d.centre,db.events.find(e=>e.id===dialog.editing));
  const training = d.kind === 'Staff training';
  const sel = (id, opts, val, ph, invalid, dis = '') => '<select id="' + id + '" class="' + (invalid ? 'invalid' : '') + '"' + dis + '>' + (ph ? '<option value="">' + ph + '</option>' : '') + opts.map(o => '<option value="' + esc(o) + '"' + (o === val ? ' selected' : '') + '>' + esc(o) + '</option>').join('') + '</select>';
  return shell(dialog.editing ? 'Edit event' : 'Add event', 'Fields marked * are required.',
    '<fieldset class="event-block"><legend>Event information</legend><div class="fields two"><label class="field">Event type*' + sel('ev-kind', me().events, d.kind, 'Select type', err.kind) + '<span class="error">' + esc(err.kind || '') + '</span></label>' +
    '<label class="field">Event title*<input id="ev-title" value="' + esc(d.title) + '" class="' + (err.title ? 'invalid' : '') + '"><span class="error">' + esc(err.title || '') + '</span></label>' +
    '</div></fieldset><fieldset class="event-block"><legend>Schedule</legend><div class="fields two">' +
    '<label class="field">Start date*<input id="ev-date" type="date" value="' + esc(d.date) + '" min="' + TODAY_ISO + '" class="' + (err.date ? 'invalid' : '') + '"><span class="error">' + esc(err.date || '') + '</span></label>' +
    '<label class="field">End date*<input id="ev-enddate" type="date" value="' + esc(d.endDate) + '" min="' + TODAY_ISO + '" class="' + (err.endDate ? 'invalid' : '') + '"><span class="error">' + esc(err.endDate || '') + '</span></label>' +
    '<label class="allday-check span"><input type="checkbox" id="ev-allday"' + (d.allDay ? ' checked' : '') + '> All day</label>' +
    (d.allDay ? '' : '<label class="field">Start time*<input id="ev-start" type="time" value="' + esc(d.start) + '" class="' + (err.time ? 'invalid' : '') + '"></label><label class="field">End time*<input id="ev-end" type="time" value="' + esc(d.end) + '" class="' + (err.time ? 'invalid' : '') + '"><span class="error">' + esc(err.time || '') + '</span></label>') +
    '</div></fieldset><fieldset class="event-block"><legend>Centre information</legend><div class="fields two">' +
    '<label class="field">Brand' + sel('ev-brand', brands, d.brand, '') + '</label>' +
    '<label class="field">Centre*' + sel('ev-centre', centres, d.centre, 'Select centre', err.centre) + '<span class="error">' + esc(err.centre || '') + '</span></label>' +
    '<label class="field span">Host*' + sel('ev-host', hosts, d.host, d.centre ? 'Select a host' : 'Select a centre first', err.host, d.centre ? '' : ' disabled') +
    (dialog.editing?'':'<small class="muted">The creator is selected by default. You can choose another staff member.</small>')+
    '<span class="error">' + esc(err.host || '') + '</span></label>' +
    '</div></fieldset><fieldset class="event-block"><legend>Audience*</legend><div class="event-options">' +
    ['Staff only','Staff and parents'].map(value => '<label><input type="radio" name="ev-aud" value="'+value+'" required'+
      (d.audience===value?' checked':'')+(training?' disabled':'')+'>'+value+'</label>').join('') +
    '</div><span class="error" role="alert">'+esc(err.audience || '')+'</span>' +
    (training?'<small class="muted">Staff training is for staff only. The audience cannot change.</small>':'') + '</fieldset>' +
    '<label class="field event-description">Description<textarea id="ev-desc">' + esc(d.desc) + '</textarea></label>' +
    '<div id="event-impact" aria-live="polite">' + eventImpact(dialog) + '</div>',
    btn('Cancel', 'close') + btn('Save', 'save-event', '', 'primary'), 'wide');
}
function keepDialog() {
  const p = dialog.pending;
  return shell('Do you want to keep these visit slots?', p.affected.length + ' visit slot' + (p.affected.length > 1 ? 's' : '') + ' on the calendar fall within “' + p.draft.title.trim() + '”.',
    slotTable(p.affected, false) + '<p class="muted">Keep the free slots alongside the event, or cancel them. Existing visits are unchanged.</p>',
    btn('Back','close') + btn('No', 'keep-no') + btn('Yes', 'keep-yes', '', 'primary'), 'wide', 'alertdialog');
}
function cancelDialog() {
  const e = db.events.find(x => x.id === dialog.id), err = dialog.errors || {};
  const canceled = Object.values(db.slots).filter(o => o.status === 'Canceled' && o.cause?.kind === 'event' && o.cause.id === e.id);
  return shell('Cancel event', e.title + ' · ' + when(e), '<label class="field">Reason*<textarea id="cx-reason" class="' + (err.reason ? 'invalid' : '') + '">' + esc(dialog.reason || '') + '</textarea><span class="error">' + esc(err.reason || '') + '</span></label>' +
    '<p class="muted">The event changes to Cancelled, leaves the calendar and is kept in History with the reason.' + (canceled.length ? ' The ' + canceled.length + ' visit slot' + (canceled.length > 1 ? 's' : '') + ' it canceled stay Canceled.' : '') + '</p>', btn('Keep event', 'close') + btn('Cancel event', 'confirm-cancel', e.id, 'primary'), 'narrow');
}
function overlay() { if (!dialog) return ''; return ({ item: itemDialog, event: eventDialog, keep: keepDialog, cancel: cancelDialog })[dialog.kind](); }
function validateEvent(d, dlg = {}) {
  const err = {};
  if (!d.kind) err.kind = 'Select a type.'; else if (!me().events.includes(d.kind)) err.kind = 'You cannot create this type.';
  if (!d.title.trim()) err.title = 'Enter a title.';
  if (!d.date) err.date = 'Select a start date.'; else if (d.date < TODAY_ISO) err.date = 'Choose today or a later date.';
  if (!d.endDate) err.endDate = 'Select an end date.'; else if (d.date && d.endDate < d.date) err.endDate = 'End date cannot be before the start date.';
  if (!d.allDay && (!d.start || !d.end)) err.time = 'Enter start and end times.'; else if (!d.allDay && d.endDate===d.date && d.end <= d.start) err.time = 'End time must be after the start time.';
  if(d.centre && CENTRE_INFO[d.centre]?.brand!==d.brand)err.centre='Select a centre.';
  if (!d.centre) err.centre = 'Select a centre.'; else if (!me().centres.includes(d.centre)) err.centre = 'This centre is not in your scope.';
  const orig = dlg.editing && db.events.find(x => x.id === dlg.editing);
  if(!d.host)err.host='Select a host.';
  else if(!staffFor(d.centre,orig).includes(d.host))err.host='Select a host at this centre.';
  if (!['Staff only','Staff and parents'].includes(d.audience) || (d.kind==='Staff training' && d.audience!=='Staff only')) err.audience = 'Select who can see this event.';
  return err;
}
function blankEvent(){
  const centre=filter.centre||(scopeCentres().length===1?scopeCentres()[0]:'');
  const date=filter.from>TODAY_ISO?filter.from:TODAY_ISO;
  return {kind:'',title:'',date,endDate:date,start:'09:00',end:'10:00',allDay:false,
    brand:CENTRE_INFO[centre||me().centres[0]].brand,centre,host:me().label,audience:'',desc:''};
}
function nextStep() {
  const p = dialog.pending;
  if (p.keep === null && p.affected.length) { dialog = { kind: 'keep', pending: p }; render(); return; }
  commit(p);
}
function commit(p) {
  const d = p.draft, notes = [];
  let ev;
  if (p.editing) {
    ev = db.events.find(x => x.id === p.editing);
    const before = when(ev), title = ev.title, oldHost = ev.host || '—';
    Object.assign(ev, { ...d, title: d.title.trim() });
    log(ev.id,'Edited event', title, ev.centre, before + ' → ' + when(ev) + (title===ev.title?'':' · '+title+' → '+ev.title) + (oldHost === ev.host ? '' : ' · Host: ' + oldHost + ' → ' + ev.host));
    notes.push('Event updated.');
  } else {
    ev = { ...d, id: 'e' + db.next++, title: d.title.trim(), food: false, status: 'Active', by: me().label };
    db.events.push(ev);
    log(ev.id,'Added event', ev.kind + ' · ' + ev.title, ev.centre, when(ev) + ' · ' + ev.audience + (ev.host ? ' · Host: ' + ev.host : ''));
    notes.push('Event added.');
  }
  ev.updatedBy=me().label;ev.updatedAt=new Date().toISOString();if(!p.editing)ev.createdAt=ev.updatedAt;
  const cause = { kind: 'event', id: ev.id, name: ev.title };
  if (p.affected.length && p.keep === false) {
    cancelSlots(db, p.affected, cause, me().label);
    log(ev.id,'Canceled visit slots', ev.kind + ' · ' + ev.title, ev.centre, p.affected.map(slotLabel).join('; '),p.affected);
    notes.push(p.affected.length + ' visit slot' + (p.affected.length > 1 ? 's' : '') + ' canceled.');
  } else if (p.affected.length) {
    log(ev.id,'Kept visit slots', ev.kind + ' · ' + ev.title, ev.centre, p.affected.map(slotLabel).join('; '),p.affected);
    notes.push(p.affected.length + ' visit slot' + (p.affected.length > 1 ? 's' : '') + ' kept on the calendar.');
  }
  persist(); dialog = null;  message = notes.join(' '); render(); toast(L(notes.slice(1).join(' ') || notes[0]));
}
$('#app').addEventListener('click', e => {
  let el = e.target.closest('[data-action]');
  if(!el&&!e.target.closest('details'))el=e.target.closest('[data-record]')?.querySelector('.open-title');
  if(!el)return;
  const a = el.dataset.action, id = el.dataset.id;

  if(dialog&&!el.closest('.dialog'))return;
  if(a==='export'){exportEvents();return}
  if(a==='clear'){filter=defaults();message='';render();return}
  if(a==='item'&&eventById(id)){dialog={kind:'item',id};render();$('.dialog-close').focus();return}
  if (a === 'tab') { tab = id; message = ''; render(); return; }
  if (a === 'close') { db=loadCal();const back = dialog?.pending && dialog.kind !== 'event' ? dialog.pending.form : null; dialog = back || null; render(); return; }
  if (a === 'add-event' && !dialog && me().events.length) { dialog = { kind: 'event', draft: blankEvent() }; render(); $('#ev-kind')?.focus(); return; }
  if (!dialog && a === 'edit-event') { const ev = db.events.find(x => x.id === id); if (!canEditEvent(ev)) return; dialog = { kind: 'event', editing: id, original:JSON.stringify(ev), draft: clone(ev) }; render(); return; }
  if (a === 'save-event' && dialog?.kind==='event') {
    db = loadCal();
    if(dialog.editing){
      const current=db.events.find(e=>e.id===dialog.editing);
      if(!canEditEvent(current)||JSON.stringify(current)!==dialog.original){dialog=null;message='This event changed. Reopen it to continue.';render();return}
    }
    const d = dialog.draft, err = validateEvent(d, dialog);
    if (Object.keys(err).length) { dialog.errors=err;render();$('.dialog .invalid, .dialog input[name=ev-aud]:not(:disabled)')?.focus();return; }
    const form = { ...dialog, errors: {} };
    dialog.pending = { form, snapshot:localStorage.getItem(CAL_KEY), draft: clone(d), editing: dialog.editing, affected: affectedFor(dialog), keep: null };
    nextStep(); return;
  }
  if (dialog?.kind==='keep' && (a === 'keep-no' || a === 'keep-yes')) { if(localStorage.getItem(CAL_KEY)!==dialog.pending.snapshot){
    dialog=dialog.pending.form;db=loadCal();render();toast('This event changed. Reopen it to continue.');return;
  } dialog.pending.keep = a === 'keep-yes'; dialog = { kind: 'event', pending: dialog.pending }; nextStep(); return; }
  if (!dialog && a === 'cancel-event') { const ev = db.events.find(x => x.id === id); if (!canEditEvent(ev)) return; dialog = { kind: 'cancel', id, reason: '', original:JSON.stringify(ev) }; render(); $('#cx-reason').focus(); return; }
  if (a === 'confirm-cancel' && dialog?.kind==='cancel' && id===dialog.id) {
    const reason = (dialog.reason || '').trim();
    if (!reason) { dialog.errors = { reason: 'Enter a reason for cancelling.' }; render(); $('#cx-reason').focus(); return; }
    db=loadCal();
    const ev = db.events.find(x => x.id === id);
    if(!canEditEvent(ev)||JSON.stringify(ev)!==dialog.original){dialog=null;message='This event changed. Reopen it to continue.';render();return}
    const kept = Object.values(db.slots).filter(o => o.status === 'Canceled' && o.cause?.kind === 'event' && o.cause.id === ev.id).length;
    Object.assign(ev, { status: 'Cancelled', cancelReason: reason, cancelledBy: me().label, cancelledAt: new Date().toISOString() });
    log(ev.id,'Cancelled event', ev.kind + ' · ' + ev.title, ev.centre, when(ev) + ' · Reason: ' + reason + (kept ? ' · ' + kept + ' canceled slot' + (kept > 1 ? 's' : '') + ' stay Canceled' : ''));
    persist(); dialog = null;
    message = 'Event cancelled.';
    render(); return;
  }
});
$('#app').addEventListener('change', e => {
  const t = e.target;

  if(!dialog&&t.dataset.filter){filter[t.dataset.filter]=t.value;message='';render();return}
  if (!dialog) return;
  const d = dialog.draft; if (!d) return;
  if (t.id === 'ev-kind') { d.kind=t.value; if(d.kind==='Staff training')d.audience='Staff only';render(); }
  if (t.id === 'ev-brand') { d.brand = t.value; if (CENTRE_INFO[d.centre]?.brand !== d.brand) { d.centre = ''; d.host = me().label; } render(); }
  if (t.id === 'ev-host') { d.host = t.value; if(d.host)clearInlineError(t);return; }
  if (t.id === 'ev-centre') { if (d.centre !== t.value) d.host = me().label; d.centre = t.value; if (t.value) d.brand = CENTRE_INFO[t.value].brand; render(); }
  if (t.name === 'ev-aud') {
    d.audience = t.value;
    if(dialog.errors) delete dialog.errors.audience;
    t.closest('fieldset').querySelector('.error').textContent = '';
  }
  if (t.id === 'ev-allday') { d.allDay = t.checked; render(); }
  if (t.id === 'ev-date') { if (!d.endDate || d.endDate===d.date || d.endDate<t.value) d.endDate=t.value; d.date=t.value;render(); }
  if (t.id === 'ev-enddate') { d.endDate = t.value; render(); }
});
$('#app').addEventListener('input', e => {

  if(!dialog&&e.target.id==='f-q'){filter.q=e.target.value;message='';keepFocus('f-q',render);return}
  const t = e.target; if (!dialog) return;
  const d = dialog.draft;
  if (d && t.id === 'ev-title'){ d.title=t.value; if(d.title.trim())clearInlineError(t); }
  if (d && (t.id === 'ev-start' || t.id === 'ev-end')) {
    d[t.id === 'ev-start' ? 'start' : 'end'] = t.value;
    if(!validateEvent(d,dialog).time){clearInlineError($('#ev-start'));clearInlineError($('#ev-end'))}
    const impact = $('#event-impact');
    impact.innerHTML = eventImpact(dialog);
    translate(impact);
  }
  if (d && t.id === 'ev-desc') d.desc = t.value;
  if (t.id === 'cx-reason'){dialog.reason=t.value;if(t.value.trim())clearInlineError(t)}
});
$('#role').addEventListener('change', e => { role = e.target.value; dialog = null; message = ''; filter=defaults();tab='list';db=loadCal(); render(); });
onLangChange(() => render());
document.addEventListener('keydown', e => { if (e.key === 'Escape' && dialog) { e.preventDefault(); $('[data-action="close"]')?.click(); } });
// The Holiday catalog and the calendar share data: refresh when the other screen saves.
window.addEventListener('storage', e => { if (e.key === CAL_KEY && !dialog) { db = loadCal(); render(); } });
render();
