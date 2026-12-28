'use strict';
function reportingPeriods(cls,calendar){
 const terms=termsFor(cls).filter(t=>t.year===2026);
 if(!terms.length||!calendar||calendar.type==='Termly')return terms;
 const result=[];
 if(calendar.type==='Semesterly'){
  for(let i=0;i<terms.length;i+=2){const first=terms[i],last=terms[i+1]||first,id='Half-year '+(i/2+1);result.push({...first,id,label:id+' · '+first.year,to:last.to})}
 }else{
  const from=terms[0].from,end=terms.at(-1).to;
  for(let d=from;d<=end;){
   const month=d.slice(0,7),number=+d.slice(5,7),last=monthEnd(month),to=last<end?last:end;
   result.push({year:2026,id:'month-'+d.slice(0,4)+'-'+number,label:'Month '+number+' report · 2026',from:d,to});d=Academic.addDays(to,1)
  }
 }
 return result
}
const MIN_MONTHS=3,DIRECTOR='Ms Wong',LEAD='Priya Raman',ASSISTANT='Mei Lin';
const JOINED={'Ryan Lim':'2026-10-01','Sofia Lee':'2026-03-01','Noah Tan':'2026-02-02'};
const reportUser=()=>({lead:LEAD,teacher:ASSISTANT,hqadmin:'HQ Admin',cd:'Centre Director'})[role]||'';
// One class in one reporting period: its goals, rating scale, release state and one record per child.
function reportBook(cls,periodId){
 const calendar=read('bba117-release-calendar-v1',null);
 const cal=calendar?.calendars?.find(c=>c.brand===cls.brandId&&c.centre===cls.centre&&+c.year===2026);
 const terms=(calendar&&!cal?[]:reportingPeriods(cls,cal)).filter(t=>t.from<=today),term=terms.find(t=>t.id===periodId)||terms.at(-1);
 if(!term)return null;
 const released=!!Academic.savedFor(cal?.periods||{},term.id,term.label.split(' · ')[0],terms.map(t=>t.id))?.released;
 const goals=templatesFor(cls,term).filter(t=>t.status!=='Draft').flatMap(t=>t.goals.map(([domain,section,text],i)=>({key:t.id+'_'+i,domain,section,text,lang:t.language})));
 return {cls,terms,term,released,goals,scale:scaleFor(cls)?.levels||[],group:cls.id==='sunbeams'}
}
const reportKey=(book,name)=>[book.cls.id,book.term.year,book.term.id,name].join('|');
const ownerOf=(book,g)=>book.group&&(g.lang==='Chinese'||g.domain==='Numeracy')?ASSISTANT:LEAD;
const marked=(r,g)=>r.scores[g.key]&&(r.scores[g.key]!=='skip'||(r.reasons[g.key]&&r.notes[g.key]?.trim()));
const markedCount=r=>r.goals.filter(g=>marked(r,g)).length;
const reportReady=r=>r.goals.length&&markedCount(r)===r.goals.length&&r.en.trim()&&r.zh.trim();
const reportState=r=>r.locked?'':r.state||(reportReady(r)?'Ready to send':markedCount(r)||r.en||r.zh||[...Object.values(r.notes),...Object.values(r.comments)].some(Boolean)?'Part-way':'Not started');
function publishIfReleased(book,r){
 if(r.state!=='Scheduled'||!book.released)return false;
 r.state='Published';r.log.unshift({at:now(),action:'Published',by:'Release calendar',info:'Parents notified · '+r.name});return true
}
function reportRecord(book,name){
 const id=reportKey(book,name),saved=db.reports[id],{cls,term,goals,scale}=book;
 if(saved){if(publishIfReleased(book,saved))localStorage.setItem(storageKey,JSON.stringify(db));return saved}
 const joined=JOINED[name]||'2025-06-01',opens=Academic.addDays(ClassPosts.removalDate(joined,MIN_MONTHS),-1);
 const r={name,goals,scale,notes:{},reasons:{},scores:{},comments:{},en:'',zh:'',log:[],by:'',from:term.from,label:term.label};
 if(opens>term.from)return {...r,locked:true,joined};
 const past=term.to<today&&term!==book.terms.at(-1);
 if(goals.length&&scale.length&&(past||cls.id==='sunbeams'&&name!=='Noah Tan')){
  const author=past?'Siti Rahim':LEAD,at=x=>date(x)+', 16:30:00';
  for(const g of goals)r.scores[g.key]=scale[Math.min(past?0:1,scale.length-1)].id;
  r.en=past?'Is settling in and enjoys small group activities.':'Shows curiosity and shares ideas with friends.';r.zh=past?'逐渐适应环境，喜欢参加小组活动。':'喜欢探索，也乐于与同伴分享自己的想法。';r.by=author;
  r.log=[{by:author,action:'Draft saved',info:'',at:at(past?term.to:'2026-12-14')}];
  if(past){r.state='Scheduled';r.by='Centre Director';r.log.unshift({by:'Centre Director',action:'Approved',info:'Scheduled',at:at(term.to)});publishIfReleased(book,r)}
  if(name==='Mia Wong'&&!past){Object.assign(r,{state:'With the director',sentBy:LEAD,sentRole:'lead',sentAt:'16/12/2026, 10:15:00'});r.log.unshift({by:LEAD,action:'Submitted',info:'Centre Director · '+DIRECTOR,at:r.sentAt})}
  if(name==='Chloe Tan'&&!past){Object.assign(r,{state:'Sent back',feedback:'Please include a recent example of group work.',feedbackBy:'Centre Director · '+DIRECTOR,feedbackAt:'17/12/2026, 14:40:00'});r.log.unshift({by:'Centre Director',action:'Sent back',info:r.feedback,at:r.feedbackAt},{by:LEAD,action:'Submitted',info:'Centre Director · '+DIRECTOR,at:'16/12/2026, 10:05:00'})}
 }
 return r
}
const canEditReport=r=>!r.locked&&r.goals.length&&r.scale.length&&(role==='cd'?reportState(r)==='With the director':['lead','teacher','hqadmin'].includes(role)&&!['With the director','Scheduled','Published'].includes(reportState(r)));
const canSubmit=()=>['lead','hqadmin'].includes(role);
const mayMark=(book,g)=>['cd','hqadmin'].includes(role)||ownerOf(book,g)===reportUser();
const maySummarise=(book,k)=>['cd','hqadmin','lead'].includes(role)||!book.group||k==='zh';
const LOCKED='This child has been at the centre for less than '+MIN_MONTHS+' months.';
const SUMMARY={en:'Summary (English)',zh:'Summary (Chinese)'};
// Copies what this user typed onto a record. Only fields that differ from the opened version count, so another teacher's saved part stays.
function applyReport(r,v,opened){
 const bad=[],changes=[],level=(rec,k)=>rec.scores[k]==='skip'?'Skip · '+rec.reasons[k]:rec.scale.find(l=>l.id===rec.scores[k])?.name;
 for(const g of r.goals){
  const k=g.key;if(!Object.hasOwn(v,'s'+k))continue;
  const next={score:v['s'+k],reason:v['s'+k]==='skip'?v['r'+k]:'',note:v['n'+k].trim()};
  if(next.score===(opened.scores[k]||'')&&next.reason===(opened.reasons[k]||'')&&next.note===(opened.notes[k]||''))continue;
  if(next.score==='skip'&&(!next.reason||!next.note)){bad.push(k);continue}
  const old=level(r,k),oldNote=r.notes[k];
  r.scores[k]=next.score;r.reasons[k]=next.reason;r.notes[k]=next.note;
  if(old!==level(r,k))changes.push(change(g.text,old,level(r,k)));
  if((oldNote||'')!==next.note)changes.push(change(g.text+' · Remarks',oldNote,next.note))
 }
 const text=(label,box,k,value,before)=>{if(value===undefined||value===(before||'')||value===(box[k]||''))return;changes.push(change(label,box[k],value));box[k]=value};
 [...new Set(r.goals.map(g=>g.domain))].forEach((d,j)=>text('Domain comment · '+d,r.comments,d,v['comment'+j],opened.comments[d]));
 for(const k of ['en','zh'])text(SUMMARY[k],r,k,v[k],opened[k]);
 return {bad,changes}
}
function reportPage(){
 data=setup();
 const visible=classes.filter(c=>c.centre==='Tampines'&&(role!=='teacher'||c.id==='sunbeams')),cls=visible.find(c=>c.id===filters.cls)||visible[0];
 const book=reportBook(cls,filters.period),info='Small Wonder Tampines';
 if(!book){act=()=>{};main.innerHTML=title('Progress reports',info)+note('No reporting period for this centre.',true);return}
 const {terms,term,released,goals,scale,group}=book,reports=cls.children.slice().sort().map(n=>reportRecord(book,n));
 const waiting=role==='cd'?visible.flatMap(c=>(reportBook(c)?.terms||[]).flatMap(t=>{const b=reportBook(c,t.id);return c.children.map(n=>({b,r:reportRecord(b,n)}))})).filter(x=>reportState(x.r)==='With the director').sort((a,b)=>stamp(a.r.sentAt).localeCompare(stamp(b.r.sentAt))):[];
 if(role==='cd')tab||='waiting';else tab='all';
 const link='<a target="_top" href="../index.html?school=calendar">Release calendar ↗</a><span class="setup-links"><a target="_top" href="../index.html?school=checklists&doc=reports">Checklist templates</a><a target="_top" href="../index.html?school=scales&doc=reports">Rating scales</a></span>';
 const top=role==='cd'?tabs([['waiting','Waiting for you ('+waiting.length+')'],['all','Progress reports']]):'';
 const buttons=r=>[['View','view'],canEditReport(r)&&[role==='cd'?'Review report':'Mark report','mark'],canSubmit()&&canEditReport(r)&&reportReady(r)&&['Submit report','submit']];
 if(tab==='waiting')main.innerHTML=top+title('Waiting for you',info,link)+list('Waiting for you',['Child','Class','Level','Period','Sent by','Sent at','Actions'],waiting.filter(x=>search(x.r.name)).map(({b,r})=>{const id=reportKey(b,r.name);return [btn(r.name,'mark',id,'link'),esc(b.cls.name),esc(b.cls.level),esc(b.term.label),esc(r.sentBy),timeCell(r.sentAt),actionMenu(r.name,id,buttons(r))]}));
 else{
  const current=reports.filter(r=>search(r.name)&&match('status',reportState(r))&&(!filters.teacher||r.goals.some(g=>ownerOf(book,g)===filters.teacher)));
  main.innerHTML=top+title('Progress reports',info+' · '+cls.level+' · '+term.label,link)+
  '<div class="grid">'+[['Reporting period',released?'Released':'Held'],['Children',reports.length],['With the director',reports.filter(r=>reportState(r)==='With the director').length],['Published',reports.filter(r=>reportState(r)==='Published').length]].map(([t,v])=>'<div class="tile"><small>'+t+'</small><div class="stat">'+esc(v)+'</div></div>').join('')+'</div>'+
  (!goals.length||!scale.length?note('No published checklist or rating scale is available for this class.',true):'')+
  list('All reports',['Child','Class','Period','Teacher','Objectives','Summary','Status','Last edited by','Actions'],current.map(r=>{const id=reportKey(book,r.name),head=[btn(r.name,'view',id,'link'),esc(cls.name),esc(term.label),LEAD+(group?'<small>'+ASSISTANT+'</small>':'')];
   return r.locked?[...head,'—','—','<small>'+LOCKED+'</small>','—',actionMenu(r.name,id,buttons(r))]:
   [...head,'<span data-order="'+markedCount(r)+'">'+markedCount(r)+' / '+r.goals.length+'</span><progress max="'+(r.goals.length||1)+'" value="'+markedCount(r)+'"></progress>',(r.en.trim()?'EN ✓':'EN —')+' · '+(r.zh.trim()?'中文 ✓':'中文 —'),pill(reportState(r)),esc(r.by||'—'),actionMenu(r.name,id,buttons(r))]}),
  sel('cls',visible.map(x=>[x.id,x.name]),cls.id,'data-filter aria-label="Class"')+sel('period',terms.map(t=>[t.id,t.label]),term.id,'data-filter aria-label="Period"')+filter('teacher',group?[LEAD,ASSISTANT]:[LEAD],'All teachers')+filter('status',['Not started','Part-way','Ready to send','With the director','Sent back','Scheduled','Published'],'All statuses'))
 }
 act=(a,id)=>{
  const [c,,t,name]=id.split('|'),owner=visible.find(x=>x.id===c);if(!owner)return;
  const b=reportBook(owner,t),r=reportRecord(b,name);
  if(a==='submit')return submitReport(b,structuredClone(r),{});
  if(['view','mark'].includes(a))openReport(b,structuredClone(r),a==='mark'&&canEditReport(r))
 }
}
// Always works on the latest saved record, so two windows cannot overwrite each other.
function commitReport(book,opened,allowed,edit){
 db=read(storageKey,null)||createData();
 const r=structuredClone(reportRecord(book,opened.name));
 if(!allowed(r)){closeAll();render();toast('This report has already been processed. · '+reportState(r));return null}
 const result=edit(r);
 r.by=reportUser();db.reports[reportKey(book,r.name)]=r;db.rev=(db.rev||0)+1;localStorage.setItem(storageKey,JSON.stringify(db));
 return {r,...result}
}
const reportAudit=(r,action,info='')=>r.log.unshift({at:now(),by:reportUser(),action,info});
function submitReport(book,opened,typed){
 ask('Submit report',facts([['Child',opened.name],['Period',book.term.label],['Centre Director',DIRECTOR]])+note('The report becomes read-only after submission.'),'Submit',()=>{
  const done=commitReport(book,opened,canEditReport,r=>{applyReport(r,typed,opened);const again=r.state==='Sent back';Object.assign(r,{state:'With the director',feedback:'',feedbackBy:'',feedbackAt:'',sentBy:reportUser(),sentRole:role,sentAt:now()});reportAudit(r,again?'Resubmitted':'Submitted','Centre Director · '+DIRECTOR)});
  if(!done)return;notify('reports7',['cd'],'Report waiting for you',opened.name+' · '+book.term.label+' · '+reportUser(),reportKey(book,opened.name));closeAll();render();toast('Submitted')
 })
}
function openReport(book,r,edit){
 const id=reportKey(book,r.name),director=role==='cd'&&edit,{term,released}=book;
 if(r.locked)return openForm(r.name+' · '+term.label,note(LOCKED,true)+facts([['Joined',date(r.joined)],['Period starts',date(term.from)]]));
 const domains=[...new Set(r.goals.map(g=>g.domain))];
 const past=book.terms.filter(t=>t.to<term.from).reverse().map(t=>reportRecord(reportBook(book.cls,t.id),r.name)).filter(x=>!x.locked&&['Scheduled','Published'].includes(reportState(x)));
 const card=domains.map((domain,j)=>{
 const members=r.goals.filter(g=>g.domain===domain),can=edit&&members.some(g=>mayMark(book,g));
 return '<details open><summary>'+esc(domain)+' · '+members.length+'</summary>'+members.map(g=>{
 const disabled=edit&&mayMark(book,g)?'':'disabled',k=g.key;
 return '<div class="target"><div><small>'+esc(g.lang+(g.section?' · '+g.section:'')+' · '+ownerOf(book,g))+'</small>'+own(g.text)+'</div><div>'+sel('s'+k,[['','Choose rating'],...r.scale.map(l=>[l.id,l.name]),['skip','Skip']],r.scores[k],disabled+' aria-label="Rating"')+
 sel('r'+k,[['','Reason'], 'Not taught yet','Taught, not yet achieved'],r.reasons[k],disabled+' aria-label="Reason" '+(r.scores[k]==='skip'?'':'hidden'))+'</div>'+inp('n'+k,r.notes[k],'text',disabled+' placeholder="Remarks" aria-label="Remarks"')+'</div>'
 }).join('')+field('Domain comment',area('comment'+j,r.comments[domain],can?'':'disabled'))+'</details>'
 }).join('');
 const summary=k=>field(SUMMARY[k],area(k,r[k],edit&&maySummarise(book,k)?'':'disabled')+'<small class="counter"></small>');
 const form=openForm(r.name+' · '+term.label,pill(reportState(r))+(r.feedback?'<div class="note warn"><b>'+own(r.feedback)+'</b><small>'+esc((r.feedbackBy||'Centre Director')+(r.feedbackAt?' · '+r.feedbackAt:''))+'</small></div>':'')+
 (role==='cd'?facts([['Sent by',r.sentBy?r.sentBy+' · '+r.sentAt:''],['Last edited by',r.by],['Reporting period',released?'Released':'Held']]):'')+
 (director?note(released?'Approval publishes this report.':'Approval schedules this report until the period is released.'):'')+card+
 '<div class="two">'+summary('en')+summary('zh')+'</div><details><summary>Past reports</summary>'+past.map(x=>'<details><summary>'+esc(x.label)+'</summary><p>'+pill(reportState(x))+' <span>'+esc(x.log.at(-1)?.by||x.by)+'</span></p>'+grid(['Objective','Rating','Remarks'],x.goals.map(g=>[own(g.text),esc(x.scores[g.key]==='skip'?'Skip · '+x.reasons[g.key]:x.scale.find(l=>l.id===x.scores[g.key])?.name||'—'),own(x.notes[g.key])]))+facts([[SUMMARY.en,x.en],[SUMMARY.zh,x.zh]])+'</details>').join('')+(past.length?'':note('No previous reports'))+'</details>'+historyBox(r),
 edit?director?'Approve':'Save draft':'',v=>{
 if(!edit)return;const send=form.dataset.send==='yes';form.dataset.send='';
 const draft=structuredClone(r),{bad,changes}=applyReport(draft,v,r);
 for(const k of bad)fieldError(form,'n'+k,'Choose a reason and enter remarks.');
 if(director||send){
  if(bad.length||!reportReady(draft))return showGaps(form,draft,bad);
  return director?approve(v):submitReport(book,r,v)
 }
 if(!changes.length&&bad.length)return form.elements['n'+bad[0]].focus();
 if(!changes.length)return nothingChanged();
 const done=commitReport(book,r,canEditReport,x=>{applyReport(x,v,r);reportAudit(x,'Draft saved')});if(!done)return;
 render();
 if(!bad.length){closeAll();return toast('Draft saved')}
 // The objectives that cannot be saved stay on screen with their message.
 for(const g of done.r.goals)if(!bad.includes(g.key)){r.scores[g.key]=done.r.scores[g.key];r.reasons[g.key]=done.r.reasons[g.key];r.notes[g.key]=done.r.notes[g.key]}
 r.comments=done.r.comments;r.en=done.r.en;r.zh=done.r.zh;r.log=done.r.log;
 form.elements['n'+bad[0]].focus();toast('Draft saved, except the highlighted objectives.')
 },true,director?btn('Send back','return',id,'danger'):edit&&canSubmit()?btn('Submit report','sendReport',id):!edit&&canEditReport(r)?primary(role==='cd'?'Review report':'Mark report','mark',id):'');
 function approve(v){
  const next=released?'Published':'Scheduled';
  ask('Approve report',facts([['Child',r.name],['Period',term.label],['Status after approval',next]]),'Approve',()=>{
   const done=commitReport(book,r,canEditReport,x=>{const {changes}=applyReport(x,v,r);if(changes.length)reportAudit(x,'Edited',changes.join(' / '));x.state=next;x.approvedAt=now();reportAudit(x,'Approved',next);if(next==='Published'){x.publishedAt=now();reportAudit(x,'Published','Parents notified · '+x.name)}});
   if(!done)return;closeAll();render();toast('Approved')
  })
 }
 form.onchange=e=>{if(e.target.matches('.target select[name^=s]')){const why=e.target.nextElementSibling;why.hidden=e.target.value!=='skip';e.target.closest('.target').querySelector('.field-error')?.remove()}};
 for(const el of form.querySelectorAll('textarea')){el.oninput=()=>{el.style.height='auto';el.style.height=el.scrollHeight+5+'px';const c=el.nextElementSibling;if(c)c.textContent=el.value.length.toLocaleString('en')+' characters'};el.oninput()}
 form.querySelector('[data-act=sendReport]')?.addEventListener('click',e=>{e.stopPropagation();form.dataset.send='yes';form.requestSubmit()});
 form.querySelector('[data-act=return]')?.addEventListener('click',e=>{e.stopPropagation();
  const v=Object.fromEntries(new FormData(form)),{changes}=applyReport(structuredClone(r),v,r);
  ask('Send back',(changes.length?note('Your edits to this report are saved with the comment.'):'')+field('Comment *',area('comment','','required data-required="Enter a comment so the teacher knows what to change."')),'Send back',({comment})=>{
   let to='lead';
   const done=commitReport(book,r,canEditReport,x=>{const {changes}=applyReport(x,v,r);if(changes.length)reportAudit(x,'Edited',changes.join(' / '));to=x.sentRole||'lead';Object.assign(x,{state:'Sent back',feedback:comment.trim(),feedbackBy:'Centre Director · '+DIRECTOR,feedbackAt:now()});reportAudit(x,'Sent back',comment.trim())});
   if(!done)return;notify('reports7',[to],'Report sent back',r.name+' · '+term.label,id);closeAll();render();toast('Sent back')
  })})
}
// What is still missing, as links that jump to it.
function showGaps(form,r,bad){
 const missing=()=>r.goals.filter(g=>{const s=form.elements['s'+g.key];const v=s.value;return !v||v==='skip'&&(!form.elements['r'+g.key].value||!form.elements['n'+g.key].value.trim())}),left=missing().length,box=form.querySelector('.error');
 const go=el=>{const d=el.closest('details');if(d)d.open=true;el.scrollIntoView({block:'center'});el.focus()};
 box.innerHTML=[left&&['goals',left===1?'1 objective not marked yet.':left+' objectives not marked yet.'],!r.en.trim()&&['en','The English summary is missing.'],!r.zh.trim()&&['zh','The Chinese summary is missing.']].filter(Boolean).map(([k,t])=>'<button type="button" data-gap="'+k+'">'+t+'</button>').join('');
 for(const b of box.children)b.onclick=()=>{const g=b.dataset.gap==='goals'?missing()[0]:null;if(g)go(form.elements['s'+g.key]);else if(b.dataset.gap!=='goals')go(form.elements[b.dataset.gap])};
 if(bad.length)go(form.elements['n'+bad[0]])
}
