// BBA-180 declarations use the Rating Scales list and the same row menu.
const commTitles={download:'Photo downloads',reactions:'Post likes',expiry:'Link expiry'};
const commKeys=Object.keys(commTitles);
const commDefault=()=>({key:'download',country:'',centre:'',history:false});
let grid=commDefault();
const commCentres=()=>CENTRES.filter(c=>me().centres.includes(c.name));
const commCountries=()=>[...new Set(commCentres().map(c=>c.country))];
const commRecord=(name,key=grid.key)=>Communication.record(db,name,key);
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
function resetGrid(){grid.country=grid.centre='';render()}
function commList(){
  const {key:k,country,centre:name,history}=grid,editable=canEdit(setting(k)),expiry=k==='expiry';
  const list=commCentres().filter(c=>!country||country===c.country);
  const centres=list.filter(c=>!name||name===c.name);
  const nav='<nav class="rating-tabs">'+commKeys.map(key=>btn(commTitles[key],'comm-tab',key,key===k&&!history?'current':'')).join('')+
    btn('Change log','comm-log','history',history?'current':'')+'</nav>';
  const filters=commSelect('country-filter',commCountries(),country,'All countries')+
    commSelect('centre-filter',list.map(c=>c.name),name,'All centres')+
    (history?commSelect('key-filter',commKeys.map(key=>[key,commTitles[key]]),k):'');
  const rows=history?db.history.filter(h=>h.key===k&&centres.some(c=>c.name===h.centre)).map(h=>({
    name:h.centre,cells:[esc(h.country),esc(h.centre),esc(h.appliedTo),esc(h.before),esc(h.after),esc(h.by),commTime(h.at)],actions:''
  })):centres.map(c=>{
    const n=c.name,r=commRecord(n);
    const fields=expiry?[esc(commLabel(r))]:['<span class="comm-status '+(r.value?'on':'')+'">'+commLabel(r)+'</span>',r.enabledOn?'<span data-order="'+r.enabledOn+'">'+fmtDate(r.enabledOn)+'</span>':r.value?'All posts':'—'];
    return {name:n,cells:[esc(c.country),btn(n,'comm-view',n,'title-link'),...fields,esc(r.by),commTime(r.at)],
      actions:rowMenu(n,[['View','comm-view',n],editable&&['Edit','comm-edit',n],['History','comm-history',n],expiry&&['Share link','comm-share',n]])};
  });
  return nav+s5Grid.build({
    id:history?'changes':'assigned',title:history?'Change log':'Communication settings',
    description:history?'Changes are shown newest first.':commInfo[k],
    actions:history?btn('Back','comm-tab',k):editable?btn('＋ Add setting','comm-new','','primary'):'',
    view:commTitles[k],placeholder:'Search by centre name',filters,searchAt:1,
    columns:['Country','Centre',...(history?['Applied to','Old value','New value']:expiry?['Link expiry']:['Status','Enabled on']),'Set by','Updated at'],
    rows,empty:history?'No changes found.':'No centres found.',
    extra:btn('Export','comm-export')+btn('Reference Data','destination','categories')+btn('Audit history','destination','history')+btn('System Administration','destination','admin')
  });
}
function commTargets(d){
  return CENTRES.filter(c=>c.country===d.country&&(!d.names.length||d.names.includes(c.name)));
}
function commError(d,key){return d.error?.[key]?'<small role="alert">'+esc(d.error[key])+'</small>':''}
function commOverlay(d){
  const k=d.key,expiry=k==='expiry',cancel=btn('Cancel','close'),title=commTitles[k];
  if(d.kind==='comm-share')return commShareDialog(d);
  if(d.kind==='comm-view'){
    const r=commRecord(d.name);
    const info=[['Country',centre(d.name).country],['Centre',d.name],[title,commLabel(r)],...(!expiry?[['Enabled on',r.enabledOn?fmtDate(r.enabledOn):r.value?'All posts':'—']]:[]),['Set by',r.by],['Updated at',r.at?dateTime(r.at):'—']];
    return shell(title,d.name,'<dl class="comm-info">'+info.map(([f,v])=>'<dt>'+f+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl><p>'+commInfo[k]+'</p>',
      btn('Close','close')+btn('History','comm-history',d.name)+(canEdit(setting(k))?btn('Edit','comm-edit',d.name,'primary'):''),'comm-dialog');
  }
  if(d.review){
    const rows=commTargets(d).map(c=>'<tr><td>'+esc(c.name)+'</td><td>'+esc(commLabel(commRecord(c.name)))+'</td><td>'+esc(commLabel(d))+'</td></tr>').join('');
    return shell('Confirm changes',title+' · '+d.country,
      '<table><thead><tr><th>Centre</th><th>Old value</th><th>New value</th></tr></thead><tbody>'+rows+'</tbody></table><p>'+commInfo[k]+'</p>',
      cancel+btn('Back','revise')+btn('Confirm changes','comm-commit','','primary'),'comm-dialog');
  }
  const choices=commCentres().filter(c=>c.country===d.country);
  const picker=d.name?'<input disabled value="'+esc(d.name)+'">':'<details class="comm-picker" '+(d.expanded?'open':'')+'><summary>'+
    (d.names.length?d.names.map(esc).join(', '):'All centres')+'</summary>'+choices.map(c=>'<label><input type="checkbox" data-comm-centre value="'+esc(c.name)+'" '+(d.names.includes(c.name)?'checked':'')+'>'+esc(c.name)+'</label>').join('')+'</details>';
  const control=expiry?'<div class="comm-duration"><label class="field">Link expiry *<input inputmode="numeric" id="v-num" value="'+esc(d.value)+'">'+commError(d,'value')+'</label><label class="field">Unit'+commSelect('unit',[['hours','Hours'],['days','Days']],d.unit)+'</label></div>':
    valueControl({name:k==='download'?'Parents can download photos':'Parents can like posts',type:'bool'},d.value);
  return shell(d.name?'Edit setting':'Add setting',title,
    '<div class="comm-fields"><label class="field">Country *'+commSelect('country',commCountries(),d.country,'Select country',!!d.name)+commError(d,'country')+'</label>'+
    '<div class="field">Centre'+(d.country?picker:'<input disabled placeholder="Select country first">')+
    (!d.name?'<small>'+(me().levels.includes('country')?'Leave blank to apply to every centre in the country.':'Select centres within your access.')+'</small>':'')+commError(d,'centre')+'</div>'+
    control+'<div class="note neutral">'+commInfo[k]+'</div></div>',cancel+btn('Review changes','comm-review','','primary'),'comm-dialog');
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
  if(field==='country'){d.country=t.value;d.names=[]}
  else if(t.hasAttribute('data-comm-centre')){
    d.names=$$('[data-comm-centre]:checked').map(i=>i.value);d.expanded=true;
  }else if(field==='unit')d.unit=t.value;
  else if(field==='v-bool')d.value=t.checked;
  else return false;
  d.dirty=true;d.error={};render();return true;
}
function commSubmit(d,commit){
  if(d.kind!=='comm-edit'||!canEdit(setting(d.key))||d.review!==commit)return;
  const targets=commTargets(d);
  const err=d.error={};
  if(!commCountries().includes(d.country))err.country='Select a country within your access.';
  else if(!targets.length||(!d.names.length&&!me().levels.includes('country'))||
    targets.some(c=>!me().centres.includes(c.name))||d.names.some(n=>!targets.some(c=>c.name===n)))err.centre='Select centres within your access.';
  if(d.key==='expiry'&&(!/^\d+$/.test(d.value)||!Communication.expiry(d,now())))err.value='Enter a number greater than 0.';
  if(Object.keys(err).length){d.review=false;d.expanded=false;render();return}
  if(!commit){d.review=true;d.expanded=false;render();return}
  if(d.version!==localStorage.getItem(KEY)){
    db=loadCommPolicy();dialog=null;render();toast('Settings changed elsewhere. Review the latest values and try again.');return;
  }
  const copy=clone(db),value=d.key==='expiry'?Number(d.value):d.value;
  Communication.change(copy,targets,d.key,value,d.unit,d.names.length?'Centre':'Country',me().label,now());
  try{localStorage.setItem(KEY,JSON.stringify(copy))}catch{toast('Unable to save changes.');return}
  db=copy;
  if(!d.name){grid.country=d.country;grid.centre=d.names.length===1?d.names[0]:''}
  dialog=null;render();toast('Changes saved.');
}
function commClick(a,id){
  if(a==='comm-tab'){grid.key=id;grid.history=false}
  if(a==='comm-log')grid.history=true;
  if(a==='comm-history'){grid.centre=id;grid.country=centre(id).country;grid.history=true;dialog=null}
  if(a==='comm-export'){
    const root=$('.s5-list');
    const rows=[root.querySelector('thead tr'),...s5Grid.draw(root)];
    download('communication-'+grid.key+'.csv',csv(rows.map(r=>[...r.cells].slice(1,-1).map(td=>td.textContent.trim()))));return;
  }
  if(a==='comm-review'||a==='comm-commit')return commSubmit(dialog,a==='comm-commit');
  if(a==='comm-view'||a==='comm-share'){
    if(!me().centres.includes(id))return;
    dialog={kind:a,key:grid.key,name:id};
  }
  if(a==='comm-make-link'){
    const d=dialog;
    if(d.kind!=='comm-share'||!me().centres.includes(d.name))return;
    db=loadCommPolicy();
    const link=Communication.share(db,d.name,$('#comm-type').value,me().label,$('#comm-recipient').value,now());
    const links=store('s6-school-links',[]);links.unshift(link);
    try{localStorage.setItem('s6-school-links',JSON.stringify(links))}catch{toast('Unable to save changes.');return}
    d.shared=true;
  }
  if(a==='comm-new'||a==='comm-edit'){
    if(!canEdit(setting(grid.key))||(id&&!me().centres.includes(id)))return;
    const target=id||grid.centre;
    const r=id?commRecord(id):Communication.defaults(grid.key);
    dialog={kind:'comm-edit',key:grid.key,name:id,country:target?centre(target).country:grid.country,names:target?[target]:[],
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
  if(data.communication)return data;
  data.communication={};
  if(!localStorage.getItem(KEY)){data.history=data.history.filter(h=>h.setting!==setting('download').name);return data}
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
  return data;
}
