const posts7=window.ClassPosts;
function reviewPage(){
 const P=posts7,d=P.read(),allowed=['cd','delegate'].includes(role),waiting='Waiting for review';
 tab||='queue';
 const toolbar=tabs([['queue',waiting+' ('+d.posts.filter(p=>p.status===waiting).length+')'],['all','Class updates'],['archive','Photo removal history']])+title(tab==='archive'?'Photo retention':'Class updates',centreSG,'<a target="_blank" rel="noopener" href="/parents.html?doc=mobi-235">Open Teacher App ↗</a>');
 if(role==='expired'){main.innerHTML=note('Your permission to review class updates has expired.',true);return}
 const rows=d.posts.filter(p=>(tab==='all'||p.status===waiting)&&match('cls',p.cls)&&match('author',p.author)&&match('status',p.status)&&search(p.caption+' '+p.author+' '+P.all(p).join(' ')));
 main.innerHTML=toolbar+(tab==='archive'?retention(d,allowed):list(tab==='queue'?waiting:'All updates',['Preview','Caption','Class','Posted by','Updated','Media','Children','Status','Actions'],rows.map(p=>[P.media(P.live(p)[0],'thumb'),esc(p.caption)||'—',esc(p.cls),esc(p.author),esc(p.at),P.live(p).length,P.all(p).length,pill(p.status),actionMenu(p.caption||p.at,p.id,[['View','show']])]),filter('cls',P.fans,'All classes')+filter('author',[P.teacher,P.co],'All teachers')+(tab==='all'?filter('status',[waiting,'Posted','Sent back'],'All statuses'):'')));
 P.hydrate();
 act=(a,id)=>{
 if(a==='retention')return simulateRemoval(allowed);
 const p=d.posts.find(p=>p.id===id);if(!p)return;
 const can=allowed&&p.status===waiting,drop=new Set();
 function finish(back,comment){
  const fresh=P.read(),q=fresh.posts.find(x=>x.id===id);
  if(!can||!q||q.status!==waiting||p.at!==q.at){modal.close();render();return toast('Already processed · '+(q?.status||''))}
  if(!back){
   for(const i of drop){q.assets[i].removed=true;audit(q,'Removed','Media '+(i+1))}
   const bad=P.all(q).find(k=>fresh.denied.includes(k)||fresh.removed.includes(k));
   if(bad)return fail(bad+' has no media consent. Send the update back.');
   if(q.audience!=='Whole class'&&!P.all(q).length)return fail('Keep at least one tagged child.')
  }
  q.status=back?'Sent back':'Posted';q.at=P.when();audit(q,q.status,comment);fresh.posts.splice(fresh.posts.indexOf(q),1);fresh.posts.unshift(q);P.write(fresh);modal.close();render();toast(q.status)
 }
 function detail(){
 const f=openForm('Review update',facts([['Class',p.cls],['Posted by',p.author+' · '+p.at],['Audience',p.audience],['Caption',p.caption],['Album',p.album],...Object.entries(p.notes).filter(([k,v])=>v&&P.all(p).includes(k))])+'<div class="grid" style="margin-top:16px">'+p.assets.map((x,i)=>'<figure class="tile">'+P.media(x)+'<b>'+esc(P.kids(p,x).join(', ')||'—')+'</b><small>'+esc(P.tags(p,x).join(' · '))+'</small><div class="bar">'+btn('Full screen','full',i,'link')+(x.removed?pill('Removed'):can?btn(drop.has(i)?'Undo':'Remove','drop',i,drop.has(i)?'danger':''):'')+'</div></figure>').join('')+'</div>'+historyBox(p),can?'Approve':'',()=>finish(false,''),true,can?btn('Send back','back','','danger'):'');
 P.hydrate();
 f.onclick=e=>{const b=e.target.closest('[data-act]');if(!b)return;const i=+b.dataset.id;
 if(b.dataset.act==='full')b.closest('figure').querySelector('img,video').requestFullscreen();
 if(b.dataset.act==='drop'){if(drop.has(i))drop.delete(i);else if(drop.size===P.live(p).length-1)return fail('Keep at least one photo or video, or send back the update.');else drop.add(i);f.querySelector('.error').textContent='';b.textContent=drop.has(i)?'Undo':'Remove';b.closest('figure').style.opacity=drop.has(i)?.5:1}
 if(b.dataset.act==='back'){e.stopPropagation();openForm('Send back',field('Comment *',area('reason','','required')),'Send back',v=>v.reason.trim()?finish(true,v.reason.trim()):fail('Enter feedback for the teacher.'))}
 }
 }
 if(a==='show')detail()
 }
}
function retention(d,allowed){
 return note('Original photos and tags remain available to authorised staff. Only the parent view changes.')+
 list('Photo removal history',['Run at','Child','Reason','Last day','Removal date','Untagged','Hidden','Result'],d.history.map(x=>[esc(x.at),esc(x.child),esc(x.reason),date(x.leave),date(x.cut),x.tags,x.hidden,pill(x.result)]),allowed?primary('Simulate daily run','retention'):'',false)
}
function simulateRemoval(allowed){
 if(!allowed)return;
 const P=posts7;
 const f=openForm('Simulate daily run','<div class="two">'+field('Child',sel('child',P.fans.flatMap(k=>P.classes[k]),'Mia Wong'))+field('Status',sel('reason',['Withdrawn','Graduated','Temporary withdrawal','Transferred']))+field('Last day',inp('leave','2026-11-22','date','required'))+field('Retention (months)',inp('months',1,'number','min="0" max="1200" required'))+field('Run date',inp('run',today,'date','required'))+field('Returned on',inp('returned','','date'))+'</div><div class="note" id="cut"></div><label>'+inp('error','1','checkbox')+' Simulate failure</label>','Run',v=>{
  const d=P.read(),cut=P.removalDate(v.leave,+v.months);
  let tags=0,hidden=0,result='Skipped';
  if(['Withdrawn','Graduated'].includes(v.reason)&&v.run>=cut&&(!v.returned||v.returned>=cut)&&!d.removed.includes(v.child)){
   if(v.error)result='Failed';
   else{for(const p of d.posts.filter(x=>x.status==='Posted'))for(const x of P.live(p)){const k=P.kids(p,x).filter(n=>!d.removed.includes(n));if(k.includes(v.child))k.length===1?hidden++:tags++}
   d.removed.push(v.child);result='Completed'}
  }
  d.history.unshift({at:P.when(),child:v.child,reason:v.reason,leave:v.leave,cut,tags,hidden,result});P.write(d);modal.close();render();toast(result)
 });f.oninput=()=>{if(f.leave.value)$('#cut').textContent='Removal date · '+date(P.removalDate(f.leave.value,+f.months.value))};f.oninput()
}
