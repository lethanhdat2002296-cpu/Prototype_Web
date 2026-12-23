// BBA-180 declarations use the Rating Scales list and the same row menu.
const commTitles={download:'Photo downloads',watermark:'Watermark',reactions:'Post likes',expiry:'Link expiry'};
const commKeys=Object.keys(commTitles);
const commDefault=()=>({key:'download',country:'',brand:'',centre:''});
let grid=commDefault();
const commCentres=()=>CENTRES.filter(c=>me().centres.includes(c.name));
const commCountries=()=>[...new Set(commCentres().map(c=>c.country))];
const DEFAULT_SCOPE='@default';
const defaultName='All other centres';
const canSetDefault=k=>role==='hq'&&canEdit(setting(k));
const commSource=(c,k)=>Communication.record(db,c.name,k,c.country).scope;
const ALL=Communication.ALL,isCountryId=Communication.isCountry,countryOf=Communication.countryOf,countryId=Communication.countryId;
const canCountry=country=>me().levels.includes('country')&&commCountries().includes(country);
// Only HQ sets a country or a brand. Watermarks are the only setting with a brand level.
const isBrandId=id=>typeof id==='string'&&id.startsWith('brand:');
const brandScope=brand=>({level:'brand',brand,name:brand,centres:CENTRES.filter(c=>c.brand===brand).map(({name,country})=>({name,country}))});
const commBrands=()=>[...new Set(commCentres().map(c=>c.brand))];
const commLevels=k=>[...(commCountries().some(canCountry)?[['country','Country']]:[]),...(role==='hq'&&k==='watermark'?[['brand','Brand']]:[]),['centre','Centre']];
const commSees=id=>id===DEFAULT_SCOPE|| (isCountryId(id)?commCountries().includes(countryOf(id)):me().centres.includes(id));
const commManages=id=>isBrandId(id)?role==='hq':isCountryId(id)?canCountry(countryOf(id)):me().centres.includes(id);
const countryScope=country=>({level:'country',country,name:ALL,centres:CENTRES.filter(c=>c.country===country).map(c=>c.name)});
// BR-013. Other roles only restore the settings of their own centre.
const canRestore=name=>{const level=commRecord(name).scope;return commManages(name)&&(level==='Centre'||role==='hq'&&level!=='Default')};
const commScope=id=>isBrandId(id)?brandScope(id.slice(6)):isCountryId(id)?countryScope(countryOf(id)):centre(id);
const commName=id=>id===DEFAULT_SCOPE?defaultName:isCountryId(id)?countryOf(id)+' · '+ALL:id;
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
  return '<select id="comm-'+id+'" aria-label="'+esc(hint||({'test-country':'Country','test-centre':'Centre','test-type':'Link type'})[id]||id)+'" '+(disabled?'disabled':'')+'>'+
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
  if(key!=='centre')grid.centre='';
  render();
}
// Existing items remain selectable. Saving again replaces that item at the same level.
function scopePicker(d,items){
  if(!d.level)return '<div class="scope-picker"><button type="button" class="scope-trigger" aria-label="Apply to" aria-expanded="false">Choose</button><div class="scope-panel" hidden><small>Choose where to apply first.</small></div></div>';
  const off=!items.length||d.all;
  return '<div class="scope-picker"><button type="button" id="comm-scope" class="scope-trigger" aria-haspopup="true" aria-expanded="false" aria-label="Apply to"'+(off?' disabled':'')+'>'+scopeText(d)+'</button>'+
    '<div class="scope-panel" hidden><div class="scope-search"><input type="checkbox" data-scope="all" aria-label="Select all"><input type="search" autocomplete="off" aria-label="Search" placeholder="Search">'+
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></div>'+
    '<div class="scope-options">'+items.map(x=>'<label><input type="checkbox" data-scope="'+esc(x.name)+'"'+(d.names.includes(x.name)?' checked':'')+'><span>'+esc(x.name)+'</span></label>').join('')+'<small class="none" hidden>No results</small></div></div></div>';
}
function scopeText(d){
  if(d.all)return '<span>All</span>';
  if(d.names.length>1)return '<span>'+d.names.length+'/'+commChoices(d).length+' <span>items selected</span></span>';
  return d.names.length?'<span>'+esc(d.names[0])+'</span>':'<span class="muted">'+({country:'Select countries',brand:'Select brands'}[d.level]||'Select centres')+'</span>';
}
const scopeRows=box=>[...box.querySelectorAll('label:not([hidden]) input')];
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
  if(open){const input=box.querySelector('[type=search]');if(input)syncScope(box);placeScope();input?.focus({preventScroll:true})}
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
  if(!box||d?.kind!=='comm-form')return;
  if(e.target.type==='search'){
    const q=e.target.value.trim().toLowerCase(),rows=[...box.querySelectorAll('.scope-options label')];
    for(const x of rows)x.hidden=!x.querySelector('input').dataset.scope.toLowerCase().includes(q);
    box.querySelector('.none').hidden=rows.some(x=>!x.hidden);syncScope(box);return;
  }
  if(e.target.dataset.scope==='all')for(const x of scopeRows(box))x.checked=e.target.checked;
  d.names=[...box.querySelectorAll('.scope-options input:checked')].map(x=>x.dataset.scope);
  hideImpact(d);d.dirty=true;delete d.error?.scope;
  box.firstElementChild.innerHTML=scopeText(d);
  box.closest('.field').querySelector('[role=alert]')?.remove();syncScope(box);
});
const logFields=['When','Activity','From','To','Note','By'];
const markText=text=>'<span class="comm-mark-text" data-no-i18n>'+esc(text||'—')+'</span>';
const markContent=r=>r.value&&Communication.isLogo(r.image)?
  '<span class="comm-mark-file"><img src="'+r.image.src+'" alt="">'+markText(r.image.name)+'</span>':'—';
