// BBA-180 declarations use the Rating Scales list and the same row menu.
const commTitles={download:'Photo downloads',watermark:'Watermark',reactions:'Post likes',expiry:'Link expiry'};
const commKeys=Object.keys(commTitles);
const commDefault=()=>({key:'download',country:'',centre:''});
let grid=commDefault();
const commCentres=()=>CENTRES.filter(c=>me().centres.includes(c.name));
const commCountries=()=>[...new Set(commCentres().map(c=>c.country))];
const DEFAULT_SCOPE='@default';
const defaultName='All other centres';
const canSetDefault=k=>role==='hq'&&canEdit(setting(k));
const commSource=(c,k)=>hasCommSetting(countryId(c.country),k)?countryId(c.country):hasCommSetting(c.name,k)?c.name:DEFAULT_SCOPE;
const sourceLevel=id=>id===DEFAULT_SCOPE?'Default':isCountryId(id)?'Country':'Centre';
// A row id is a centre name, or 'country:<Country>' for the single record that covers all centres of a country.
const ALL=Communication.ALL,isCountryId=Communication.isCountry,countryOf=Communication.countryOf,countryId=Communication.countryId;
const canCountry=country=>me().levels.includes('country')&&commCountries().includes(country);
const commSees=id=>id===DEFAULT_SCOPE|| (isCountryId(id)?commCountries().includes(countryOf(id)):me().centres.includes(id));
const commManages=id=>isCountryId(id)?canCountry(countryOf(id)):me().centres.includes(id);
const countryScope=country=>({level:'country',country,name:ALL,centres:CENTRES.filter(c=>c.country===country).map(c=>c.name)});
const commScope=id=>isCountryId(id)?countryScope(countryOf(id)):centre(id);
const commName=id=>id===DEFAULT_SCOPE?defaultName:isCountryId(id)?countryOf(id)+' · '+ALL:id;
const hasCommSetting=(id,key=grid.key)=>isCountryId(id)?!!db.countryCommunication?.[countryOf(id)]?.[key]:!!db.communication?.[id]?.[key];
const commRecord=(id,key=grid.key)=>id===DEFAULT_SCOPE?Communication.defaults(key,db):isCountryId(id)?Communication.record(db,ALL,key,countryOf(id)):Communication.record(db,id,key,centre(id)?.country);
const commLabel=(r,k=grid.key)=>k==='expiry'?r.value+' '+(Number(r.value)===1?r.unit.slice(0,-1):r.unit):r.value?'On':'Off';
const commTime=at=>at?'<span data-order="'+esc(at)+'">'+dateTime(at)+'</span>':'—';
const commInfo={
  watermark:'A watermark appears only on downloaded copies. The original photo stays unchanged. Turning on watermarks does not enable photo downloads.',
  download:'When on, parents can download photos posted from the activation date. Turning it off disables downloads for all posts.',
  reactions:'When on, parents can like posts published from the activation date. Turning it off hides likes on all posts.',
  expiry:'Applies to new download links, post links and other shared links. Existing links keep their expiry time.'
};
function commSelect(id,items,value,hint,disabled=false){
  return '<select id="comm-'+id+'" aria-label="'+esc(hint||id)+'" '+(disabled?'disabled':'')+'>'+
    (hint?'<option value="">'+esc(hint)+'</option>':'')+
    items.map(item=>{const [v,label]=Array.isArray(item)?item:[item,item];return '<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(label)+'</option>'}).join('')+'</select>';
}

function lookup(field,items,value,hint){
  const chip=value?'<span>'+esc(value)+btn('×','comm-pick',value,'',' aria-label="Clear '+esc(value)+'"')+'</span>':'';
  const options=items.filter(v=>v!==value).map(v=>btn(v,'comm-pick',v,'',' role="option"')).join('');
  return '<div class="comm-lookup" data-field="'+field+'">'+chip+
    '<div class="lookup-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>'+
    '<input role="combobox" autocomplete="off" aria-expanded="false" aria-controls="'+field+'-choices" aria-label="'+hint+'" placeholder="'+hint+'"></div>'+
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
  const key=field.split('-')[0];
  grid[key]=grid[key]===v?'':v;
  if(key==='country')grid.centre='';
  render();
}
// "Apply to" list: tick several centres of the chosen country, with search and Select all.
function scopePicker(d,items){
  const off=!d.country||d.all||!items.some(x=>!x.reason);
  return '<div class="scope-picker"><button type="button" id="comm-scope" class="scope-trigger" aria-haspopup="true" aria-expanded="false" aria-label="Apply to"'+(off?' disabled':'')+'>'+scopeText(d)+'</button>'+
    '<div class="scope-panel" hidden><div class="scope-search"><input type="checkbox" data-scope="all" aria-label="Select all"><input type="search" autocomplete="off" aria-label="Search" placeholder="Search">'+
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></div>'+
    '<div class="scope-options">'+items.map(x=>'<label'+(x.reason?' class="off"':'')+'><input type="checkbox" data-scope="'+esc(x.name)+'"'+(x.reason?' disabled':d.names.includes(x.name)?' checked':'')+'><span>'+esc(x.name)+'</span>'+(x.reason?'<small>'+x.reason+'</small>':'')+'</label>').join('')+'<small class="none" hidden>No results</small></div></div></div>';
}
const scopeText=d=>d.all||!d.names.length?'<span class="muted">'+(d.all||!d.country?'':'Select centres')+'</span>':'<span>'+esc(d.names.join(', '))+'</span>';
const scopeRows=box=>[...box.querySelectorAll('label:not([hidden]):not(.off) input')];
function syncScope(box){
  const rows=scopeRows(box),on=rows.filter(x=>x.checked).length,all=box.querySelector('[data-scope=all]');
  all.checked=!!rows.length&&on===rows.length;all.indeterminate=on>0&&on<rows.length;all.disabled=!rows.length;
}
// Fixed position lets the list open over the dialog footer.
function placeScope(){
  const panel=$('.scope-panel:not([hidden])');if(!panel)return;
  const r=panel.previousElementSibling.getBoundingClientRect(),below=innerHeight-r.bottom-12,above=r.top-12,up=below<200&&above>below;
  panel.style.left=r.left+'px';panel.style.width=r.width+'px';panel.style.maxHeight=Math.min(260,up?above:below)+'px';
  panel.style.top=up?'auto':r.bottom+3+'px';panel.style.bottom=up?innerHeight-r.top+3+'px':'auto';
}
function openScope(open){
  const box=$('.scope-picker');if(!box)return;
  const panel=box.querySelector('.scope-panel');
  if(panel.hidden!==open)return;
  panel.hidden=!open;box.firstElementChild.setAttribute('aria-expanded',String(open));
  if(open){syncScope(box);placeScope();box.querySelector('[type=search]').focus({preventScroll:true})}
}
document.addEventListener('click',e=>{const trigger=e.target.closest('.scope-trigger');if(trigger)openScope(trigger.getAttribute('aria-expanded')==='false');else if(!e.target.closest('.scope-panel'))openScope(false)});
document.addEventListener('focusin',e=>{if(!e.target.closest('.scope-picker'))openScope(false)});
document.addEventListener('scroll',e=>{if(!e.target.closest?.('.scope-panel'))placeScope()},true);
window.addEventListener('resize',placeScope);
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!$('.scope-panel:not([hidden])'))return;
  e.preventDefault();e.stopImmediatePropagation();openScope(false);$('.scope-trigger').focus();
},true);
document.addEventListener('input',e=>{
  const box=e.target.closest('.scope-picker'),d=dialog;
  if(!box||d?.kind!=='comm-edit')return;
  if(e.target.type==='search'){
    const q=e.target.value.trim().toLowerCase(),rows=[...box.querySelectorAll('.scope-options label')];
    for(const x of rows)x.hidden=!x.querySelector('input').dataset.scope.toLowerCase().includes(q);
    box.querySelector('.none').hidden=rows.some(x=>!x.hidden);syncScope(box);return;
  }
  if(e.target.dataset.scope==='all')for(const x of scopeRows(box))x.checked=e.target.checked;
  d.names=[...box.querySelectorAll('.scope-options input:checked')].map(x=>x.dataset.scope);
  d.dirty=true;delete d.error?.scope;
  box.firstElementChild.innerHTML=scopeText(d);
  box.closest('.field').querySelector('[role=alert]')?.remove();syncScope(box);
});
const logFields=['Centre','Action','Old value','New value','Changed by','Changed at'];
const markText=text=>'<span class="comm-mark-text" data-no-i18n>'+esc(text||'—')+'</span>';
const markContent=r=>r.value&&Communication.isLogo(r.image)?
  '<span class="comm-mark-file"><img src="'+r.image.src+'" alt="">'+markText(r.image.name)+'</span>':'—';
