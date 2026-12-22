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
let relationFilter='', typeFilter='';
const gridId=profile?'relations-'+profile.id+'-'+role:'';
let selected=new Set(), dialog=null, message='';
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
  const decide=canDecide()&&pending;
  // The Relationship table mixes requests with approved people, so its decisions stay visible on the row (FR-017).
  const decision=(label,action,style)=>btn(label,action,r.id,'small '+style,' aria-label="'+label+' · '+esc(r.name)+'"');
  return (decide&&inProfile?decision('Approve','approve','primary')+decision('Reject','reject','danger-solid'):'')+rowMenu(r.name+' · '+childOf(r.child).name,[
    ['View','view',r.id],
    canManage()&&active&&['Edit','edit',r.id],
    canManage()&&active&&!r.removal&&['Remove pickup role','delete',r.id,true],
    decide&&!inProfile&&['Approve','approve',r.id],
    decide&&!inProfile&&['Reject','reject',r.id,true]
  ]);
}
function tabs(){
  if(!me().approve||tab==='alerts'&&window!==window.top)return '';
  const items=[['approvals','My approvals'],['history','History']];
  if(window===window.top)items.push(['alerts','Notifications']);
  return '<nav class="tabs">'+items.map(([k,l])=>btn(l,'tab',k,k===tab?'active':'')).join('')+'</nav>';
}
function pendingRequests(){
  const pending=db.requests.filter(r=>inScope(r)&&r.status==='Pending').sort((a,b)=>a.submittedAt.localeCompare(b.submittedAt));
  const all=pending.length&&pending.every(r=>selected.has(r.id));
  return '<section class="panel"><div class="panel-head"><div class="row"><h2>Pickup requests</h2><span class="badge pending">'+pending.length+'</span></div>'+
    (selected.size?btn('Approve selected','bulk-approve','','primary'):'')+'</div>'+
    '<div class="scroll"><table><thead><tr><th class="sel"><input type="checkbox" id="check-all" aria-label="Select all pending requests" '+(all?'checked':'')+(pending.length?'':' disabled')+'></th>'+
    (profile?'':'<th>Child</th>')+'<th>Photo</th><th>Pickup person</th><th>Relationship</th><th>ID number</th><th>Phone</th><th>Submitted by</th><th>Submitted ↑</th><th>Actions</th></tr></thead><tbody>'+
    (pending.map(r=>{
      const c=childOf(r.child);
      return '<tr><td><input type="checkbox" data-select="'+r.id+'" aria-label="Select '+esc(r.name)+'" '+(selected.has(r.id)?'checked':'')+'></td>'+
      (profile?'':'<td><strong>'+esc(c.name)+'</strong><div class="muted">'+esc(c.klass)+'</div></td>')+
      '<td>'+pickupPhoto(r)+'</td><td>'+esc(r.name)+removalLabel(r)+'</td><td>'+esc(r.relation)+'</td><td>'+esc(r.idType)+' '+maskId(r.idNo)+'</td><td>'+esc(r.phone)+'</td><td>'+esc(r.submittedBy||c.parent)+'</td><td>'+fmtTime(r.submittedAt)+'</td><td>'+actionsFor(r)+'</td></tr>';
    }).join('')||'<tr><td colspan="10" class="empty">No pending pickup requests.</td></tr>')+'</tbody></table></div></section>';
}
function contacts(){
  return relationshipsFor(profile,db.requests,db.guardians);
}
function relationship(){
  const people=contacts();
  // Pending requests appear oldest first. Keep all other contacts in their existing order.
  people.sort((a,b)=>{
    const x=a.request?.status==='Pending',y=b.request?.status==='Pending';
    return x&&y?a.request.submittedAt.localeCompare(b.request.submittedAt):Number(y)-Number(x);
  });
  const manage=canManage();
  const select=(id,choices,value)=>'<select aria-label="'+choices[0]+'" data-rel-filter="'+id+'">'+choices.map((label,i)=>'<option value="'+(i?esc(label):'')+'" '+(label===value?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select>';
  const filters=select('type',['All types','Parent/guardian','Authorised pickup'],typeFilter)+
    select('status',['All statuses','Approved',...(manage?['Pending']:[]),'No approval required'],relationFilter);
  const rows=[];
  for(const person of people){
    const {name,relation,roles,contactId,request:r,phone}=person;
    const type=person.relationshipType||(roles.includes('Guardian')?'Parent/guardian':relationTypeFor(r||person));
    if(typeFilter&&type!==typeFilter||relationFilter&&(r?.status||'No approval required')!==relationFilter)continue;
    const added=r&&db.history.find(h=>h.req===r.id&&h.action==='Added');
    const source=r?.source||(added?pickupSource(added):'SMS web');
    const status=r?statusBadge(r.status)+(manage?removalLabel(r):''):'—';
    const ref=contactId||r?.contactId||r?.id;
    const code=person.relationshipId||(ref?'REL-'+profile.id.toUpperCase()+'-'+ref.replace('guardian-','G').toUpperCase():'—');
    const details=(r?.phone||phone)?'<small class="rel-phone">'+esc(r?.phone||phone)+'</small>':'';
    rows.push({name,record:r?.id,disabled:!manage||r?.status!=='Pending',checked:selected.has(r?.id),
      cells:['<span class="rel-code" data-no-i18n>'+esc(code)+'</span>','<div class="person">'+(r?pickupPhoto(r):person.photo?pickupPhoto(person):'<span class="avatar" aria-hidden="true" data-no-i18n>'+esc(initials(name))+'</span>')+'<div><strong data-no-i18n>'+esc(name)+'</strong>'+details+'</div></div>',esc(type),esc(relation),
        roles.map(v=>'<span>'+esc(v)+'</span>').join(', '),source==='SMS web'?'Internal':esc(source),status,esc(person.trackVia??r?.trackVia??'—')],
      actions:!manage?'':r?actionsFor(r):rowMenu(name,[['Add pickup role','assign',contactId]])});
  }
  const bulk=manage&&people.some(p=>p.request?.status==='Pending');
  return '<div class="relationships'+(bulk?' can-select':'')+'">'+s5Grid.build({
    id:gridId,label:'relationships',title:'Relationship',placeholder:'Search relationship...',searchAt:'all',filters,collapsed:true,
    actions:manage?btn('Add relationship','add','','primary'):'',
    columns:['Relationship ID','Name','Type','Relationship','Roles','Source','Status','Track via'],
    rows,empty:people.length?'No relationships match the filters.':'No relationships yet.',
    bulk:bulk?btn('Approve selected','bulk-approve','','primary'):''
  })+'</div>';
}
const contactSource=()=>({people:contactDirectory(db,loadCrm()),linked:linkedContacts(db,contacts())});
root.addEventListener('gridreset',()=>{relationFilter=typeFilter='';selected.clear();render()},{signal});
function render(){
  const navigation=profile?'':tabs();
  if(!profile&&!me().approve){
    root.innerHTML='<section class="panel"><p class="empty">Open the child record to view approved pickup people.</p></section>';
    return;
  }
  const alerts=(db.alerts||[]).filter(a=>a.recipient==='centre'&&db.requests.some(r=>r.id===a.req&&inScope(r)));
  const waiting=db.requests.filter(r=>inScope(r)&&r.status==='Pending').length;
  if(window!==window.top&&window.frameElement&&!window.frameElement.hidden){
    if(profile)updateRelationshipCounts(db);
    else window.parent.updatePickupCounts?.(waiting,alerts.length,!!me().approve,tab);
  }

  if(!profile)window.currentPickupView=tab;
  const heading=tab==='alerts'?'Notifications':'My approvals';
  const head=profile?'':navigation+'<div class="head"><div><h1>'+heading+'</h1><div class="muted">'+esc(me().label)+' · '+esc(me().centres.join(', '))+'</div></div><div class="row">'+
    (me().approve?linkToParent(role==='kl'?'adam':role==='cdbt'?'ava':'emma'):'')+'</div></div>';
  const pageHTML=head+'<p class="state" role="status">'+esc(message)+'</p>'+(profile?relationship():tab==='approvals'?pendingRequests():tab==='alerts'?staffAlerts():historyView());
  root.innerHTML=dialog?'<div inert>'+pageHTML+'</div>'+overlay():pageHTML;
  if(profile)s5Grid.init();
  const form=root.querySelector('#staff-pickup');
  if(form&&dialog.kind==='add'&&!dialog.contact)bindContactPicker(form,profile.centre,contactSource,signal);
  else if(form?.elements.child){
    pickupIdLabel(form);
    if(dialog.contact){
      form.dataset.assign=dialog.contact.contactId;
      form.elements.namedItem('name').readOnly=true;
      if(dialog.contact.relationshipType)form.elements.relationshipType.disabled=true;
    }
  }
}
const ROLES = {
  cd: { label: 'Centre Director · Tampines', centres: ['Small Wonder Tampines'], approve: true },
  admin: { label: 'School Admin · Tampines', centres: ['Small Wonder Tampines'], approve: true },
  cdbt: { label: 'Centre Director · Bukit Timah', centres: ['Small Wonder Bukit Timah'], approve: true },
  kl: {label:'School Admin · Kuala Lumpur',centres:['Small Wonder Kuala Lumpur'],approve:true},
  teachern2: { label:'Teacher · N2 Sunbeams',centres:['Small Wonder Tampines'],classes:['N2 · Sunbeams'],approve:false },
  teacher: { label: 'Teacher · K1 Sunflowers', centres: ['Small Wonder Tampines'], classes: ['K1 · Sunflowers'], approve: false }
};
const persist = () => commitPickup(db);
const statusBadge = s => '<span class="badge ' + s.toLowerCase() + '">' + esc(s) + '</span>';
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
    [['Pickup person', esc(r.name)], ['Relationship type',esc(relationTypeFor(r))], ['Relationship', esc(r.relation)], relationTypeFor(r)==='Parent/guardian'&&['Roles',esc((r.roles||['Pickup']).join(', '))], [esc(r.idType), maskId(r.idNo)], ['Phone', esc(r.phone)], ['Status', statusBadge(r.status)+removalLabel(r)], ['Submitted by',esc(r.submittedBy||'Parent · '+c.parent)], ['Source',esc(r.source||'Parents App')], ['Submitted', fmtTime(r.submittedAt)],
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
    const contact=contacts().find(c=>c.contactId===id&&!c.request);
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
  if(a==='bulk-approve'&&profile){
    selected=new Set(s5Grid.draw(root.querySelector('.s5-list')).map(row=>row.querySelector('input[data-record]:checked:not(:disabled)')?.dataset.record).filter(Boolean));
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
});
root.addEventListener('change', e => {
  const t = e.target;
  if(t.dataset.relFilter){
    if(t.dataset.relFilter==='type')typeFilter=t.value;else relationFilter=t.value;
    selected.clear();render();return;
  }
  if (t.dataset.select&&canDecide()) { t.checked ? selected.add(t.dataset.select) : selected.delete(t.dataset.select); render(); }
  if (t.id === 'check-all'&&canDecide()) { const ids = $$('[data-select]').map(x => x.dataset.select); ids.forEach(i => t.checked ? selected.add(i) : selected.delete(i)); render(); }
});
root.addEventListener('input', e => { if (e.target.id === 'reject-reason') dialog.reason = e.target.value; });
function staffDialog(r){
  const editing=dialog.kind==='edit', deleting=dialog.kind==='delete';
  const title=deleting?'Remove pickup role':editing?'Edit relationship':'Add relationship';
  const kids=[childOf(profile.id)];
  // Use the same roles as the Relationship table, including the single billing recipient.
  if(editing){const held=contacts().find(c=>c.request?.id===r.id)?.roles;if(held)r={...r,roles:[...held,'Pickup']}}
  return '<div class="overlay"><form id="staff-pickup" class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title">'+
    '<div class="dialog-head"><h2 id="dlg-title">'+title+'</h2>'+btn('×','close','','dialog-close')+'</div><div class="dialog-body">'+
    (deleting?'<p><span>Remove pickup access for this contact?</span> <strong>'+esc(r.name)+' · '+esc(childOf(r.child).name)+'</strong></p><p>Pickup access changes only after the parent confirms. Other roles stay the same.</p>':
      '<p class="pu-hint">'+(editing?'Changes keep the current approval status.':'Pickup access starts immediately if the person has the pickup role.')+'</p>'+pickupFields(kids,r||{child:profile.id,...dialog.contact,roles:dialog.contact?[...dialog.contact.roles,'Pickup']:undefined},false,editing||!!profile,!editing&&!dialog.contact))+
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
  let savedCrm=null;
  if(kind==='delete'){
    if(!requestRemoval(db,r,by)){dialog=null;render();return}
    selected.delete(id);message='Removal requested.';
  }else{
    const savedContact=dialog.contact&&contacts().find(c=>c.contactId===dialog.contact.contactId&&!c.request);
    if(dialog.contact&&JSON.stringify(savedContact)!==JSON.stringify(dialog.contact)){
      dialog=null;message='This record has changed. Please try again.';render();return
    }
    e.target.querySelector('.ct-dup')?.remove();
    const picking=kind==='add'&&!dialog.contact,form=e.target,crm=picking||r?loadCrm():null;
    const known=picking||r?contactDirectory(db,crm):[];
    // Read the chosen contact again, so a change saved elsewhere is not lost.
    const picked=picking&&form.dataset.contact==='existing'?known.find(c=>c.key===form.person.key):null;
    if(picking&&form.dataset.contact==='existing'&&(!picked||linkedContacts(db,contacts()).has(contactKey(picked.idNo)))){
      showContact(form,null);form.querySelector('[data-err=contact]').textContent='This contact has changed. Select it again.';return;
    }
    const fields=readPickup(form,db,[profile.id],r||savedContact||picked||{});
    if(!fields)return;
    if(picking||r){
      const same=known.find(c=>contactKey(c.idNo)===fields.idNo);
      if(r&&same&&contactKey(r.idNo)!==fields.idNo){
        const error=form.querySelector('[data-err=idNo]');error.textContent='Another contact already uses this ID number.';error.scrollIntoView({block:'center'});return;
      }
      if(picking&&same&&same.key!==picked?.key){
        form.duplicate=same;showDuplicate(form,same,linkedContacts(db,contacts()).has(fields.idNo));return;
      }
    }
    savedCrm=crm;
    const parent=fields.relationshipType==='Parent/guardian';
    const allowPickup=!parent||fields.roles.includes('Pickup');
    if(parent){
      const contactId=r?.contactId||(r&&contacts().find(x=>x.request?.id===r.id)?.contactId)||dialog.contact?.contactId||'contact-'+crypto.randomUUID();
      fields.contactId=contactId;
      saveGuardian(db,profile,fields);
    }
    if(r){
      const changes=[],values={};
      for(const [key,label] of Object.entries({roles:'Roles',relationshipType:'Relationship type',name:'Name',relation:'Relationship',idNo:'ID',phone:'Phone',photo:'Photo'})){
        if(String(r[key]||'')===String(fields[key]||''))continue;
        const show=v=>key==='photo'?(v?'Photo':'No photo'):key==='idNo'?masked(v):v;
        values[key]={before:r[key]??null,after:fields[key]??null};
        changes.push(key==='photo'&&r.photo?'Photo updated':label+': '+show(r[key])+' → '+show(fields[key]));
      }
      if(changes.length){if(['name','idNo','phone','photo'].some(k=>values[k]))syncContact(db,crm,r,{...r},fields,by);Object.assign(r,fields);recordPickup(db,r,'Edited',by,false,changes.join(' · '));db.history[0].changes=values}
      message='Changes saved.';
    }else{
      if(savedContact){
        fields.contactId=savedContact.contactId;
        fields.name=savedContact.name;
      }
      if(picking){
        if(picked)useContact(crm,picked,fields,profile.centre);
        else createContact(crm,fields,profile.centre,new Date().toISOString());
      }
      if(allowPickup){addPickup(db,fields,by);if(picking)db.history[0].reason=picked?'Existing contact':'New contact'}
      else db.history.unshift({action:'Guardian added',scope:profile.centre,by,at:new Date().toISOString(),source:'SMS web',reason:fields.name});
      selected.clear();message=allowPickup?'Pickup person added and approved.':'Guardian saved without pickup access.';
    }
  }
  if(!commitPickup(db)){db=loadPickup();message='';return}
  if(savedCrm)saveCrm(savedCrm);
  dialog=null;render();
});

function switchView(view){
  db=loadPickup();dialog=null;selected.clear();message='';
  tab=['history','alerts'].includes(view)?view:'approvals';render();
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