const showLogValue=(k,value)=>k==='watermark'&&value.startsWith('On · ')?'<span>On</span> · '+markText(value.slice(5)):esc(value);
const recordValue=(r,k)=>esc(commLabel(r,k))+(k==='watermark'&&r.value?' · '+markContent(r):'');
// Entries saved before the Note column carry the command in their action.
const logNote=h=>h.note||{Remove:'Follows the level above',Delete:'Follows the level above','Restore to default':'Restored to default'}[h.action]||'';
const logNotes=h=>h.level==='default'?'<strong>'+(h.affected||[]).length+'</strong> <span>centres affected</span>'+(h.affected?.length?'<small class="comm-affected">'+h.affected.map(esc).join(', ')+'</small>':''):
  '<span>'+esc(logNote(h)||'—')+'</span>';
const logCells=h=>[commTime(h.at),h.action==='Setting'?'Setting':'Update',showLogValue(h.key,h.before)+(h.beforeLevel||h.level==='default'?' '+commLevel(h.beforeLevel||'Default'):''),
  showLogValue(h.key,h.after)+' '+commLevel(h.afterLevel||h.appliedTo||'Centre'),logNotes(h),esc(h.by)];
function commLogs(centres,countries=[],includeDefaults=false){
  return db.history.filter(h=>commKeys.includes(h.key)&&(h.level==='default'?includeDefaults||centres.some(c=>h.affected?.includes(c.name)):
    h.level==='country'?countries.includes(h.country)&&(!centres.length||h.centre===ALL||centres.some(c=>c.name===h.centre)):centres.some(c=>c.name===h.centre)))
    .sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
}
// A saved watermark has no effect while the centre does not allow photo downloads.
const markIdle=(r,id)=>r.value&&!commRecord(id,'download').value;
function commValues(r,k){
  if(k==='expiry')return ['<span data-order="'+(r.value*(r.unit==='days'?24:1))+'">'+esc(commLabel(r,k))+'</span>'];
  return ['<span class="comm-status '+(r.value?'on':'')+'">'+commLabel(r,k)+'</span>',
    k==='watermark'?markContent(r):r.enabledOn?'<span data-order="'+r.enabledOn+'">'+fmtDate(r.enabledOn)+'</span>':r.value?'All posts':'—'];
}
function commLevel(level){
  return '<span class="comm-level '+level.toLowerCase()+'">'+level+'</span>';
}
function defaultRow(k){
  const r=Communication.defaults(k,db);
  const actions=(canSetDefault(k)?btn('Update','comm-default',DEFAULT_SCOPE):'')+btn('Change log','comm-history',DEFAULT_SCOPE);
  const cells=['',defaultName,'',...(k==='watermark'?['']:[]),...commValues(r,k),commLevel('Default'),esc(r.by),actions];
  return '<tr class="comm-default" data-grid-pinned>'+cells.map(v=>'<td>'+v+'</td>').join('')+'</tr>';
}
function resetGrid(){grid={...commDefault(),key:grid.key};render()}
function commList(){
  const {key:k,country,brand,centre:name}=grid,editable=canEdit(setting(k)),expiry=k==='expiry';
  const mark=k==='watermark',list=commCentres().filter(c=>(!country||country===c.country)&&(!brand||brand===c.brand));
  const centres=list.filter(c=>!name||name===c.name);
  const nav='<nav class="rating-tabs">'+commKeys.map(key=>btn(commTitles[key],'comm-tab',key,key===k?'current':'')).join('')+'</nav>';
  const filters=lookup('country-filter',commCountries(),country,'All countries')+
    (mark?lookup('brand-filter',commBrands(),brand,'All brands'):'')+
    lookup('centre-filter',list.map(c=>c.name),name,'All centres')+
    commSelect('level-filter',['Default','Country',...(mark?['Brand']:[]),'Centre'],grid.level,'All levels');
  const rows=centres.filter(c=>!grid.level||commSource(c,k)===grid.level).map(c=>{
    const r=commRecord(c.name),level=r.scope,restore=editable&&canRestore(c.name);
    const actions=rowMenu(c.name,[['View','comm-view',c.name],
      editable&&level==='Centre'&&commManages(c.name)&&['Remove','comm-drop',c.name,true],
      restore&&['Restore to default','comm-delete',c.name,true],['Change log','comm-history',c.name]]);
    return {name:c.name,disabled:!restore,cells:[btn(c.name,'comm-view',c.name,'title-link'),esc(c.country),...(mark?[esc(c.brand)]:[]),
      ...commValues(r,k),commLevel(level),esc(r.by)],actions};
  });
  const table=s5Grid.build({
    id:'comm-'+k,label:'centres',title:'Communication settings',
    description:commInfo[k],
    actions:'<div class="comm-page-actions">'+btn('Test settings','comm-test')+(editable?btn('＋ Add setting','comm-new','','primary'):'')+'</div>',
    view:commTitles[k],placeholder:'Search centre, value, level or set by...',filters,searchAt:'all',
    columns:['Centre','Country',...(mark?['Brand']:[]),...(expiry?['Link expiry']:['Status',k==='watermark'?'Watermark content':'Enabled on']),'Set at','Set by'],
    rows,empty:'No settings found.',
    compactMenu:true,selectable:true,bulk:editable?btn('Restore to default','comm-delete','','danger'):'',
    extra:btn('Export','comm-export')
  });
  // Keep the baseline outside the searchable, sortable and bulk-selectable centre rows.
  return nav+(country||brand||name||grid.level?table:table.replace('</thead>',defaultRow(k)+'</thead>'));
}
const commTargetId=t=>t.level==='country'?countryId(t.country):t.level==='brand'?'brand:'+t.brand:t.name;
function commChoices(d){
  const choices=d.level==='country'?commCountries().filter(canCountry).map(countryScope):
    d.level==='brand'?(role==='hq'?commBrands().map(brandScope):[]):
    d.level==='centre'?commCentres():[];
  return choices.map(target=>({target,name:d.level==='country'?target.country:target.name}));
}
function commTargets(d){
  return commChoices(d).filter(x=>d.all||d.names.includes(x.name)).map(x=>x.target);
}
function commProposal(d,targets){
  const copy=clone(db),at=now(),value=d.key==='expiry'?Number(d.value):d.value;
  if(d.isDefault){
    Communication.setDefault(copy,d.key,value,d.unit,me().label,at,CENTRES,d.image);
  }else{
    Communication.change(copy,targets,d.key,value,d.unit,null,me().label,at,false,d.image,d.all&&role==='hq');
  }
  return copy;
}
function commImpact(d,targets){
  const copy=commProposal(d,targets);
  const rows=[];
  for(const c of commCentres()){
    const current=commRecord(c.name,d.key),next=Communication.record(copy,c.name,d.key,c.country);
    if(Communication.sameValue(current,next))continue;
    rows.push('<tr><td>'+esc(c.name)+'</td><td>'+recordValue(current,d.key)+'</td><td>'+recordValue(next,d.key)+'</td></tr>');
  }
  return {count:'<span class="comm-impact-count">'+affectedText(rows.length)+'</span>',table:rows.length?
    '<div class="comm-impact"><table><thead><tr><th>Centre</th><th>From</th><th>To</th></tr></thead><tbody>'+rows.join('')+'</tbody></table></div>':''};
}
// BR-008. Every centre whose value or level changes, before anything is saved.
function commReview(d){
  const targets=commTargets(d),copy=commProposal(d,targets),k=d.key,rows=[];
  for(const c of commCentres()){
    const from=commRecord(c.name,k),to=Communication.record(copy,c.name,k,c.country);
    if(from.scope===to.scope&&Communication.sameValue(from,to))continue;
    rows.push('<tr><td>'+esc(c.name)+'</td><td>'+esc(c.country)+'</td><td>'+recordValue(from,k)+' '+commLevel(from.scope)+'</td><td>'+recordValue(to,k)+' '+commLevel(to.scope)+'</td></tr>');
  }
  const next={value:k==='expiry'?Number(d.value):d.value,unit:d.unit,image:d.image};
  const items=d.isDefault?defaultName:d.all?'All':targets.map(t=>t.level==='country'?t.country:t.name).join(', ');
  return shell('Confirm changes',commTitles[k],
    '<div class="comm-default-review"><strong><span>'+(d.isDefault?'Default':{country:'Country',brand:'Brand'}[d.level]||'Centre')+'</span> · <span>'+esc(items)+'</span></strong><span>'+recordValue(next,k)+'</span></div>'+
    '<p class="comm-review-count">'+affectedText(rows.length)+'</p>'+
    (rows.length?'<div class="comm-impact"><table><thead><tr>'+['Centre','Country','From','To'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>':''),
    btn('Back','comm-back')+btn('Confirm','comm-commit','','primary'),'comm-dialog comm-confirm');
}
const affectedText=n=>n?'<strong>'+n+'</strong> <span>'+(n===1?'centre affected':'centres affected')+'</span>':'<span>No centres affected</span>';
function commError(d,key){return d.error?.[key]?'<small role="alert">'+esc(d.error[key])+'</small>':''}
function commOverlay(d){
  const k=d.key,expiry=k==='expiry',cancel=btn('Cancel','close'),title=commTitles[k];
  if(d.kind==='comm-test')return commTestDialog(d);
  if(d.kind==='comm-share')return commShareDialog(d);
  if(d.kind==='comm-form'&&d.review)return commReview(d);
  if(d.kind==='comm-delete'){
    const copy=clone(db),targets=d.names.map(centre);
    Communication.withdraw(copy,targets,k,me().label,now(),d.restore);
    const action=d.restore?'Restore to default':'Remove';
    return shell(action,title,
      '<p>'+(d.restore?'Use the current default for the selected centres only?':'Remove this centre setting and use the next applicable level?')+'</p>'+
      '<p class="comm-review-count">'+affectedText(targets.length)+'</p>'+
      targets.map(c=>{
        const r=Communication.record(copy,c.name,k,c.country);
        return '<div class="comm-default-review"><strong>'+esc(c.name)+'</strong><span>'+recordValue(r,k)+' '+commLevel(r.scope)+'</span></div>';
      }).join(''),cancel+btn(action,'comm-remove','','comm-red'),'comm-dialog');
  }
  if(d.kind==='comm-history'){
    const rows=(d.name===DEFAULT_SCOPE?commLogs([],[],true):isCountryId(d.name)?commLogs([],[countryOf(d.name)]):
      commLogs([centre(d.name)],[centre(d.name).country])).filter(h=>h.key===k);
    return shell('Change log',title+' · '+commName(d.name),rows.length?'<table><thead><tr>'+logFields.map(x=>'<th>'+x+'</th>').join('')+
      '</tr></thead><tbody>'+rows.map(h=>'<tr>'+logCells(h).map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'<p>No changes found.</p>',btn('Close','close'),'wide');
  }
  if(d.kind==='comm-view'){
    const r=commRecord(d.name),scope=commScope(d.name),all=isCountryId(d.name);
    const info=[['Country',scope.country],...(k==='watermark'&&!all?[['Brand',scope.brand]]:[]),['Centre',scope.name],[title,commLabel(r)],['Set at',all?'Country':commSource(scope,k)],...(k==='watermark'?[['Watermark content',r]]:!expiry?[['Enabled on',r.enabledOn?fmtDate(r.enabledOn):r.value?'All posts':'—']]:[]),['Set by',r.by],['Updated at',r.at?dateTime(r.at):'—']];
    return shell(title,commName(d.name),'<dl class="comm-info">'+info.map(([f,v])=>'<dt>'+f+'</dt><dd>'+(f==='Watermark content'?markContent(v):esc(v))+'</dd>').join('')+'</dl>'+
      (k==='watermark'&&markIdle(r,d.name)?'<div class="note neutral">Not applied while photo downloads are off for this centre. The saved image is kept.</div>':'')+
      (all?'<p>'+esc('Applies to every centre in '+scope.country+'.')+'</p>':'')+'<p>'+commInfo[k]+'</p>',
      btn('Close','close')+btn('View history','comm-history',d.name,'title-link')+(expiry&&!all?btn('Shared links','comm-share',d.name):''), 'comm-dialog comm-drawer');
  }
  const control=expiry?'<div class="comm-duration"><label class="field">Link expiry *<input type="number" required min="1" step="1" inputmode="numeric" id="v-num" value="'+esc(d.value)+'">'+commError(d,'value')+'</label><label class="field">Unit'+commSelect('unit',[['hours','Hours'],['days','Days']],d.unit)+'</label></div>':
    valueControl(setting(k),d.value)+(k==='watermark'&&d.value?watermarkControl(d):'')+commError(d,'value');
  if(d.isDefault)return shell('Update default',title,
    '<div class="comm-fields"><div><strong>'+defaultName+'</strong><p>'+(k==='watermark'?'Only centres without a country, brand or centre setting use this default.':'Only centres without a country or centre setting use this default.')+'</p></div>'+
    control+'<div class="note neutral">'+commInfo[k]+'</div></div>',
    cancel+btn('Save','comm-review','','primary',d.loading?' disabled':''),'comm-dialog');
  const items=commChoices(d);
  const levels=commLevels(k);
  const impact=d.expanded?commImpact(d,commTargets(d)):{table:'',count:''};
  return shell('Add setting',title,
    '<div class="comm-fields"><label class="field"><span>Apply To – level *</span>'+commSelect('level',levels,d.level,'Choose where to apply')+commError(d,'level')+'</label>'+
    '<label class="scope-all"><span class="switch"><input type="checkbox" id="comm-all"'+(d.all?' checked':'')+(!items.length?' disabled':'')+'><span class="track"></span></span><span>All</span></label>'+
    '<div class="field"><span>Apply To – items *</span>'+scopePicker(d,items)+commError(d,'scope')+'</div>'+
    control+'<div class="note neutral">'+commInfo[k]+'</div>'+
    (['country','brand'].includes(d.level)?btn(d.expanded?'Hide impact':'See impact','comm-impact','','title-link',d.loading?' disabled':''):'')+impact.table+'</div>',
    cancel+impact.count+btn('Save','comm-review','','primary',d.loading?' disabled':''),'comm-dialog');
}
function watermarkControl(d){
  const file=d.image;
  const field='<div class="field"><span>Watermark image *</span><div class="comm-upload">'+
    (file?markContent({value:true,image:file}):'')+
    '<label class="btn"><span>'+(d.loading?'Loading…':file?'Replace PNG':'Upload PNG')+'</span><input id="comm-logo" type="file" accept=".png,image/png" '+(d.loading?'disabled':'')+'></label>'+
    (file?btn('Remove PNG','comm-clear-logo','','quiet'):'')+'</div>'+
    '<small class="muted">PNG up to 2 MB. A transparent background and 500–1000 px width are recommended.</small>'+commError(d,'image')+'</div>';
  return field+'<div class="comm-mark-preview"><span>Preview</span><img alt="" src="'+Communication.artwork(d.image)+'">'+
    '<small class="muted">Bottom right · 15% of photo width · 30% opacity</small></div>';
}
async function readLogo(d,file){
  if(!file)return;
  const invalid='Choose a valid PNG image.';
  d.expanded=false;d.dirty=true;d.loading=true;d.error={};render();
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
function hideImpact(d){
  if(!d.expanded)return;
  d.expanded=false;
  $('.dialog .comm-impact')?.remove();
  $('.dialog .comm-impact-count')?.remove();
  const button=$('.dialog [data-action=comm-impact]');
  if(button)button.textContent='See impact';
}
function commChange(t){
  if(dialog?.kind==='comm-test'&&t.id.startsWith('comm-test-'))return commTestChange(dialog,t);
  const field=t.id.replace(/^comm-/,'');
  if(field.endsWith('-filter')&&t.id.startsWith('comm-')){
    grid[field.split('-')[0]]=t.value;
    if(field==='country-filter')grid.centre='';
    render();return true;
  }
  const d=dialog;
  if(d?.kind!=='comm-form')return false;
  if(field==='logo'&&d.key==='watermark'){readLogo(d,t.files[0]);return true}
  if(field==='unit')d.unit=t.value;
  else if(field==='v-bool')d.value=t.checked;
  else if(field==='level')Object.assign(d,{level:t.value,all:false,names:[]});
  else if(field==='all')Object.assign(d,{all:t.checked,names:[]});
  else return false;
  d.expanded=false;d.dirty=true;d.error={};render();document.getElementById(t.id)?.focus();return true;
}
// Preview shows the impact, review asks for confirmation, commit saves.
function commSubmit(d,step='review'){
  const preview=step==='preview';
  if(d?.kind!=='comm-form'||!canEdit(setting(d.key))||d.loading||d.isDefault&&!canSetDefault(d.key))return;
  if(preview&&!['country','brand'].includes(d.level)||step==='commit'&&!d.review)return;
  if(preview&&d.expanded){d.expanded=false;render();return}
  const targets=commTargets(d);
  const err=d.error={};
  if(!d.isDefault){
    if(!commLevels(d.key).some(([level])=>level===d.level))err.level='Choose where to apply.';
    if(!targets.length||(!d.all&&targets.length!==d.names.length))err.scope='Choose at least one item.';
    else if(targets.some(t=>!commManages(commTargetId(t))))err.scope='You do not have access to every selected item.';
  }
  if(d.key==='watermark'&&d.value&&!Communication.isLogo(d.image))err.image='Upload a PNG image.';
  if(d.key==='expiry'&&(!/^\d+$/.test(d.value)||!Communication.expiry(d,now())))err.value='Enter a number greater than 0.';
  if(d.isDefault&&!Object.keys(err).length&&!Communication.setDefault(clone(db),d.key,d.key==='expiry'?Number(d.value):d.value,d.unit,me().label,now(),CENTRES,d.image))
    err.value='Choose a different value to update the default.';
  if(Object.keys(err).length){d.expanded=d.review=false;render();return}
  if(preview){d.expanded=true;render();return}
  if(d.version!==localStorage.getItem(KEY)){
    db=loadCommPolicy();dialog=null;render();toast('Settings changed elsewhere. Review the latest values and try again.');return;
  }
  if(step==='review'){d.expanded=false;d.review=true;render();return}
  const copy=commProposal(d,targets);
  try{localStorage.setItem(KEY,JSON.stringify(copy))}catch{toast('Unable to save changes.');return}
  db=copy;
  if(!d.isDefault){s5Grid.reset('comm-'+grid.key);grid={...commDefault(),key:d.key}}
  dialog=null;render();toast('Changes saved.');
}
function commDelete(names,commit,restore){
  const k=grid.key;
  if(!names.length||names.some(n=>!centre(n)))return;
  if(!canEdit(setting(k))||names.some(n=>!commManages(n)||restore&&role!=='hq'&&['Country','Brand'].includes(commRecord(n).scope))){
    dialog=null;render();toast("You don't have permission to delete this centre's settings.");return;
  }
  if(!commit){
    dialog={kind:'comm-delete',names,key:k,restore,version:localStorage.getItem(KEY)};
    render();return;
  }
  if(dialog.version!==localStorage.getItem(KEY)){
    db=loadCommPolicy();dialog=null;render();toast('Settings changed elsewhere. Review the latest values and try again.');return;
  }
  if(names.some(n=>restore?commRecord(n).scope==='Default':commRecord(n).scope!=='Centre'))return;
  const copy=clone(db);
  Communication.withdraw(copy,names.map(centre),k,me().label,now(),restore);
  try{localStorage.setItem(KEY,JSON.stringify(copy))}catch{toast('Unable to save changes.');return}
  db=copy;dialog=null;render();toast('Changes saved.');
}
function commClick(a,id,el){
  if(a==='comm-test'||a.startsWith('comm-test-'))return commTestClick(a);
  if(a==='comm-clear-logo'&&dialog?.key==='watermark'&&dialog.kind==='comm-form'){
    dialog.expanded=false;dialog.image=null;dialog.dirty=true;dialog.error={};render();return;
  }
  if(a==='comm-pick')return pick(el.closest('.comm-lookup').dataset.field,id);
  if(a==='comm-drop')return commDelete([id],false,false);
  if(a==='comm-delete')return commDelete(id?[id]:s5Grid.draw($('.s5-list')).filter(r=>r.querySelector('input').checked).map(r=>r.querySelector('[data-action="comm-view"]').dataset.id),false,true);
  if(a==='comm-remove'&&dialog?.kind==='comm-delete')return commDelete(dialog.names,true,dialog.restore);
  if(a==='comm-tab'&&commKeys.includes(id)){
    grid={...commDefault(),key:id};
    s5Grid.reset('comm-'+grid.key);
  }
  if(a==='comm-export'){
    const root=$('.s5-list');
    const rows=[...root.querySelectorAll('thead tr:not([hidden])'),...s5Grid.draw(root)];
    download('communication-'+grid.key+'.csv',csv(rows.map(r=>[...r.cells].slice(1,-1).map(td=>td.textContent.trim()))));return;
  }
  if(a==='comm-impact'&&dialog?.kind==='comm-form'&&!dialog.isDefault)return commSubmit(dialog,'preview');
  if(a==='comm-review')return commSubmit(dialog);
  if(a==='comm-commit')return commSubmit(dialog,'commit');
  if(a==='comm-back'&&dialog?.review){dialog.review=false;render();return}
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
  if(a==='comm-default'||a==='comm-new'){
    const k=grid.key,isDefault=a==='comm-default';
    if(id&&(!isDefault||id!==DEFAULT_SCOPE))return;
    if(isDefault?!canSetDefault(k):!canEdit(setting(k)))return;
    // A new setting starts with the values of the form in the requirements; an update starts with the current default.
    const r=isDefault?Communication.defaults(k,db):{value:k==='expiry'?7:k!=='watermark',unit:k==='expiry'?'days':null};
    dialog={kind:'comm-form',isDefault,key:k,level:'',all:false,names:[],
      value:r.value,unit:r.unit,image:Communication.isLogo(r.image)?r.image:null,version:localStorage.getItem(KEY),dirty:false};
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

const AGAPE_LOGO={name:'agape-logo.png',src:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAPAAAABQBAMAAADVZ+VPAAAAMFBMVEUAAAAkVpf///8kVpckVpckVpckVpckVpckVpckVpcAAAAAAAAAAAAAAAAAAAAAAABA/+4tAAAAEHRSTlMA/v8NcY7PLFGyAAAAAAAAmkrf3gAABLdJREFUeNrtmV1oHFUUx3+T2TW7vjjzYHzIQ9YEJGBppsaCooEtgQqiZYVio+2LtUJBLbElIJHASBvyUIWIUhGk1Aehvg0UWhCEUSlF68JIrUSUkpdCxMoOPu12P8aHO7MzOx+b3XysPsx52bv3Y889/3vO/5x7F1JJJZVUUknl/yZSxxcFoDJwxar76dgDVSzMFTIAo4fi9LZtH4RipaNbGZhiqYvP7aZiKWyiOiDFUWiVgSiWNgnwXVMcZ54yIK8etAwlwrrLWEvJLtzBnPkc8MCfO2ux1EP+mARo/QdnXNpp9Ie6+K8Sbtfnd06xDOR9dNV8vuoP+k35hlC/tjtQS0qSp7kgf7+jUEshbJUY73L3l90d55KSA/jN0NCTH6lvtA9cPvfKa6o6clgLnOBBdWTWay9fUEc+mY9i2M5MkdLHL0ReMkGzYMwCIJcHMqP7DDJ/wTuXxKTcIxZwwIJ/DpnAlAkgz94EyB1ZDVushJGVIm4tm5Cx/Z6nARrTISOqG15r2gS4Ldo3xeDlrcRxFhhaAwoAZITdV8PTah6eRwFolIDh373BYpJiJTkxSUCjDlwD4G3XQiM8zzsjXXzcAKbag2tbsHgSmHHapFkA5PETPiDPHR9/TGvvCzg4vgA4wCiwMj4B1LT+FStAoalDQwOGdeBY+bz3Q7lXL39Y/uG7AJnLX5WXSlCfRzYhd7L8UyEMZG+KC4CJ4XJ2E5BX4bo7urIK0Cz6bvkCNAvAOhJwH7jVdpB+FA8bkLGwAct1NSe6VoN6YKM6oJAFZlxqvtK34qaYuOaSZhVYwleDvHxBVdVAnBpADrjCJPCtqqoPhnkv0yu9NaCeE4u1dTDd/QDIhz5oWy0CzULM7o0y7ZiWT5gzAl4pkqThlJn06xmCwdvoG+p1cWxNHapaNLNe2mKS8OxzCDdsnzD5QlVVPRQTRnvvudNjlZgqoYHZS3ayE5DOhiLLAoqupwJ7gMUlK6hD61g1VRFyL0mxEzI4tuq7Jvz1bOeG/u7Ewov2F7ntu0LEYidksh2GfDK4oCXCKOvzVDFwIAGmew+waQEronO/nuhcjh37GtBBdQ0NGWhp8IzoMUX8BJPkOZCFRzqAowEs/GEme7VTqVTiCTMIY02H+sb0guV3Xj/z1ONBxjkyfdaA7CrNItTvnpl+9+XPw5EGdkJ9a/uE6ZYe76+CIsKrdueOl+5y0LjIb8GlX3PedY67QOMin22hoG/5qd8QbvWxm5VKBO8XAa7Q/ULl5y7h5MQPed17/B//RZjRECzyvFtaiG9ygFq+FGgaQG2ySxzb3ZCm5OYEd3bWLS3IlA2xO1HsvxVYWi4C7AXgxwUve9oRxU43g7H8TdRKgjSrEzqHj95yfaQ6oTN3Ohgszav7yT7xjWgvvr4Mc7PHT1pRclA3u6XGSi4fd3M9YPX0QDdEEtabvyvuDWec/m8SThek40z9FEAedauLLYlbCERDuavBiyfGjMxDZoRc+n2KiHlhq2x2uC5B32NbZxxB1ulx389u/7Zo9+lZwuD17SvuiJ4e36szx6xtPUV4l718rxHsnHp436/Mjd43YgYf3Qi+YWzqXAEPG8x/EqmkkkoqqaSSKP8CnYo5tb06JhsAAAAASUVORK5CYII='};
const DEMO_LOGO={name:'small-wonder-logo.png',src:'data:image/png;base64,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'};
function seedComm(data){
  if(data.commDemoVersion>=3)return data;
  data.centreBrands=Object.fromEntries(CENTRES.map(c=>[c.name,c.brand]));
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
  const brands=[['brand:Agape','watermark',[[true,null,AGAPE_LOGO]]]];
  const from=data.commDemoVersion||0;
  for(const [id,key,values] of [...(from<1?seeds:[]),...(from<2?added:[]),...brands]){
    const target=commScope(id),members=(target.centres||[id]).map(x=>centre(x.name||x)),names=members.map(c=>c.name);
    if(members.some(c=>Communication.record(data,c.name,key,c.country).scope!=='Default')||data.history.some(h=>h.key===key&&names.includes(h.centre)))continue;
    values.forEach(([value,unit=null,image],i)=>Communication.change(data,[target],key,value,unit,null,'HQ Admin',
      i?'2026-12-21T03:30:00Z':'2026-12-20T02:00:00Z',false,image));
  }
  data.commDemoVersion=3;
  data.history.sort((a,b)=>Date.parse(b.at)-Date.parse(a.at));
  save(KEY,data);
  return data;
}
