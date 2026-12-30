'use strict';
const posts7=window.ClassPosts,WAITING='Waiting for review',DOMAINS=['Discovery','Language','Motor skills','Numeracy','Creative expression'],ACTIVITIES=['Nature','Painting','Story time','Movement'];
const reviewer=()=>['cd','delegate'].includes(role),teacherName=()=>({priya:posts7.teacher,mei:posts7.co})[role]||'';
const teacherClasses=()=>role==='priya'?posts7.fans:[posts7.fans[0]];
const noConsent=(d,n)=>d.denied.includes(n)||d.removed.includes(n);
const newestFirst=(a,b)=>stamp(b.at).localeCompare(stamp(a.at));
const processed=q=>{closeAll();render();toast('This update has already been processed. · '+(q?.status||''))};
// The first step in the history is the moment the teacher sent the post.
const createdAt=p=>p.log.at(-1)?.at||p.at;
const postAudit=(p,action,info='')=>p.log.unshift({at:now(),by:teacherName()||roleName(),action,info});
window.openUpdateView=view=>{
 if(page!=='moderation')return;
 tab=view==='gallery'&&!teacherName()?'gallery':'all';filters={};pageNo=1;sorted={i:-1,dir:1};render()
};
function reviewPage(){
 const P=posts7,d=P.read(),teacher=teacherName();
 if(role==='expired'){act=()=>{};main.innerHTML=title('Class updates',centreSG)+note('Your permission to review class updates has expired.',true);return}
 if(!localStorage.getItem(P.key))P.write(d);
 tab=teacher?'all':tab==='gallery'||tab==='archive'?tab:'all';
 if(window!==parent&&parent.document?.querySelectorAll)for(const button of parent.document.querySelectorAll('[data-s6nav="moderation"]')){
  const gallery=button.hasAttribute('data-gallery');
  if(gallery)button.hidden=!!teacher;
  button.classList.toggle('active',gallery===(tab!=='all'))
 }
 const nav=tab==='all'?'':tabs([['gallery','Gallery'],['archive','Photo removal history']]);
 const names={gallery:'Gallery',archive:'Photo retention'};
 const top=nav+title(names[tab]||'Class updates',centreSG,'<a target="_blank" rel="noopener" href="/parents.html?doc=mobi-235">Open Teacher App ↗</a>');
 const visible=d.posts.filter(p=>!teacher||teacherClasses().includes(p.cls));
 const rows=visible.slice().sort(newestFirst).filter(p=>
  match('cls',p.cls)&&match('author',p.author)&&match('status',p.status)&&
  search([p.caption,p.content,p.author,...P.tagged(p)].join(' ')));
 const mine=p=>teacher&&p.author===teacher&&p.status==='Sent back';
 const updates=()=>list('All updates',['Post content','Class','Posted by','Created on','Updated','Media','Children','Status','Actions'],
  rows.map(p=>[btn(p.caption||'View update','show',p.id,'link',RAW)+(p.content?'<div style="max-width:44ch;white-space:normal;overflow-wrap:anywhere">'+own(p.content)+'</div>':''),esc(p.cls),esc(p.author),timeCell(createdAt(p)),timeCell(p.at),P.live(p).length,P.tagged(p).length,pill(p.status),
   actionMenu(p.caption||p.at,p.id,[['View','show'],reviewer()&&p.status===WAITING&&['Approve','approve'],mine(p)&&['Edit','rework']])]),
  filter('cls',teacher?teacherClasses():P.fans,'All classes')+
  filter('author',[...new Set(visible.map(p=>p.author))],'All teachers')+
  filter('status',[WAITING,'Posted','Sent back'],'All statuses')+btn('Clear filters','clear'));
 main.innerHTML=top+(!d.review&&tab==='all'?note('Photo review is off for this centre. New updates are posted straight away.'):'')+(tab==='archive'?retention(d):tab==='gallery'?gallery(d):updates())+
  (reviewer()?demo((tab==='archive'?btn('Simulate daily run','retention'):'')+'<label>'+inp('review','1','checkbox',d.review?'checked':'')+' <span>Photo review before posting</span></label>'):'');
 main.onchange=e=>{if(e.target.name!=='review')return;const fresh=P.read();fresh.review=e.target.checked;P.write(fresh);render()};
 P.hydrate();
 act=(a,id)=>{
  if(a==='retention')return reviewer()&&simulateRemoval();
  if(a==='album')return albumOf(P.read(),id);
  const p=P.read().posts.find(p=>p.id===id);if(!p)return;
  if(a==='approve'&&reviewer()&&p.status===WAITING)return reviewPost(p,false);
  if(a==='show')reviewPost(p,mine(p));
  if(a==='rework'&&mine(p))reworkPost(p)
 }
}
const figure=(p,x,i,extra='')=>'<figure class="tile">'+posts7.media(x)+'<b>'+esc(posts7.kids(p,x).join(', ')||'—')+'</b><small>'+esc(posts7.tags(p,x).join(' · '))+'</small><div class="bar">'+btn('Full screen','full',i,'link')+extra+'</div></figure>';
const fullScreen=b=>b.closest('figure').querySelector('img,video').requestFullscreen();
function reviewPost(p,editable){
 const P=posts7,can=reviewer()&&p.status===WAITING,posted=reviewer()&&p.status==='Posted',drop=new Set(),id=p.id;
 const back=p.status==='Sent back'&&p.log.find(l=>l.action==='Sent back');
 // Reads the update again before saving: another reviewer may have finished first.
 function finish(sendBack,comment){
  const fresh=P.read(),q=fresh.posts.find(x=>x.id===id);
  if(!reviewer()||!q||q.status!==p.status||p.at!==q.at||JSON.stringify(q.assets)!==JSON.stringify(p.assets))return processed(q);
  if(posted){
   if(!drop.size)return closeAll();
   for(const i of drop){q.assets[i].removed=true;postAudit(q,'Removed','Media '+(i+1))}
   if(!P.live(q).length||q.audience!=='Whole class'&&!P.all(q).length)return fail('Keep at least one tagged child.');
   q.at=P.when();P.write(fresh);closeAll();render();toast('Saved');return
  }
  if(!can)return;
  for(const i of drop)q.assets[i].removed=!sendBack;
  if(!sendBack){
   const bad=P.all(q).find(k=>noConsent(fresh,k));
   if(bad)return fail(bad+' has no media consent. Send the update back for the teacher to fix.');
   if(q.audience!=='Whole class'&&!P.all(q).length)return fail('Keep at least one tagged child.');
   for(const i of drop)postAudit(q,'Removed','Media '+(i+1))
  }
  q.status=sendBack?'Sent back':'Posted';q.at=P.when();postAudit(q,q.status,comment);P.write(fresh);
  if(sendBack)notify('moderation',[q.author===P.teacher?'priya':'mei'],'Update sent back',(q.caption||q.cls)+' · '+comment,q.id);
  closeAll();render();toast(q.status)
 }
 const f=openForm(can?'Review update':'Class update',(back?'<div class="note warn"><b>'+own(back.info)+'</b><small>'+esc(back.by+' · '+back.at)+'</small></div>':'')+facts([['Class',p.cls],['Posted by',p.author+' · '+p.at],['Status',p.status],['Post type',p.type],['Audience',p.audience],['Tagged children',P.tagged(p).join(', ')],...(p.content&&p.caption?[['Caption',p.caption]]:[]),['Post content',p.content||p.caption],['Album',p.album],...Object.entries(p.notes).filter(([k,v])=>v&&P.all(p).includes(k)).map(([k,v])=>['Private line · '+k,v])])+
 '<div class="shots">'+p.assets.map((x,i)=>figure(p,x,i,x.removed?pill('Removed'):(can||posted)?btn('Remove photo','drop',i):'')).join('')+'</div>',can?'Approve':posted?'Save':'',()=>finish(false,''),true,can?btn('Send back','back','','danger'):editable?primary('Edit','rework',id):'');
 P.hydrate();
 f.onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;const i=+b.dataset.id,kind=b.dataset.act;
  if(kind==='full')fullScreen(b);
  if(kind==='drop'){
   f.querySelector('.error').textContent='';
   if(drop.has(i))drop.delete(i);else if(drop.size===P.live(p).length-1)return fail(posted?'Keep at least one photo or video.':'An update needs at least one photo or video. Send it back if none is suitable.');else drop.add(i);
   b.textContent=drop.has(i)?'Undo':'Remove photo';b.closest('figure').style.opacity=drop.has(i)?.5:1}
  if(kind==='back'){e.stopPropagation();ask('Send back',field('Comment *',area('reason','','required data-required="Enter a comment so the teacher knows what to change."')),'Send back',v=>finish(true,v.reason.trim()))}
 }
}
// The teacher who posted a sent-back update corrects it and sends it again.
function reworkPost(p){
 const P=posts7,d=P.read(),draft=structuredClone(p),class7=P.classes[p.cls],back=p.log.find(l=>l.action==='Sent back');
 const tagsUsed=[...new Set([...DOMAINS,...ACTIVITIES,...d.posts.flatMap(x=>P.live(x).flatMap(y=>P.tags(x,y)))])];
 const box=(kind,i,value,on,off=false)=>'<label><input type="checkbox" data-'+kind+'="'+i+'" value="'+esc(value)+'"'+(on?' checked':'')+(off&&!on?' disabled':'')+'> '+esc(value)+(off?' <small>No media consent.</small>':'')+'</label>';
 const f=openForm('Edit update',(back?'<div class="note warn"><b>'+own(back.info)+'</b><small>'+esc(back.by+' · '+back.at)+'</small></div>':'')+facts([['Class',p.cls],['Post type',p.type],['Audience',p.audience],['Album',p.album]])+'<div style="margin-top:14px">'+field('Caption',area('caption',p.caption))+field('Post content',area('content',p.content||''))+'</div><div class="shots"></div><div class="bar"><label class="upload">＋ Add photos or videos<input type="file" name="file" multiple accept="image/*,video/*"></label>'+btn('＋ Sample photo','sample')+'</div><div class="lines"></div>'+historyBox(p),
 d.review?'Resubmit':'Post',()=>{
  const fresh=P.read(),q=fresh.posts.find(x=>x.id===p.id);
  if(!q||q.status!=='Sent back'||q.author!==teacherName()||q.at!==p.at)return processed(q);
  if(!P.live(draft).length)return fail('Add at least one photo or video.');
  const kids=P.all(draft),bad=kids.find(n=>noConsent(fresh,n));
  if(bad)return fail(bad+' no longer has media consent. Remove this child to send.');
  if(draft.audience!=='Whole class'&&!kids.length)return fail('Tag at least one child.');
  const tagList=x=>[...new Set(P.live(x).flatMap(y=>P.tags(x,y)))].join(', '),same=JSON.stringify(P.live(p))===JSON.stringify(P.live(draft));
  const diff=[...(p.content!==draft.content?[change('Post content',p.content,draft.content)]:[]),...(p.caption!==draft.caption?[change('Caption',p.caption,draft.caption)]:[]),...(same?[]:[change('Media',P.live(p).length,P.live(draft).length)]),...(P.all(p).join()!==kids.join()?[change('Children',P.all(p).join(', '),kids.join(', '))]:[]),...(tagList(p)!==tagList(draft)?[change('Tags',tagList(p),tagList(draft))]:[]),...kids.filter(k=>(p.notes[k]||'')!==(draft.notes[k]||'')).map(k=>change('Private line · '+k,p.notes[k],draft.notes[k]))];
  draft.notes=Object.fromEntries(Object.entries(draft.notes).filter(([k,v])=>v&&kids.includes(k)));
  draft.status=fresh.review?WAITING:'Posted';draft.at=P.when();postAudit(draft,fresh.review?'Resubmitted':'Posted',diff.join(' / '));
  fresh.posts=fresh.posts.map(x=>x.id===p.id?draft:x);P.write(fresh);
  if(fresh.review)notify('moderation',['cd','delegate'],'Update waiting for review',(draft.caption||draft.cls)+' · '+draft.author,draft.id);
  closeAll();render();toast(fresh.review?'Resubmitted':'Posted')
 },true);
 function lines(){f.querySelector('.lines').innerHTML=P.all(draft).map(n=>field('Private line · '+n,'<input data-line="'+esc(n)+'" value="'+esc(draft.notes[n]||'')+'">')).join('')}
 function shots(){
  f.querySelector('.shots').innerHTML=draft.assets.map((x,i)=>x.removed?'':'<figure class="tile">'+P.media(x)+'<div class="checks">'+class7.map(n=>box('kid',i,n,P.kids(draft,x).includes(n),noConsent(d,n))).join('')+'</div><details><summary>Tags</summary><div class="checks">'+tagsUsed.map(t=>box('tag',i,t,P.tags(draft,x).includes(t))).join('')+'</div></details><div class="bar"><label class="upload">Replace<input type="file" data-swap="'+i+'" accept="image/*,video/*"></label>'+btn('Remove','cut',i,'danger')+'</div></figure>').join('');
  lines();P.hydrate()
 }
 shots();
 f.onclick=e=>{const b=e.target.closest('[data-act]');if(b?.dataset.act==='sample'){draft.assets.push(P.sample(draft.assets.length));shots()}if(b?.dataset.act==='cut'){draft.assets.splice(+b.dataset.id,1);shots()}};
 f.oninput=e=>{const t=e.target;if(t.name==='caption')draft.caption=t.value;if(t.name==='content')draft.content=t.value;if(t.dataset.line)draft.notes[t.dataset.line]=t.value};
 f.onchange=async e=>{
  const t=e.target;f.querySelector('.error').textContent='';
  if(t.type==='file'){
   const files=[...t.files],save=f.querySelector('[type=submit]');save.disabled=true;
   for(const file of files)try{const x=await P.upload(file);if(t.dataset.swap===undefined)draft.assets.push(x);else{const old=draft.assets[+t.dataset.swap];draft.assets[+t.dataset.swap]={...x,...(old.children&&{children:old.children}),...(old.tags&&{tags:old.tags})}}}catch(err){fail(err.message)}
   save.disabled=false;return shots()
  }
  for(const [kind,key,of] of [['kid','children',P.kids],['tag','tags',P.tags]])if(t.dataset[kind]!==undefined){
   const x=draft.assets[+t.dataset[kind]],set=new Set(of(draft,x));t.checked?set.add(t.value):set.delete(t.value);x[key]=[...set];
   // A child taken off the last photo is no longer tagged in the post either.
   if(kind==='kid'){if(!t.checked&&!P.all(draft).includes(t.value))draft.children=draft.children.filter(n=>n!==t.value);lines()}
  }
 }
}
// ---- Internal gallery ------------------------------------------------------
const leftRecord=(d,child)=>d.history.find(h=>h.child===child&&['Withdrawn','Graduated'].includes(h.reason)&&h.result!=='Failed'&&!h.returned);
const photosOf=(d,child)=>d.posts.filter(p=>p.status==='Posted').flatMap(p=>posts7.live(p).filter(x=>posts7.kids(p,x).includes(child)).map(x=>({p,x})));
function gallery(d){
 const P=posts7,rows=P.fans.flatMap(c=>P.classes[c].map(n=>[c,n])).filter(([c,n])=>match('cls',c)&&search(n)).sort((a,b)=>a[1].localeCompare(b[1])).map(([c,n])=>{const h=leftRecord(d,n);return [btn(n,'album',n,'link'),esc(c),photosOf(d,n).length,h?pill(h.reason):'—',dayCell(h?.leave),dayCell(h?.cut),actionMenu(n,n,[['View','album']])]});
 return note('Original photos and tags remain available to authorised staff. Only the parent view changes.')+list('Albums by child',['Child','Class','Photos','Left the centre','Last day','Removal date','Actions'],rows,filter('cls',P.fans,'All classes'))
}
function albumOf(d,child){
 const P=posts7,h=leftRecord(d,child),gone=d.removed.includes(child),items=photosOf(d,child);
 const seen=(p,x)=>!gone?'Visible to parents':P.kids(p,x).every(k=>d.removed.includes(k))?'Hidden from parents':'Tag removed for parents';
 const f=openForm(child,(h?'<div class="note warn">'+pill(h.reason)+' <span>Last day</span> · '+date(h.leave)+' · <span>Removal date</span> · '+date(h.cut)+'</div>':'')+'<div class="shots">'+items.map(({p,x},i)=>figure(p,x,i,pill(seen(p,x)))).join('')+'</div>'+(items.length?'':note('No photos yet.')),'',null,true);
 P.hydrate();f.onclick=e=>{const b=e.target.closest('[data-act=full]');if(b)fullScreen(b)}
}
function retention(d){
 return note('Original photos and tags remain available to authorised staff. Only the parent view changes.')+
 list('Photo removal history',['Run at','Child','Reason','Last day','Retention (months)','Removal date','Untagged','Hidden','Result'],d.history.map(x=>[timeCell(x.at),esc(x.child),esc(x.reason),dayCell(x.leave),x.months??'—',dayCell(x.cut),x.tags,x.hidden,pill(x.result)]),'',false)
}
function simulateRemoval(){
 const P=posts7;
 const f=openForm('Simulate daily run','<div class="two">'+field('Child',sel('child',P.fans.flatMap(k=>P.classes[k]),'Mia Wong'))+field('Status',sel('reason',['Withdrawn','Graduated','Temporary withdrawal','Transferred']))+field('Last day *',inp('leave','2026-06-30','date','required'))+field('Retention (months) *',inp('months',3,'number','min="0" max="1200" required'))+field('Run date *',inp('run',today,'date','required'))+field('Returned on',inp('returned','','date'))+'</div><div class="note" id="cut"></div><label>'+inp('error','1','checkbox')+' <span>Simulate failure</span></label>','Run',(v,fd,form)=>{
  if(!/^\d+$/.test(v.months))return showErrors(form,[['months','Enter a whole number of 0 or more.']]);
  const d=P.read(),cut=P.removalDate(v.leave,+v.months);
  let tags=0,hidden=0,result='Skipped';
  if(['Withdrawn','Graduated'].includes(v.reason)&&v.run>=cut&&(!v.returned||v.returned>=cut)&&!d.removed.includes(v.child)){
   if(v.error)result='Failed';
   else{for(const p of d.posts.filter(x=>x.status==='Posted'))for(const x of P.live(p)){const k=P.kids(p,x).filter(n=>!d.removed.includes(n));if(k.includes(v.child))k.length===1?hidden++:tags++}
   d.removed.push(v.child);result='Completed'}
  }
  d.history.unshift({at:P.when(),child:v.child,reason:v.reason,leave:v.leave,cut,months:+v.months,returned:v.returned||undefined,tags,hidden,result});P.write(d);closeAll();render();toast(result)
 });f.oninput=()=>{$('#cut').innerHTML='<span>Removal date</span> · '+(f.leave.value?date(P.removalDate(f.leave.value,+f.months.value||0)):'—')};f.oninput()
}
