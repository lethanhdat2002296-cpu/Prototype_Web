'use strict';
// One controller owns both approval surfaces and the child's shared Relationship table.
let pickupController;
function unmountPickup(){pickupController?.abort()}
function mountPickup(root,role,profile=null,initial='approvals'){
unmountPickup();
pickupController=new AbortController();
const {signal}=pickupController;
let db=loadPickup();
let tab=profile?'relationship':initial;
let selected=new Set(), dialog=null, message='', klass='';
const inProfile=!!profile;
const me=()=>profile?{label:profile.by,centres:[profile.centre],approve:profile.manage}:ROLES[role];
const canDecide=()=>me().approve && (inProfile||tab==='approvals');
const canManage=()=>me().approve && inProfile;
const inScope=r=>{
  const c=childOf(r?.child);
  return c && (!profile||profile.id===c.id) && me().centres.includes(c.centre) && (!me().classes||me().classes.includes(c.klass));
};
const removalLabel=r=>r.removal?'<div><span class="badge pending pu-remove">Awaiting parent confirmation</span></div>':'';
const linkToParent=(child,person)=>'<a class="btn" target="_blank" rel="noopener" href="../parents.html?pickup=1'+(child?'&amp;family='+encodeURIComponent(child):'')+(person?'&amp;person='+encodeURIComponent(person):'')+'">Parents App ↗</a>';
function actionsFor(r){
  const active=pickupActive(r), pending=r.status==='Pending';
  return rowMenu(r.name+' · '+childOf(r.child).name,[
    ['View','view',r.id],
    canManage()&&active&&['Edit','edit',r.id],
    canManage()&&active&&!r.removal&&['Remove pickup role','delete',r.id,true],
    canDecide()&&pending&&['Approve','approve',r.id],
    canDecide()&&pending&&['Reject','reject',r.id,true]
  ]);
}
function tabs(){
  if(!me().approve)tab='classes';
  if(!me().approve||tab==='alerts'&&window!==window.top)return '';
  const items=[['approvals','My approvals'],['history','History']];
  if(window===window.top)items.push(['alerts','Notifications'],['classes','Approved pickup by class']);
  if(tab==='classes'&&window!==window.top)return '';
  return '<nav class="tabs">'+items.map(([k,l])=>btn(l,'tab',k,k===tab?'active':'')).join('')+'</nav>';
}
function pendingRequests(){
  const pending=db.requests.filter(r=>inScope(r)&&r.status==='Pending').sort((a,b)=>a.submittedAt.localeCompare(b.submittedAt));
  const all=pending.length&&pending.every(r=>selected.has(r.id));
  return '<section class="panel"><div class="panel-head"><div class="row"><h2>Pickup requests</h2><span class="badge pending">'+pending.length+'</span></div>'+
    (selected.size?btn('Approve selected','bulk-approve','','primary'):'')+'</div>'+
    '<div class="scroll"><table><thead><tr><th class="sel"><input type="checkbox" id="check-all" aria-label="Select all pending requests" '+(all?'checked':'')+(pending.length?'':' disabled')+'></th>'+
    (profile?'':'<th>Child</th>')+'<th>Photo</th><th>Pickup person</th><th>Relationship</th><th>Phone</th><th>Submitted by</th><th>Submitted ↑</th><th>Actions</th></tr></thead><tbody>'+
    (pending.map(r=>{
      const c=childOf(r.child);
      return '<tr><td><input type="checkbox" data-select="'+r.id+'" aria-label="Select '+esc(r.name)+'" '+(selected.has(r.id)?'checked':'')+'></td>'+
      (profile?'':'<td><strong>'+esc(c.name)+'</strong><div class="muted">'+esc(c.klass)+'</div></td>')+
      '<td>'+pickupPhoto(r)+'</td><td>'+esc(r.name)+removalLabel(r)+'</td><td>'+esc(r.relation)+'</td><td>'+esc(r.phone)+'</td><td>'+esc(r.submittedBy||c.parent)+'</td><td>'+fmtTime(r.submittedAt)+'</td><td>'+actionsFor(r)+'</td></tr>';
    }).join('')||'<tr><td colspan="9" class="empty">No pending pickup requests.</td></tr>')+'</tbody></table></div></section>';
}
function relationship(){
  const people=relationshipsFor(profile,db.requests);
  const manage=canManage();
  const showActions=manage && people.length>0;
  const multi=manage && people.filter(p=>p.request?.status==='Pending').length>1;
  const tools=(selected.size?btn('Approve selected','bulk-approve'):'')+
    (manage?btn('Add pickup person','add','','primary'):'');
  const body=people.map(({name,relation,roles,contactId,request:r})=>{
    const photo=r?pickupPhoto(r):'<span class="avatar" aria-hidden="true">'+esc(initials(name))+'</span>';
    const badges=roles.map(role=>'<span class="chip">'+esc(role)+'</span>').join('');
    const status=r?statusBadge(r.status)+(manage?removalLabel(r):''):'<span class="muted">—</span>';
    const pick=multi&&r?.status==='Pending'?'<input type="checkbox" data-select="'+esc(r.id)+'" aria-label="Select '+esc(name)+'" '+(selected.has(r.id)?'checked':'')+'> ':'';
    return '<tr><td><div class="person">'+photo+'<div><strong>'+esc(name)+'</strong>'+
      (r?.phone?'<div class="muted">'+esc(r.phone)+'</div>':'')+'</div></div></td>'+
      '<td>'+esc(relation)+'</td><td><div class="chips">'+badges+'</div></td><td>'+pick+status+'</td>'+
      (showActions?'<td>'+(r?actionsFor(r):rowMenu(name,[['Add pickup role','assign',contactId]]))+'</td>':'')+'</tr>';
  }).join('');
  return '<section class="panel relationships"><div class="panel-head"><div class="row"><h2>Relationships</h2><span class="badge">'+people.length+'</span></div><div class="row">'+tools+'</div></div>'+
    '<div class="scroll"><table><thead><tr><th>Full name</th><th>Relationship</th><th>Roles</th><th>Approval status</th>'+
    (showActions?'<th>Actions</th>':'')+'</tr></thead><tbody>'+
    (body||'<tr><td colspan="4" class="empty">No relationships yet.</td></tr>')+'</tbody></table></div></section>';
}
function render(){
  const navigation=profile?'':tabs();
  const alerts=(db.alerts||[]).filter(a=>a.recipient==='centre'&&db.requests.some(r=>r.id===a.req&&inScope(r)));
  const waiting=db.requests.filter(r=>inScope(r)&&r.status==='Pending').length;
  if(window!==window.top&&window.frameElement&&!window.frameElement.hidden){
    if(profile)updateRelationshipCounts(db);
    else window.parent.updatePickupCounts?.(waiting,alerts.length,!!me().approve,tab);
  }

  if(!profile)window.currentPickupView=tab;
  const heading=tab==='alerts'?'Notifications':tab==='classes'?'Approved pickup by class':'My approvals';
  const head=profile?'':navigation+'<div class="head"><div><h1>'+heading+'</h1><div class="muted">'+esc(me().label)+' · '+esc(me().centres.join(', '))+'</div></div><div class="row">'+
    (me().approve?linkToParent(role==='kl'?'adam':role==='cdbt'?'ava':'emma'):'')+'</div></div>';
  const pageHTML=head+'<p class="state" role="status">'+esc(message)+'</p>'+(profile?relationship():tab==='approvals'?pendingRequests():tab==='classes'?classesView():tab==='alerts'?staffAlerts():historyView());
  root.innerHTML=dialog?'<div inert>'+pageHTML+'</div>'+overlay():pageHTML;
  const form=root.querySelector('#staff-pickup');
  if(form?.elements.child){
    pickupIdLabel(form);
    if(dialog.contact)form.elements.namedItem('name').readOnly=true;
  }
}
const ROLES = {
  cd: { label: 'Centre Director · Tampines', centres: ['Small Wonder Tampines'], approve: true, export: true },
  admin: { label: 'School Admin · Tampines', centres: ['Small Wonder Tampines'], approve: true, export: true },
  cdbt: { label: 'Centre Director · Bukit Timah', centres: ['Small Wonder Bukit Timah'], approve: true, export: true },
  kl: {label:'School Admin · Kuala Lumpur',centres:['Small Wonder Kuala Lumpur'],approve:true,export:true},
  teachern2: { label:'Teacher · N2 Sunbeams',centres:['Small Wonder Tampines'],classes:['N2 · Sunbeams'],approve:false,export:true },
  teacher: { label: 'Teacher · K1 Sunflowers', centres: ['Small Wonder Tampines'], classes: ['K1 · Sunflowers'], approve: false, export: true }
};
const persist = () => commitPickup(db);
const statusBadge = s => '<span class="badge ' + s.toLowerCase() + '">' + esc(s) + '</span>';
function classesView() {
  const classes = [...new Set(PICKUP_CHILDREN.filter(c => me().centres.includes(c.centre) && (!me().classes || me().classes.includes(c.klass))).map(c => c.klass))].sort();
  if (!classes.includes(klass)) klass = classes[0];
  const kids = PICKUP_CHILDREN.filter(c => c.klass === klass && me().centres.includes(c.centre));
  return '<section class="panel"><div class="panel-head"><div><h2>Approved pickup by class</h2><div class="muted">Only approved people. Use this list when releasing children.</div></div>' +
    (me().export ? btn('Export class list', 'export') : '') + '</div><div class="filters"><label>Class<select id="f-class">' + classes.map(k => '<option' + (k === klass ? ' selected' : '') + '>' + esc(k) + '</option>').join('') + '</select></label></div>' +
    '<div class="scroll"><table><thead><tr><th>Child</th><th class="photo-cell">Photo</th><th>Approved pickup person</th><th>Relationship</th><th>Phone</th><th>ID</th></tr></thead><tbody>' +
    kids.map(c => {
      const ok = db.requests.filter(r => r.child === c.id && r.status === 'Approved');
      if (!ok.length) return '<tr><td><strong>' + esc(c.name) + '</strong></td><td colspan="5" class="muted">No approved pickup person.</td></tr>';
      return ok.map((r, i) => '<tr><td>' + (i ? '' : '<strong>' + esc(c.name) + '</strong>') + '</td><td>' + pickupPhoto(r) + '</td><td>' + esc(r.name) + '</td><td>' + esc(r.relation) + '</td><td>' + esc(r.phone) + '</td><td>' + esc(r.idType) + ' ' + maskId(r.idNo) + '</td></tr>').join('');
    }).join('') + '</tbody></table></div></section>';
}
function historyView() {
  const list = db.history.filter(h => { const r = db.requests.find(x => x.id === h.req); return r ? inScope(r) : !profile && h.scope && me().centres.includes(h.scope); });
  return '<section class="panel"><div class="panel-head"><h2>History</h2><span class="muted">Newest first</span></div><div class="scroll"><table><thead><tr><th>Action</th><th>Pickup person</th><th>Child</th><th>By</th><th>When</th><th>Source</th><th>Reason / details</th></tr></thead><tbody>' +
    (list.length ? list.map(h => { const r = db.requests.find(x => x.id === h.req); return '<tr><td>' + esc(h.action) + '</td><td>' + esc(r?.name || '—') + '</td><td>' + esc(r ? childOf(r.child).name : '—') + '</td><td>' + esc(h.by) + '</td><td>' + fmtTime(h.at) + '</td><td>' + pickupSource(h) + '</td><td>' + esc(h.reason || '—') + '</td></tr>'; }).join('') : '<tr><td colspan="6" class="empty">No changes yet.</td></tr>') + '</tbody></table></div></section>';
}
function detailDialog(r) {
  const c = childOf(r.child), pend = r.status === 'Pending' && canDecide();
  const hist = profile?[]:db.history.filter(h => h.req === r.id);
  return '<div class="overlay"><section class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title"><div class="dialog-head"><div><h2 id="dlg-title">Pickup request</h2><div class="muted">' + esc(c.name) + ' · ' + esc(c.klass) + ' · ' + esc(c.centre) + '</div></div>' + btn('×', 'close', '', 'dialog-close', ' aria-label="Close"') + '</div><div class="dialog-body">' +
    (dialog.error ? '<p class="state warn" role="alert">' + esc(dialog.error) + '</p>' : '') +
    '<div class="row" style="align-items:flex-start;gap:18px;margin-bottom:14px">' + pickupPhoto(r,true) + '<dl class="kv" style="flex:1">' +
    [['Pickup person', esc(r.name)], ['Relationship', esc(r.relation)], [esc(r.idType), maskId(r.idNo)], ['Phone', esc(r.phone)], ['Status', statusBadge(r.status)+removalLabel(r)], ['Submitted by',esc(r.submittedBy||'Parent · '+c.parent)], ['Source',esc(r.source||'Parents App')], ['Submitted', fmtTime(r.submittedAt)],
      r.decidedBy && ['Decided by', esc(r.decidedBy)], r.decidedAt && ['Decided', fmtTime(r.decidedAt)], r.reason && ['Reason', esc(r.reason)], r.removedAt && ['Removed', fmtTime(r.removedAt)+' · '+esc(r.removedBy||c.parent)]]
      .filter(Boolean).map(([k, v]) => '<dt>' + k + '</dt><dd>' + v + '</dd>').join('') + '</dl></div>' +
    (profile?'':'<h3 style="margin:6px 0 8px">History</h3><table style="min-width:0"><tbody>' + hist.map(h => '<tr><td>' + esc(h.action) + '</td><td>' + esc(h.by) + '</td><td>' + fmtTime(h.at) + '</td><td>' + pickupSource(h) + '</td><td>' + esc(h.reason || '') + '</td></tr>').join('') + '</tbody></table>') +
    '</div><div class="dialog-foot">' + linkToParent(r.child,r.id) + btn('Close', 'close') +
    (pend ? btn('Reject', 'reject', r.id, 'danger-solid') + btn('Approve', 'approve', r.id, 'primary') : '') + '</div></section></div>';
}
function rejectDialog(r) {
  return '<div class="overlay"><section class="dialog narrow" role="dialog" aria-modal="true" aria-labelledby="dlg-title"><div class="dialog-head"><div><h2 id="dlg-title">Reject pickup request</h2><div class="muted">' + esc(r.name) + ' for ' + esc(childOf(r.child).name) + '</div></div>' + btn('×', 'close', '', 'dialog-close', ' aria-label="Close"') + '</div><div class="dialog-body fields">' +
    (dialog.error && !dialog.fieldError ? '<p class="state warn" role="alert">' + esc(dialog.error) + '</p>' : '') +
    '<label class="field">Reason*<textarea id="reject-reason" class="' + (dialog.fieldError ? 'invalid' : '') + '" placeholder="e.g. Photo does not show the face clearly.">' + esc(dialog.reason || '') + '</textarea><span class="error">' + esc(dialog.fieldError || '') + '</span></label>' +
    '<p class="muted">The parent sees this reason in the Parents App and can send a new request.</p></div><div class="dialog-foot">' + btn('Cancel', 'close') + btn('Reject', 'confirm-reject', r.id, 'primary') + '</div></section></div>';
}
function confirmDialog() {
  const ids = dialog.ids, list = ids.map(id => db.requests.find(r => r.id === id));
  return '<div class="overlay"><section class="dialog narrow" role="alertdialog" aria-modal="true" aria-labelledby="dlg-title"><div class="dialog-head"><h2 id="dlg-title">' + (ids.length > 1 ? 'Approve ' + ids.length + ' pickup requests?' : 'Approve pickup request?') + '</h2>' + btn('×', 'close', '', 'dialog-close', ' aria-label="Close"') + '</div><div class="dialog-body">' +
    '<ul style="margin:0 0 10px;padding-left:18px">' + list.map(r => '<li>' + esc(r.name) + ' (' + esc(r.relation) + ') for ' + esc(childOf(r.child).name) + '</li>').join('') + '</ul>' +
    '<p class="muted">Approved people can pick up straight away and appear on the teacher list and at check-out. Each parent is notified by push and in-app.</p></div><div class="dialog-foot">' + btn('Cancel', 'close') + btn('Approve', 'confirm-approve', '', 'primary') + '</div></section></div>';
}
function overlay() {
  if (!dialog) return '';
  const r = db.requests.find(x => x.id === dialog.id);
  if(['add','edit','delete'].includes(dialog.kind))return staffDialog(r);
  if (dialog.kind === 'view') return detailDialog(r);
  if (dialog.kind === 'reject') return rejectDialog(r);
  if (dialog.kind === 'approve') return confirmDialog();
  return '';
}
// Re-read storage before every decision so a request changed elsewhere is not overwritten (VAL-002).
function fresh(id) { db = loadPickup(); return db.requests.find(r => r.id === id); }
function decide(ids, status, reason = '') {
  const done = [], stale = [];
  db = loadPickup();
  for (const id of ids) {
    const r = db.requests.find(x => x.id === id);
    if (!canDecide() || !r || r.status !== 'Pending' || !inScope(r)) { stale.push(r); continue; }
    Object.assign(r, { status, decidedBy: me().label, decidedAt: new Date().toISOString(), reason });
    if(status==='Rejected')delete r.removal;
    recordPickup(db,r,status,me().label,false,reason);
    done.push(r);
  }
  if(done.length&&!persist()){db=loadPickup();return {done:[],stale:[]}}
  ids.forEach(id => selected.delete(id));
  return { done, stale };
}
function openView(id, error = '') { dialog = { kind: 'view', id, error }; render(); $('.dialog-close')?.focus(); }
root.addEventListener('click', e => {
  const el = e.target.closest('[data-action]'); if (!el) return;
  const a = el.dataset.action, id = el.dataset.id;
  if(a==='assign'&&canManage()){
    db=loadPickup();
    const contact=relationshipsFor(profile,db.requests).find(c=>c.contactId===id&&!c.request);
    if(!contact){render();return}
    dialog={kind:'add',contact};render();return;
  }
  if(['edit','add','delete'].includes(a))return staffOpen(a,id);
  if (a === 'tab'&&!profile) { switchView(id);return; }
  if (a === 'view' && me().approve && inScope(fresh(id))) { if(tab==='alerts'&&db.requests.find(x=>x.id===id).status==='Pending')tab='approvals';openView(id); return; }
  if (a === 'close') { db=loadPickup();const back = dialog?.returnTo; dialog = null; render(); if (back) openView(back); return; }
  if (a === 'approve' && canDecide()) {
    const r = fresh(id);
    if(!inScope(r))return;
    if (r?.status !== 'Pending') { openView(id, 'This request is no longer pending. Showing its current status.'); return; }
    dialog = { kind: 'approve', ids: [id], returnTo: dialog?.kind === 'view' ? id : null }; render(); return;
  }
  if (a === 'bulk-approve' && canDecide() && selected.size) { dialog = { kind: 'approve', ids: [...selected] }; render(); return; }
  if (a === 'confirm-approve') {
    if(dialog?.kind!=='approve'||!canDecide())return;
    const { done, stale } = decide(dialog.ids, 'Approved');
    if(stale.length===1&&!done.length&&inScope(stale[0])){openView(stale[0].id,'This request is no longer pending. Showing its current status.');return}
    dialog = null;
    message = (done.length ? done.length + ' approved. ' + (done.length > 1 ? 'Each parent was' : 'The parent was') + ' notified by push and in-app.' : '') + (stale.length ? ' ' + stale.length + ' not saved: no longer pending.' : '');
    render(); return;
  }
  if (a === 'reject' && canDecide()) {
    const r = fresh(id);
    if(!inScope(r))return;
    if (r?.status !== 'Pending') { openView(id, 'This request is no longer pending. Showing its current status.'); return; }
    dialog = { kind: 'reject', id, reason: '', returnTo: dialog?.kind === 'view' ? id : null }; render(); $('#reject-reason').focus(); return;
  }
  if (a === 'confirm-reject'&&dialog?.kind==='reject'&&canDecide()) {
    const reason = ($('#reject-reason').value || '').trim();
    if (!reason) { dialog.reason = ''; dialog.fieldError = 'Enter a reason for rejecting.'; render(); $('#reject-reason').focus(); return; }
    const { done } = decide([id], 'Rejected', reason);
    if (!done.length) { dialog = null; openView(id, 'This request is no longer pending. Nothing was saved.'); return; }
    dialog = null; message = 'Request rejected. The parent was notified with the reason.'; render(); return;
  }
  if (a === 'export' && me().export && tab==='classes') {
    db=loadPickup();
    const kids = PICKUP_CHILDREN.filter(c => c.klass === klass && me().centres.includes(c.centre));
    const data = [['Class', 'Child', 'Pickup person', 'Relationship', 'Phone', 'ID type', 'ID (masked)']];
    kids.forEach(c => db.requests.filter(r => r.child === c.id && r.status === 'Approved').forEach(r => data.push([klass, c.name, r.name, r.relation, r.phone, r.idType, maskId(r.idNo)])));
    download('approved-pickup-' + klass.replace(/[^\w]+/g, '-').toLowerCase() + '.csv', csv(data.map(row=>row.map(v=>/^[=+@-]/.test(v)?"'"+v:v))));
    db.history.unshift({ req: '', scope: me().centres[0], action: 'Exported class list', by: me().label, at: new Date().toISOString(), reason: klass + ' · ' + (data.length - 1) + ' rows' });
    persist(); message = 'Exported ' + (data.length - 1) + ' approved pickup people for ' + klass + '. ID numbers are masked.'; render(); return;
  }
});
root.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'f-class') { klass = t.value; render(); }
  if (t.dataset.select&&canDecide()) { t.checked ? selected.add(t.dataset.select) : selected.delete(t.dataset.select); render(); }
  if (t.id === 'check-all'&&canDecide()) { const ids = $$('[data-select]').map(x => x.dataset.select); ids.forEach(i => t.checked ? selected.add(i) : selected.delete(i)); render(); }
});
root.addEventListener('input', e => { if (e.target.id === 'reject-reason') dialog.reason = e.target.value; });
function staffDialog(r){
  const editing=dialog.kind==='edit', deleting=dialog.kind==='delete';
  const title=deleting?'Remove pickup role':editing?'Edit pickup person':'Add pickup person';
  const kids=[childOf(profile.id)];
  return '<div class="overlay"><form id="staff-pickup" class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title">'+
    '<div class="dialog-head"><h2 id="dlg-title">'+title+'</h2>'+btn('×','close','','dialog-close')+'</div><div class="dialog-body">'+
    (deleting?'<p><span>Remove pickup access for this contact?</span> <strong>'+esc(r.name)+' · '+esc(childOf(r.child).name)+'</strong></p><p>Pickup access changes only after the parent confirms. Other roles stay the same.</p>':
      '<p class="pu-hint">'+(editing?'Changes keep the current approval status.':'Added on behalf of a parent. Pickup access starts immediately.')+'</p>'+pickupFields(kids,r||{child:profile.id,name:dialog.contact?.name,relation:dialog.contact?.relation},false,editing||!!profile))+
    '</div><div class="dialog-foot">'+btn('Cancel','close')+'<button type="submit" class="btn primary">'+(deleting?'Request removal':'Save')+'</button></div></form></div>';
}
function staffAlerts(){
  const alerts=(db.alerts||[]).filter(a=>a.recipient==='centre'&&db.requests.some(r=>r.id===a.req&&inScope(r)));
  return '<section class="panel"><div class="panel-head"><h2>Notifications</h2></div>'+ (alerts.map(a=>{
    const r=db.requests.find(x=>x.id===a.req);
    return '<div class="panel-head"><div><strong>'+({Added:'New pickup request',Removed:'Pickup person removed','Removal confirmed':'Removal confirmed','Removal declined':'Removal declined'}[a.action]||esc(a.action))+'</strong><p>'+esc(childOf(r.child).name)+' · '+esc(r.name)+' · '+fmtTime(a.at)+'</p></div>'+btn('View','view',r.id)+'</div>';
  }).join('')||'<div class="empty">No notifications yet.</div>')+'</section>';
}
function staffOpen(kind,id){
  if(!canManage())return;
  const r=fresh(id);
  if(kind!=='add'&&(!pickupActive(r)||!inScope(r)||(kind==='delete'&&r.removal))){message='This record has changed. Please try again.';render();return}
  dialog={kind,id,version:JSON.stringify(r)};render();
}
root.addEventListener('submit',e=>{
  if(e.target.id!=='staff-pickup')return;
  e.preventDefault();
  if(!dialog||!canManage())return;
  const {kind,id,version}=dialog,r=fresh(id);
  if(kind!=='add'&&(!pickupActive(r)||!inScope(r)||JSON.stringify(r)!==version)){
    dialog=null;message='This record has changed. Please try again.';render();return;
  }
  const by=me().label;
  if(kind==='delete'){
    if(!requestRemoval(db,r,by)){dialog=null;render();return}
    selected.delete(id);message='Removal requested.';
  }else{
    const fields=readPickup(e.target,db,[profile.id],r);
    if(!fields)return;
    if(r){
      const changes=[];
      for(const [key,label] of Object.entries({name:'Name',relation:'Relationship',idNo:'ID',phone:'Phone',photo:'Photo'})){
        if((r[key]||'')===fields[key])continue;
        const show=v=>key==='photo'?(v?'Photo':'No photo'):key==='idNo'?masked(v):v;
        changes.push(key==='photo'&&r.photo?'Photo updated':label+': '+show(r[key])+' → '+show(fields[key]));
      }
      if(changes.length){Object.assign(r,fields);recordPickup(db,r,'Edited',by,false,changes.join(' · '))}
      message='Changes saved.';
    }else{
      if(dialog.contact){
        const contact=relationshipsFor(profile,db.requests).find(c=>c.contactId===dialog.contact.contactId&&!c.request);
        if(!contact){dialog=null;message='This record has changed. Please try again.';render();return}
        fields.contactId=contact.contactId;
        fields.name=contact.name;
      }
      addPickup(db,fields,by);
      selected.clear();message='Pickup person added and approved.';
    }
  }
  if(!commitPickup(db)){db=loadPickup();message='';return}
  dialog=null;render();
});

function switchView(view){
  db=loadPickup();dialog=null;selected.clear();message='';
  tab=me().approve?(['history','alerts','classes'].includes(view)?view:'approvals'):'classes';render();
}
if(!profile)window.openPickup=switchView;
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog){e.preventDefault();root.querySelector('.dialog-close')?.click()}},{signal});
window.addEventListener('storage',e=>{if(e.key===PICKUP_KEY&&!dialog){db=loadPickup();selected.clear();message='';render()}},{signal});
render();
}
document.addEventListener('toggle',e=>{
  const menu=e.target;
  if(!menu.matches('details.menu[open]'))return;
  const rect=menu.querySelector('summary').getBoundingClientRect(),box=menu.querySelector('.options');
  Object.assign(box.style,{bottom:'auto',right:'auto',left:Math.max(6,rect.left-box.offsetWidth-6)+'px',top:Math.max(6,Math.min(rect.top,innerHeight-box.offsetHeight-6))+'px'});
},true);
document.addEventListener('scroll',()=>closeMenus(),true);
