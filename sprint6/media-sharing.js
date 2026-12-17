// Media policy is scoped to a country and its centres. Brand limits access and supplies logos.
const mediaKeys = ['download','watermark','expiry'];
const isMedia = s => mediaKeys.includes(s.key);
const mediaDefault = s => ({value:s.def,by:'System default',at:'',source:'default'});
let mediaBrand = '';

function mediaValues() {
  const sample = value => ({value,by:'HQ Admin · Ang Wei',at:'2026-11-28T14:20:00'});
  return {
    download:{'centre:Agape Little Uni':sample(false),'centre:Agape Clementi':sample(false)},
    watermark:{'centre:Small Wonder Kuala Lumpur':sample(true)},
    expiry:{'group:All countries':sample(7)}
  };
}

function loadCommunication(){
  const data=store(KEY,seed());
  if(data.mediaVersion)return data;
  // Keep the original records for older prototypes. Convert former brand/cluster
  // restrictions into independent centre rules without enabling more downloads.
  data.previousMedia=Object.fromEntries(mediaKeys.map(k=>[k,data.values[k]||{}]));
  const rules=mediaValues();
  for(const k of ['download','watermark']){
    const old=data.previousMedia[k], restrictive=k==='watermark';
    if(!Object.keys(old).length&&!(data.history||[]).some(h=>h.setting===SETTINGS.find(s=>s.key===k).name))continue;
    rules[k]={};
    for(const c of CENTRES){
      const countryKey='country:'+c.country;
      const inherited=old[countryKey];
      if(inherited)rules[k][countryKey]={...inherited,locked:false};
      let record;
      for(const level of ['brand','cluster','centre']){
        const entry=old[level+':'+scopeTarget(level,c)]||(level==='brand'&&old['brand:'+c.brand]);
        if(entry)record=entry;
        if(entry?.locked)break;
      }
      if(record?.value===restrictive)rules[k]['centre:'+c.name]={...record,locked:false};
    }
  }
  Object.assign(data.values,rules);
  data.mediaVersion=1;
  return data;
}

