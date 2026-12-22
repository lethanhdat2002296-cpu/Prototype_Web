// BBA-180 declarations use the Rating Scales list and the same row menu.
const commTitles={download:'Photo downloads',reactions:'Post likes',expiry:'Link expiry'};
const commKeys=Object.keys(commTitles);
const commDefault=()=>({key:'download',country:'',centre:'',history:false});
let grid=commDefault();
const commCentres=()=>CENTRES.filter(c=>me().centres.includes(c.name));
const commCountries=()=>[...new Set(commCentres().map(c=>c.country))];
// Defaults are effective policy only. The catalogue lists saved settings.
// A row id is a centre name, or 'country:<Country>' for the single record that covers all centres of a country.
const ALL=Communication.ALL,isCountryId=Communication.isCountry,countryOf=Communication.countryOf,countryId=Communication.countryId;
const canCountry=country=>me().levels.includes('country')&&commCountries().includes(country);
const commSees=id=>isCountryId(id)?commCountries().includes(countryOf(id)):me().centres.includes(id);
const commManages=id=>isCountryId(id)?canCountry(countryOf(id)):me().centres.includes(id);
const commScope=id=>isCountryId(id)?{level:'country',country:countryOf(id),name:ALL}:centre(id);
const commName=id=>isCountryId(id)?countryOf(id)+' · '+ALL:id;
const hasCommSetting=(id,key=grid.key)=>isCountryId(id)?!!db.countryCommunication?.[countryOf(id)]?.[key]:!!db.communication?.[id]?.[key];
const commRecord=(id,key=grid.key)=>isCountryId(id)?db.countryCommunication?.[countryOf(id)]?.[key]||Communication.defaults(key):Communication.record(db,id,key,centre(id)?.country);
const commLabel=(r,k=grid.key)=>k==='expiry'?r.value+' '+(Number(r.value)===1?r.unit.slice(0,-1):r.unit):r.value?'On':'Off';
const commTime=at=>at?'<span data-order="'+esc(at)+'">'+dateTime(at)+'</span>':'—';
const commInfo={
  download:'When on, parents can download photos posted from the activation date. Turning it off disables downloads for all posts.',
  reactions:'When on, parents can like posts published from the activation date. Turning it off hides likes on all posts.',
  expiry:'Applies to new download links, post links and other shared links. Existing links keep their expiry time.'
};
function commSelect(id,items,value,hint,disabled=false){
  return '<select id="comm-'+id+'" aria-label="'+esc(hint||id)+'" '+(disabled?'disabled':'')+'>'+
    (hint?'<option value="">'+esc(hint)+'</option>':'')+
    items.map(item=>{const [v,label]=Array.isArray(item)?item:[item,item];return '<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(label)+'</option>'}).join('')+'</select>';
}

// An empty list of named centres represents the single country record.
function lookup(field,items,values,hint,disabled=false,allowAll=false){
  const multi=Array.isArray(values), chosen=multi?values:values?[values]:[];
  const allSelected=allowAll&&!chosen.length;
  const chips=allSelected?'<span class="comm-all">All</span>':chosen.map(v=>'<span>'+esc(v)+btn('×','comm-pick',v,'',' aria-label="Clear '+esc(v)+'"')+'</span>').join('');
  const allOption=allowAll?btn('All','comm-pick',ALL,'',' role="option" aria-selected="'+allSelected+'"'):'';
  const options=allOption+items.filter(v=>!chosen.includes(v)).map(v=>btn(v,'comm-pick',v,'',' role="option"')).join('');
  return '<div class="comm-lookup" data-field="'+field+'">'+chips+
    '<div class="lookup-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>'+
    '<input role="combobox" autocomplete="off" aria-expanded="false" aria-controls="'+field+'-choices" aria-label="'+hint+'" placeholder="'+hint+'" '+(disabled?'disabled':'')+'></div>'+
    '<div role="listbox" id="'+field+'-choices" hidden>'+options+'<small>No results</small></div></div>';
}
function showChoices(box,open){
  const input=box.querySelector('input'),list=box.querySelector('[role=listbox]');
  input.setAttribute('aria-expanded',String(open));
  list.hidden=!open;
  if(!open){input.value='';return}
  for(const b of list.querySelectorAll('button'))b.hidden=![b.dataset.id,b.textContent].some(s=>s.toLowerCase().includes(input.value.trim().toLowerCase()));
  list.lastElementChild.hidden=!!list.querySelector('button:not([hidden])');
}
for(const type of ['focusin','click','input'])document.addEventListener(type,e=>{
  for(const box of $$('.comm-lookup')){
    if(e.target===box.querySelector('input'))showChoices(box,true);
    else if(!box.contains(e.target))showChoices(box,false);
  }
});
document.addEventListener('keydown',e=>{
  const box=e.target.closest('.comm-lookup');
  if(!box)return;
  const list=box.querySelector('[role=listbox]');
  if(e.key==='Escape'&&!list.hidden){e.stopImmediatePropagation();showChoices(box,false);return}
  if(!['ArrowDown','ArrowUp','Enter'].includes(e.key))return;
  e.preventDefault();
  showChoices(box,true);
  const opts=[...list.querySelectorAll('button:not([hidden])')],i=opts.indexOf(e.target);
  if(e.key==='Enter') (opts[i]||opts[0])?.click();
  else opts[(i+(e.key==='ArrowDown'?1:-1)+opts.length)%opts.length]?.focus();
},true);
function pick(field,v){
  if(field.endsWith('-filter')){
    const key=field.split('-')[0];
    grid[key]=grid[key]===v?'':v;
    if(key==='country')grid.centre='';
  }else{
    const d=dialog;
    if(d?.kind!=='comm-edit')return;
    if(field==='country'){d.country=d.country===v?'':v;d.names=[]}
    else if(field==='centre'&&v===ALL){
      if(!canCountry(d.country))return;
      d.names=[];
    }
    else d.names=d.names.includes(v)?d.names.filter(x=>x!==v):[...d.names,v];
    d.dirty=true;d.error={};
  }
  render();
}
const logFields=['Action','Old value','New value','Changed by','Changed at'];
const logCells=h=>[esc(h.action||'Update'),esc(h.before),esc(h.after),esc(h.by),commTime(h.at)];
function commLogs(centres,countries=[]){
  return db.history.filter(h=>commKeys.includes(h.key)&&(h.level==='country'?countries.includes(h.country):centres.some(c=>c.name===h.centre)))
    .sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
}
function resetGrid(){grid={...commDefault(),history:grid.history,key:grid.key};render()}
function commList(){
  const {key:k,country,centre:name,history}=grid,editable=canEdit(setting(k)),expiry=k==='expiry';
  const list=commCentres().filter(c=>!country||country===c.country);
  const centres=list.filter(c=>!name||name===c.name);
  const nav='<nav class="rating-tabs">'+commKeys.map(key=>btn(commTitles[key],'comm-tab',key,key===k&&!history?'current':'')).join('')+
    btn('Change log','comm-log','history',history?'current':'')+'</nav>';
  const filters=lookup('country-filter',commCountries(),country,'All countries')+
    lookup('centre-filter',list.map(c=>c.name),name,'All centres')+
    (history?commSelect('setting-filter',Object.entries(commTitles),grid.setting,'All settings')+
      commSelect('action-filter',['Create','Update','Delete'],grid.action,'All actions'):'');
  const countries=commCountries().filter(x=>(!country||x===country)&&(!name||centre(name)?.country===x));
  const rows=history?commLogs(centres,countries).filter(h=>(!grid.setting||grid.setting===h.key)&&(!grid.action||grid.action===(h.action||'Update'))).map(h=>({
    name:h.level==='country'?h.country+' · '+h.centre:h.centre,cells:[esc(h.country),esc(h.centre),commTitles[h.key],...logCells(h)],actions:''
  })):[...countries.map(countryId),...centres.map(c=>c.name)].filter(n=>hasCommSetting(n,k)).map(n=>{
    const r=commRecord(n),label=commName(n),manage=editable&&commManages(n),disabled=!manage;
    const fields=expiry?['<span data-order="'+(r.value*(r.unit==='days'?24:1))+'">'+esc(commLabel(r))+'</span>']:['<span class="comm-status '+(r.value?'on':'')+'">'+commLabel(r)+'</span>',r.enabledOn?'<span data-order="'+r.enabledOn+'">'+fmtDate(r.enabledOn)+'</span>':r.value?'All posts':'—'];
    return {name:label,disabled,cells:[esc(commScope(n).country),btn(isCountryId(n)?ALL:n,'comm-view',n,'title-link'),...fields,esc(r.by),commTime(r.at)],
      actions:rowMenu(label,[['View','comm-view',n],manage&&['Edit','comm-edit',n],['History','comm-history',n],manage&&['Delete','comm-delete',n,true]])};
  });
  return nav+s5Grid.build({
    id:history?'changes':'comm-'+k,label:history?'changes':'centres',title:history?'Change log':'Communication settings',
    description:history?'Changes are shown newest first.':commInfo[k],
    actions:!history&&editable&&role!=='cdEdit'?btn('＋ Add setting','comm-new','','primary'):'',
    view:history?'All settings':commTitles[k],placeholder:'Search by centre name',filters,searchAt:1,
    columns:['Country','Centre',...(history?['Setting',...logFields]:[...(expiry?['Link expiry']:['Status','Enabled on']),'Set by','Updated at'])],
    rows,empty:history?'No changes found.':'No settings found.',
    compactMenu:true,selectable:!history,bulk:!history&&editable?btn('Delete','comm-delete','','danger'):'',
    extra:btn('Export','comm-export')
  });
}
// No centre chosen: one country-level target, stored once. Otherwise one target per chosen centre.
function commTargets(d){
  if(!d.names.length)return d.country?[{level:'country',country:d.country,name:ALL}]:[];
  return CENTRES.filter(c=>c.country===d.country&&d.names.includes(c.name));
}
const commTargetId=t=>t.level==='country'?countryId(t.country):t.name;
// Edit moves the original record only when it is no longer in the selection.
// Apply both changes to the same copy so review and save agree on inherited values.
function commProposal(d,targets){
  const copy=clone(db),at=now(),value=d.key==='expiry'?Number(d.value):d.value;
  const removed=d.name&&!targets.some(t=>commTargetId(t)===d.name)?d.name:null;
  if(removed)Communication.change(copy,[commScope(removed)],d.key,null,null,null,me().label,at,true);
  Communication.change(copy,targets,d.key,value,d.unit,d.names.length?'Centre':'Country',me().label,at);
  return {copy,removed};
}
const commConflictMessages={
  country:'All centres in this country already share this setting. Edit the All Centres record to change its scope.',
  centres:'Individual settings already exist. Select a centre without this setting.',
  duplicate:'This centre already has this setting. Edit the existing record instead.',
  full:'All available centres already have this setting. Edit an existing record instead.'
};
const commConflict=(d,targets)=>Communication.conflict(db,targets,d.key,d.name||'',CENTRES);
function commAvailability(d){
  const blocked=d.country?commConflict(d,[{level:'country',country:d.country}]):'';
  const choices=commCentres().filter(c=>c.country===d.country&&!commConflict(d,[c]));
  const allowAll=!blocked&&(d.country?canCountry(d.country):me().levels.includes('country'));
  const message=blocked==='country'?'country':d.country&&!choices.length&&!allowAll?'full':blocked;
  return {choices,allowAll,message};
}
function commError(d,key){return d.error?.[key]?'<small role="alert">'+esc(d.error[key])+'</small>':''}
function commOverlay(d){
  const k=d.key,expiry=k==='expiry',cancel=btn('Cancel','close'),title=commTitles[k];
  if(d.kind==='comm-share')return commShareDialog(d);
  if(d.kind==='comm-delete'){
    const n=d.names.filter(x=>!isCountryId(x)).length,all=d.names.filter(isCountryId).map(commName);
    const subject=[...all,...(n||!all.length?[n+' centre(s)']:[])].join(' and ');
    return shell('Delete settings',title,'<p>'+esc("Delete settings for "+subject+"? The selected records will be removed. Default values will apply automatically.")+'</p>'+
      '<ul>'+d.names.map(x=>'<li>'+esc(commName(x))+'</li>').join('')+'</ul>',cancel+btn('Delete','comm-remove','','comm-red'),'narrow');
  }
  if(d.kind==='comm-history'){
    const rows=(isCountryId(d.name)?commLogs([],[countryOf(d.name)]):commLogs([centre(d.name)])).filter(h=>h.key===k);
    return shell('History',title+' · '+commName(d.name),rows.length?'<table><thead><tr>'+logFields.map(x=>'<th>'+x+'</th>').join('')+
      '</tr></thead><tbody>'+rows.map(h=>'<tr>'+logCells(h).map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<p>No changes found.</p>',btn('Close','close'),'wide');
  }
  if(d.kind==='comm-view'){
    const r=commRecord(d.name),scope=commScope(d.name),all=isCountryId(d.name);
    const info=[['Country',scope.country],['Centre',scope.name],[title,commLabel(r)],...(!expiry?[['Enabled on',r.enabledOn?fmtDate(r.enabledOn):r.value?'All posts':'—']]:[]),['Set by',r.by],['Updated at',r.at?dateTime(r.at):'—']];
    return shell(title,commName(d.name),'<dl class="comm-info">'+info.map(([f,v])=>'<dt>'+f+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>'+
      (all?'<p>'+esc('Applies to every centre in '+scope.country+'.')+'</p>':'')+'<p>'+commInfo[k]+'</p>',
      btn('Close','close')+btn('View history','comm-history',d.name,'title-link')+(expiry&&!all?btn('Share link','comm-share',d.name):''), 'comm-dialog comm-drawer');
  }
  if(d.review){
    const targets=commTargets(d);
    const {copy,removed}=commProposal(d,targets);
    const notice=(label,names)=>'<div class="note neutral"><span>'+label+'</span> <strong>'+names.map(esc).join(', ')+'</strong></div>';
    const move=removed?notice('The previous setting will be removed from',[commName(removed)]):'';
    const rows=copy.history.slice(0,targets.length+(removed?1:0)).reverse().map(h=>
      '<tr><td>'+esc(h.country)+'</td><td>'+esc(h.centre)+'</td><td>'+esc(h.before)+'</td><td>'+esc(h.after)+'</td></tr>').join('');
    return shell('Confirm changes',title,
      move+'<table><thead><tr><th>Country</th><th>Centre</th><th>Old value</th><th>New value</th></tr></thead><tbody>'+rows+'</tbody></table>'+'<p>'+commInfo[k]+'</p>',
      cancel+btn('Back','revise')+btn('Confirm','comm-commit','','primary'),'comm-dialog');
  }
  const {choices,allowAll,message}=commAvailability(d);
  const country=lookup('country',commCountries(),d.country,'Select country');
  const unavailable=message==='country'||message==='full';
  const picker=lookup('centre',choices.map(c=>c.name),d.names,message==='country'?ALL:d.country?'Select centres':'Select country first',!d.country||unavailable,allowAll);
  const control=expiry?'<div class="comm-duration"><label class="field">Link expiry *<input type="number" required min="1" step="1" inputmode="numeric" id="v-num" value="'+esc(d.value)+'">'+commError(d,'value')+'</label><label class="field">Unit'+commSelect('unit',[['hours','Hours'],['days','Days']],d.unit)+'</label></div>':
    valueControl({name:k==='download'?'Parents can download photos':'Parents can like posts',type:'bool'},d.value);
  return shell(d.name?'Edit setting':'Add setting',title,
    '<div class="comm-fields"><div class="field">Country *'+country+commError(d,'country')+'</div>'+
    '<div class="field">Centre'+picker+
    (d.error?.centre?commError(d,'centre'):message?'<small class="scope-hint"'+(unavailable?' role="alert"':'')+'>'+esc(commConflictMessages[message])+'</small>':!allowAll?'<small>Select centres within your access.</small>':'')+'</div>'+
    control+'<div class="note neutral">'+commInfo[k]+'</div></div>',cancel+btn('Review changes','comm-review','','primary',unavailable?' disabled':''),'comm-dialog');
}
function commChange(t){
  const field=t.id.replace(/^comm-/,'');
  if(field.endsWith('-filter')&&t.id.startsWith('comm-')){
    grid[field.split('-')[0]]=t.value;
    if(field==='country-filter')grid.centre='';
    render();return true;
  }
  const d=dialog;
  if(d?.kind!=='comm-edit')return false;
  if(field==='unit')d.unit=t.value;
  else if(field==='v-bool')d.value=t.checked;
  else return false;
  d.dirty=true;d.error={};render();return true;
}
function commSubmit(d,commit){
  if(d.kind!=='comm-edit'||!canEdit(setting(d.key))||d.review!==commit)return;
  if(d.name&&(!commManages(d.name)||!hasCommSetting(d.name,d.key)))return;
  const targets=commTargets(d);
  const err=d.error={};
  if(!commCountries().includes(d.country))err.country='Select a country within your access.';
  else if(!targets.length||(targets[0].level==='country'?!canCountry(d.country):
    targets.some(c=>!me().centres.includes(c.name))||d.names.some(n=>!targets.some(c=>c.name===n))))err.centre='Select centres within your access.';
  if(!err.country&&!err.centre){
    const conflict=commConflict(d,targets);
    if(conflict)err.centre=commConflictMessages[conflict];
  }
  if(d.key==='expiry'&&(!/^\d+$/.test(d.value)||!Communication.expiry(d,now())))err.value='Enter a number greater than 0.';
  if(Object.keys(err).length){d.review=false;d.expanded=false;render();return}
  if(!commit){d.review=true;d.expanded=false;render();return}
  if(d.version!==localStorage.getItem(KEY)){
    db=loadCommPolicy();dialog=null;render();toast('Settings changed elsewhere. Review the latest values and try again.');return;
  }
  const {copy}=commProposal(d,targets);
  try{localStorage.setItem(KEY,JSON.stringify(copy))}catch{toast('Unable to save changes.');return}
  db=copy;
  if(!d.name||targets.length!==1||commTargetId(targets[0])!==d.name){s5Grid.reset('comm-'+grid.key);grid.country=d.country;grid.centre=d.names.length===1?d.names[0]:''}
  dialog=null;render();toast('Changes saved.');
}
function commDelete(names,commit){
  const denied="You don't have permission to delete this centre's settings.";
  if(!canEdit(setting(grid.key))||names.some(n=>!commManages(n)))return toast(denied);
  const ids=names.filter(n=>hasCommSetting(n)),targets=ids.map(commScope);
  if(!targets.length)return;
  if(!commit){
    dialog={kind:'comm-delete',names:ids,key:grid.key,version:localStorage.getItem(KEY)};
    render();return;
  }
  if(dialog.version!==localStorage.getItem(KEY)){
    db=loadCommPolicy();dialog=null;render();toast('Settings changed elsewhere. Review the latest values and try again.');return;
  }
  const copy=clone(db);
  Communication.change(copy,targets,grid.key,null,null,'Centre',me().label,now(),true);
  try{localStorage.setItem(KEY,JSON.stringify(copy))}catch{toast('Unable to save changes.');return}
  const all=ids.filter(isCountryId).map(commName),n=ids.length-all.length;
  db=copy;dialog=null;render();toast('Settings deleted for '+[...all,...(n?[n+' centre(s)']:[])].join(' and ')+'.');
}
function commClick(a,id,el){
  if(a==='comm-pick')return pick(el.closest('.comm-lookup').dataset.field,id);
  if(a==='comm-delete')return commDelete(id?[id]:s5Grid.draw($('.s5-list')).filter(r=>r.querySelector('input').checked).map(r=>r.querySelector('[data-action="comm-view"]').dataset.id),false);
  if(a==='comm-remove'&&dialog?.kind==='comm-delete')return commDelete(dialog.names,true);
  if(a==='comm-tab'||a==='comm-log'){
    grid={...commDefault(),history:a==='comm-log',key:a==='comm-tab'?id:grid.key};
    s5Grid.reset(grid.history?'changes':'comm-'+grid.key);
  }
  if(a==='comm-export'){
    const root=$('.s5-list');
    const rows=[root.querySelector('thead tr'),...s5Grid.draw(root)];
    download('communication-'+grid.key+'.csv',csv(rows.map(r=>[...r.cells].slice(1,-1).map(td=>td.textContent.trim()))));return;
  }
  if(a==='comm-review'||a==='comm-commit')return commSubmit(dialog,a==='comm-commit');
  if(a==='comm-history'||a==='comm-view'||a==='comm-share'){
    if(!commSees(id)||(a==='comm-share'&&isCountryId(id)))return;
    dialog={kind:a,key:grid.key,name:id};
  }
  if(a==='comm-make-link'){
    const d=dialog;
    if(d.kind!=='comm-share'||!me().centres.includes(d.name))return;
    db=loadCommPolicy();
    const link=Communication.share(db,d.name,$('#comm-type').value,me().label,$('#comm-recipient').value,now(),centre(d.name).country);
    const links=store('s6-school-links',[]);links.unshift(link);
    try{localStorage.setItem('s6-school-links',JSON.stringify(links))}catch{toast('Unable to save changes.');return}
    d.shared=true;
  }
  if(a==='comm-new'||a==='comm-edit'){
    if(!canEdit(setting(grid.key))||(id&&!commManages(id)))return;
    const filtered=grid.centre&&centre(grid.centre);
    const target=id||(filtered&&!hasCommSetting(filtered.name)&&!hasCommSetting(countryId(filtered.country))?filtered.name:'');
    const all=isCountryId(id);
    const r=id?commRecord(id):Communication.defaults(grid.key);
    dialog={kind:'comm-edit',key:grid.key,name:id,country:id?commScope(id).country:filtered?.country||grid.country,names:all?[]:target?[target]:[],
      value:r.value,unit:r.unit,version:localStorage.getItem(KEY),dirty:false,review:false};
  }
  render();
}
function commShareDialog(d){
  const links=store('s6-school-links',[]).filter(l=>l.centre===d.name);
  const rows=links.map(l=>'<tr><td><a target="_blank" rel="noopener" href="shared-link.html?id='+encodeURIComponent(l.id)+'">'+esc(l.type)+'</a></td><td>'+esc(l.recipient)+'</td><td>'+commTime(l.at)+'</td><td>'+(Communication.expired(l)?'Expired':commTime(l.expires))+'</td></tr>').join('');
  return shell('Share link',d.name+' · '+commLabel(commRecord(d.name)),
    '<h3>Our school garden</h3><div class="comm-duration"><label class="field">Link type'+commSelect('type',['Post','Download','Other'],'Post')+'</label>'+
    '<label class="field">Recipient'+commSelect('recipient',['Parent','Teacher'],'Parent')+'</label></div><p>Preview links work in this browser only.</p>'+
    (rows?'<table><thead><tr><th>Link</th><th>Recipient</th><th>Shared at</th><th>Expires at</th></tr></thead><tbody>'+rows+'</tbody></table>':''),
    btn('Close','close')+btn('Create link','comm-make-link','','primary'),'comm-dialog');
}
// Read previous releases once, preserving existing centre overrides and audit entries.
function loadCommPolicy(){
  const data=selectPolicyDate(loadCommunication(),policyDate);
  if(data.communication)return seedComm(data);
  data.communication={};
  if(!localStorage.getItem(KEY)){data.history=data.history.filter(h=>h.setting!==setting('download').name);return seedComm(data)}
  for(const c of CENTRES){
    const records=data.communication[c.name]={};
    for(const key of commKeys){
      const s=setting(key),r=effective(s,c,'centre',data.values[key]||{});
      if(r.at)records[key]={...Communication.defaults(key),value:r.value,by:r.by,at:r.at,enabledOn:key!=='expiry'&&r.value?Communication.day(r.at):null};
    }
  }
  for(const h of data.history){
    const key=commKeys.find(k=>setting(k).name===h.setting),c=CENTRES.find(x=>h.scope==='Centre · '+x.name);
    if(key&&c)Object.assign(h,{key,centre:c.name,country:c.country,appliedTo:'Centre'});
  }
  // Publish the migrated policies to the Parents App on the same origin.
  save(KEY,data);
  return seedComm(data);
}

function seedComm(data){
  const archived=Communication.archiveCovered(data,CENTRES);
  if(data.commDemoVersion){
    if(archived)save(KEY,data);
    return data;
  }
  for(const [name,key,first,last,unit] of [
    ['Small Wonder Tampines','download',true,false,null],
    ['Agape Clementi','expiry',3,48,'hours']
  ]){
    if(data.countryCommunication?.[centre(name).country]?.[key]||data.communication[name]?.[key]||data.history.some(h=>h.key===key&&h.centre===name))continue;
    Communication.change(data,[centre(name)],key,first,unit?'days':null,'Centre','HQ Admin','2026-12-20T02:00:00Z');
    Communication.change(data,[centre(name)],key,last,unit,'Centre','HQ Admin','2026-12-21T03:30:00Z');
  }
  data.commDemoVersion=1;
  data.history.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  save(KEY,data);
  return data;
}
