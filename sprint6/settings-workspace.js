// Shared organization picker and overview for the five Communication settings tabs.
let orgQuery='',brandFilter='',sectionTab='overview';
const collapsedBranches=new Set();
function resetWorkspace(){
  orgQuery=brandFilter='';
  sectionTab='overview';
  collapsedBranches.clear();
}
function workspaceIcon(type){
  const path={
    country:'M4 21h16M6 21V3h12v18M9 7h1m4 0h1M9 11h1m4 0h1M9 15h1m4 0h1M11 21v-3h2v3',
    brand:'M9 3h6v5H9zM12 8v5M5 17v-4h14v4M2 17h6v4H2zM16 17h6v4h-6z',
    cluster:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    centre:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    search:'M21 21l-5-5M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0',
    arrow:'M5 9l7 7 7-7',edit:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4'
  };
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path[type]}"/></svg>`;
}
function organization(){
  const query=orgQuery.trim().toLowerCase();
  const media=group===0;
  const named=(level,target,name=target)=>{
    const label=workspaceIcon(level)+'<span>'+esc(name)+'</span>';
    if(!me().levels.includes(level))return '<span class="media-node">'+label+'</span>';
    return `<button class="media-node" data-action="scope" data-id="${esc(level+':'+target)}" aria-current="${level===scope&&target===here()}">${label}</button>`;
  };
  const branch=(level,id,name,size,children)=>{
    const open=!collapsedBranches.has(id);
    return `<div class="media-branch"><div class="media-parent">
      <button class="media-expand" data-action="media-expand" data-id="${esc(id)}" aria-label="${open?'Collapse':'Expand'} ${esc(id)}" aria-expanded="${open}">${workspaceIcon('arrow')}</button>
      ${named(level,id,name)}<span class="media-count">${size}</span></div>
      ${open?children:''}</div>`;
  };
  const visible=me().centres.map(centre).filter(c=>
    (!brandFilter||brandFilter===c.brand)&&[c.name,c.country,c.brand,media?'':c.cluster].some(v=>v.toLowerCase().includes(query)));
  const leaves=members=>members.map(c=>named('centre',c.name)).join('');
  const countries=targets('country').map(country=>{
    const members=visible.filter(c=>c.country===country);
    if(!members.length)return '';
    const children=media?leaves(members):[...new Set(members.map(c=>c.brand))].map(brand=>{
      const offices=members.filter(c=>c.brand===brand);
      return branch('brand',brandName(offices[0]),brand,offices.length,leaves(offices));
    }).join('');
    return branch('country',country,country,members.length,children);
  }).join('');
  const clusters=!media&&me().levels.includes('cluster')?targets('cluster')
    .filter(name=>visible.some(c=>c.cluster===name)).map(name=>named('cluster',name)).join(''):'';
  const filters=new Set(me().centres.map(name=>centre(name).brand));
  return `<aside class="media-org">
    <div class="media-meta">Organization</div><h3>${media?'Country & centre hierarchy':'Organization hierarchy'}</h3>
    <label class="media-search"><input id="media-query" type="search" aria-label="Search organization" placeholder="Search organization" value="${esc(orgQuery)}">${workspaceIcon('search')}</label>
    ${filters.size>1?`<select id="media-brand" aria-label="Filter by brand"><option value="">All brands</option>${[...filters].map(b=>`<option ${brandFilter===b?'selected':''}>${esc(b)}</option>`).join('')}</select>`:''}
    ${countries||'<small>No matching centres.</small>'}
    ${clusters?'<div class="cluster-list"><h3>Clusters across brands</h3>'+clusters+'</div>':''}
    ${brandFilter||query?btn('Clear filters','media-clear','','quiet'):''}
  </aside>`;
}

