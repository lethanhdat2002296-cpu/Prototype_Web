// Communication settings use a single centre row, while individual values retain their own sources.
const commKeys=['download','expiry','reactions'];
const commFields=['Photo downloads','Link expiry','Post likes'];
const commDefault=()=>({country:'',brand:'',centre:'',level:'',sort:'',direction:1,page:1,size:10,name:''});
let grid=commDefault();
const viewKey=()=>KEY+'-views-'+role;
const views=()=>store(viewKey(),[]);
const commCentres=()=>CENTRES.filter(c=>me().centres.includes(c.name));
const valuesAt=(s,date)=>postRule(s)?rulesOn(db,date)[s.key]:db.values[s.key];
const commValue=(s,v)=>s.key==='expiry'?v+(v===1?' day':' days'):show(s,v);
const levelName=k=>k==='default'?'Default':labelFor(k);
function commRow(c){
  const records=commKeys.map(k=>{
    const s=setting(k),v=c?effective(s,c):k==='expiry'?effective(s,commCentres()[0],'group'):mediaDefault(s);
    const level=v.by==='System default'?'default':v.source;
    const source=['brand','country','cluster'].includes(level)?levelName(level)+' · '+(level==='brand'?c.brand:c[level]):levelName(level);
    return {...v,level,source,by:v.by==='System default'?'System':v.by,text:commValue(s,v.value)};
  });
  const unique=key=>[...new Set(records.map(v=>v[key]))];
  return {c,records,name:c?.name||'All other centres',levels:unique('level'),source:unique('source'),by:unique('by')};
}
function commRows(){
  const term=q.trim().toLowerCase();
  const localized=t=>t==='On'?'Bật':t==='Off'?'Tắt':t.replace(/ days?$/,' ngày');
  const list=commCentres().map(commRow).filter(({c,records,name,levels})=>
    (!grid.country||c.country===grid.country)&&(!grid.brand||c.brand===grid.brand)&&(!grid.centre||name===grid.centre)&&
    (!grid.level||levels.includes(grid.level))&&[name,c.country,c.brand,...records.flatMap(v=>[v.source,v.text,v.by,localized(v.text)])].join(' ').toLowerCase().includes(term));
  const val=r=>commKeys.includes(grid.sort)?r.records[commKeys.indexOf(grid.sort)].value:r[grid.sort];
  if(grid.sort)list.sort((a,b)=>grid.direction*String(val(a)).localeCompare(String(val(b)),'en',{numeric:true}));
  return list;
}
function commOptions(items,value,placeholder){
  return (placeholder?'<option value="">'+esc(placeholder)+'</option>':'')+items.map(x=>{
    const [k,text]=Array.isArray(x)?x:[x,x];
    return '<option value="'+esc(k)+'"'+(value===k?' selected':'')+'>'+esc(text)+'</option>';
  }).join('');
}
function commTableRow(r){
  const {name,c,records,by}=r;
  const can=commKeys.filter(k=>context(setting(k),'centre',name).editable);
  const items=[['View','comm-view',name],can.length&&['Edit','comm-edit',name],can.some(k=>ownValue(setting(k),'centre',name))&&['Remove override','comm-remove',name,true],['Change log','comm-log',name]];
  const levels=r.source.map(t=>'<span class="comm-tag '+records.find(v=>v.source===t).level+'">'+esc(t)+'</span>').join(' ');
  const info=records.map((v,i)=>commFields[i]+': '+v.source+' · '+v.by).join('\n');
  const authors=by.map(x=>(x==='System'?'':'<span class="comm-avatar">'+esc(initials(x))+'</span>')+esc(x)).join('<br>');
  return '<tr'+(c?'':' class="comm-default"')+'><td>'+esc(name)+'</td>'+records.map((v,i)=>'<td title="'+esc(commFields[i]+' · '+v.source+' · '+v.by)+'">'+esc(v.text)+'</td>').join('')+
    '<td title="'+esc(info)+'">'+levels+'</td><td title="'+esc(info)+'">'+authors+'</td><td>'+rowMenu(name,items)+'</td></tr>';
}
function commList(){
  const rows=commRows(),total=rows.length,last=Math.max(1,Math.ceil(total/grid.size));
  grid.page=Math.min(last,Math.max(1,grid.page));
  const start=(grid.page-1)*grid.size,filtered=!!(grid.country||grid.brand||grid.centre||grid.level||q.trim());
  const options=(k,label,items)=>'<select aria-label="'+label+'" data-grid="'+k+'">'+commOptions(items,grid[k],label)+'</select>';
  const countries=commCentres().filter(c=>!grid.country||c.country===grid.country);
  const brands=countries.filter(c=>!grid.brand||c.brand===grid.brand);
  const filter=options('country','All countries',[...new Set(commCentres().map(c=>c.country))])+options('brand','All brands',[...new Set(countries.map(c=>c.brand))])+options('centre','All centres',brands.map(c=>c.name))+
    options('level','All levels',[...new Set(commCentres().flatMap(c=>commRow(c).levels))].map(k=>[k,levelName(k)]));
  const writable=commKeys.some(k=>commLevels(setting(k),{date:policyDate}).length);
  const headers=['Centre',...commFields,'Setting level','Set by'].map((text,i)=>{
    const key=['name',...commKeys,'source','by'][i],sorted=grid.sort===key;
    return '<th aria-sort="'+(!sorted?'none':grid.direction===1?'ascending':'descending')+'"><button data-action="comm-sort" data-id="'+key+'"><span>'+text+'</span> '+(sorted?(grid.direction===1?'↑':'↓'):'⇅')+'</button></th>';
  }).join('');
  const pager=(n,text,disabled=false)=>btn(text,'comm-page',String(n),!disabled&&text===String(grid.page)?'current':'',disabled?' disabled':'');
  const nav=pager(1,'«',grid.page===1)+pager(grid.page-1,'‹',grid.page===1)+Array.from({length:last},(_,i)=>pager(i+1,String(i+1))).join('')+pager(grid.page+1,'›',grid.page===last)+pager(last,'»',grid.page===last);
  return '<section class="comm-page"><div class="head"><div><h1>Communication settings</h1><small>Manage photo downloads, link expiry and post likes by centre.</small></div>'+
    (writable?'<button class="btn primary" data-action="comm-new"><svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M3 6h18M3 12h18M3 18h18M8 3v6m8 0v6m-7 0v6"/></svg> <span>Setting</span></button>':'<span class="muted">View only</span>')+'</div>'+
    '<div class="comm-bar"><select id="comm-view" aria-label="Saved views">'+commOptions(views().map(v=>v.name),grid.name,'All settings')+'</select><label><span>Post publication date</span> <input id="policy-date" type="date" value="'+policyDate+'"></label></div>'+
    '<div class="comm-box"><div class="comm-tools"><label class="comm-find">'+workspaceIcon('search')+'<input type="search" aria-label="Search settings" id="q" placeholder="Search centre, value, level or set by..." value="'+esc(q)+'"></label>'+
    '<div><span>Total</span> <b>'+total+'</b></div><div class="row">'+btn('Save as new view','comm-save-view')+rowMenu('Communication settings',[
      ['Export','comm-export'],['Audit history','destination','history'],['Reference Data','destination','categories'],grid.name&&['Delete view','comm-delete-view','',true]
    ])+'</div></div><div class="comm-filter">'+filter+(filtered?btn('Clear','comm-clear'):'')+'</div>'+
    '<div class="scroll"><table><thead><tr>'+headers+'<th aria-label="Actions"></th></tr></thead><tbody>'+
    (total?(!filtered?commTableRow(commRow(null)):'')+rows.slice(start,start+grid.size).map(commTableRow).join(''):
      '<tr><td class="empty" colspan="7"><strong>No settings found</strong><small>Try different keywords, or clear the filters.</small>'+btn('Clear filters','comm-clear')+'</td></tr>')+'</tbody></table></div>'+
    '<div class="comm-footer"><span>Showing '+(total?start+1:0)+' to '+Math.min(start+grid.size,total)+' of '+total+' settings'+(filtered?'':' (plus pinned default)')+'</span><div class="row">'+nav+
    '<select aria-label="Rows per page" data-grid="size">'+commOptions([5,10,25,50],grid.size)+'</select></div></div></div></section>';
}

