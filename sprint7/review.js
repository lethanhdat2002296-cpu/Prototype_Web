'use strict';
const posts7=window.ClassPosts,WAITING='Waiting for review';
// The learning domains are those of the published checklist templates of the centre, for the current year.
const centreDomains=(rooms=posts7.fans)=>posts7.domainsFor(rooms);
const managesTags=()=>['hqadmin','curriculum'].includes(role),seesTags=()=>managesTags()||role==='view';
const reviewer=()=>['cd','delegate'].includes(role),teacherName=()=>({priya:posts7.teacher,mei:posts7.co})[role]||'';
const teacherClasses=()=>role==='priya'?posts7.fans:[posts7.fans[0]];
const noConsent=(d,n)=>d.denied.includes(n)||d.removed.includes(n);
const newestFirst=(a,b)=>stamp(b.at).localeCompare(stamp(a.at));
const processed=q=>{closeAll();render();toast('This update has already been processed. · '+(q?.status||''))};
// The first step in the history is the moment the teacher sent the post.
const createdAt=p=>p.log.at(-1)?.at||p.at;
const roomsText=p=>posts7.rooms(p).join(', ');
// Teachers write for their own classes and manage their own updates. The Centre Director manages every update of the centre,
// but an update that was sent back is the teacher's to correct. Delegated reviewers can author posts.
const canWrite=()=>!!teacherName()||reviewer();
// A Centre Director or Senior Teacher can also be the author, and then corrects the own update that was sent back.
const authorName=()=>teacherName()||roleName().split(' · ')[0];
const canEditPost=p=>p.status==='Sent back'?canWrite()&&p.author===authorName():p.status===WAITING&&(teacherName()?p.author===teacherName():reviewer());
const canDeletePost=p=>teacherName()?p.author===teacherName():role==='cd';
const postAudit=(p,action,info='')=>p.log.unshift({at:now(),by:teacherName()||roleName(),action,info});
window.openUpdateView=view=>{
 if(page!=='moderation')return;
 tab=view==='gallery'&&!teacherName()?'gallery':view==='tags'&&seesTags()?'tags':'all';filters={};pageNo=1;sorted={i:-1,dir:1};render()
};
function reviewPage(){
 const P=posts7,d=P.read(),teacher=teacherName();
 if(role==='expired'){act=()=>{};main.innerHTML=title('Class updates',centreSG)+note('Your permission to review class updates has expired.',true);return}
 if(!localStorage.getItem(P.key))P.write(d);
 tab=teacher?'all':tab==='gallery'||tab==='schedule'||tab==='archive'||tab==='tags'&&seesTags()?tab:'all';
 if(window!==parent&&parent.document?.querySelectorAll)for(const button of parent.document.querySelectorAll('[data-s6nav="moderation"]')){
  const view=button.hasAttribute('data-gallery')?'gallery':button.hasAttribute('data-tags')?'tags':'all';
  // The sidebar sets hidden for every screen, so the role uses its own switch.
  button.style.display=view==='gallery'&&teacher||view==='tags'&&!seesTags()?'none':'';
  button.classList.toggle('active',view===(['archive','schedule'].includes(tab)?'gallery':tab))
 }
 if(tab==='tags')return tagPage(d);
 const nav=tab==='all'?'':tabs([['gallery','Gallery'],['schedule','Photo removal schedule'],['archive','Photo removal history']]);
 const names={schedule:'Photo removal schedule',gallery:'Gallery',archive:'Photo retention'};
 const top=nav+title(names[tab]||'Class updates',centreSG,'<a target="_blank" rel="noopener" href="/parents.html?doc=mobi-235">Open Teacher App ↗</a>'+(tab==='all'&&canWrite()?primary('＋ New update','new'):''));
 const visible=d.posts.filter(p=>!teacher||P.rooms(p).some(c=>teacherClasses().includes(c)));
 const rows=visible.slice().sort(newestFirst).filter(p=>
  (!filters.cls||P.rooms(p).includes(filters.cls))&&match('author',p.author)&&match('status',p.status)&&
  search([p.caption,p.content,p.author,...P.tagged(p)].join(' ')));
 const updates=()=>list('All updates',['Post content','Class','Posted by','Created on','Updated','Media','Children','Status','Actions'],
  rows.map(p=>[btn(p.caption||'View update','show',p.id,'link',RAW)+(p.content?'<div style="max-width:44ch;white-space:normal;overflow-wrap:anywhere">'+own(p.content)+'</div>':''),esc(roomsText(p)),esc(p.author),timeCell(createdAt(p)),timeCell(p.at),P.live(p).length,P.tagged(p).length,pill(p.status),
   actionMenu(p.caption||p.at,p.id,[['View','show'],reviewer()&&p.status===WAITING&&['Approve','approve'],canEditPost(p)&&['Edit','rework'],canDeletePost(p)&&['Delete','remove']])]),
  filter('cls',teacher?teacherClasses():P.fans,'All classes')+
  filter('author',[...new Set(visible.map(p=>p.author))],'All teachers')+
  filter('status',[WAITING,'Posted','Sent back'],'All statuses')+btn('Clear filters','clear'));
 main.innerHTML=top+(!d.review&&tab==='all'?note('Post approval is off for this centre. New updates are posted straight away.'):'')+(tab==='schedule'?queuePage(d):tab==='archive'?retention(d):tab==='gallery'?gallery(d):updates())+
  (role==='cd'&&tab==='schedule'?demo(btn('Simulate daily run','retention')):'');
 main.onchange=null;
 P.hydrate();
 act=(a,id)=>{
  if(['impact','early','retry'].includes(a))return removalAction(a,id);
  if(a==='retention')return role==='cd'&&simulateRemoval();
  if(a==='collection')return openCollection(P.read(),id);
  if(a==='album')return albumOf(P.read(),id);
  if(a==='new')return canWrite()&&postForm(null);
  const p=P.read().posts.find(p=>p.id===id);if(!p)return;
  if(a==='approve'&&reviewer()&&p.status===WAITING)return reviewPost(p,true);
  if(a==='show')reviewPost(p,canEditPost(p));
  if(a==='rework'&&canEditPost(p))postForm(p);
  if(a==='remove'&&canDeletePost(p))deletePost(p)
 }
}
const figure=(p,x,i,extra='')=>'<figure class="tile">'+posts7.media(x)+'<b>'+esc(posts7.kids(p,x).join(', ')||'—')+'</b><small>'+esc(posts7.tags(p,x).join(' · '))+'</small><div class="bar">'+btn('Full screen','full',i,'link')+extra+'</div></figure>';
const fullScreen=b=>b.closest('figure').querySelector('img,video').requestFullscreen();
function reviewPost(p,editable){
 const P=posts7,can=reviewer()&&p.status===WAITING,drop=new Set(),id=p.id;
 const back=p.status==='Sent back'&&p.log.find(l=>l.action==='Sent back');
 // Reads the update again before saving: another reviewer may have finished first.
 function finish(sendBack,comment){
  const fresh=P.read(),q=fresh.posts.find(x=>x.id===id);
  if(!reviewer()||!q||q.status!==p.status||p.at!==q.at||JSON.stringify(q.assets)!==JSON.stringify(p.assets))return processed(q);
  if(!can)return;
  if(!sendBack&&!q.caption?.trim()&&!q.content?.trim()&&drop.size===P.live(q).length)return fail('Enter a caption or post content.');
  for(const i of drop)q.assets[i].removed=!sendBack;
  if(!sendBack){
   const bad=P.tagged(q).find(k=>noConsent(fresh,k));
   if(bad)return fail(bad+' has no media consent. Send the update back for the teacher to fix.');
   if(q.audience!=='Whole class'&&!P.all(q).length)return fail('Keep at least one tagged child.');
   for(const i of drop)postAudit(q,'Removed','Media '+(i+1))
  }
  if(!sendBack&&!q.domainNames)P.snapshotDomains(q);
  q.status=sendBack?'Sent back':'Posted';q.at=P.when();postAudit(q,q.status,comment);P.write(fresh);
  if(sendBack)notify('moderation',[({[P.teacher]:'priya',[P.co]:'mei','Centre Director':'cd','Senior Teacher':'delegate'})[q.author]].filter(Boolean),'Update sent back',(q.caption||q.cls)+' · '+comment,q.id);
  closeAll();render();toast(q.status)
 }
 const plan=()=>P.collections([{...p,assets:p.assets.filter((_,i)=>!drop.has(i))}],true).map(g=>'<span class="pill">'+esc(g.key)+' · '+g.items.length+'</span>').join('');
 const f=openForm(can?'Review update':'Class update',(back?'<div class="note warn"><b>'+own(back.info)+'</b><small>'+esc(back.by+' · '+back.at)+'</small></div>':'')+facts([['Class',roomsText(p)],['Posted by',p.author+' · '+p.at],['Status',p.status],['Post type',p.type],['Audience',p.audience],['Tagged children',P.tagged(p).join(', ')],...(p.content&&p.caption?[['Caption',p.caption]]:[]),['Post content',p.content||p.caption],['Album',p.album],...Object.entries(p.notes).filter(([k,v])=>v&&P.all(p).includes(k)).map(([k,v])=>['Private line · '+k,v])])+
 '<h3>'+(p.status==='Posted'?'Albums':'Albums after posting')+'</h3><div class="bar" data-plan>'+plan()+'</div><div class="shots">'+p.assets.map((x,i)=>figure(p,x,i,x.removed?pill('Removed'):can?btn('Remove photo','drop',i):'')).join('')+'</div>',can?'Approve':'',()=>finish(false,''),true,(can?btn('Send back','back','','danger'):'')+(editable&&canEditPost(p)?btn('Edit','rework',id):'')+btn('Parent preview','parentPreview'));
 P.hydrate();
 f.onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;const i=+b.dataset.id,kind=b.dataset.act;
  if(kind==='parentPreview'){e.stopPropagation();return parentView({...p,assets:p.assets.filter((_,i)=>!drop.has(i))})}
  if(kind==='full')fullScreen(b);
  if(kind==='drop'){
   f.querySelector('.error').textContent='';
   if(drop.has(i))drop.delete(i);else if(drop.size===P.live(p).length-1&&!p.caption?.trim()&&!p.content?.trim())return fail('Enter a caption or post content.');else drop.add(i);
   f.querySelector('[data-plan]').innerHTML=plan();b.textContent=drop.has(i)?'Undo':'Remove photo';b.closest('figure').style.opacity=drop.has(i)?.5:1}
  if(kind==='back'){e.stopPropagation();ask('Send back',field('Comment *',area('reason','','required data-required="Enter a comment so the teacher knows what to change."')),'Send back',v=>finish(true,v.reason.trim()))}
 }
}
// Parents stop seeing a deleted update at once. Who deleted what is kept with the data of the centre.
function deletePost(p){
 const P=posts7;
 ask('Delete update',facts([['Caption',p.caption],['Class',roomsText(p)],['Post type',p.type],['Status',p.status],['Media',P.live(p).length]])+note(p.status==='Posted'?'Parents can no longer see this update and its photos. This cannot be undone.':'This cannot be undone.',true),'Delete',()=>{
  const d=P.read(),q=d.posts.find(x=>x.id===p.id);
  if(!q||!canDeletePost(q)||q.at!==p.at)return processed(q);
  d.posts=d.posts.filter(x=>x.id!==p.id);(d.deleted??=[]).unshift({id:q.id,caption:q.caption,cls:roomsText(q),at:P.when(),by:teacherName()||roleName()});
  P.write(d);closeAll();render();toast('Update deleted.')
 })
}
// One form to write an update and to edit it. A sent-back update is corrected and sent again here too.
function postForm(p){
 const P=posts7,d=P.read(),isNew=!p,teacher=teacherName(),me=authorName(),mayUse=teacher?teacherClasses():P.fans;
 const draft=isNew?{id:'post-'+Date.now().toString(36),type:'Class update',status:'',caption:'',content:'',author:me,cls:'',classes:mayUse.length===1?[...mayUse]:[],children:[],album:'',audience:'Whole class',tags:[],notes:{},assets:[],at:'',log:[]}:structuredClone(p);
 const back=p?.status==='Sent back'&&p.log.find(l=>l.action==='Sent back'),first=JSON.stringify(draft);
 // Every new submission uses the centre policy. Returned posts stay in review.
 const review=!isNew||d.review;
 // A tag that is not in use any more stays on the updates that already have it.
 const known=d.activities.map(t=>t.name),used=[...new Set([...draft.tags,...P.live(draft).flatMap(y=>P.tags(draft,y))])];
 let activityTags=[...new Set([...P.activeTags(d,P.rooms(draft)),...used.filter(t=>known.includes(t))])].sort();
 let domains=[...new Set([...centreDomains(P.rooms(draft)),...used.filter(t=>!known.includes(t))])];
 const kidsHere=()=>P.rooms(draft).flatMap(c=>P.classes[c]||[]);
 const albums=()=>[...new Set(d.posts.filter(x=>P.rooms(x).some(c=>P.rooms(draft).includes(c))).map(x=>x.album).filter(Boolean).concat(draft.album||[]))];
 const box=(kind,i,value,on,off=false)=>'<label><input type="checkbox" data-'+kind+'="'+i+'" value="'+esc(value)+'"'+(on?' checked':'')+(off&&!on?' disabled':'')+'> <span '+(kind==='tag'?'':RAW)+'>'+esc(value)+'</span>'+(off?' <small>No media consent.</small>':'')+'</label>';
 const group=(name,id,cls='')=>'<div class="field '+cls+'" role="group" aria-label="'+esc(name)+'"><span>'+esc(name)+'</span><div class="checks" id="'+id+'"></div></div>';
 const f=openForm(isNew?'New update':'Edit update',(back?'<div class="note warn"><b>'+own(back.info)+'</b><small>'+esc(back.by+' · '+back.at)+'</small></div>':'')+
  (isNew?field('Post type *',sel('type',['Class update','Event update'],draft.type))+pickField('Class *','rooms','findRoom','Search classes',mayUse.map(c=>[c,c]),draft.classes):facts([['Class',roomsText(p)],['Post type',p.type],['Posted by',p.author]]))+
  '<div class="post-fields">'+field('Caption *',inp('caption',draft.caption,'text','required data-required="Enter a caption." maxlength="120"'))+'<div class="two">'+field('Audience',sel('audience',['Whole class','Tagged children only'],draft.audience))+field('Album',sel('album',[],''))+'</div><div id="new-album" hidden>'+field('New album name *',inp('newAlbum','','text','maxlength="60"'))+'</div>'+
  pickField('Learning domain','domains','findDomain','Search domains',domains.map(t=>[t,t]),draft.tags)+pickField('Activity','activities','findActivity','Search activities',activityTags.map(t=>[t,t]),draft.tags)+
  field('Post content',area('content',draft.content||''))+group('Children tagged in the post','post-kids')+'</div>'+
  '<h3 class="post-heading">Photos</h3><div class="bar"><label class="upload">＋ Choose photos<input type="file" name="file" multiple accept="image/*"></label></div><div class="shots"></div><div class="lines"></div>'+
  (isNew?'':historyBox(p)),
 !isNew&&!back?'Save':review?(back?'Resubmit':'Send for review'):'Post',v=>{
  const fresh=P.read(),q=fresh.posts.find(x=>x.id===draft.id);
  if(!isNew&&(!q||!canEditPost(q)||q.at!==p.at))return processed(q);
  draft.caption=draft.caption.trim();draft.content=(draft.content||'').trim();draft.audience=v.audience;draft.album=v.album==='+'?v.newAlbum.trim():v.album;
  if(v.album==='+'&&!draft.album)return showErrors(f,[['newAlbum','Enter a name for the album.']]);
  const next=!isNew||fresh.review?WAITING:'Posted';
  const kids=P.tagged(draft),bad=kids.find(n=>noConsent(fresh,n));
  if(bad)return fail(bad+' no longer has media consent. Remove this child to send.');
  if(draft.audience!=='Whole class'&&!P.all(draft).length)return fail('Tag at least one child.');
  draft.notes=Object.fromEntries(Object.entries(draft.notes).filter(([k,x])=>x&&kids.includes(k)));
  if(!isNew&&!back&&JSON.stringify(draft)===first)return nothingChanged();
  const tagList=x=>[...new Set([...x.tags,...P.live(x).flatMap(y=>P.tags(x,y))])].join(', '),was=p||{};
  const diff=isNew?[]:[['Caption',was.caption,draft.caption],['Post content',was.content||'',draft.content],['Audience',was.audience,draft.audience],['Album',was.album,draft.album],...(JSON.stringify(P.live(was))===JSON.stringify(P.live(draft))?[]:[['Media',P.live(was).length,P.live(draft).length]]),['Children',P.tagged(was).join(', '),kids.join(', ')],['Tags',tagList(was),tagList(draft)],...kids.map(k=>['Private line · '+k,was.notes[k]||'',draft.notes[k]||''])].filter(([k,a,b])=>k==='Media'||a!==b).map(x=>change(...x));
  if(isNew)draft.cls=draft.classes[0];if(draft.classes?.length===1)delete draft.classes;
  draft.status=next;draft.at=P.when();postAudit(draft,isNew?'Created':back?(review?'Resubmitted':'Posted'):'Edited',diff.join(' / '));
  P.snapshotDomains(draft);fresh.posts=isNew?[draft,...fresh.posts]:fresh.posts.map(x=>x.id===draft.id?draft:x);P.write(fresh);
  if(next===WAITING&&(isNew||back))notify('moderation',['cd','delegate'].filter(r=>r!==role),'Update waiting for review',draft.caption+' · '+draft.author,draft.id);
  if(isNew){filters={};pageNo=1;sorted={i:-1,dir:1}}
  closeAll();render();toast(next===WAITING&&(isNew||back)?(back?'Resubmitted':'Sent for review'):isNew||back?'Posted':'Saved')
 },true);
 const put=(id,html)=>{const el=f.querySelector(id);if(el)el.innerHTML=html};
 function lines(){put('.lines',P.tagged(draft).map(n=>field('Private line · '+n,'<input data-line="'+esc(n)+'" value="'+esc(draft.notes[n]||'')+'">')).join(''))}
 function shots(){
  const here=kidsHere(),tagsUsed=[...domains,...activityTags];
  put('.shots',draft.assets.map((x,i)=>x.removed?'':'<figure class="tile">'+P.media(x)+'<div class="checks">'+(here.map(n=>box('kid',i,n,P.kids(draft,x).includes(n),noConsent(d,n))).join('')||'<small>Choose a class to tag children.</small>')+'</div><details><summary>Tags</summary><div class="checks">'+tagsUsed.map(t=>box('tag',i,t,P.tags(draft,x).includes(t))).join('')+'</div></details><div class="bar"><label class="upload">Replace<input type="file" data-swap="'+i+'" accept="image/*"></label>'+btn('Remove','cut',i,'danger')+'</div></figure>').join(''));
  lines();P.hydrate()
 }
 function draw(){
  put('#post-kids',kidsHere().map(n=>box('pkid',0,n,draft.children.includes(n),noConsent(d,n))).join('')||'<small>Choose a class to tag children.</small>');
  const album=f.elements.album,keep=album.value||draft.album;album.innerHTML=opts([['','No album'],...albums().map(a=>[a,a,1]),['+','＋ New album']],keep);if(album.selectedIndex<0)album.value='';
  f.querySelector('#new-album').hidden=album.value!=='+';shots()
 }
 if(isNew){
  f.checks=()=>picksOf(f,'rooms').length?[]:[['findRoom',REQUIRED]];
  // A class update is for one class, so choosing another one replaces it.
  const rooms=bindPicks(f,'rooms',()=>{
   let now_=picksOf(f,'rooms');
   if(draft.type==='Class update'&&now_.length>1){now_=now_.filter(c=>!draft.classes.includes(c));rooms.fill(mayUse.map(c=>[c,c]),now_)}
   moved(now_)
  });
  f.elements.type.addEventListener('change',()=>{draft.type=f.elements.type.value;if(draft.type==='Class update'&&draft.classes.length>1){rooms.fill(mayUse.map(c=>[c,c]),draft.classes.slice(0,1));moved(draft.classes.slice(0,1))}})
 }
 // Children of a class that is no longer chosen lose their tags.
 function moved(list){
  draft.classes=list;draft.cls=list[0]||'';
  domains=centreDomains(list);activityTags=P.activeTags(d,list);
  const allowed=n=>domains.includes(n)||activityTags.includes(n);
  draft.tags=draft.tags.filter(allowed);
  for(const x of draft.assets)if(x.tags)x.tags=x.tags.filter(allowed);
  domainPicker.fill(domains.map(n=>[n,n]),draft.tags);
  activityPicker.fill(activityTags.map(n=>[n,n]),draft.tags);
  const here=kidsHere(),keep=x=>x.filter(n=>here.includes(n));draft.children=keep(draft.children);for(const x of draft.assets)if(x.children)x.children=keep(x.children);draw()
 }
 const retag=()=>{draft.tags=[...picksOf(f,'domains'),...picksOf(f,'activities')];shots()};
 const domainPicker=bindPicks(f,'domains',retag),activityPicker=bindPicks(f,'activities',retag);
 draw();
 f.onclick=e=>{const b=e.target.closest('[data-act]'),a=b?.dataset.act;
  if(a==='cut'){draft.assets.splice(+b.dataset.id,1);shots()}
 };
 f.oninput=e=>{const t=e.target;if(t.name==='caption')draft.caption=t.value;if(t.name==='content')draft.content=t.value;if(t.dataset.line)draft.notes[t.dataset.line]=t.value};
 f.onchange=async e=>{
  const t=e.target,flip=list=>t.checked?[...new Set([...list,t.value])]:list.filter(x=>x!==t.value);f.querySelector('.error').textContent='';
  if(t.type==='file'){
   const files=[...t.files],save=f.querySelector('[type=submit]');save.disabled=true;
   // A computer only chooses photos (review pin 18). Videos come from the Teacher App.
   for(const file of files)try{if(!file.type.startsWith('image/'))throw Error('Only photos can be added here.');const x=await P.upload(file);if(t.dataset.swap===undefined)draft.assets.push(x);else{const old=draft.assets[+t.dataset.swap];draft.assets[+t.dataset.swap]={...x,...(old.children&&{children:old.children}),...(old.tags&&{tags:old.tags})}}}catch(err){fail(err.message)}
   save.disabled=false;return shots()
  }
  if(t.name==='album'){f.querySelector('#new-album').hidden=t.value!=='+';return}
  if(t.dataset.pkid!==undefined){draft.children=flip(draft.children);return shots()}
  for(const [kind,key,of] of [['kid','children',P.kids],['tag','tags',P.tags]])if(t.dataset[kind]!==undefined){
   const x=draft.assets[+t.dataset[kind]];x[key]=flip(of(draft,x));if(kind==='kid')lines()
  }
 }
}
// ---- Activity tags -----------------------------------------------------------
// HQ keeps the list. Teachers and the Centre Director only choose from it when they write an update.
const tagUse=(d,name)=>d.posts.filter(p=>p.tags.includes(name)||posts7.live(p).some(x=>posts7.tags(p,x).includes(name))).length;
function tagPage(d){
 const P=posts7,brandOf=t=>t.brand||'All brands',brands=Object.values(ReportSamples.names);
 main.innerHTML=title('Activity tags','Learning · Class updates',managesTags()?primary('＋ Add tag','tag-new'):'')+list('Activity tags',['Tag','Brand','Updates','Status','Created by','Created on','Actions'],
  d.activities.filter(t=>(!filters.brand||(t.brand||'All brands')===filters.brand)&&match('status',t.status)&&search(t.name)).sort((a,b)=>a.name.localeCompare(b.name)).map(t=>[btn(t.name,'tag-view',t.id,'link'),t.brand?own(t.brand):'<span>All brands</span>',tagUse(d,t.name),pill(t.status),...createdCells(t.log),
   actionMenu(t.name,t.id,[['View','tag-view'],...(managesTags()?[['Edit','tag-edit'],[t.status==='Active'?'Stop using':'Use again','tag-toggle'],!tagUse(d,t.name)&&['Delete','tag-delete']]:[])])]),
  sel('brand',[['','Any brand'],...['All brands',...brands].map(b=>[b,b])],filters.brand||'','aria-label="Any brand" data-filter')+filter('status',['Active','Inactive'],'All statuses'));
 main.onchange=null;
 act=(a,id)=>{
  const fresh=P.read(),t=fresh.activities.find(t=>t.id===id),keep=text=>{P.write(fresh);closeAll();render();toast(text)};
  if(a==='tag-view'&&t)return openForm(t.name,facts([['Brand',brandOf(t)],['Updates',tagUse(fresh,t.name)],['Status',t.status]])+historyBox(t));
  if(!managesTags())return;
  if(a==='tag-new'||a==='tag-edit'&&t)return tagForm(t);
  if(a==='tag-toggle'&&t){
   const stop=t.status==='Active';
   return ask(stop?'Stop using tag':'Use tag again',facts([['Tag',t.name],['Updates',tagUse(fresh,t.name)]])+note(stop?'New updates cannot choose this tag. Updates that already have it keep it.':'New updates can choose this tag again.'),stop?'Stop using':'Use again',()=>{t.status=stop?'Inactive':'Active';postAudit(t,stop?'Stopped':'Used again');keep('Tag saved.')})
  }
  if(a==='tag-delete'&&t&&!tagUse(fresh,t.name))ask('Delete tag',facts([['Tag',t.name],['Brand',brandOf(t)]])+note('This cannot be undone.',true),'Delete',()=>{fresh.activities=fresh.activities.filter(x=>x!==t);keep('Tag deleted.')})
 }
}
function tagForm(old){
 const P=posts7,brands=Object.values(ReportSamples.names),brandText=b=>b||'All brands';
 openForm(old?'Edit tag':'Add tag',field('Tag name *',inp('name',old?.name||'','text','required maxlength="30"'))+field('Brand',sel('brand',[['','All brands'],...brands.map(b=>[b,b,1])],old?.brand||''))+(old?note('A new name also changes on the updates that have this tag.'):''),'Save',(v,fd,f)=>{
  const d=P.read(),t=old&&d.activities.find(t=>t.id===old.id),name=v.name.trim();if(old&&!t)return processed();
  if(!name)return showErrors(f,[['name',REQUIRED]]);
  // The same word must not be offered twice to one brand.
  if(d.activities.some(x=>x!==t&&x.name.toLowerCase()===name.toLowerCase()&&(!x.brand||!v.brand||x.brand===v.brand))||centreDomains().some(x=>x.toLowerCase()===name.toLowerCase()))return showErrors(f,[['name','This tag already exists.']]);
  const diff=t?[t.name!==name&&change('Tag',t.name,name),t.brand!==v.brand&&change('Brand',brandText(t.brand),brandText(v.brand))].filter(Boolean):[];
  if(t&&!diff.length)return nothingChanged();
  if(t){
   const swap=list=>list.map(x=>x===t.name?name:x);
   if(t.name!==name)for(const p of d.posts){p.tags=swap(p.tags);for(const x of p.assets)if(x.tags)x.tags=swap(x.tags)}
   Object.assign(t,{name,brand:v.brand});postAudit(t,'Edited',diff.join(' / '))
  }else{const item={id:'tag-'+Date.now().toString(36),name,brand:v.brand,status:'Active',log:[]};postAudit(item,'Created');d.activities.push(item)}
  P.write(d);closeAll();render();toast('Tag saved.')
 })
}
// ---- Internal gallery ------------------------------------------------------
const leftRecord=(d,child)=>d.history.find(h=>h.child===child&&['Withdrawn','Graduated'].includes(h.reason)&&h.result!=='Failed'&&!h.returned);
const photosOf=(d,child)=>d.posts.filter(p=>p.status==='Posted').flatMap(p=>posts7.live(p).filter(x=>posts7.kids(p,x).includes(child)).map(x=>({p,x})));
function openCollection(d,key){
 const group=posts7.collections(d.posts).find(g=>g.key===key);
 if(!group)return render();
 const f=openForm(group.name,'<div class="shots">'+group.items.map(({p,x},i)=>figure(p,x,i)).join('')+'</div>','',null,true);
 posts7.hydrate();f.onclick=e=>{const b=e.target.closest('[data-act=full]');if(b)fullScreen(b)}
}
function gallery(d){
 const kinds=['Child','Class','Album','Domain'],kind=filters.kind||'Child';
 const choose=sel('kind',kinds.map(k=>[k,{Child:'Albums by child',Class:'Albums by class',Album:'Class albums',Domain:'Albums by domain'}[k]]),kind,'data-filter aria-label="Album type"');
 if(kind!=='Child'){
  const groups=posts7.collections(d.posts).filter(g=>g.kind===kind&&search(g.name));
  return list('Gallery',['Album','Photos','Actions'],groups.map(g=>[btn(g.name,'collection',g.key,'link',RAW),g.items.length,actionMenu(g.name,g.key,[['View','collection']])]),choose);
 }
 const P=posts7,rows=P.fans.flatMap(c=>P.classes[c].map(n=>[c,n])).filter(([c,n])=>match('cls',c)&&search(n)).sort((a,b)=>a[1].localeCompare(b[1])).map(([c,n])=>{const h=leftRecord(d,n);return [btn(n,'album',n,'link'),esc(c),photosOf(d,n).length,h?pill(h.reason):'—',dayCell(h?.leave),dayCell(h?.cut),actionMenu(n,n,[['View','album']])]});
 return note('Original photos and tags remain available to authorised staff. Only the parent view changes.')+list('Albums by child',['Child','Class','Photos','Left the centre','Last day','Removal date','Actions'],rows,choose+filter('cls',P.fans,'All classes'))
}
function albumOf(d,child){
 const P=posts7,h=leftRecord(d,child),gone=d.removed.includes(child),items=photosOf(d,child);
 const seen=(p,x)=>!gone?'Visible to parents':P.kids(p,x).every(k=>d.removed.includes(k))?'Hidden from parents':'Tag removed for parents';
 const f=openForm(child,(h?'<div class="note warn">'+pill(h.reason)+' <span>Last day</span> · '+date(h.leave)+' · <span>Removal date</span> · '+date(h.cut)+'</div>':'')+'<div class="shots">'+items.map(({p,x},i)=>figure(p,x,i,pill(seen(p,x)))).join('')+'</div>'+(items.length?'':note('No photos yet.')),'',null,true);
 P.hydrate();f.onclick=e=>{const b=e.target.closest('[data-act=full]');if(b)fullScreen(b)}
}
function retention(d){
 return note('Original photos and tags remain available to authorised staff. Only the parent view changes.')+
 list('Photo removal history',['Run at','Child','Reason','Effective date','Retention (months)','Removal date','Untagged','Hidden','Result','By'],d.history.map(x=>[timeCell(x.at),esc(x.child),esc(x.reason)+(x.manual?'<small>'+esc(x.manual)+'</small>':''),dayCell(x.leave),x.months??'—',dayCell(x.cut),x.tags,x.hidden,pill(x.result),esc(x.by||'System')]),'',false)
}

