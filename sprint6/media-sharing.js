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
let mediaQuery='',mediaTab='overview';
const collapsedCountries=new Set();
function resetMediaView(){
  mediaQuery=mediaBrand='';
  mediaTab='overview';
  collapsedCountries.clear();
}
function mediaIcon(type){
  const path={
    country:'M4 21h16M6 21V3h12v18M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M11 21v-3h2v3',
    centre:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    search:'M21 21l-5-5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
    arrow:'M5 9l7 7 7-7',edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path[type]}"/></svg>`;
}
function mediaOrganization(){
  const query=mediaQuery.trim().toLowerCase();
  const named=(level,target)=>`<button class="media-node" data-action="scope" data-id="${esc(level+':'+target)}" aria-current="${level===scope&&target===here()}">${mediaIcon(level)}<span>${esc(target)}</span></button>`;
  const countries=targets('country').map(country=>{
    const members=scopeMembers('country',country).filter(c=>
      (!mediaBrand||mediaBrand===c.brand)&&[c.name,c.country,c.brand].some(v=>v.toLowerCase().includes(query)));
    if(!members.length)return '';
    const open=!collapsedCountries.has(country);
    const label=role==='hq'?named('country',country):`<span class="media-node">${mediaIcon('country')}${esc(country)}</span>`;
    return `<div class="media-branch"><div class="media-parent">
      <button class="media-expand" data-action="media-expand" data-id="${esc(country)}" aria-label="${open?'Collapse':'Expand'} ${esc(country)}" aria-expanded="${open}">${mediaIcon('arrow')}</button>
      ${label}<span class="media-count">${members.length}</span></div>
      ${open?members.map(c=>named('centre',c.name)).join(''):''}</div>`;
  }).join('');
  const filters=new Set(me().centres.map(name=>centre(name).brand));
  return `<aside class="media-org">
    <div class="media-meta">Organization</div><h3>Country & centre hierarchy</h3>
    <label class="media-search"><input id="media-query" type="search" aria-label="Search organization" placeholder="Search organization" value="${esc(mediaQuery)}">${mediaIcon('search')}</label>
    ${filters.size>1?`<select id="media-brand" aria-label="Filter by brand"><option value="">All brands</option>${[...filters].map(b=>`<option ${mediaBrand===b?'selected':''}>${esc(b)}</option>`).join('')}</select>`:''}
    ${countries||'<small>No matching centres.</small>'}
    ${mediaBrand||query?btn('Clear filters','media-clear','','quiet'):''}
  </aside>`;
}