// Use the same country locks, centre permissions and effective dates as the detail screen.
function commTargets(s,level,d){
  if(!level)return [];
  const original=policyDate;
  if(postRule(s)&&d.date&&d.date!==original)selectPolicyDate(db,d.date);
  try{
    const names=level==='group'?['All countries']:targets(level);
    return names.filter(name=>{
      const ctx=context(s,level,name);
      return ctx.editable&&(!d.remove||ctx.own);
    });
  }finally{if(policyDate!==original)selectPolicyDate(db,original)}
}
function commLevels(s,d){
  const keys=s.key==='expiry'?['group','centre']:isMedia(s)?['country','centre']:me().levels;
  return keys.filter(k=>commTargets(s,k,d).length);
}
function commStart(name,remove){
  const d={kind:'comm-edit',name,remove,level:name?'centre':'',items:name?[name]:[],date:policyDate,version:localStorage.getItem(KEY),dirty:false};
  const keys=commKeys.filter(k=>name?commTargets(setting(k),'centre',d).includes(name):commLevels(setting(k),d).length);
  if(!keys.length){toast('No editable setting on this date.');return}
  d.keys=keys;
  d.key=keys[0];
  commPrefill(d);
  dialog=d;render();
}
function commPrefill(d){
  const s=setting(d.key),c=d.items.length&&scopeMembers(d.level,d.items[0])[0];
  const v=c?effective(s,c,d.level,valuesAt(s,d.date)):null;
  if(!d.valueTouched)d.value=v?.value??s.def;
  if(!d.lockTouched)d.locked=!!v?.locked;
  d.impact=false;d.error='';
}
function commPreview(d){
  const s=setting(d.key),allowed=commTargets(s,d.level,d);
  if(!d.level||!d.items.length||d.items.some(name=>!allowed.includes(name)))return {error:'Choose a level and available items.'};
  if(postRule(s)&&!d.date)return {error:'Select an effective date.'};
  const error=d.remove?'':validate(s,d.value);
  if(error)return {error};
  const before=valuesAt(s,d.date),next={...before},at=now();
  const changes=[];
  const value=s.type==='number'?Number(d.value):d.value;
  for(const name of d.items){
    const scopeKey=d.level+':'+name;
    if(d.remove)delete next[scopeKey];
    else next[scopeKey]={value,locked:s.key==='reactions'&&role==='hq'&&d.level!=='centre'&&d.locked,at,by:me().label};
    const c=scopeMembers(d.level,name)[0];
    const fmt=values=>{
      const r=effective(s,c,d.level,values);
      return show(s,r.value)+(r.locked?' (locked by HQ)':'')+(!values[scopeKey]?' (inherited)':'');
    };
    changes.push({scopeKey,record:next[scopeKey]||null,history:{setting:s.name,scope:labelFor(d.level)+' · '+name,before:fmt(before),after:fmt(next),by:me().label,at,effectiveFrom:postRule(s)?d.date:todayAtCentre()}});
  }
  const rows=commCentres().filter(c=>d.level==='group'||d.items.includes(scopeTarget(d.level,c))).map(c=>{
    const current=effective(s,c,'centre',before),after=effective(s,c,'centre',next);
    return {name:c.name,current:commValue(s,current.value),after:commValue(s,after.value),changed:current.value!==after.value,
      source:isMedia(s)?mediaSource(after,c):sourceLabel(after,c)};
  });
  return {rows,changes,next};
}
function commCommit(d){
  if(localStorage.getItem(KEY)!==d.version){
    db=selectPolicyDate(loadCommunication(),policyDate);dialog=null;message='Settings changed elsewhere. Review the latest values and try again.';render();return;
  }
  const result=commPreview(d);
  if(result.error){d.error=result.error;d.review=false;render();return}
  if(!d.review){d.expanded=false;d.review=true;d.error='';render();return}
  const s=setting(d.key),copy=clone(db);
  copy.values[s.key]=result.next;
  for(const {scopeKey,record,history} of result.changes){
    if(postRule(s))copy.policyLog.push({setting:s.key,scope:scopeKey,record,date:d.date,at:history.at,by:history.by});
    copy.history.unshift(history);
  }
  try{localStorage.setItem(KEY,JSON.stringify(copy))}catch{d.error='Unable to save. Check available browser storage.';render();return}
  db=selectPolicyDate(copy,postRule(s)?d.date:policyDate);
  dialog=null;render();toast(d.remove?'Override removed':'Changes saved');
}
function commImpact(d){
  const {error,rows}=commPreview(d);
  if(error)return '<small>'+esc(error)+'</small>';
  return '<table class="compare"><thead><tr><th>Centre</th><th>Current</th><th>After saving</th></tr></thead><tbody>'+
    rows.map(r=>'<tr><td>'+esc(r.name)+'</td><td>'+esc(r.current)+'</td><td><strong>'+esc(r.after)+'</strong><small>'+esc(r.source)+'</small></td></tr>').join('')+
    '</tbody></table><b>'+rows.filter(r=>r.changed).length+' <span>centres affected</span></b>';
}
function commEdit(d){
  const s=setting(d.key),items=commTargets(s,d.level,{...d,remove:false});
  const choose=(id,title,list,val,hint,disabled)=>'<label class="field"><span>'+title+'</span><select id="'+id+'" '+(disabled?'disabled':'')+'>'+commOptions(list,val,hint)+'</select></label>';
  const options=d.keys.map(k=>[k,setting(k).name]);
  const levels=commLevels(s,{...d,remove:false}).map(k=>[k,levelName(k)]);
  const selectedItems=d.items.length?d.items.join(', '):'Choose';
  const checks=items.map(t=>'<label><input type="checkbox" data-choice="'+esc(t)+'" '+(d.items.includes(t)?'checked':'')+'>'+esc(t)+'</label>').join('');
  const picker='<div class="field"><span>Apply To – items *</span>'+(!items.length||d.name?
    '<input value="'+esc(selectedItems)+'" disabled>':'<details class="comm-picker" '+(d.expanded?'open':'')+'><summary>'+esc(selectedItems)+'</summary>'+
    '<div><label><input id="comm-all" type="checkbox" '+(items.length===d.items.length?'checked':'')+'><strong>All</strong></label>'+checks+'</div></details>')+'</div>';
  const date=postRule(s)?'<label class="field"><span>Effective from</span><input type="date" id="comm-date" value="'+esc(d.date)+'"></label>':'';
  const lock=s.key==='reactions'&&role==='hq'&&d.level&&d.level!=='centre'?'<label class="lock"><input type="checkbox" id="comm-lock" '+(d.locked?'checked':'')+'>Prevent lower levels from overriding this setting</label>':'';
  const main=d.review?'<b>'+esc(s.name)+'</b><div>'+esc(levelName(d.level)+' · '+selectedItems)+'</div>'+(date?'<div><span>Effective from</span> · '+fmtDate(d.date)+'</div>':'')+
    (d.locked&&!d.remove?'<strong>Prevent lower levels from overriding this setting</strong>':''):
    choose('comm-setting','Setting',options,d.key)+
    '<div class="fields two">'+choose('comm-level','Apply To – level *',levels,d.level,'Choose',!!d.name)+picker+'</div>'+
    date+(!d.name&&d.items.length&&d.level!=='group'&&d.items.every(n=>commTargets(s,d.level,{...d,remove:true}).includes(n))?
      '<label class="lock"><input type="checkbox" id="comm-inherit" '+(d.remove?'checked':'')+'>Restore inherited values</label>':'')+(d.remove?'<strong>Restore inherited values</strong>':valueControl(s,d.value,d.error)+lock);
  return shell(d.remove?'Remove override?':d.review?'Confirm changes':'Communication settings','',
    '<div class="fields">'+main+'<small>'+(postRule(s)?'Earlier posts keep their settings.':'New links only. Existing expiry dates stay unchanged.')+'</small>'+
    '<span role="alert" class="error">'+esc(d.error)+'</span><div id="comm-impact" '+(d.impact||d.review?'':'hidden')+'>'+((d.impact||d.review)?commImpact(d):'')+'</div></div>',
    (d.review?btn('Back','revise'):btn(d.impact?'Hide impact':'See impact','comm-impact'))+'<span class="spacer"></span>'+btn('Cancel','close')+
    btn(d.review?(d.remove?'Remove override':'Confirm changes'):'Save','comm-submit','','primary'),'comm-dialog');
}