function mediaEffective(s,c,level,values){
  if(s.key==='expiry')return {...mediaDefault(s),...values['group:All countries'],source:'group'};
  const base={...mediaDefault(s),...values['country:'+c.country],source:'country'};
  if(level==='country')return base;
  if(base.value===(s.key==='watermark'))return {...base,locked:true};
  const own=values['centre:'+c.name];
  return own?{...own,source:'centre'}:base;
}
function mediaContext(s,level,target){
  const members=scopeMembers(level,target),c=members[0];
  if(!c||!['country','centre','group'].includes(level))return {editable:false};
  const record=effective(s,c,level);
  const own=ownValue(s,level,target);
  const off=level!=='group'&&s.key!=='download'&&!effective(setting('download'),c,level).value;
  const allowed=role==='hq'||(level==='centre'&&['brand','ops'].includes(role)&&canEdit(s));
  const editable=allowed&&(s.key==='expiry'?level==='group':level!=='group')&&!record.locked&&!off;
  return {members,own,off,record,editable};
}
function mediaSource(e,c){
  if(e.source==='group')return 'Group · HQ only';
  if(e.source==='centre')return 'Centre exception';
  return (e.locked?'Locked by ':'From ')+c.country;
}
function mediaValue(s,e,off){
  const text=s.key==='expiry'?e.value+' days':show(s,e.value);
  return off?'<span class="paused">Inactive · downloads off</span><small>Saved · '+esc(text)+'</small>':
    '<strong class="'+(s.type==='bool'?(e.value?'enabled':'disabled-value'):'')+'">'+esc(text)+'</strong>';
}
function mediaOrganization(){
  const current=centre(preview);
  const members=scopeMembers('country',current.country);
  const select=(id,values,chosen)=>'<select id="'+id+'">'+values.map(v=>'<option value="'+esc(v)+'" '+(v===chosen?'selected':'')+'>'+esc(v||'All brands')+'</option>').join('')+'</select>';
  const node=(level,target,caption,mark)=>'<button data-action="scope" data-id="'+esc(level+':'+target)+'" aria-current="'+(level===scope&&target===here())+'"><span class="monogram '+mark+'">'+mark+'</span><span>'+esc(target)+'<small>'+caption+'</small></span></button>';
  const options=role==='hq'?'<label class="field">Country'+select('media-country',targets('country'),current.country)+'</label>'+
    node('country',current.country,'Country policy',current.country==='Singapore'?'SG':'MY'):'<h2>'+esc(current.country)+'</h2>';
  const brands=[...new Set(members.map(c=>c.brand))];
  const visible=members.filter(c=>!mediaBrand||mediaBrand===c.brand);
  return '<aside class="panel org media-org">'+options+'<h3>Centres · '+visible.length+'</h3>'+
    (brands.length>1?'<label class="field">Filter by brand'+select('media-brand',['',...brands],mediaBrand)+'</label>':'')+
    visible.map(c=>node('centre',c.name,mediaKeys.some(k=>ownValue(setting(k),'centre',c.name))?'Centre exception':'Follows country',c.brand==='Agape'?'AG':'SW')).join('')+'</aside>';
}
function mediaView(){
  const c=centre(preview),country=scope==='country',all=scopeMembers('country',c.country);
  const visible=all.filter(x=>!mediaBrand||x.brand===mediaBrand);
  const rows=mediaKeys.map(setting).filter(s=>[s.name,s.note,s.used].join(' ').toLowerCase().includes(q.trim().toLowerCase())).map(s=>{
    const {record:e,off,own,editable}=context(s,scope,here());
    const expiry=s.key==='expiry';
    const change=expiry?country&&role==='hq':editable&&(!own||country);
    const actions=[['Value by centre','open',s.key],change&&[expiry?'Change group expiry':'Change value','quick',s.key],
      editable&&own&&!country&&['Remove override','quick-reset',s.key,true]];
    const source=country&&!expiry?'Country policy':mediaSource(e,c);
    return '<tr><td><strong>'+esc(s.name)+'</strong> '+(s.key==='watermark'?'<span class="badge pending">Pending BBA confirmation</span>':'')+
      '<small>'+esc(s.note)+'</small></td><td>'+mediaValue(s,e,off)+'</td><td>'+esc(source)+
      (e.locked&&own?'<small>Centre exception retained</small>':'')+'</td><td>'+rowMenu(s.name,actions)+'</td></tr>';
  }).join('');
  const effectiveRows=visible.map(x=>'<tr><td>'+btn(x.name,'scope','centre:'+x.name,'quiet')+'</td>'+
    mediaKeys.map(setting).map(s=>{
      const e=effective(s,x);
      return '<td>'+mediaValue(s,e,inactive(s,x))+'<small>'+esc(mediaSource(e,x))+'</small></td>';
    }).join('')+'</tr>').join('');
  const policy=policyRows('Media sharing');
  const desc=country?'Applies to all '+all.length+' centres in '+c.country+', including centres hidden by filters.':
    role==='cd'?'View only. Contact HQ to request changes.':'This centre can turn off downloads or require a watermark within the country policy.';
  return '<div class="workspace-tree">'+mediaOrganization()+'<div style="min-width:0"><section class="panel"><div class="filters">'+
    '<div class="scope-title"><small>'+(country?'COUNTRY POLICY':'CENTRE · '+esc(c.country))+'</small><h2>'+esc(here())+'</h2><small class="media-help">'+esc(desc)+'</small></div>'+
    '<label>Search media<input type="search" id="q" value="'+esc(q)+'" placeholder="Search media settings…"></label></div>'+
    '<div class="scroll media-table"><table><thead><tr><th>Setting</th><th>Value</th><th>Source</th><th>Actions</th></tr></thead><tbody>'+
    (rows||policy?rows:'<tr><td colspan="4">No matching settings.</td></tr>')+'</tbody></table></div>'+policy+'</section>'+
    '<section class="panel"><div class="panel-head"><h2>Effective values by centre</h2><small>'+visible.length+' visible · '+esc(c.country)+'</small></div>'+
    '<div class="scroll"><table><thead><tr><th>Centre</th><th>Download</th><th>Watermark</th><th>Link expiry</th></tr></thead><tbody>'+effectiveRows+'</tbody></table></div></section></div></div>';
}

function mediaImpact(s,d,next){
  const members=scopeMembers(d.level,d.target);
  const changed=members.filter(c=>!inactive(s,c)&&effective(s,c).value!==effective(s,c,'centre',next).value);
  const count=changed.length;
  const summary=s.key==='expiry'?'New links only. Existing expiry dates stay unchanged.':
    'Demo impact · '+(count*7)+' downloadable photos · '+changed.filter(c=>!db.retiredDemoLinks?.includes(c.name)).length+' active links';
  const warning=count&&s.key==='download'&&!d.value&&!d.remove?'<small>Links lose access immediately. Restoring downloads does not reactivate old links.</small>':'';
  const brands=[...new Set(members.map(c=>c.brand))];
  const logos=s.key==='watermark'&&d.value&&!d.remove?'<div class="row">'+brands.map(b=>{
    const mark=b==='Agape'?'AG':'SW';
    return '<div class="watermark-sample" aria-label="'+esc(b)+'"><b class="monogram '+mark+'">'+mark+'</b></div>';
  }).join('')+
    '<small>Brand profile logo on downloaded copies only.<br>Position pending BBA confirmation.</small></div>':'';
  return logos+'<p><strong>'+count+' of '+members.length+' centres change</strong><small>'+summary+'</small>'+warning+'</p>';
}