// A card groups related controls. Fixed policies have no edit actions.
const settingCards={
  media:[
    ['Photo downloads',['download'],''],
    ['Photo protection',['watermark','consent'],''],
    ['Link sharing',['expiry'],'Applies to new post, share and download links.']
  ],
  limits:[
    ['Class updates',['video_cu'],'Class updates support photos and videos only.'],
    ['Message attachments',['att_mb','att_video'],'These limits apply to each attachment.']
  ],
  interactions:[
    ['Parent reactions',['reactions','hearts'],''],
    ['Parent comments',['comments'],'']
  ],
  notifications:[
    ['New guardians',['groups'],'Guardians can change push preferences later. Messages remain in the notification centre.'],
    ['School Admin',['sa_alert'],'Choose a centre to change this alert. The default is on in Malaysia and off in Singapore.']
  ],
  hours:[
    ['Working schedule',['hours'],'Notifications outside these hours wait until the next working period.'],
    ['Messages',['autoreply'],'Parents who message outside operating hours receive the selected reply.']
  ]
};
const policies={
  consent:['Media consent','Always required','Do not photograph or share images of children without consent.'],
  hearts:['Available reactions','Heart only','Parents can send a heart when reactions are on.'],
  comments:['Comments on class updates','Always off','Parents cannot comment under a class update.']
};
const fieldLabels={
  download:'Parents can download photos',watermark:'Watermark on downloaded photos',expiry:'Link expiry',
  video_cu:'Maximum video length',att_video:'Maximum video length',att_mb:'Maximum file size',
  reactions:'Reactions on class updates',groups:'Default notification groups',
  sa_alert:'Alert when a teacher messages a parent',hours:'Operating hours',autoreply:'Out-of-hours auto-reply'
};
const columnLabels={
  download:'Download',watermark:'Watermark',expiry:'Link expiry',video_cu:'Class video',att_video:'Message video',att_mb:'File size',
  reactions:'Reactions',groups:'Notification groups',sa_alert:'School Admin alert',hours:'Operating hours',autoreply:'Auto-reply'
};
const editLabels={
  download:'Photo downloads',expiry:'Group link expiry',watermark:'Watermark',video_cu:'Class video length',
  att_video:'Message video length',att_mb:'Message file size',sa_alert:'School Admin alert',groups:'Notification groups'
};
function settingActions(s){
  if(isMedia(s)&&!(s.key==='expiry'&&scope==='centre'))return [mediaActions(s)];
  const ctx=context(s,scope,here());
  if(!ctx.editable)return [];
  return [['Change value','quick',s.key],ctx.own&&['Remove override','quick-reset',s.key,true]];
}
function editMenu(settings){
  const links=settings.map(s=>{
    const action=settingActions(s)[0];
    if(!action)return '';
    const label=s.key==='expiry'&&scope==='centre'?'Centre link expiry':editLabels[s.key]||fieldLabels[s.key];
    return btn((action[3]?'Remove override · ':'')+label,action[1],s.key);
  }).join('');
  return links?`<details class="menu media-edit"><summary>${workspaceIcon('edit')} Edit settings</summary><div class="options">${links}</div></details>`:'';
}
function displayValue(s,e,off){
  if(isMedia(s)||s.type==='bool')return mediaValue(s,e,off);
  if(s.type==='groups')return e.value.length?'<div class="group-labels">'+e.value.map(x=>'<span>'+esc(x)+'</span>').join('')+'</div>':'None';
  if(s.type==='hours'){
    const {start,end}=e.value;
    return '<strong>'+esc(start+' – '+end)+'</strong><small>'+esc(workDays(e.value.days))+'</small>';
  }
  const unit=s.key==='att_mb'?' MB':s.type==='number'?(Number(e.value)===1?' min':' mins'):'';
  return '<strong>'+esc(show(s,e.value)+unit)+'</strong>';
}
function matchesSetting(text){
  return text.toLowerCase().includes(q.trim().toLowerCase());
}
function fieldMatches(key,title){
  if(policies[key])return matchesSetting([title,...policies[key]].join(' '));
  const s=setting(key);
  return matchesSetting([title,fieldLabels[key],s.name,s.note,s.used].join(' '));
}
function searchOtherTabs(){
  if(!q.trim())return '';
  const links=sections.map((name,i)=>{
    if(i===group)return '';
    const match=settingCards[pages[i]].some(([title,keys])=>keys.some(k=>fieldMatches(k,title)));
    return match?btn(name,'search-group',String(i),'quiet'):'';
  }).join('');
  return links?'<div class="row other-matches">Matches in other tabs '+links+'</div>':'';
}
function settingField(key,c,title){
  if(!fieldMatches(key,title))return '';
  if(policies[key]){
    const [name,value,note]=policies[key];
    return `<div class="media-field media-consent"><div>${name}<small>${note}</small></div><span>${value}</span></div>`;
  }
  const s=setting(key);
  const {record:e,off,own,mixed,editable}=context(s,scope,here());
  const source=isMedia(s)?(scope==='country'&&key!=='expiry'?'Country policy':mediaSource(e,c)):
    mixed?'Multiple sources':own&&!e.locked?'Set at this '+labelFor(scope).toLowerCase():sourceLabel(e,c);
  const info=[source];
  if(e.locked&&own&&e.source!==scope)info.push('Override retained');
  if(!editable&&!isMedia(s)&&!e.locked)info.push(s.centreOnly&&scope!=='centre'?'Centre only':'View only');
  const long=['groups','hours','select'].includes(s.type);
  return `<div class="media-field${long?' field-stacked':''}">
    <div><span>${fieldLabels[key]}</span><small>${esc(info.join(' · '))}</small></div>
    <div>${mixed?'Varies by centre':displayValue(s,e,off)}</div>
    ${rowMenu(s.name,[['Value by centre','open',s.key],...settingActions(s)])}
  </div>`;
}
function overview(c,members,settings){
  const cards=settingCards[pages[group]].map(([title,keys,note])=>{
    const fields=keys.map(k=>settingField(k,c,title));
    const content=fields.join('');
    if(!content)return '';
    const watermark=keys.includes('watermark')&&fields[keys.indexOf('watermark')];
    const foot=watermark?'<small>Brand logo on downloaded copies only. <span class="badge pending">Pending BBA confirmation</span></small>':note?'<small>'+note+'</small>':'';
    return `<section class="media-card"><h3>${title}</h3>${content}${foot}</section>`;
  }).join('');
  const current=scope==='centre';
  const visible=current?members:members.filter(x=>!brandFilter||x.brand===brandFilter);
  const effectiveRows=visible.map(x=>`<tr><td>${current?esc(x.name):btn(x.name,'scope','centre:'+x.name,'quiet')}</td>`+
    settings.map(s=>{
      const e=effective(s,x);
      return '<td>'+displayValue(s,e,inactive(s,x))+'<small>'+esc(isMedia(s)?mediaSource(e,x):sourceLabel(e,x))+'</small></td>';
    }).join('')+'</tr>').join('');
  const summary=current?'Settings in effect at this centre after inheritance.':
    'Showing '+visible.length+' of '+members.length+' centres in '+esc(here())+'. Select a centre to view its settings.';
  return `<div class="media-table">${cards||'<small>No matching settings.</small>'}</div>
  ${searchOtherTabs()}
  <section class="media-card media-effective"><h3>Effective values${current?'':' by centre'}</h3>
    <small>${summary}</small>
    <div class="scroll"><table><thead><tr><th>Centre</th>${settings.map(s=>'<th>'+columnLabels[s.key]+'</th>').join('')}</tr></thead>
    <tbody>${effectiveRows||'<tr><td colspan="'+(settings.length+1)+'">No centres match this brand filter.</td></tr>'}</tbody></table></div>
  </section>`;
}