function mediaActions(s){
  const {own,editable}=context(s,scope,here());
  const country=scope==='country',expiry=s.key==='expiry';
  if(expiry)return country&&role==='hq'?['Change group expiry','quick',s.key]:null;
  if(!editable)return null;
  return own&&!country?['Remove override','quick-reset',s.key,true]:['Change value','quick',s.key];
}
function editMediaMenu(){
  const links=mediaKeys.map(setting).map(s=>{
    const action=mediaActions(s);
    if(!action)return '';
    const name=s.key==='expiry'?'Group link expiry':s.key==='watermark'?'Watermark':'Photo downloads';
    return btn((action[3]?'Remove override · ':'')+name,action[1],s.key);
  }).join('');
  return links?`<details class="menu media-edit"><summary>${mediaIcon('edit')} Edit settings</summary><div class="options">${links}</div></details>`:'';
}
function mediaCardRow(key,c){
  const s=setting(key);
  if(![s.name,s.note,s.used].join(' ').toLowerCase().includes(q.trim().toLowerCase()))return '';
  const {record:e,off,own}=context(s,scope,here());
  const source=scope==='country'&&key!=='expiry'?'Country policy':mediaSource(e,c);
  const label={download:'Parents can download photos',watermark:'Watermark on downloaded photos',expiry:'Download link expiry'}[key];
  return `<div class="media-field">
    <div><span>${label}</span><small>${esc(source)}${e.locked&&own?' · Exception retained':''}</small></div>
    <div>${mediaValue(s,e,off)}</div>
    ${rowMenu(s.name,[['Value by centre','open',s.key],mediaActions(s)])}
  </div>`;
}
function mediaOverview(c,members){
  const download=mediaCardRow('download',c)+mediaCardRow('expiry',c);
  const watermark=mediaCardRow('watermark',c);
  const consent=policyRows('Media sharing')?`<div class="media-field media-consent"><div>Media consent<small>Do not photograph or share images of children without consent.</small></div><span>Always required</span></div>`:'';
  const card=(title,content,note)=>content?`<section class="media-card"><h3>${title}</h3>${content}${note}</section>`:'';
  const current=scope==='centre';
  const visible=current?[c]:members.filter(x=>!mediaBrand||x.brand===mediaBrand);
  const effectiveRows=visible.map(x=>`<tr><td>${current?esc(x.name):btn(x.name,'scope','centre:'+x.name,'quiet')}</td>`+
    mediaKeys.map(setting).map(s=>{
      const e=effective(s,x);
      return '<td>'+mediaValue(s,e,inactive(s,x))+'<small>'+esc(mediaSource(e,x))+'</small></td>';
    }).join('')+'</tr>').join('');
  return `<div class="media-table">
    ${card('Photo downloads',download,'<small>Expiry applies to new links across all countries.</small>')}
    ${card('Photo protection',watermark+consent,watermark?'<small>Brand logo on downloaded copies only. <span class="badge pending">Pending BBA confirmation</span></small>':'')}
    ${download||watermark||consent?'':'<small>No matching settings.</small>'}
  </div>
  <section class="media-card media-effective"><h3>Effective values${current?'':' by centre'}</h3>
    <small>${current?'What parents can use at this centre after inheritance.':'Showing '+visible.length+' of '+members.length+' centres in '+esc(c.country)+'. Select a centre to view its settings.'}</small>
    <div class="scroll"><table><thead><tr><th>Centre</th><th>Download</th><th>Watermark</th><th>Link expiry</th></tr></thead><tbody>${effectiveRows}</tbody></table></div>
  </section>`;
}
function mediaActivity(members){
  const scopes=new Set(['Group · All countries','Country · '+members[0].country]);
  if(scope==='country')members.forEach(c=>scopes.add('Centre · '+c.name));
  else scopes.add('Centre · '+here());
  const events=db.history.filter(h=>visibleHistory(h)&&scopes.has(h.scope)&&mediaKeys.some(k=>setting(k).name===h.setting));
  return historyTable(events,'Media changes');
}
function mediaView(){
  const c=centre(preview),country=scope==='country',all=scopeMembers('country',c.country);
  const exception=!country&&mediaKeys.some(k=>ownValue(setting(k),'centre',c.name));
  const badge=country?'Country policy':exception?'Centre exception':'Inherited';
  const desc=country?'Country policy applies to all '+all.length+' centres, including centres hidden by filters.':
    [c.country,c.brand,role==='cd'?'View only':''].filter(Boolean).map(esc).join(' · ');
  return `<div class="media-workspace">${mediaOrganization()}
    <section class="media-main">
      <div class="media-heading"><div><div class="media-meta">${country?'Country':'Centre'}</div>
        <h2>${esc(here())}<span class="${exception?'exception':''}">${badge}</span></h2><small>${desc}</small></div>${editMediaMenu()}</div>
      <div class="media-content"><div class="media-nav"><nav class="tabs" aria-label="Media sharing">
        ${['overview','activity'].map(t=>btn(t==='overview'?'Overview':'Activity','media-tab',t,mediaTab===t?'active':'',' aria-pressed="'+(mediaTab===t)+'"')).join('')}
      </nav>${mediaTab==='overview'?`<label class="media-search"><input type="search" aria-label="Search media settings" id="q" value="${esc(q)}" placeholder="Search media settings">${mediaIcon('search')}</label>`:''}</div>
      ${mediaTab==='overview'?mediaOverview(c,all):mediaActivity(all)}
      </div>
    </section></div>`;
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
