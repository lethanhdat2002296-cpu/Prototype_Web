// Media policy is scoped to a country and its centres. Brand limits access and supplies logos.
const mediaKeys = ['download','watermark','expiry'];
const isMedia = s => mediaKeys.includes(s.key);
const mediaDefault = s => ({value:s.def,by:'System default',at:'',source:'default'});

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
  // Older versions keyed brand overrides by name alone. Split them before
  // editing so removing one country's override cannot change another country.
  for(const s of SETTINGS.filter(s=>!isMedia(s))){
    const values=data.values[s.key];
    if(!values)continue;
    for(const brand of new Set(CENTRES.map(c=>c.brand))){
      const legacy='brand:'+brand;
      if(!values[legacy])continue;
      for(const c of CENTRES.filter(c=>c.brand===brand))values['brand:'+brandName(c)]??=clone(values[legacy]);
      delete values[legacy];
    }
  }
  for(const h of data.history||[]){
    if(h.setting==='Download link expiry (days)')h.setting=SETTINGS.find(s=>s.key==='expiry').name;
  }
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
  if(s.key==='expiry'){
    const own=level==='centre'&&values['centre:'+c.name];
    return own?{...own,source:'centre'}:{...mediaDefault(s),...values['group:All countries'],source:'group'};
  }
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
  const off=s.key==='watermark'&&!effective(setting('download'),c,level).value;
  const allowed=role==='hq'||(level==='centre'&&['brand','ops'].includes(role)&&canEdit(s));
  const editable=allowed&&(s.key==='expiry'?role==='hq'&&level!=='country':level!=='group')&&!record.locked&&!off;
  return {members,own,off,record,editable};
}
function mediaSource(e,c){
  if(e.source==='group')return 'Group · HQ only';
  if(e.source==='centre')return 'Centre exception';
  return (e.locked?'Locked by ':'From ')+c.country;
}
function mediaValue(s,e,off){
  const text=s.key==='expiry'?e.value+(e.value===1?' day':' days'):show(s,e.value);
  return off?'<span class="paused">Inactive · downloads off</span><small>Saved · '+esc(text)+'</small>':
    '<strong class="'+(s.type==='bool'?(e.value?'enabled':'disabled-value'):'')+'">'+esc(text)+'</strong>';
}
function mediaActions(s){
  const {own,editable}=context(s,scope,here());
  const country=scope==='country',expiry=s.key==='expiry';
  if(expiry)return country&&role==='hq'?['Change group expiry','quick',s.key]:null;
  if(!editable)return null;
  return own&&!country?['Remove override','quick-reset',s.key,true]:['Change value','quick',s.key];
}
function mediaImpact(s,d,next){
  const members=scopeMembers(d.level,d.target);
  const changed=members.filter(c=>!inactive(s,c)&&effective(s,c).value!==effective(s,c,'centre',next).value);
  const count=changed.length;
  const summary=s.key==='expiry'?'New links only. Existing expiry dates stay unchanged.':
    'Demo impact · '+(count*7)+' downloadable photos · '+changed.filter(c=>!db.retiredDemoLinks?.includes(c.name)).length+' active photo download links';
  const warning=count&&s.key==='download'&&!d.value&&!d.remove?'<small>Photo download links lose access immediately. Restoring downloads does not reactivate old links.</small>':'';
  const brands=[...new Set(members.map(c=>c.brand))];
  const logos=s.key==='watermark'&&d.value&&!d.remove?'<div class="row">'+brands.map(b=>{
    const mark=b==='Agape'?'AG':'SW';
    return '<div class="watermark-sample" aria-label="'+esc(b)+'"><b class="monogram '+mark+'">'+mark+'</b></div>';
  }).join('')+
    '<small>Brand profile logo on downloaded copies only.<br>Position pending BBA confirmation.</small></div>':'';
  return logos+'<p><strong>'+count+' of '+members.length+' centres change</strong><small>'+summary+'</small>'+warning+'</p>';
}