function activity(members,settings){
  const scopes=new Set();
  if(group===0)scopes.add('Group · All countries');
  const levels=group===0?['country','centre']:LEVELS.map(([level])=>level);
  for(const c of members){
    for(const level of levels)scopes.add(labelFor(level)+' · '+scopeTarget(level,c));
  }
  const events=db.history.filter(h=>visibleHistory(h)&&scopes.has(h.scope)&&settings.some(s=>s.name===h.setting));
  return historyTable(events,sections[group]+' changes');
}
function settingsWorkspace(){
  const c=centre(preview),members=scopeMembers(scope,here()),country=scope==='country';
  const settings=settingCards[pages[group]].flatMap(([,keys])=>keys).map(setting).filter(Boolean);
  const exception=!country&&settings.some(s=>ownValue(s,scope,here()));
  const badge=country?'Country policy':exception?labelFor(scope)+' exception':'Inherited';
  const menu=editMenu(settings);
  const count=members.length;
  const desc=scope==='centre'?[c.country,c.brand,group!==0?c.cluster:''].filter(Boolean).join(' · '):
    labelFor(scope)+' policy covers '+count+(count===1?' centre':' centres')+', including centres hidden by filters.';
  const search=group===0?'Search media settings':'Search settings';
  return `<div class="media-workspace">${organization()}
    <section class="media-main">
      <div class="media-heading"><div><div class="media-meta">${labelFor(scope)}</div>
        <h2>${esc(here())}<span class="${exception?'exception':''}">${badge}</span></h2><small>${esc(desc)}${menu?'':' · View only'}</small></div>${menu}</div>
      <div class="media-content"><div class="media-nav"><nav class="tabs" aria-label="${sections[group]}">
        ${['overview','activity'].map(t=>btn(t==='overview'?'Overview':'Activity','media-tab',t,sectionTab===t?'active':'',' aria-pressed="'+(sectionTab===t)+'"')).join('')}
      </nav>${sectionTab==='overview'?`<label class="media-search"><input type="search" aria-label="${search}" id="q" value="${esc(q)}" placeholder="${search}">${workspaceIcon('search')}</label>`:''}</div>
      ${sectionTab==='overview'?overview(c,members,settings):activity(members,settings)}
      </div>
    </section></div>`;
}
