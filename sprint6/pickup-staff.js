function staffDialog(r){
  const editing=dialog.kind==='edit', deleting=dialog.kind==='delete';
  const title=deleting?'Delete pickup person':editing?'Edit pickup person':'Add pickup person';
  const kids=PICKUP_CHILDREN.filter(c=>me().centres.includes(c.centre));
  return '<div class="overlay"><form id="staff-pickup" class="dialog" role="dialog" aria-modal="true" aria-labelledby="dlg-title">'+
    '<div class="dialog-head"><h2 id="dlg-title">'+title+'</h2>'+btn('×','close','','dialog-close')+'</div><div class="dialog-body">'+
    (deleting?'<strong>'+esc(r.name)+' · '+esc(childOf(r.child).name)+'</strong><p>Pickup access will end immediately. This record will remain in history.</p>':
      '<p class="pu-hint">'+(editing?'Changes keep the current approval status.':'Added on behalf of a parent. Pickup access starts immediately.')+'</p>'+pickupFields(kids,r,false,editing))+
    '</div><div class="dialog-foot">'+btn('Cancel','close')+'<button type="submit" class="btn primary">'+(deleting?'Delete':'Save')+'</button></div></form></div>';
}
function staffAlerts(){
  const alerts=(db.alerts||[]).filter(a=>a.recipient==='centre'&&db.requests.some(r=>r.id===a.req&&inScope(r)));
  return '<section class="panel"><div class="panel-head"><h2>Notifications</h2></div>'+ (alerts.map(a=>{
    const r=db.requests.find(x=>x.id===a.req);
    return '<div class="panel-head"><div><strong>'+(a.action==='Added'?'New pickup request':'Pickup person removed')+'</strong><p>'+esc(childOf(r.child).name)+' · '+esc(r.name)+' · '+fmtTime(a.at)+'</p></div>'+btn('View','view',r.id)+'</div>';
  }).join('')||'<div class="empty">No notifications yet.</div>')+'</section>';
}
function staffOpen(kind,id){
  if(!me().approve)return;
  const r=fresh(id);
  if(kind!=='add'&&(!pickupActive(r)||!inScope(r))){message='This record has changed. Please try again.';render();return}
  dialog={kind,id,version:JSON.stringify(r)};render();
}
document.addEventListener('submit',e=>{
  if(e.target.id!=='staff-pickup')return;
  e.preventDefault();
  if(!dialog||!me().approve)return;
  const {kind,id,version}=dialog,r=fresh(id);
  if(kind!=='add'&&(!pickupActive(r)||!inScope(r)||JSON.stringify(r)!==version)){
    dialog=null;message='This record has changed. Please try again.';render();return;
  }
  const by=me().label;
  if(kind==='delete'){
    r.status='Removed';r.removedAt=new Date().toISOString();r.removedBy=by;
    recordPickup(db,r,'Deleted',by);selected.delete(id);
    message='Pickup access removed.';
  }else{
    const allowed=PICKUP_CHILDREN.filter(c=>me().centres.includes(c.centre)).map(c=>c.id);
    const fields=readPickup(e.target,db,r?[r.child]:allowed,r);
    if(!fields)return;
    if(r){
      const changes=[];
      for(const [key,label] of Object.entries({name:'Name',relation:'Relationship',idNo:'ID',phone:'Phone',photo:'Photo'})){
        if((r[key]||'')===fields[key])continue;
        const show=v=>key==='photo'?(v?'Photo':'No photo'):key==='idNo'?masked(v):v;
        changes.push(key==='photo'&&r.photo?'Photo updated':label+': '+show(r[key])+' → '+show(fields[key]));
      }
      if(changes.length){Object.assign(r,fields);recordPickup(db,r,'Edited',by,false,changes.join(' · '))}
      filter.q='';message='Changes saved.';
    }else{
      addPickup(db,fields,by);filter={centre:'',status:'Approved',q:''};page=Math.ceil(rows().length/size);
      selected.clear();message='Pickup person added and approved.';
    }
  }
  if(!commitPickup(db))return;
  dialog=null;render();
});

document.addEventListener('toggle',e=>{
  const menu=e.target;
  if(!menu.matches('details.menu[open]'))return;
  const rect=menu.querySelector('summary').getBoundingClientRect(),box=menu.querySelector('.options');
  Object.assign(box.style,{bottom:'auto',right:'auto',left:Math.max(6,rect.right-box.offsetWidth)+'px',top:(rect.bottom+box.offsetHeight+8>innerHeight?rect.top-box.offsetHeight-4:rect.bottom+4)+'px'});
},true);
document.addEventListener('scroll',()=>closeMenus(),true);
