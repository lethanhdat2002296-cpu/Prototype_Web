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
function reportPage(){
 data=setup();
 const visible=classes.filter(c=>c.centre==='Tampines'&&(role!=='teacher'||c.id==='sunbeams')),cls=visible.find(c=>c.id===filters.cls)||visible[0];
 const calendar=read('bba117-release-calendar-v1',null);
 const cal=calendar?.calendars?.find(c=>c.brand===cls.brandId&&c.centre===cls.centre&&+c.year===2026);
 const terms=calendar&&!cal?[]:reportingPeriods(cls,cal),term=terms.find(t=>t.id===filters.period)||terms.find(t=>t.from<=today&&today<=t.to)||terms.at(-1);
 if(!term){main.innerHTML=note('No reporting period for this centre.',true);return}
 const released=Academic.savedFor(cal?.periods||{},term.id,term.label.split(' · ')[0],terms.map(t=>t.id))?.released;
 const defs=templatesFor(cls,term).filter(t=>t.status!=='Draft'),scale=scaleFor(cls)?.levels||[];
 const goals=defs.flatMap(t=>t.goals.map(([domain,section,text],i)=>({key:t.id+'_'+i,domain,section,text,lang:t.language})));
 const teacher='Priya Raman',assistant='Mei Lin',group=cls.id==='sunbeams';
 const user=role==='lead'?teacher:role==='teacher'?assistant:'Centre Director';
 const domainOwner=(g)=>group&&(g.lang==='Chinese'||g.domain==='Numeracy')?assistant:teacher;
 const key=name=>cls.id+'|'+term.year+'|'+term.id+'|'+name;
 const joined={'Ryan Lim':'2026-10-01','Sofia Lee':'2026-03-01','Noah Tan':'2026-02-02'};
 const allowed=name=>Academic.addDays(ClassPosts.removalDate(joined[name]||'2025-06-01',3),-1)<=term.from;
 const complete=(r,g)=>r.scores[g.key]&&(r.scores[g.key]!=='skip'||(r.reasons[g.key]&&r.notes[g.key]?.trim()));
 const count=r=>r.goals.filter(g=>complete(r,g)).length;
 const ready=r=>r.goals.length&&count(r)===r.goals.length&&r.en.trim()&&r.zh.trim();
 const state=r=>r.state==='Scheduled'&&released?'Published':r.state||(ready(r)?'Ready to send':count(r)||r.en||r.zh||Object.values(r.notes).some(Boolean)?'Part-way':'Not started');
 function record(name){
 if(db.reports[key(name)]){
 const saved=db.reports[key(name)];
 if(saved.state==='Scheduled'&&released){saved.state='Published';saved.log.unshift({at:now(),action:'Published',by:'Release calendar',info:'Parent notification · '+name});localStorage.setItem(storageKey,JSON.stringify(db))}
 return saved
 }
 const r={name,goals,scale,notes:{},reasons:{},scores:{},comments:{},en:'',zh:'',log:[],by:''};
 if(cls.id==='sunbeams'&&goals.length&&scale.length&&name!=='Noah Tan'){
 for(const g of goals)r.scores[g.key]=scale[Math.min(1,scale.length-1)].id;
 r.en='Shows curiosity and shares ideas with friends.';r.zh='喜欢探索，也乐于与同伴分享自己的想法。';r.by=teacher;
 if(name==='Mia Wong')r.state='With the director';
 if(name==='Chloe Tan'){r.state='Sent back';r.feedback='Please include a recent example of group work.'}
 r.log=[{by:r.feedback?'Centre Director':teacher,action:r.state||'Save draft',info:r.feedback||term.label,at:date(term.from)}]
 }
 return r
 }
 const reports=cls.children.filter(allowed).sort().map(record);
 const missing=r=>[count(r)<r.goals.length?(r.goals.length-count(r))+' objectives remaining.':'',!r.en.trim()?'English summary required.':'',!r.zh.trim()?'Chinese summary required.':''].filter(Boolean).join(' ');
 const current=reports.filter(r=>search(r.name)&&match('status',state(r))&&(!filters.teacher||r.goals.some(g=>domainOwner(g)===filters.teacher)));
 const editable=r=>role==='cd'?state(r)==='With the director':['lead','teacher'].includes(role)&&!['With the director','Scheduled','Published'].includes(state(r))&&r.goals.length&&r.scale.length;
 const buttons=r=>[['View','view'],editable(r)&&[role==='cd'?'Review report':'Mark report','mark'],role==='lead'&&ready(r)&&editable(r)&&['Submit report','submit']];
 main.innerHTML=title('Progress reports','Small Wonder Tampines · '+cls.level+' · '+term.label,
 '<a target="_top" href="../index.html?school=calendar">Release calendar ↗</a>')+
 '<div class="grid">'+[['Reporting period',released?'Released':'Held'],['Children',reports.length],['With the director',reports.filter(r=>state(r)==='With the director').length],['Published',reports.filter(r=>state(r)==='Published').length]].map(([t,v])=>'<div class="tile"><small>'+t+'</small><div class="stat">'+esc(v)+'</div></div>').join('')+'</div>'+
 (!goals.length||!scale.length?note('No published checklist or rating scale is available for this class.',true):'')+
 (role==='cd'?btn('Waiting for you','waiting')+' ':'')+list('Progress reports',['Child','Class','Period','Teacher','Objectives','Summary','Status','Last edited by','Actions'],current.map(r=>[btn(r.name,'view',r.name,'link'),cls.name,esc(term.label),teacher+(group?'<small>'+assistant+'</small>':''),count(r)+' / '+r.goals.length+'<progress max="'+(r.goals.length||1)+'" value="'+count(r)+'"></progress>',(r.en.trim()?'EN ✓':'EN —')+' · '+(r.zh.trim()?'中文 ✓':'中文 —'),pill(state(r)),esc(r.by||'—'),actionMenu(r.name,r.name,buttons(r))]),
 sel('cls',visible.map(x=>[x.id,x.name]),cls.id,'data-filter aria-label="Class"')+sel('period',terms.map(t=>[t.id,t.label]),term.id,'data-filter aria-label="Period"')+filter('teacher',group?[teacher,assistant]:[teacher],'All teachers')+filter('status',['Not started','Part-way','Ready to send','With the director','Sent back','Scheduled','Published'],'All statuses'))+
 (cls.children.length!==reports.length?note('Children must have attended for at least 3 months at the start of the period.'):'');
 function persist(r,event,info=''){
 r.from=term.from;r.label=term.label;r.by=user;audit(r,event,info);db.reports[key(r.name)]=r;save(event)
 }
 function confirmSend(r){
 if(!ready(r)||role!=='lead'||!editable(r))return;
 openForm('Submit report',note(r.name+' · '+term.label+' → Centre Director')+note('The report becomes read-only after submission.'),'Confirm',()=>{r.state='With the director';r.feedback='';persist(r,'Submitted')})
 }
 act=(a,id)=>{
 if(a==='waiting'){filters.status='With the director';return render()}
 const original=reports.find(x=>x.name===id);if(!original)return;
 const r=structuredClone(original),edit=a==='mark'&&editable(r),director=role==='cd'&&edit;
 if(a==='submit')return confirmSend(r);
 const domains=[...new Set(r.goals.map(g=>g.domain))],prev=Object.entries(db.reports).filter(([k,v])=>k!==key(r.name)&&v.name===r.name&&v.from<term.from);
 r.from=term.from;r.label=term.label;
 const card=domains.map((domain,j)=>{
 const members=r.goals.filter(g=>g.domain===domain),can=edit&&(director||members.some(g=>domainOwner(g)===user));
 return '<details open><summary>'+esc(domain)+' · '+members.length+'</summary>'+members.map(g=>{
 const disabled=edit&&(director||domainOwner(g)===user)?'':'disabled',k=g.key;
 return '<div class="target"><div><small>'+esc(g.lang+' · '+g.section+' · '+domainOwner(g))+'</small>'+esc(g.text)+'</div><div>'+sel('s'+k,[['','Choose rating'],...r.scale.map(l=>[l.id,l.name]),['skip','Skip']],r.scores[k],disabled+' aria-label="Rating"')+
 sel('r'+k,[['','Reason'], 'Not taught yet','Taught, not yet achieved'],r.reasons[k],disabled+' aria-label="Reason" '+(r.scores[k]==='skip'?'':'hidden'))+'</div>'+inp('n'+k,r.notes[k],'text',disabled+' placeholder="Remarks" aria-label="Remarks"')+'</div>'
 }).join('')+field('Domain comment',area('comment'+j,r.comments[domain],can?'':'disabled'))+'</details>'
 }).join('');
 const summary=(k,l)=>field(l,area(k,r[k],edit&&(director||role==='lead'||!group||k==='zh')?'':'disabled')+'<small class="counter"></small>');
 const form=openForm(r.name+' · '+term.label,pill(state(r))+(r.feedback?note(r.feedback,true):'')+(director?note(released?'Approval publishes this report.':'Approval schedules this report until the period is released.'):'')+card+
 '<div class="two">'+summary('en','Summary (English)')+summary('zh','Summary (Chinese)')+'</div><details><summary>Past reports</summary>'+prev.map(([,x])=>'<div class="tile"><b>'+esc(x.label)+'</b><p>'+esc(x.en)+'</p><p>'+esc(x.zh)+'</p></div>').join('')+(prev.length?'':note('No previous reports'))+'</details>'+historyBox(r),
 edit?director?'Approve':'Save draft':'',v=>{
 if(!edit)return;const send=form.dataset.send==='yes';form.dataset.send='';
 for(const g of r.goals){
 const k=g.key;if(!Object.hasOwn(v,'s'+k))continue;
 r.scores[k]=v['s'+k];r.notes[k]=v['n'+k];r.reasons[k]=v['r'+k];
 if(r.scores[k]==='skip'&&(!r.reasons[k]||!r.notes[k].trim())){form.elements['n'+k].focus();return fail('Select a reason and add remarks for skipped objectives.')}
 }
 domains.forEach((d,j)=>r.comments[d]=v['comment'+j]??r.comments[d]);r.en=v.en??r.en;r.zh=v.zh??r.zh;
 if(director){
 if(!ready(r))return fail(missing(r));
 openForm('Approve report',note(r.name+' · '+(released?'Published':'Scheduled')),'Confirm',()=>{r.state=released?'Published':'Scheduled';persist(r,'Approved',r.state)})
 }else if(send){if(!ready(r)){form.dataset.send='';return fail(missing(r))}confirmSend(r)}
 else persist(r,'Draft saved')
 },true,director?btn('Send back','return',id,'danger'):edit&&role==='lead'?btn('Submit report','sendReport',id):!edit&&editable(r)?primary(role==='cd'?'Review report':'Mark report','mark',id):'');
 form.onchange=e=>{if(e.target.name.startsWith('s'))e.target.nextElementSibling.hidden=e.target.value!=='skip'};
 for(const el of form.querySelectorAll('textarea')){el.oninput=()=>{el.style.height='auto';el.style.height=el.scrollHeight+5+'px';const c=el.nextElementSibling;if(c)c.textContent=el.value.length+' characters'};el.oninput()}
 form.querySelector('[data-act=sendReport]')?.addEventListener('click',e=>{e.stopPropagation();form.dataset.send='yes';form.requestSubmit()});
 form.querySelector('[data-act=return]')?.addEventListener('click',e=>{e.stopPropagation();openForm('Send back',field('Comment *',area('comment','','required')),'Send back',v=>{if(!v.comment.trim())return fail('Enter a comment.');r.state='Sent back';r.feedback=v.comment;persist(r,'Sent back',v.comment)})})
 }
}