function commOverlay(d){
  if(d.kind==='comm-edit')return commEdit(d);
  if(d.kind==='comm-save-view')return shell('Save as new view','',
    '<label class="field"><span>View name</span><input id="comm-title" maxlength="60" value="'+esc(d.name)+'"></label><span role="alert" class="error">'+esc(d.error)+'</span>',btn('Cancel','close')+btn('Save','comm-store','','primary'),'narrow');
  if(d.kind==='comm-delete-view')return shell('Delete view?',grid.name,'',btn('Cancel','close')+btn('Delete','comm-delete','','primary'),'narrow');
  const c=centre(d.name);
  if(d.kind==='comm-log'){
    const scopes=['Group · All countries',...(c?LEVELS.map(([level,label])=>label+' · '+scopeTarget(level,c)):[])];
    const logs=db.history.filter(h=>visibleHistory(h)&&scopes.includes(h.scope)&&commKeys.some(k=>setting(k).name===h.setting));
    return shell('Change log',d.name,historyTable(logs,'Changes'),btn('Close','close'),'wide');
  }
  const r=commRow(c);
  return shell('Communication settings',d.name,'<table class="compare"><thead><tr><th>Setting</th><th>Value</th><th>Setting level</th><th>Set by</th><th>When</th></tr></thead><tbody>'+
    r.records.map((v,i)=>'<tr><td>'+esc(setting(commKeys[i]).name)+'</td><td>'+esc(v.text)+'</td><td>'+esc(v.source)+(v.locked?' · HQ lock':'')+'</td><td>'+esc(v.by)+'</td><td>'+(v.at?dateTime(v.at):'—')+'</td></tr>').join('')+
    '</tbody></table>',btn('Change log','comm-log',d.name)+btn('Close','close'),'wide');
}
function commClear(){
  grid=commDefault();q='';scope=role==='hq'?'country':'centre';preview=me().centres[0];render();
}
function commClick(a,id){
  const d=dialog;
  switch(a){
    case 'comm-clear':commClear();return;
    case 'comm-sort':grid.direction=grid.sort===id?-grid.direction:1;grid.sort=id;grid.page=1;grid.name='';break;
    case 'comm-page':grid.page=+id;break;
    case 'comm-save-view':case 'comm-delete-view':case 'comm-view':case 'comm-log':dialog={kind:a,name:id};break;
    case 'comm-delete':save(viewKey(),views().filter(v=>v.name!==grid.name));dialog=null;commClear();return;
    case 'comm-store':{
      const name=$('#comm-title').value.trim();
      if(!name||views().some(v=>v.name.toLowerCase()===name.toLowerCase())){d.name=name;d.error='Enter a unique view name.';break}
      grid.name=name;save(viewKey(),[...views(),{name,filters:{...grid,page:1},q}]);dialog=null;break;
    }
    case 'comm-export':download('Communication-settings.csv',csv([['Centre',...commFields,'Setting level','Set by'],...commRows().map(r=>[r.name,...r.records.map(v=>v.text),r.source.join(', '),r.by.join(', ')])]));return;
    case 'comm-new':case 'comm-edit':case 'comm-remove':commStart(id,a==='comm-remove');return;
    case 'comm-impact':d.impact=!d.impact;d.expanded=false;break;
    case 'comm-submit':commCommit(d);return;
  }
  render();
}
function commChange(t){
  if(t.dataset.grid){
    const key=t.dataset.grid;
    grid[key]=key==='size'?+t.value:t.value;
    if(key==='country')grid.brand='';
    if(['brand','country'].includes(key))grid.centre='';
    grid.page=1;grid.name='';render();return true;
  }
  if(t.id==='comm-view'){
    const v=views().find(x=>x.name===t.value);
    if(!v)commClear();else{grid=v.filters;q=v.q;render()}
    return true;
  }
  const d=dialog;
  if(d?.kind!=='comm-edit')return false;
  d.error='';d.dirty=true;d.expanded=false;
  if(t.id==='comm-inherit'){d.remove=t.checked;d.impact=true;render();return true}
  if(t.id==='comm-setting'||t.id==='comm-level'||t.id==='comm-all'||t.hasAttribute('data-choice')||t.id==='comm-date'){
    if(!d.name)d.remove=false;
  }
  if(t.id==='comm-setting'){
    d.valueTouched=d.lockTouched=false;
    d.key=t.value;d.items=d.name?[d.name]:[];d.level=d.name?'centre':'';d.date=policyDate;commPrefill(d);
  }else if(t.id==='comm-level'){
    d.lockTouched=false;d.level=t.value;d.items=d.level==='group'?['All countries']:[];commPrefill(d);
  }else if(t.id==='comm-all'||t.hasAttribute('data-choice')){
    const allowed=commTargets(setting(d.key),d.level,d);
    if(t.id==='comm-all')d.items=t.checked?allowed:[];
    else d.items=allowed.filter(x=>x===t.dataset.choice?t.checked:d.items.includes(x));
    d.expanded=allowed.length>1&&t.id!=='comm-all';
    commPrefill(d);
  }else if(t.id==='comm-date'){d.date=t.value}
  else if(t.id==='comm-lock'){d.lockTouched=true;d.locked=t.checked}
  else if(t.id==='v-bool'){d.valueTouched=true;d.value=t.checked}
  else return false;
  render();return true;
}
document.addEventListener('click',e=>{
  const picker=$('.comm-picker[open]');
  if(picker&&!e.target.closest('.comm-picker')&&!e.target.hasAttribute('data-choice')&&e.target.id!=='comm-all'){
    picker.open=false;if(dialog)dialog.expanded=false;
  }
});

document.addEventListener('toggle',e=>{
  const menu=e.target;
  if(!menu.open||!menu.matches('.comm-page .scroll .menu'))return;
  const box=menu.querySelector('.options'),rect=menu.querySelector('summary').getBoundingClientRect();
  Object.assign(box.style,{left:Math.max(5,rect.left-box.offsetWidth-4)+'px',top:Math.max(6,Math.min(rect.top,innerHeight-box.offsetHeight-6))+'px'});
},true);
document.addEventListener('scroll',e=>{
  if($('.comm-page .scroll .menu[open]')&&!e.target.closest?.('.menu'))closeMenus();
},true);