function parentView(p){
 const P=posts7,d=P.read(),kids=[...new Set(P.rooms(p).flatMap(c=>P.classes[c]))];
 const f=ask('Parent preview',field('Child',sel('viewer',kids))+'<div data-preview></div>','',null);
 function show(){
  const child=f.elements.viewer.value,q={...p,status:'Posted'},shots=P.visible(d,q,child),panel=f.querySelector('[data-preview]');
  if(!P.showPost(d,q,child)){panel.innerHTML=note('Not visible to this family.');return}
  const db=JSON.parse(localStorage.getItem(Communication.key)||'{}');
  const at=stamp(p.status==='Posted'?p.at:P.when()).replace(/^(....)(..)(..) (.*)$/,'$1-$2-$3T$4+08:00');
  const rights=Communication.postAccess(db,{centre:centreSG,country:'Singapore',publishedAt:at,title:p.caption});
  const albums=[...new Set(shots.flatMap(x=>P.destinations(p,x,child).map(g=>g.key)))];
  panel.innerHTML='<h3 '+RAW+'>'+esc(p.caption)+'</h3><p '+RAW+'>'+esc(p.content||'')+'</p>'+
   (!d.removed.includes(child)&&P.all(q).includes(child)&&p.notes[child]?'<div class="note" '+RAW+'>'+esc(p.notes[child])+'</div>':'')+
   (shots.length?'<div class="shots">'+shots.map(x=>P.media(x)).join('')+'</div>'+facts([['Albums',albums.join(', ')],['Photo downloads',rights.downloads?'On':'Off'],['Watermark',rights.watermarked?'On':'Off']]):'');
  P.hydrate()
 }
 f.onchange=show;show()
}
function queuePage(d){
 const rows=(d.queue||[]).filter(r=>match('result',r.result)&&search(r.child)).map(r=>[
  own(r.child),esc(r.reason),dayCell(r.leave),r.months||'Immediately',dayCell(r.cut),pill(r.result),
  actionMenu(r.child,r.id||r.child,[['Removal preview','impact'],role==='cd'&&r.result==='Scheduled'&&['Remove now','early'],role==='cd'&&r.result==='Failed'&&['Retry','retry']])]);
 return note('Only parent visibility changes. Albums and staff records are kept.')+
 list('Photo removal schedule',['Child','Status','Effective date','Retention (months)','Removal date','Result','Actions'],rows,filter('result',['Scheduled','Completed','Cancelled','Failed'],'All statuses'))
}
function removalAction(a,id){
 const P=posts7,d=P.read(),r=d.queue?.find(x=>(x.id||x.child)===id);if(!r)return;
 const child=r.child;
 const stats=r.stats||P.impact(d,child),preview=facts([['Child',child],['Removal date',date(r.cut)],['Photos and videos',stats.tags+stats.hidden],['Hidden from parents',stats.hidden],['Tag removed for parents',stats.tags],['Albums',stats.albums],['Posts',stats.posts]]);
 if(a==='impact')return openForm('Removal preview',preview);
 if(role!=='cd'||r.result!==(a==='early'?'Scheduled':'Failed'))return;
 openForm(a==='early'?'Remove now':'Retry',preview+(a==='early'?field('Reason *',area('reason','','required')):''),'Confirm',v=>{
  const fresh=P.read(),entry=fresh.queue?.find(x=>(x.id||x.child)===id);
  if(!entry||entry.result!==r.result||entry.cut!==r.cut)return processed();
  P.execute(fresh,entry,P.localDay(),false,v.reason?.trim()||'Retry',roleName());
  P.write(fresh);closeAll();render()
 })
}
function simulateRemoval(){
 const P=posts7,months=P.policy('removal'),day=P.localDay();
 const f=openForm('Simulate daily run','<div class="two">'+field('Child',sel('child',P.fans.flatMap(k=>P.classes[k]),'Mia Wong'))+
 field('Status',sel('reason',['Withdrawn','Graduated','Temporary withdrawal','Transferred']))+
 field('Effective date *',inp('leave',day,'date','required'))+field('Run date *',inp('run',day,'date','required'))+
 field('Returned on',inp('returned','','date'))+'</div><div class="note" id="cut"></div><label>'+inp('error','1','checkbox')+' <span>Simulate failure</span></label>','Run',v=>{
  if(v.returned&&v.returned<v.leave)return fail('Check the return date.');
  if(v.run<v.leave)return fail('Run date must be on or after the effective date.');
  const d=P.read(),r=P.schedule(d,v.child,v.reason,v.leave,v.run,v.returned,v.error);
  if(!r)return fail('No action applies to this child.');
  P.write(d);closeAll();render();toast(r.result)
 });
 f.oninput=()=>{const active=P.read().queue?.find(r=>r.child===f.elements.child.value&&r.result!=='Cancelled');
  f.querySelector('#cut').textContent=f.elements.leave.value?date(active?.cut||P.removalDate(f.elements.leave.value,months)):''};f.oninput()
}