const showLogValue=(k,value)=>k==='watermark'&&value.startsWith('On · ')?'<span>On</span> · '+markText(value.slice(5)):esc(value);
const recordValue=(r,k)=>esc(commLabel(r,k))+(k==='watermark'&&r.value?' · '+markContent(r):'');
const logCentre=h=>h.level==='default'?'<strong>'+(h.affected||[]).length+'</strong> <span>centres affected</span>'+(h.affected?.length?'<small class="comm-affected">'+h.affected.map(esc).join(', ')+'</small>':''):
  '<span>'+esc(h.centre)+'</span>'+(h.country?'<small class="comm-affected">'+esc(h.country)+'</small>':'');
const logCells=h=>[logCentre(h),esc(h.action||'Update'),showLogValue(h.key,h.before),showLogValue(h.key,h.after),esc(h.by),commTime(h.at)];
function commLogs(centres,countries=[],includeDefaults=false){
  return db.history.filter(h=>commKeys.includes(h.key)&&(h.level==='default'?includeDefaults||centres.some(c=>h.affected?.includes(c.name)):
    h.level==='country'?countries.includes(h.country)&&(!centres.length||h.centre===ALL||centres.some(c=>c.name===h.centre)):centres.some(c=>c.name===h.centre)))
    .sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
}
// A saved watermark has no effect while the centre does not allow photo downloads.
const markIdle=(r,id)=>r.value&&!commRecord(id,'download').value;
const idleChip=' <span class="comm-status">Not applied</span>';
function commValues(r,k,id){
  if(k==='expiry')return ['<span data-order="'+(r.value*(r.unit==='days'?24:1))+'">'+esc(commLabel(r,k))+'</span>'];
  return ['<span class="comm-status '+(r.value?'on':'')+'">'+commLabel(r,k)+'</span>'+(k==='watermark'&&markIdle(r,id)?idleChip:''),
    k==='watermark'?markContent(r):r.enabledOn?'<span data-order="'+r.enabledOn+'">'+fmtDate(r.enabledOn)+'</span>':r.value?'All posts':'—'];
}
function commLevel(level){
  return '<span class="comm-level '+level.toLowerCase()+'">'+level+'</span>';
}
function defaultRow(k){
  const r=Communication.defaults(k,db);
  const actions=(canSetDefault(k)?btn('Update','comm-default',DEFAULT_SCOPE):'')+btn('Change log','comm-history',DEFAULT_SCOPE);
  const cells=['',defaultName,'',...commValues(r,k,DEFAULT_SCOPE),commLevel('Default'),esc(r.by),actions];
  return '<tr class="comm-default">'+cells.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
}
function resetGrid(){grid={...commDefault(),key:grid.key};render()}
function commList(){
  const {key:k,country,centre:name}=grid,editable=canEdit(setting(k)),expiry=k==='expiry';
  const list=commCentres().filter(c=>!country||country===c.country);
  const centres=list.filter(c=>!name||name===c.name);
  const nav='<nav class="rating-tabs">'+commKeys.map(key=>btn(commTitles[key],'comm-tab',key,key===k?'current':'')).join('')+'</nav>';
  const filters=lookup('country-filter',commCountries(),country,'All countries')+
    lookup('centre-filter',list.map(c=>c.name),name,'All centres')+
    commSelect('level-filter',['Default','Country','Centre'],grid.level,'All levels');
  const rows=centres.filter(c=>!grid.level||sourceLevel(commSource(c,k))===grid.level).map(c=>{
    const id=commSource(c,k),level=sourceLevel(id),r=commRecord(c.name),manage=editable&&commManages(id);
    // A country declaration is a single record. Never delete it through selection of one centre.
    const actions=manage?rowMenu(c.name,[['View','comm-view',c.name],
      [isCountryId(id)?'Edit country setting':'Edit','comm-edit',id],expiry&&['Shared links','comm-share',c.name],['Change log','comm-history',c.name],
      [isCountryId(id)?'Restore country to default':'Restore to default','comm-delete',id,true]]):
      expiry?rowMenu(c.name,[['View','comm-view',c.name],['Shared links','comm-share',c.name],['Change log','comm-history',c.name]]):
      btn('Change log','comm-history',c.name,'comm-log-link');
    return {name:c.name,disabled:!manage||isCountryId(id),cells:[btn(c.name,'comm-view',c.name,'title-link'),esc(c.country),
      ...commValues(r,k,c.name),commLevel(level),esc(r.by)],actions};
  });
  const table=s5Grid.build({
    id:'comm-'+k,label:'centres',title:'Communication settings',
    description:commInfo[k],
    actions:editable&&role!=='cdEdit'?btn('＋ Add setting','comm-new','','primary'):'',
    view:commTitles[k],placeholder:'Search centre, value, level or set by...',filters,searchAt:'all',
    columns:['Centre','Country',...(expiry?['Link expiry']:['Status',k==='watermark'?'Watermark content':'Enabled on']),'Set at','Set by'],
    rows,empty:'No settings found.',
    compactMenu:true,selectable:true,bulk:editable?btn('Restore to default','comm-delete','','danger'):'',
    extra:btn('Export','comm-export')
  });
  // Keep the baseline outside the searchable, sortable and bulk-selectable centre rows.
  return nav+table.replace('</thead>',defaultRow(k)+'</thead>');
}
// "All" stores one record for the whole country. Otherwise each chosen centre gets its own.
const commWide=d=>countryScope(d.country);
function commTargets(d){
  return d.all?[commWide(d)]:CENTRES.filter(c=>c.country===d.country&&d.names.includes(c.name));
}
const commTargetId=t=>t.level==='country'?countryId(t.country):t.name;
// Edit moves the original record only when it is no longer in the selection.
// Apply both changes to the same copy so review and save agree on inherited values.
function commProposal(d,targets){
  const copy=clone(db),at=now(),value=d.key==='expiry'?Number(d.value):d.value;
  if(d.isDefault){
    const changed=Communication.setDefault(copy,d.key,value,d.unit,me().label,at,CENTRES,d.image);
    return {copy,changed};
  }
  const removed=d.name&&!targets.some(t=>commTargetId(t)===d.name)?d.name:null;
  if(removed)Communication.change(copy,[commScope(removed)],d.key,null,null,null,me().label,at,true);
  Communication.change(copy,targets,d.key,value,d.unit,d.all?'Country':'Centre',me().label,at,false,d.image);
  return {copy,removed};
}
const commConflictMessages={
  country:'This country already has this setting. Edit the All Centres record instead.',
  centres:'Individual settings already exist. Select a centre without this setting.',
  duplicate:'This centre already has this setting. Edit the existing record instead.',
  full:'All available centres already have this setting. Edit an existing record instead.'
};
const commConflict=(d,targets)=>Communication.conflict(db,targets,d.key,d.name||'',CENTRES);
// Centres of the chosen country. Those already covered stay in the list with the reason.
function commChoices(d){
  return commCentres().filter(c=>c.country===d.country).map(c=>{
    const conflict=commConflict(d,[c]);
    return {name:c.name,reason:!conflict?'':conflict==='country'?'Set for the whole country':'Already set'};
  });
}
function commError(d,key){return d.error?.[key]?'<small role="alert">'+esc(d.error[key])+'</small>':''}
function commOverlay(d){
  const k=d.key,expiry=k==='expiry',cancel=btn('Cancel','close'),title=commTitles[k];
  if(d.kind==='comm-share')return commShareDialog(d);
  if(d.kind==='comm-delete'){
    const affected=commCentres().filter(c=>d.names.includes(c.name)||d.names.includes(countryId(c.country)));
    const value=recordValue(Communication.defaults(k,db),k);
    return shell('Restore to default',title,
      '<p>Remove the selected settings and use the current default?</p><div class="comm-default-review"><strong>Default</strong><span>'+value+'</span></div>'+
      '<p><strong>'+affected.length+'</strong> <span>centres affected</span></p>'+
      '<ul>'+affected.map(c=>'<li>'+esc(c.name)+' · '+esc(c.country)+'</li>').join('')+'</ul>',
      cancel+btn('Restore to default','comm-remove','','comm-red'),'comm-dialog');
  }
  if(d.kind==='comm-history'){
    const rows=(d.name===DEFAULT_SCOPE?commLogs([],[],true):isCountryId(d.name)?commLogs([],[countryOf(d.name)]):
      commLogs([centre(d.name)],[centre(d.name).country])).filter(h=>h.key===k);
    return shell('Change log',title+' · '+commName(d.name),rows.length?'<table><thead><tr>'+['Set at',...logFields].map(x=>'<th>'+x+'</th>').join('')+
      '</tr></thead><tbody>'+rows.map(h=>'<tr>'+[commLevel(h.appliedTo||'Centre'),...logCells(h)].map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<p>No changes found.</p>',btn('Close','close'),'wide');
  }
  if(d.kind==='comm-view'){
    const r=commRecord(d.name),scope=commScope(d.name),all=isCountryId(d.name);
    const info=[['Country',scope.country],['Centre',scope.name],[title,commLabel(r)],['Set at',all?'Country':sourceLevel(commSource(scope,k))],...(k==='watermark'?[['Watermark content',r]]:!expiry?[['Enabled on',r.enabledOn?fmtDate(r.enabledOn):r.value?'All posts':'—']]:[]),['Set by',r.by],['Updated at',r.at?dateTime(r.at):'—']];
    return shell(title,commName(d.name),'<dl class="comm-info">'+info.map(([f,v])=>'<dt>'+f+'</dt><dd>'+(f==='Watermark content'?markContent(v):esc(v))+'</dd>').join('')+'</dl>'+
      (k==='watermark'&&markIdle(r,d.name)?'<div class="note neutral">Not applied while photo downloads are off for this centre. The saved image is kept.</div>':'')+
      (all?'<p>'+esc('Applies to every centre in '+scope.country+'.')+'</p>':'')+'<p>'+commInfo[k]+'</p>',
      btn('Close','close')+btn('View history','comm-history',d.name,'title-link')+(expiry&&!all?btn('Shared links','comm-share',d.name):''), 'comm-dialog comm-drawer');
  }
  if(d.review){
    const targets=commTargets(d);
    const {copy,removed}=commProposal(d,targets);
    if(d.isDefault){
      const affected=copy.history[0].affected;
      return shell('Confirm changes',title,
        '<div class="comm-default-review"><strong>'+defaultName+'</strong><div><span>'+recordValue(Communication.defaults(k,db),k)+'</span> → <span>'+recordValue(Communication.defaults(k,copy),k)+'</span></div></div>'+
        '<p><strong>'+affected.length+'</strong> <span>centres affected</span></p>'+
        (affected.length?'<ul>'+affected.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+
        '<p>Country and centre settings will stay unchanged.</p><p>'+commInfo[k]+'</p>',
        cancel+btn('Back','revise')+btn('Confirm','comm-commit','','primary'),'comm-dialog');
    }
    const notice=(label,names)=>'<div class="note neutral"><span>'+label+'</span> <strong>'+names.map(esc).join(', ')+'</strong></div>';
    const move=removed?notice('The previous setting will be removed from',[commName(removed)]):'';
    // One line per affected centre, from its value now to its value after saving.
    const touched=new Set(copy.history.slice(0,copy.history.length-db.history.length).map(h=>h.centre));
    const rows=CENTRES.filter(c=>touched.has(c.name)).map(c=>
      '<tr><td>'+esc(c.country)+'</td><td>'+esc(c.name)+'</td><td>'+recordValue(commRecord(c.name,k),k)+'</td><td>'+recordValue(Communication.record(copy,c.name,k,c.country),k)+'</td></tr>').join('');
    return shell('Confirm changes',title,
      move+'<table><thead><tr><th>Country</th><th>Centre</th><th>Old value</th><th>New value</th></tr></thead><tbody>'+rows+'</tbody></table>'+'<p>'+commInfo[k]+'</p>',
      cancel+btn('Back','revise')+btn('Confirm','comm-commit','','primary'),'comm-dialog');
  }
  const items=commChoices(d),wide=d.country?commConflict(d,[commWide(d)]):'';
  const allOff=!d.country||!!wide||!canCountry(d.country),full=!!d.country&&allOff&&!items.some(x=>!x.reason);
  const own=wide==='centres'&&canCountry(d.country)?items.filter(x=>x.reason).map(x=>x.name):[];
  const control=expiry?'<div class="comm-duration"><label class="field">Link expiry *<input type="number" required min="1" step="1" inputmode="numeric" id="v-num" value="'+esc(d.value)+'">'+commError(d,'value')+'</label><label class="field">Unit'+commSelect('unit',[['hours','Hours'],['days','Days']],d.unit)+'</label></div>':
    valueControl(setting(k),d.value)+(k==='watermark'&&d.value?watermarkControl(d):'');
  if(d.isDefault)return shell('Update default',title,
    '<div class="comm-fields"><div><strong>'+defaultName+'</strong><p>Only centres without a country or centre setting use this default.</p></div>'+
    control+commError(d,'unchanged')+'<div class="note neutral">'+commInfo[k]+'</div></div>',
    cancel+btn('Save','comm-review','','primary',d.loading?' disabled':''),'comm-dialog');
  const problem=full?'<small role="alert">'+commConflictMessages[wide==='country'?'country':'full']+'</small>':commError(d,'scope');
  const note=!full&&own.length?'<small class="scope-hint"><span>All is unavailable. These centres have their own setting:</span> '+own.map(esc).join(', ')+'</small>':'';
  return shell(d.name?'Edit setting':'Add setting','',
    '<div class="comm-fields"><label class="field"><span>Apply to *</span>'+commSelect('country',commCountries(),d.country,'Select country')+commError(d,'country')+'</label>'+
    '<label class="scope-all"><span class="switch"><input type="checkbox" id="comm-all"'+(d.all?' checked':'')+(allOff?' disabled':'')+'><span class="track"></span></span><span>All</span></label>'+
    '<div class="field"><span>Apply to *</span>'+scopePicker(d,items)+problem+note+'</div>'+
    control+'<div class="note neutral">'+commInfo[k]+'</div></div>',btn('Close','close')+btn('Save','comm-review','','primary',full||d.loading?' disabled':''),'comm-dialog');
}
function watermarkControl(d){
  const file=d.image;
  const field='<div class="field"><span>Watermark image *</span><div class="comm-upload">'+
    (file?markContent({value:true,image:file}):'')+
    '<label class="btn"><span>'+(d.loading?'Loading…':file?'Replace PNG':'Upload PNG')+'</span><input id="comm-logo" type="file" accept=".png,image/png" '+(d.loading?'disabled':'')+'></label>'+
    (file?btn('Remove','comm-clear-logo','','quiet'):'')+'</div>'+
    '<small class="muted">PNG up to 2 MB. A transparent background and 500–1000 px width are recommended.</small>'+commError(d,'image')+'</div>';
  return field+'<div class="comm-mark-preview"><span>Preview</span><img alt="" src="'+Communication.artwork(d.image)+'">'+
    '<small class="muted">Bottom right · 15% of photo width · 30% opacity</small></div>';
}
async function readLogo(d,file){
  if(!file)return;
  const invalid='Choose a valid PNG image.';
  d.dirty=true;d.loading=true;d.error={};render();
  try{
    if(file.size>2*1024*1024){d.error.image='The PNG must be 2 MB or smaller.';return}
    const header=new Uint8Array(await file.slice(0,8).arrayBuffer());
    if(!/\.png$/i.test(file.name)||header.join(',')!=='137,80,78,71,13,10,26,10')throw Error(invalid);
    const bitmap=await createImageBitmap(file);
    try{
      // Keep a compact transparent copy at up to 3x the rendered width for the prototype store.
      const canvas=document.createElement('canvas'),scale=Math.min(1,294/bitmap.width,420/bitmap.height);
      canvas.width=Math.max(1,Math.round(bitmap.width*scale));
      canvas.height=Math.max(1,Math.round(bitmap.height*scale));
      const ctx=canvas.getContext('2d');
      ctx.imageSmoothingQuality='high';
      ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
      const image={name:file.name,src:canvas.toDataURL('image/png')};
      if(!Communication.isLogo(image))throw Error(invalid);
      d.image=image;
    }finally{bitmap.close()}
  }catch{d.error.image=invalid}
  finally{d.loading=false;if(dialog===d)render()}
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
  if(field==='logo'&&d.key==='watermark'){readLogo(d,t.files[0]);return true}
  if(field==='unit')d.unit=t.value;
  else if(field==='v-bool')d.value=t.checked;
  else if(field==='country')Object.assign(d,{country:t.value,all:false,names:[]});
  else if(field==='all')Object.assign(d,{all:t.checked,names:[]});
  else return false;
  d.dirty=true;d.error={};render();document.getElementById(t.id)?.focus();return true;
}
function commSubmit(d,commit){
  if(d.kind!=='comm-edit'||!canEdit(setting(d.key))||d.review!==commit)return;
  if(d.loading||d.isDefault&&!canSetDefault(d.key))return;
  if(d.name&&(!commManages(d.name)||!hasCommSetting(d.name,d.key)))return;
  const targets=commTargets(d);
  const err=d.error={};
  if(d.isDefault){
    const current=Communication.defaults(d.key,db);
    if(d.key==='expiry'?Number(d.value)===current.value&&d.unit===current.unit:d.value===current.value&&(d.key!=='watermark'||!d.value||Communication.sameMark(current,d)))err.unchanged='Choose a different value to update the default.';
  }
  else if(!commCountries().includes(d.country))err.country='Select a country.';
  else if(!targets.length)err.scope='Select at least one centre or turn on All.';
  else if(targets.some(t=>!commManages(commTargetId(t))))err.scope='You do not have access to every selected item.';
  else{
    const conflict=commConflict(d,targets);
    if(conflict)err.scope=commConflictMessages[conflict];
  }
  if(d.key==='watermark'&&d.value&&!Communication.isLogo(d.image))err.image='Upload a PNG image.';
  if(d.key==='expiry'&&(!/^\d+$/.test(d.value)||!Communication.expiry(d,now())))err.value='Enter a number greater than 0.';
  if(Object.keys(err).length){d.review=false;d.expanded=false;render();return}
  if(!commit){d.review=true;d.expanded=false;render();return}
  if(d.version!==localStorage.getItem(KEY)){
    db=loadCommPolicy();dialog=null;render();toast('Settings changed elsewhere. Review the latest values and try again.');return;
  }
  const {copy}=commProposal(d,targets);
  try{localStorage.setItem(KEY,JSON.stringify(copy))}catch{toast('Unable to save changes.');return}
  db=copy;
  if(!d.isDefault&&(!d.name||targets.length!==1||commTargetId(targets[0])!==d.name)){s5Grid.reset('comm-'+grid.key);grid.country=d.country;grid.level='';grid.centre=!d.all&&targets.length===1?targets[0].name:''}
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
  if(a==='comm-clear-logo'&&dialog?.key==='watermark'&&dialog.kind==='comm-edit'){
    dialog.image=null;dialog.dirty=true;dialog.error={};render();return;
  }
  if(a==='comm-pick')return pick(el.closest('.comm-lookup').dataset.field,id);
  if(a==='comm-delete')return commDelete(id?[id]:s5Grid.draw($('.s5-list')).filter(r=>r.querySelector('input').checked).map(r=>r.querySelector('[data-action="comm-view"]').dataset.id),false);
  if(a==='comm-remove'&&dialog?.kind==='comm-delete')return commDelete(dialog.names,true);
  if(a==='comm-tab'&&commKeys.includes(id)){
    grid={...commDefault(),key:id};
    s5Grid.reset('comm-'+grid.key);
  }
  if(a==='comm-export'){
    const root=$('.s5-list');
    const rows=[...root.querySelectorAll('thead tr'),...s5Grid.draw(root)];
    download('communication-'+grid.key+'.csv',csv(rows.map(r=>[...r.cells].slice(1,-1).map(td=>td.textContent.trim()))));return;
  }
  if(a==='comm-review'||a==='comm-commit')return commSubmit(dialog,a==='comm-commit');
  if(a==='comm-history'||a==='comm-view'||a==='comm-share'){
    if(!commSees(id)||(id===DEFAULT_SCOPE&&a!=='comm-history')||(a==='comm-share'&&isCountryId(id)))return;
    dialog={kind:a,key:grid.key,name:id};
  }
  if(a==='comm-make-link'){
    const d=dialog;
    if(d.kind!=='comm-share'||!me().centres.includes(d.name))return;
    db=loadCommPolicy();
    const link=Communication.share(db,d.name,$('#comm-type').value,me().label,$('#comm-recipient').value,now(),centre(d.name).country,Communication.posts.find(p=>p.id===$('#comm-post').value));
    const links=commLinks();links.unshift(link);
    try{localStorage.setItem('s6-school-links',JSON.stringify(links))}catch{toast('Unable to save changes.');return}
    d.shared=true;
  }
  if(a==='comm-default'){
    if(!canSetDefault(grid.key))return;
    const r=Communication.defaults(grid.key,db);
    dialog={kind:'comm-edit',isDefault:true,key:grid.key,name:'',country:'',all:false,names:[],
      value:r.value,unit:r.unit,image:Communication.isLogo(r.image)?r.image:null,version:localStorage.getItem(KEY),dirty:false,review:false};
  }
  if(a==='comm-new'||a==='comm-edit'){
    if(!canEdit(setting(grid.key))||(id&&!commManages(id)))return;
    const filtered=grid.centre&&centre(grid.centre);
    const target=id||(filtered&&!hasCommSetting(filtered.name)&&!hasCommSetting(countryId(filtered.country))?filtered.name:'');
    const r=id?commRecord(id):{value:grid.key==='expiry'?7:grid.key!=='watermark',unit:grid.key==='expiry'?'days':null};
    const mine=commCountries(),country=id?commScope(id).country:filtered?.country||grid.country||(mine.length===1?mine[0]:'');
    dialog={kind:'comm-edit',key:grid.key,name:id,country,all:isCountryId(id),names:target&&!isCountryId(id)?[target]:[],
      value:r.value,unit:r.unit,image:Communication.isLogo(r.image)?r.image:null,version:localStorage.getItem(KEY),dirty:false,review:false};
  }
  render();
}
const commLinks=()=>{
  const saved=store('s6-school-links',[]),links=Communication.demoLinks(db,saved,CENTRES,now());
  if(links!==saved)save('s6-school-links',links);
  return links;
};
function commShareDialog(d){
  const links=commLinks().filter(l=>l.centre===d.name).sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  const state=l=>Communication.expired(l)?'<span class="comm-status">Expired</span>':'<span class="comm-status on">Valid</span>'+
    (l.type==='Download'&&!Communication.canDownload(db,l)?'<small class="comm-affected">Photo download unavailable</small>':'');
  const rows=links.map(l=>'<tr><td><a target="_blank" rel="noopener" href="shared-link.html?id='+encodeURIComponent(l.id)+'">'+esc(l.title)+'</a><small class="comm-affected">'+esc(l.type)+'</small></td>'+
    '<td>'+esc(l.by)+'</td><td>'+esc(l.recipient)+'</td><td>'+commTime(l.at)+'</td><td>'+commTime(l.expires)+'</td><td>'+state(l)+'</td></tr>').join('');
  const posts=Communication.posts.map(p=>[p.id,p.title+' · '+fmtDate(Communication.published(p,now()))]);
  return shell('Shared links',d.name+' · '+commLabel(commRecord(d.name,'expiry'),'expiry'),
    '<div class="comm-share"><label class="field">Post'+commSelect('post',posts,'garden')+'</label><label class="field">Link type'+commSelect('type',['Post','Download','Other'],'Post')+'</label>'+
    '<label class="field">Recipient'+commSelect('recipient',['Parent','Teacher'],'Parent')+'</label>'+btn('Create link','comm-make-link','','primary')+'</div><p>Preview links work in this browser only.</p>'+
    (rows?'<div class="comm-links"><table><thead><tr>'+['Link','Shared by','Recipient','Shared at','Expires at','Status'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows+'</tbody></table></div>':'<p>No links shared yet.</p>'),
    btn('Close','close'),'wide comm-links-dialog');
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
      if(key==='watermark')continue; // Legacy flags have no uploaded PNG.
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

const DEMO_LOGO={name:'small-wonder-logo.png',src:'data:image/png;base64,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'};
function seedComm(data){
  const archived=Communication.archiveCovered(data,CENTRES);
  if(data.commDemoVersion>=2){
    if(archived)save(KEY,data);
    return data;
  }
  // Values are applied in order. Anything already configured or changed before is left as it is.
  const seeds=[
    ['Small Wonder Tampines','download',[[true],[false]]],
    ['Agape Clementi','expiry',[[3,'days'],[48,'hours']]]
  ];
  const added=[
    ['Small Wonder Bukit Timah','download',[[true]]],
    ['Small Wonder Bukit Timah','watermark',[[true,null,DEMO_LOGO]]],
    ['Small Wonder Tampines','watermark',[[true,null,DEMO_LOGO]]],
    ['Agape Little Uni','reactions',[[true]]],
    [countryId('Malaysia'),'download',[[true]]]
  ];
  for(const [id,key,values] of [...(data.commDemoVersion?[]:seeds),...added]){
    const target=commScope(id),names=target.centres||[id];
    if(Communication.conflict(data,[target],key,'',CENTRES)||data.history.some(h=>h.key===key&&names.includes(h.centre)))continue;
    values.forEach(([value,unit=null,image],i)=>Communication.change(data,[target],key,value,unit,null,'HQ Admin',
      i?'2026-12-21T03:30:00Z':'2026-12-20T02:00:00Z',false,image));
  }
  data.commDemoVersion=2;
  data.history.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  save(KEY,data);
  return data;
}
