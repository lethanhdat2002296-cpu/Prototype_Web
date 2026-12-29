'use strict';
const PERIOD='Term / Month';
const thisYear=()=>+today.slice(0,4);
function reportingPeriods(cls,calendar,year=thisYear()){
 const terms=termsFor(cls).filter(t=>t.year===year);
 if(!terms.length||!calendar||calendar.type==='Termly')return terms;
 const result=[];
 if(calendar.type==='Semesterly'){
  for(let i=0;i<terms.length;i+=2){const first=terms[i],last=terms[i+1]||first,id='Half-year '+(i/2+1);result.push({...first,id,label:id+' · '+first.year,to:last.to})}
 }else{
  const from=terms[0].from,end=terms.at(-1).to;
  for(let d=from;d<=end;){
   const month=d.slice(0,7),number=+d.slice(5,7),last=monthEnd(month),to=last<end?last:end;
   result.push({year,id:'month-'+d.slice(0,4)+'-'+number,label:'Month '+number+' report · '+year,from:d,to});d=Academic.addDays(to,1)
  }
 }
 return result
}
const MIN_MONTHS=3,LEAD='Priya Raman',ASSISTANT='Mei Lin';
const DIRECTORS={'Small Wonder Tampines':'Ms Wong','Small Wonder Mountbatten':'Mr Edmund Goh','Small Wonder Bukit Timah':'Ms Felicia Tan','Agape Little Uni':'Mdm Ruth Lim','Odyssey Orchard':'Ms Karen Ong'},directorOf=cls=>DIRECTORS[centreOf(cls)]||'Centre Director · '+centreOf(cls);
const JOINED={'Ryan Lim':'2026-10-01','Toby Seah':'2026-11-02','Ruby Foo':'2026-10-12','Finn Lee':'2026-10-05','Sofia Lee':'2026-03-01','Noah Tan':'2026-02-02'};
const reportUser=()=>({lead:LEAD,teacher:ASSISTANT,hqadmin:'HQ Admin',cd:'Centre Director'})[role]||'';
// The release calendar of the centre for an academic year decides the periods: terms, half-years or months.
// It is found the way the Release calendar screen finds its year, by id, so the name of the year does not matter.
function releaseCalendar(cls,year){
 const saved=read('bba117-release-calendar-v1',null),years=Academic.yearsOf(cls.brand,cls.centre);
 return ReportSamples.addCalendars(saved?.calendars?saved:{calendars:[]}).calendars.find(c=>{
  if(c.brand!==cls.brandId||(c.centre!==cls.centre&&c.centre!==centreOf(cls)))return false;
  const y=Academic.pickYear(years,c.yearId,c.year);return !!y&&yearNumber(y)===year
 })
}
// One class in one reporting period: its goals, rating scale, release state and one record per child.
// terms: the periods that have started. periods: every period of the academic year.
function reportBook(cls,periodId,year=thisYear()){
 // Without a calendar a saved report is still read by term, but no new one can be created.
 const cal=releaseCalendar(cls,year);
 const periods=reportingPeriods(cls,cal,year),terms=periods.filter(t=>t.from<=today),term=periods.find(t=>t.id===periodId)||terms.at(-1)||periods[0];
 if(!term)return null;
 const release=Academic.savedFor(cal?.periods||{},term.id,term.label.split(' · ')[0],periods.map(t=>t.id)),released=!!release?.released;
 // A report the user created starts empty. The sample progress belongs to the sample reports.
 const blank=term.from>today||!!db.classReports?.some(e=>e.cls===cls.id&&e.made?.includes(year+'|'+term.id));
 const templates=templatesFor(cls,term).filter(t=>t.status!=='Draft'),scale=scaleFor(cls);
 // Each language is a checklist of its own, never a translation of another one (BBA-114 BR-002).
 const languages=templates.map(t=>({lang:t.language,name:t.name+' v'+t.version,goals:t.goals.map(([domain,section,text],i)=>({key:t.id+'_'+i,domain,section,text,lang:t.language}))}));
 return {cls,terms,periods,term,released,releasedOn:release?.date||'',blank,languages,type:cal?.type||'Termly',scale:scale?.levels||[],scaleName:scale?.scale.name||'',group:!!cls.co}
}
const bookKey=book=>[book.cls.id,book.term.year,book.term.id].join('|'),reportKey=(book,name)=>bookKey(book)+'|'+name;
const ownerOf=(book,g)=>book.group&&(g.lang!=='English'||g.domain==='Numeracy')?book.cls.co:book.cls.leads[0];
const marked=(r,g)=>r.scores[g.key]&&(r.scores[g.key]!=='skip'||(r.reasons[g.key]&&r.notes[g.key]?.trim()));
const markedCount=r=>r.goals.filter(g=>marked(r,g)).length;
const reportReady=r=>r.goals.length&&markedCount(r)===r.goals.length&&r.summary.trim();
const reportState=r=>r.locked?'':r.state||(reportReady(r)?'Ready to send':markedCount(r)||r.summary||[...Object.values(r.notes),...Object.values(r.comments)].some(Boolean)?'Part-way':'Not started');
function publishIfReleased(book,r,at=now()){
 if(r.state!=='Scheduled'||!book.released)return false;
 r.state='Published';r.log.unshift({at,action:'Published',by:'Release calendar',info:'Parents notified · '+r.name});return true
}
// A report follows one language: its checklist, ratings, comments and summary. What was written in another language is kept with that language.
const PART=['goals','template','scores','notes','reasons','comments','summary'],emptyPart=l=>({goals:l?.goals||[],template:l?.name||'',scores:{},notes:{},reasons:{},comments:{},summary:''});
function setLanguage(book,r,lang){
 const next=book.languages.find(l=>l.lang===lang);
 if(!next||r.lang===lang)return;
 const kept={...r.kept,[r.lang]:Object.fromEntries(PART.map(k=>[k,r[k]]))};
 Object.assign(r,kept[lang]||emptyPart(next),{lang});delete kept[lang];r.kept=kept
}
// Records saved when one report still held every language.
function splitLanguages(book,r){
 if(r.lang)return r;
 const langs=distinct(r.goals.map(g=>g.lang)),part=l=>({...Object.fromEntries(['scores','notes','reasons','comments'].map(k=>[k,{...r[k]}])),goals:r.goals.filter(g=>g.lang===l),template:book.languages.find(x=>x.lang===l)?.name||'',summary:(l==='Chinese'?r.zh:r.en)||''});
 const lang=langs.includes('English')?'English':langs[0]||'English',kept=Object.fromEntries(langs.filter(l=>l!==lang).map(l=>[l,part(l)]));
 Object.assign(r,part(lang),{lang,kept});delete r.en;delete r.zh;return r
}
// A child keeps the language of the latest earlier report.
const languageOf=(book,name)=>Object.entries(db.reports).filter(([k,r])=>k.startsWith(book.cls.id+'|')&&k.endsWith('|'+name)&&r.lang&&r.from<=book.term.from).sort((a,b)=>b[1].from.localeCompare(a[1].from))[0]?.[1].lang||'';
function reportRecord(book,name){
 const id=reportKey(book,name),saved=db.reports[id]&&splitLanguages(book,db.reports[id]),{cls,term,scale,languages}=book;
 if(saved){if(publishIfReleased(book,saved))localStorage.setItem(storageKey,JSON.stringify(db));return saved}
 const joined=JOINED[name]||'2025-06-01',opens=Academic.addDays(ClassPosts.removalDate(joined,MIN_MONTHS),-1);
 const at=cls.children.indexOf(name),past=term.to<today&&term!==book.terms.at(-1),step=book.blank?'none':past?'approved':(STAGES[cls.stage]||[])[at],
  started=step&&step!=='none',known=started?'':languageOf(book,name),own=languages.find(l=>l.lang===known)||languages[at===2&&languages[1]?1:0];
 const r={name,scale,lang:own?.lang||'',...emptyPart(own),log:[],by:'',from:term.from,label:term.label};
 if(opens>term.from)return {...r,locked:true,joined};
 return r.goals.length&&scale.length&&started?sampleReport(book,r,step,past):r
}
// How far each child of a sample class is in the current period.
const STAGES={
 mixed:['ready','none','back','sent','part','ready','part','sent','part','none'],started:['part','none','none','part','none','ready','part'],ready:Array(8).fill('ready'),
 sent:['sent','approved','sent','approved','sent','sent','sent','sent']
};
const WORDS={English:['Shows curiosity and shares ideas with friends.','Joins group activities with confidence and helps others tidy up.','Is settling in and enjoys small group activities.','Listens carefully and tries new tasks before asking for help.'],
 Malay:['Suka meneroka dan berkongsi idea dengan rakan.','Yakin menyertai aktiviti kumpulan.','Semakin selesa dan gemar aktiviti kumpulan kecil.','Mendengar dengan teliti dan berani mencuba.'],
 Chinese:['喜欢探索，也乐于与同伴分享自己的想法。','能自信地参与小组活动，并主动帮助同伴。','逐渐适应环境，喜欢参加小组活动。','专心聆听，遇到新任务会先自己尝试。'],
 note:['Seen during morning circle.','Needs a reminder now and then.','Did this with a friend.']};
function sampleReport(book,r,step,past){
 const {cls,term,scale}=book,{goals}=r,lead=cls.leads[0],director='Centre Director · '+directorOf(cls),seed=[...r.name].reduce((n,c)=>(n*31+c.charCodeAt(0))%9973,7);
 const levels=Math.min(3,scale.length),at=(d,time)=>date(d)+', '+time,base=past?term.to:'2026-12-14',day=n=>past?Academic.addDays(base,-n):Academic.addDays(base,n);
 const count=step==='part'?Math.max(2,Math.round(goals.length*(4+seed%4)/10)):goals.length;
 goals.slice(0,count).forEach((g,i)=>{
  const x=seed+i*7;
  if(!past&&x%23===0){r.scores[g.key]='skip';r.reasons[g.key]='Not taught yet';r.notes[g.key]='Planned for next term.';return}
  r.scores[g.key]=scale[Math.min(levels-1,x%5===0?0:x%3===0?levels-1:1)].id;if(x%6===0)r.notes[g.key]=WORDS.note[x%3]
 });
 if(step!=='part')r.summary=(WORDS[r.lang]||WORDS.English)[seed%4];
 r.by=lead;r.log=[{by:lead,action:'Draft saved',info:'',at:at(day(0),'16:30:00')}];
 if(cls.co&&goals.some(g=>ownerOf(book,g)===cls.co)){r.log.unshift({by:cls.co,action:'Draft saved',info:'',at:at(day(0),'17:05:00')});r.by=cls.co}
 if(['part','ready'].includes(step))return r;
 const sentAt=at(past?day(0):'2026-12-16','10:'+String(5+seed%50).padStart(2,'0')+':00');
 r.log.unshift({by:lead,action:'Submitted',info:director,at:sentAt});r.by=lead;
 if(step==='sent')return Object.assign(r,{state:'With the director',sentBy:lead,sentRole:'lead',sentAt});
 r.by='Centre Director';
 if(step==='back'){Object.assign(r,{state:'Sent back',feedback:'Please include a recent example of group work.',feedbackBy:director,feedbackAt:'17/12/2026, 14:40:00'});r.by=lead;r.log.unshift({by:'Centre Director',action:'Sent back',info:r.feedback,at:r.feedbackAt});return r}
 r.state='Scheduled';r.log.unshift({by:'Centre Director',action:'Approved',info:'Scheduled',at:at(past?term.to:'2026-12-18','18:10:00')});publishIfReleased(book,r,book.releasedOn?at(book.releasedOn,'09:00:00'):now());
 return r
}
const canEditReport=r=>!r.locked&&r.goals.length&&r.scale.length&&(role==='cd'?reportState(r)==='With the director':['lead','teacher','hqadmin'].includes(role)&&!['With the director','Scheduled','Published'].includes(reportState(r)));
// Reports are created and changed while the period is Held. Once it is Released they can only be viewed.
const editableIn=book=>r=>!book.released&&canEditReport(r);
const canSubmit=()=>['lead','hqadmin'].includes(role);
// The homeroom teacher edits the whole report. A co-teacher edits the assigned part.
const mayMark=(book,g)=>['cd','hqadmin','lead'].includes(role)||ownerOf(book,g)===reportUser();
const canBulk=()=>['lead','teacher','hqadmin'].includes(role);
const maySummarise=(book,r)=>['cd','hqadmin','lead'].includes(role)||!book.group||r.lang!=='English';
const LOCKED='This child has been at the centre for less than '+MIN_MONTHS+' months.';
const summaryLabel=r=>'Summary ('+r.lang+')';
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
 text(summaryLabel(r),r,'summary',v.summary,opened.summary);
 return {bad,changes}
}
// ---- Class reports --------------------------------------------------------------
// One report is one class in one reporting period. Its children are marked inside it.
const myClasses=()=>classes.filter(c=>role==='lead'?c.leads.includes(LEAD):role==='teacher'?c.co===ASSISTANT:role==='cd'?centreOf(c)==='Small Wonder Tampines':true);
const canCreateReport=()=>['lead','hqadmin'].includes(role);
// A report covers one period of the class: a term, or two terms for a half-year calendar.
// A centre that releases every month has one report per child for each month of the term.
function reportGroups(cls,year=thisYear()){
 const book=reportBook(cls,'',year);if(!book)return [];
 if(book.type!=='Monthly')return book.periods.map(t=>({...t,parts:[t]}));
 const terms=termsFor(cls).filter(t=>t.year===year),out=[];
 for(const month of book.periods){
  const t=terms.filter(t=>t.from<=month.to).at(-1);if(!t)continue;
  let g=out.find(g=>g.id===t.id);if(!g)out.push(g={...t,parts:[]});g.parts.push(month)
 }
 return out
}
const groupKey=(cls,g)=>[cls.id,g.year,g.id].join('|');
const startedParts=g=>g.parts.filter(p=>p.from<=today);
// months: the periods of the group that have been created. A term has one, a term of a monthly centre has one for each month.
function classReports(){
 if(!db.classReports)return ReportSamples.books.flatMap(([id,back,on])=>{
  const cls=classes.find(c=>c.id===id),g=reportGroups(cls).filter(g=>g.from<=today).at(-1-back);
  return g?[{id:groupKey(cls,g),cls:id,year:g.year,period:g.id,months:startedParts(g).map(p=>p.id),teacher:cls.leads[0],log:[{at:date(on)+', 09:15:00',by:cls.leads[0],action:'Created',info:''}]}]:[]
 });
 const seen=new Map();
 for(const e of db.classReports){
  const cls=classes.find(c=>c.id===e.cls),year=e.year||+e.id.split('|')[1]||thisYear(),g=cls&&reportGroups(cls,year).find(g=>g.id===e.period||g.parts.some(p=>p.id===e.period));
  if(!g)continue;
  // A report saved for a single month belongs to the report of its term.
  const id=groupKey(cls,g),known=(e.months||[e.period]).filter(m=>g.parts.some(p=>p.id===m)),months=known.length?known:startedParts(g).map(p=>p.id),old=seen.get(id);
  if(old)old.months=distinct([...old.months,...months]);else seen.set(id,{...e,id,year,period:g.id,months})
 }
 return [...seen.values()]
}
// Reports of the classes this user works with. parts: one for each report a child gets in the period.
const openReports=()=>classReports().flatMap(entry=>{
 const cls=myClasses().find(c=>c.id===entry.cls),group=cls&&reportGroups(cls,entry.year).find(g=>g.id===entry.period);
 if(!group)return [];
 const parts=group.parts.filter(p=>entry.months.includes(p.id)).map(p=>{const book=reportBook(cls,p.id,entry.year);return {book,records:cls.children.map(n=>reportRecord(book,n))}}),now=parts.find(p=>p.book.term.id===openedPart)||parts.at(-1);
 return now?[{entry,group,parts,...now}]:[]
});
const isReleased=x=>x.parts.every(p=>p.book.released);
const allRecords=x=>x.parts.flatMap(p=>p.records);
const SENT=['With the director','Scheduled','Published'],REPORT_STATES=['Not started','Part-way','Ready to send','Sent back',...SENT];
function progressOf(records){
 const states=records.filter(r=>!r.locked).map(reportState),n=s=>states.filter(x=>s.includes(x)).length,all=states.length;
 const status=!all||n(['Not started'])===all?'Not started':n(['Published'])===all?'Published':n(['Scheduled','Published'])===all?'Scheduled':n(SENT)===all?'With the director':n(['Sent back'])?'Sent back':n(['Ready to send',...SENT])===all?'Ready to send':'Part-way';
 return {all,done:n(['Ready to send',...SENT]),sent:n(SENT),waiting:n(['With the director']),back:n(['Sent back']),status}
}
const ratio=(n,all)=>'<span data-order="'+n+'">'+n+' / '+all+'</span><progress max="'+(all||1)+'" value="'+n+'"></progress>';
const teacherCell=(cls,name)=>own(name)+(cls.co?'<small>'+own(cls.co)+'</small>':'');
const setupLinks='<span class="setup-links"><a target="_top" href="../index.html?school=calendar&doc=reports">Release calendar</a><a target="_top" href="../index.html?school=checklists&doc=reports">Checklist templates</a><a target="_top" href="../index.html?school=scales&doc=reports">Rating scales</a></span>';
const periodDates=t=>date(t.from)+' – '+date(t.to);
let openedBook='',openedPart='',listBefore=null,picked=new Set();
function enterReport(id,part=''){
 if(id&&!openedBook)listBefore={filters,pageNo,sorted,tab};
 openedBook=id;openedPart=part;picked=new Set();tab='children';filters={};pageNo=1;sorted={i:-1,dir:1};
 if(!id&&listBefore){({filters,pageNo,sorted,tab}=listBefore);listBefore=null}
 render()
}
function reportPage(){
 data=setup();main.onchange=null;
 const all=openReports(),opened=all.find(x=>x.entry.id===openedBook);
 act=(a,id)=>reportAction(all,a,id);
 if(opened)return classReportPage(opened);
 openedBook='';
 const waiting=role==='cd'?all.flatMap(x=>x.parts.filter(p=>!p.book.released).flatMap(p=>p.records.filter(r=>reportState(r)==='With the director').map(r=>({book:p.book,r})))).sort((a,b)=>stamp(a.r.sentAt).localeCompare(stamp(b.r.sentAt))):[];
 if(role==='cd')tab=['waiting','all'].includes(tab)?tab:'waiting';else tab='all';
 const top=role==='cd'?tabs([['waiting','Waiting for you ('+waiting.length+')'],['all','Progress reports']]):'',info='Learning · Progress reports';
 if(tab==='waiting'){
  main.innerHTML=top+title('Waiting for you',info,setupLinks)+list('Waiting for you',['Child','Class','Level',PERIOD,'Sent by','Sent at','Actions'],waiting.filter(x=>search([x.r.name,x.book.cls.name].join(' '))&&match('cls',x.book.cls.name)).map(({book,r})=>{const id=reportKey(book,r.name);return [btn(r.name,'open',id,'link',RAW),own(book.cls.name),esc(book.cls.level),esc(book.term.label),own(r.sentBy),timeCell(r.sentAt),actionMenu(r.name,id,childActions(book,r))]}),filter('cls',distinct(waiting.map(x=>x.book.cls.name)).map(n=>[n,n,1]),'All classes'));return
 }
 const raw=x=>distinct(x).map(n=>[n,n,1]),brand=all.filter(x=>match('brand',x.book.cls.brand)),centre=brand.filter(x=>match('centre',centreOf(x.book.cls)));
 const rows=centre.map(x=>({...x,p:progressOf(allRecords(x))})).filter(({entry,group,book,p})=>match('cls',book.cls.name)&&match('teacher',entry.teacher)&&match('year',String(entry.year))&&match('period',group.label)&&match('status',p.status)&&search([book.cls.brand,centreOf(book.cls),book.cls.name,entry.teacher,book.cls.co].join(' ')))
  .sort((a,b)=>stamp(b.entry.log.at(-1).at).localeCompare(stamp(a.entry.log.at(-1).at)));
 main.innerHTML=top+title('Progress reports',info,setupLinks+(canCreateReport()?primary('＋ Create report','create'):''))+'<div class="course-list">'+
 list('All reports',['Brand','Centre','Class','Teacher',PERIOD,'Children','Completed','Submitted','Status','Created by','Created on','Actions'],rows.map(({entry,group,parts,book:{cls,type},p})=>[
  own(cls.brand),own(centreOf(cls)),btn(cls.name,'report',entry.id,'link',RAW)+'<small>'+esc(cls.level)+'</small>',teacherCell(cls,entry.teacher),'<span data-order="'+group.to+'">'+esc(group.label)+'</span><small>'+periodDates(group)+'</small>'+(type==='Monthly'?'<small>'+perChild(parts.length)+'</small>':'')+pill(isReleased({parts})?'Released':'Held'),String(cls.children.length),ratio(p.done,p.all),ratio(p.sent,p.all),pill(p.status),...createdCells(entry.log),
  actionMenu(cls.name+' '+group.label,entry.id,[['View','report'],canCreateReport()&&p.status==='Not started'&&!parts.some(x=>x.book.released)&&['Delete','delete']])]),
  filter('brand',raw(all.map(x=>x.book.cls.brand)),'All brands')+filter('centre',raw(brand.map(x=>centreOf(x.book.cls))),'All centres')+filter('cls',raw(centre.map(x=>x.book.cls.name)),'All classes')+filter('teacher',raw(centre.map(x=>x.entry.teacher)),'All teachers')+filter('year',distinct(centre.map(x=>String(x.entry.year))).sort(),'All academic years')+filter('period',distinct(centre.filter(x=>match('year',String(x.entry.year))).map(x=>x.group.label)),'All terms / months')+filter('status',REPORT_STATES,'All statuses'))+'</div>'
}
const perChild=n=>'Monthly · '+n+(n===1?' report':' reports')+' per child',partName=t=>t.label.split(' · ')[0];
const childActions=(book,r)=>[['View','view'],editableIn(book)(r)&&[role==='cd'?'Review report':'Mark report','mark'],canSubmit()&&editableIn(book)(r)&&reportReady(r)&&['Submit report','submit']];
function classReportPage({entry,group,parts,book,records}){
 const {cls,released,languages,scale}=book,months=parts.length>1,every=months&&openedPart==='all',p=progressOf(every?parts.flatMap(x=>x.records):records),open=every?[]:records.filter(editableIn(book)),bulk=canBulk()&&open.length>0;
 if(!['children','history'].includes(tab))tab='children';
 picked=new Set([...picked].filter(n=>open.some(r=>r.name===n)));
 const top=btn('‹ All reports','back','','link')+title(cls.name+' · '+group.label,[centreOf(cls),cls.level,book.type,periodDates(group)].join(' · '),(every?'':pill(released?'Released':'Held'))+(tab==='children'?(bulk?btn('Mark whole class','bulkMark'):'')+(bulk&&canSubmit()?primary('Submit whole class','bulkSubmit'):''):''))+tabs([['children','Child list'],['history','History']]);
 if(tab==='history'){
  const events=[...entry.log.map(l=>({...l,child:'',part:''})),...parts.flatMap(x=>x.records.flatMap(r=>r.log.map(l=>({...l,child:r.name,part:partName(x.book.term)}))))].filter(l=>match('event',l.action)&&search([l.child,l.action,l.by,l.info].join(' '))).sort((a,b)=>stamp(b.at).localeCompare(stamp(a.at)));
  main.innerHTML=top+list('History',['When','Child',...(months?[PERIOD]:[]),'Action','Details','By'],events.map(l=>[timeCell(l.at),own(l.child),...(months?[esc(l.part||'—')]:[]),esc(l.action),'<div class="class-log">'+(l.info||'—').split(' / ').map(logLine).join(' / ')+'</div>',own(l.by)]),filter('event',distinct([...entry.log,...parts.flatMap(x=>x.records).flatMap(r=>r.log)].map(l=>l.action)),'All actions'));return
 }
 const rows=records.slice().sort((a,b)=>a.name.localeCompare(b.name)).filter(r=>search(r.name)&&(every||match('status',reportState(r)))&&match('lang',r.lang));
 const bar=months?'<div class="part-bar" role="group" aria-label="Reports of the period">'+[['all','All months',progressOf(allRecords({parts}))],...parts.map(x=>[x.book.term.id,partName(x.book.term),progressOf(x.records)])].map(([id,name,q])=>{const on=every?id==='all':id===book.term.id;return '<button type="button" data-act="part" data-id="'+esc(id)+'" class="'+(on?'on':'')+'" aria-pressed="'+on+'"><span>'+esc(name)+'</span><small>'+q.done+' / '+q.all+'</small></button>'}).join('')+'</div>':'';
 const tiles='<div class="grid">'+[['Children',records.length],['Completed',p.done+' / '+p.all],['With the director',p.waiting],['Sent back',p.back]].map(([t,v])=>'<div class="tile"><small>'+t+'</small><div class="stat">'+esc(v)+'</div></div>').join('')+'</div>';
 if(every){
  main.innerHTML=top+bar+tiles+list('Child list',['Child','Report language',...parts.map(x=>partName(x.book.term))],rows.map(r=>[own(r.name),r.locked?'—':esc(r.lang),...parts.map(x=>{const y=x.records.find(y=>y.name===r.name);return y.locked?'<small>'+LOCKED+'</small>':'<button type="button" class="state-link" data-act="open" data-id="'+esc(reportKey(x.book,y.name))+'" aria-label="'+esc(y.name+' · '+partName(x.book.term))+'">'+pill(reportState(y))+'</button><small>'+markedCount(y)+' / '+y.goals.length+'</small>'})]),filter('lang',distinct(records.map(r=>r.lang)).filter(Boolean),'All languages'));
  return
 }
 main.innerHTML=top+bar+tiles+(released?note('This period is released. Its reports can only be viewed.'):'')+
 (!languages.length||!scale.length?note(reportSetupError(book),true):'')+
 list('Child list',[...(bulk?[inp('pickAll','1','checkbox','aria-label="Select all"')]:[]),'Child','Report language','Objectives','Status','Last edited by','Actions'],rows.map(r=>{
  const id=reportKey(book,r.name),box=bulk?[editableIn(book)(r)?inp('pick',r.name,'checkbox',(picked.has(r.name)?'checked ':'')+'aria-label="'+esc(r.name)+'"'):'']:[];
  return r.locked?[...box,btn(r.name,'open',id,'link',RAW),'—','—','<small>'+LOCKED+'</small>','—',actionMenu(r.name,id,[['View','view']])]:
  [...box,btn(r.name,'open',id,'link',RAW),'<span>'+esc(r.lang)+'</span><small>'+own(r.template)+'</small>',ratio(markedCount(r),r.goals.length),pill(reportState(r)),own(r.by),actionMenu(r.name,id,childActions(book,r))]
 }),filter('lang',distinct(records.map(r=>r.lang)).filter(Boolean),'All languages')+filter('status',REPORT_STATES,'All statuses'));
 const sync=()=>{
  const boxes=$$('[name=pick]'),n=boxes.filter(b=>b.checked).length,all=$('[name=pickAll]'),mark=$('[data-act=bulkMark]'),send=$('[data-act=bulkSubmit]');
  if(all){all.checked=!!n&&n===boxes.length;all.indeterminate=n>0&&n<boxes.length;all.disabled=!boxes.length}
  if(mark)mark.textContent=picked.size?'Mark selected ('+picked.size+')':'Mark whole class';
  if(send)send.textContent=picked.size?'Submit selected ('+picked.size+')':'Submit whole class'
 };
 main.onchange=e=>{
  if(e.target.name==='pickAll')for(const b of $$('[name=pick]')){b.checked=e.target.checked;b.checked?picked.add(b.value):picked.delete(b.value)}
  else if(e.target.name==='pick')e.target.checked?picked.add(e.target.value):picked.delete(e.target.value);
  else return;
  sync()
 };
 sync()
}
function reportAction(all,a,id){
 if(a==='back')return enterReport('');
 if(a==='create'&&canCreateReport())return createReportForm();
 const [c,y,t,name]=id.split('|'),key=[c,y,t].join('|'),holds=x=>x.parts.find(p=>bookKey(p.book)===key),x=all.find(x=>x.entry.id===(openedBook||key))||all.find(holds);
 if(a==='part'){openedPart=id;picked=new Set();pageNo=1;return render()}
 if(!x)return;
 if(a==='report'||a==='view'&&!name)return enterReport(x.entry.id,x.entry.id===key?'':t);
 if(a==='delete'&&canCreateReport()&&progressOf(allRecords(x)).status==='Not started'&&!x.parts.some(p=>p.book.released))return openForm('Delete report',facts([['Class',x.book.cls.name],['Centre',centreOf(x.book.cls)],[PERIOD,x.group.label]])+note('Delete this report?',true),'Delete',()=>{
  db.classReports=classReports().filter(e=>e.id!==id);save('Report deleted.')
 });
 const open=x.records.filter(editableIn(x.book)),chosen=()=>picked.size?open.filter(r=>picked.has(r.name)):open;
 if(a==='bulkMark'&&canBulk()&&open.length)return bulkMark(x.book,chosen().map(r=>structuredClone(r)));
 if(a==='bulkSubmit'&&canSubmit()&&open.length)return bulkSubmit(x.book,chosen());
 const {book,records}=holds(x)||x,r=records.find(r=>r.name===name);if(!r)return;
 if(a==='submit'&&canSubmit()&&editableIn(book)(r))return submitReport(book,structuredClone(r),{});
 if(['open','view','mark'].includes(a))openReport(book,structuredClone(r),(a==='mark'||a==='open'&&role==='cd')&&editableIn(book)(r))
}
// Brand, centre, class and the teacher in charge. Each choice narrows the next one.
function reportSetupError(book){
 if(!book.languages.length&&!book.scale.length)return 'No matching published checklist or rating scale.';
 if(!book.languages.length)return 'No matching published checklist.';
 if(!book.scale.length)return 'No rating scale for this centre or brand.';
 return '';
}
function createReportForm(){
 data=setup();
 const sites=Object.entries(ReportSamples.checklistSites).flatMap(([brand,list])=>list.map(name=>({brand,name})));
 const mine=myClasses(),entries=classReports(),has=(cls,g,p,list=entries)=>list.some(e=>e.id===groupKey(cls,g)&&e.months.includes(p.id));
 // The Held periods of the release calendar. A released period is not offered, and one with a report cannot be chosen again.
 const choices=(cls,year,list)=>releaseCalendar(cls,year)?reportGroups(cls,year).flatMap(g=>g.parts.map(p=>({g,p,why:has(cls,g,p,list)?'Already created':''}))).filter(x=>!reportBook(cls,x.p.id,year).released):[];
 const f=openForm('Create report','<div class="two">'+field('Brand *',sel('brand',[],'','required'))+field('Centre *',sel('centre',[],'','required'))+field('Class *',sel('cls',[],'','required'))+field('Teacher in charge *',sel('teacher',[],'','required'))+field('Academic year *',sel('year',[],'','required'))+field('Term / Month *',sel('period',[],'','required'))+'</div>','Save',v=>{
  db=read(storageKey,null)||db;
  data=setup();
  const cls=mine.find(c=>c.id===v.cls),year=+v.year,found=choices(cls,year,classReports()).find(x=>x.p.id===v.period);
  // The calendar may have changed while the form was open.
  if(!found)return fieldError(f,'period','This period is released. Its reports can only be viewed.');
  const {g,p,why}=found,book=reportBook(cls,p.id,year),id=groupKey(cls,g);
  if(why)return fieldError(f,'period','This class already has a report for this period.');
  if(!book.languages.length||!book.scale.length)return fieldError(f,'cls',reportSetupError(book));
  const list=classReports(),old=list.find(e=>e.id===id),entry=old||{id,cls:cls.id,year,period:g.id,months:[],teacher:v.teacher};
  entry.months=[...entry.months,p.id];entry.made=[...(entry.made||[]),year+'|'+p.id];audit(entry,'Created',p.label);entry.log[0].by=reportUser();
  db.classReports=old?list:[...list,entry];filters={};pageNo=1;sorted={i:-1,dir:1};tab='all';save('Report created.')
 });
 const info=document.createElement('div');
 info.setAttribute('aria-live','polite');
 f.elements.period.closest('.two').after(info);
 const e=f.elements,fill=(name,rows,empty)=>{const keep=e[name].value,ids=rows.map(x=>Array.isArray(x)?x[0]:x);e[name].innerHTML=opts([['',rows.length?'Choose':empty||'—'],...rows],ids.includes(keep)?keep:rows.length===1?ids[0]:'')};
 function refresh(){
  const raw=x=>distinct(x).map(n=>[n,n,1]);
  fill('brand',raw(sites.map(c=>c.brand)));
  const inBrand=mine.filter(c=>c.brand===e.brand.value);fill('centre',raw(sites.filter(c=>c.brand===e.brand.value).map(c=>c.name)));
  fill('cls',inBrand.filter(c=>centreOf(c)===e.centre.value).map(c=>[c.id,c.name+' · '+c.level,1]),e.centre.value?'No assigned class at this centre':'—');
  const cls=mine.find(c=>c.id===e.cls.value);
  fill('teacher',cls?raw(cls.leads):[]);if(cls&&!e.teacher.value)e.teacher.value=cls.leads[0];
  const years=cls?distinct(termsFor(cls).map(t=>t.year)).sort():[];
  fill('year',years.map(String),cls?'No academic year set up':'—');if(years.includes(thisYear())&&!e.year.value)e.year.value=thisYear();
  const all=cls&&e.year.value?choices(cls,+e.year.value):[],free=all.filter(x=>!x.why),keep=e.period.value,now_=free.filter(x=>x.p.from<=today).at(-1)||free[0];
  e.period.innerHTML='<option value="">'+(free.length?'Choose':!cls||!e.year.value?'—':releaseCalendar(cls,+e.year.value)?'No period can be selected':'No release calendar for this academic year')+'</option>'+all.map(({p,why})=>'<option value="'+esc(p.id)+'"'+(why?' disabled':'')+'>'+esc(partName(p)+' · '+periodDates(p)+(why?' · '+why:''))+'</option>').join('');
  e.period.value=free.some(x=>x.p.id===keep)?keep:now_?.p.id||'';
  const book=e.period.value&&reportBook(cls,e.period.value,+e.year.value);
  info.innerHTML=book?'<div class="note'+(reportSetupError(book)?' warn':'')+'">'+
   '<strong>Checklist</strong> · '+(book.languages.length?esc(book.languages.map(l=>l.name).join(', ')):
    '<span>No matching published checklist.</span> '+esc([centreOf(cls),cls.level,book.term.year].join(' · '))+' · <span>Effective by</span> '+date(checklistCutoff(book.term)))+
   '<br><strong>Rating scale</strong> · '+(book.scale.length?esc(book.scaleName):'<span>No rating scale for this centre or brand.</span>')+'</div>':'';
 }
 const names=['brand','centre','cls','teacher','year','period'];
 // A field filled by an earlier choice no longer needs its message.
 for(const n of names)e[n].oninput=()=>{refresh();for(const k of names)if(e[k].value){e[k].removeAttribute('aria-invalid');e[k].closest('.field').querySelector('.field-error')?.remove()}};
 refresh()
}
// Children down the side, the objectives of one domain across the top. A column can be set for everyone at once.
function bulkMark(book,records){
 const langs=distinct(records.map(r=>r.lang)),of=l=>records.filter(r=>r.lang===l),key=g=>g.lang+'|'+g.domain;
 const goalsOf=l=>[...new Map(of(l).flatMap(r=>r.goals).map(g=>[g.key,g])).values()],areas=langs.flatMap(l=>distinct(goalsOf(l).map(key)));
 const areasOf=l=>areas.filter(d=>d.startsWith(l+'|')),can=d=>goalsOf(d.split('|')[0]).some(g=>key(g)===d&&mayMark(book,g)),scaleOf=r=>r.scale.map(l=>[l.id,l.name,1]),index=r=>records.indexOf(r);
 const table=d=>{const l=d.split('|')[0],cols=goalsOf(l).filter(g=>key(g)===d);
  return '<div class="scroll mark-grid"><table style="min-width:'+(150+cols.length*170)+'px"><thead><tr><th>Child</th>'+cols.map(g=>'<th data-goal="'+esc(g.key)+'">'+own(g.text)+'<small></small>'+(mayMark(book,g)?sel('',[['','Set whole column'],...scaleOf(of(l)[0])],'','data-column="'+esc(g.key)+'" aria-label="Set whole column"'):'')+'</th>').join('')+'</tr></thead><tbody>'+
   of(l).map(r=>'<tr><td>'+own(r.name)+'</td>'+cols.map(g=>{
    if(!r.goals.some(x=>x.key===g.key))return '<td>—</td>';
    const v=r.scores[g.key]||'';
    return '<td>'+sel('m'+index(r)+'_'+g.key,[['','Not rated'],...scaleOf(r),...(v==='skip'?[['skip','Skip']]:[])],v,(mayMark(book,g)?'':'disabled ')+'data-cell="'+esc(g.key)+'" aria-label="'+esc(r.name+' · '+g.text)+'"')+'</td>'}).join('')+'</tr>').join('')+'</tbody></table></div>'};
 const first=langs.find(l=>areasOf(l).some(can))||langs[0];
 const f=openForm('Mark children','<p>'+own(book.cls.name)+' · <span>'+esc(book.term.label)+'</span> · '+own(book.scaleName)+'</p>'+
  '<div class="bar mark-tools">'+field('Report language',sel('lang',langs.map(l=>[l,l]),first))+field('Domain',sel('domain',[]))+'<label class="mark-blank">'+inp('blank','1','checkbox','checked')+'<span>Only fill children without a rating</span></label></div>'+
  areas.map(d=>'<div data-area="'+esc(d)+'">'+table(d)+'</div>').join('')+note('To skip an objective or write a summary, open the report of the child.'),'Save draft',()=>{
  const value=(i,k)=>f.elements['m'+i+'_'+k]?.value,edits=new Map();
  records.forEach((r,i)=>{
   const v={};
   for(const g of r.goals)if(mayMark(book,g)&&value(i,g.key)!==(r.scores[g.key]||''))Object.assign(v,{['s'+g.key]:value(i,g.key),['r'+g.key]:'',['n'+g.key]:r.notes[g.key]||''});
   if(Object.keys(v).length)edits.set(r.name,v)
  });
  if(!edits.size)return nothingChanged();
  const n=commitReports(book,records.filter(r=>edits.has(r.name)),(r,opened)=>{applyReport(r,edits.get(r.name),opened);reportAudit(r,'Marked with the class')});
  closeAll();render();toast(countText(n,'report','reports')+' saved.')
 },true);
 f.closest('dialog').classList.add('wide');
 const e=f.elements,count=()=>{for(const th of f.querySelectorAll('[data-goal]')){const cells=[...f.querySelectorAll('[data-cell]')].filter(x=>x.dataset.cell===th.dataset.goal);th.querySelector('small').textContent=cells.filter(x=>x.value).length+' / '+cells.length}};
 const show=()=>{for(const a of f.querySelectorAll('[data-area]'))a.hidden=a.dataset.area!==e.domain.value};
 const domains=()=>{const list=areasOf(e.lang.value);e.domain.innerHTML=opts(list.map(d=>[d,d.split('|')[1],1]),list.find(can)||list[0]);show()};
 e.lang.oninput=domains;e.domain.oninput=show;
 f.addEventListener('change',ev=>{
  const k=ev.target.dataset.column;
  if(k&&ev.target.value)for(const x of f.querySelectorAll('[data-cell]'))if(x.dataset.cell===k&&(!x.value||!e.blank.checked))x.value=ev.target.value;
  if(k)ev.target.value='';
  count()
 });
 domains();count()
}
const gapsOf=r=>{const left=r.goals.length-markedCount(r);return [left&&(left===1?'1 objective not marked yet.':left+' objectives not marked yet.'),!r.summary.trim()&&'The summary is missing.'].filter(Boolean)};
// Finished reports are sent together. The others stay as they are, with what is missing.
function bulkSubmit(book,records){
 const ready=records.filter(reportReady),{cls,term}=book;
 openForm('Submit reports',facts([['Class',cls.name],[PERIOD,term.label],['Centre Director',directorOf(cls)]])+
  grid(['Child','Report language','Status','Result'],records.map(r=>[own(r.name),esc(r.lang),pill(reportState(r)),reportReady(r)?pill('Ready to send'):gapsOf(r).map(t=>'<small>'+t+'</small>').join('')]))+
  note(ready.length?'Reports that are not finished stay with the teacher. Submitted reports become read-only.':'No report is ready to send.',!ready.length),ready.length?'Submit ('+ready.length+')':'',()=>{
  const n=commitReports(book,ready.map(r=>structuredClone(r)),markSubmitted);
  if(n)tellDirector(book,'Reports waiting for you',cls.name+' · '+term.label+' · '+n,bookKey(book));
  picked=new Set();closeAll();render();toast(countText(n,'report','reports')+' submitted.')
 },true)
}
function markSubmitted(r,opened,book){
 const again=r.state==='Sent back';
 Object.assign(r,{state:'With the director',feedback:'',feedbackBy:'',feedbackAt:'',sentBy:reportUser(),sentRole:role,sentAt:now()});
 reportAudit(r,again?'Resubmitted':'Submitted','Centre Director · '+directorOf(book.cls))
}
// The demo Centre Director works at Small Wonder Tampines.
const tellDirector=(book,heading,text,target)=>{if(centreOf(book.cls)==='Small Wonder Tampines')notify('reports7',['cd'],heading,text,target)};
// Saves several reports in one go. A report that was sent or approved meanwhile is left out.
function commitReports(book,opened,edit){
 db=read(storageKey,null)||createData();book=reportBook(book.cls,book.term.id,book.term.year)||book;
 let n=0;
 for(const o of opened){
  const r=structuredClone(reportRecord(book,o.name));
  if(!editableIn(book)(r))continue;
  edit(r,o,book);r.by=reportUser();db.reports[reportKey(book,r.name)]=r;n++
 }
 if(n){db.rev=(db.rev||0)+1;localStorage.setItem(storageKey,JSON.stringify(db))}
 return n
}
// Always works on the latest saved record, so two windows cannot overwrite each other.
function commitReport(book,opened,allowed,edit){
 db=read(storageKey,null)||createData();book=reportBook(book.cls,book.term.id,book.term.year)||book;
 if(book.released){closeAll();render();toast('This period is released. Its reports can only be viewed.');return null}
 const r=structuredClone(reportRecord(book,opened.name));
 if(!allowed(r)){closeAll();render();toast('This report has already been processed. · '+reportState(r));return null}
 const result=edit(r);
 r.by=reportUser();db.reports[reportKey(book,r.name)]=r;db.rev=(db.rev||0)+1;localStorage.setItem(storageKey,JSON.stringify(db));
 return {r,...result}
}
const reportAudit=(r,action,info='')=>r.log.unshift({at:now(),by:reportUser(),action,info});
function submitReport(book,opened,typed){
 ask('Submit report',facts([['Child',opened.name],[PERIOD,book.term.label],['Centre Director',directorOf(book.cls)]])+note('The report becomes read-only after submission.'),'Submit',()=>{
  const done=commitReport(book,opened,canEditReport,r=>{applyReport(r,typed,opened);markSubmitted(r,opened,book)});
  if(!done)return;tellDirector(book,'Report waiting for you',opened.name+' · '+book.term.label+' · '+reportUser(),reportKey(book,opened.name));closeAll();render();toast('Submitted')
 })
}
function openReport(book,r,edit){
 const id=reportKey(book,r.name),director=role==='cd'&&edit,{term,released}=book;
 if(r.locked)return openForm(r.name+' · '+term.label,note(LOCKED,true)+facts([['Joined',date(r.joined)],['Period starts',date(term.from)]]));
 // The language decides the checklist, so the teacher in charge can still change it while the report is open for edits.
 const changeable=edit&&canSubmit()&&book.languages.length>1,domains=[...new Set(r.goals.map(g=>g.domain))];
 const card=domains.map((domain,j)=>{
 const members=r.goals.filter(g=>g.domain===domain),can=edit&&members.some(g=>mayMark(book,g));
 return '<details open><summary>'+esc(domain)+' · '+members.length+'</summary>'+members.map(g=>{
 const disabled=edit&&mayMark(book,g)?'':'disabled',k=g.key;
 return '<div class="target"><div><small>'+esc([g.section,ownerOf(book,g)].filter(Boolean).join(' · '))+'</small>'+own(g.text)+'</div><div>'+sel('s'+k,[['','Choose rating'],...r.scale.map(l=>[l.id,l.name,1]),['skip','Skip']],r.scores[k],disabled+' aria-label="Rating"')+
 sel('r'+k,[['','Reason'], 'Not taught yet','Taught, not yet achieved'],r.reasons[k],disabled+' aria-label="Reason" '+(r.scores[k]==='skip'?'':'hidden'))+'</div>'+inp('n'+k,r.notes[k],'text',disabled+' placeholder="Remarks" aria-label="Remarks"')+'</div>'
 }).join('')+field('Domain comment',area('comment'+j,r.comments[domain],can?'':'disabled'))+'</details>'
 }).join('');
 const summary=field(summaryLabel(r),area('summary',r.summary,edit&&maySummarise(book,r)?'':'disabled')+'<small class="counter"></small>');
 const form=openForm(r.name+' · '+term.label,pill(reportState(r))+(r.feedback?'<div class="note warn"><b>'+own(r.feedback)+'</b><small>'+esc((r.feedbackBy||'Centre Director')+(r.feedbackAt?' · '+r.feedbackAt:''))+'</small></div>':'')+
 facts([['Class',book.cls.name],['Teacher',[...book.cls.leads,book.cls.co].filter(Boolean).join(', ')],[PERIOD,periodDates(term)]])+
 (changeable?'<div class="two">'+field('Report language *',sel('lang',book.languages.map(l=>[l.lang,l.lang]),r.lang))+'</div>':facts([['Report language',r.lang]]))+
 '<div class="kv"><span>Checklist template</span><strong>'+own(r.template)+'</strong></div>'+facts([['Rating scale',book.scaleName]])+
 (role==='cd'?facts([['Sent by',r.sentBy?r.sentBy+' · '+r.sentAt:''],['Last edited by',r.by],['Reporting period',released?'Released':'Held']]):'')+
 (director?note('Approval schedules this report until the period is released.'):'')+card+
 summary,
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
 r.comments=done.r.comments;r.summary=done.r.summary;r.log=done.r.log;
 form.elements['n'+bad[0]].focus();toast('Draft saved, except the highlighted objectives.')
 },true,director?btn('Send back','return',id,'danger'):edit&&canSubmit()?btn('Submit report','sendReport',id):!edit&&editableIn(book)(r)?primary(role==='cd'?'Review report':'Edit','mark',id):'');
 function approve(v){
  const next='Scheduled';
  ask('Approve report',facts([['Child',r.name],[PERIOD,term.label],['Status after approval',next]]),'Approve',()=>{
   const done=commitReport(book,r,canEditReport,x=>{const {changes}=applyReport(x,v,r);if(changes.length)reportAudit(x,'Edited',changes.join(' / '));x.state=next;x.approvedAt=now();reportAudit(x,'Approved',next)});
   if(!done)return;closeAll();render();toast('Approved')
  })
 }
 if(changeable)form.elements.lang.oninput=()=>{
  const box=form.elements.lang,to=box.value,typed=Object.fromEntries(new FormData(form)),next=book.languages.find(l=>l.lang===to);box.value=r.lang;
  ask('Change report language',facts([['Child',r.name],['From',r.lang],['To',to]])+'<div class="kv"><span>Checklist template</span><strong>'+own(next.name)+'</strong></div>'+note('The report uses the checklist of the new language. What you marked so far is saved with the old one.'),'Change',()=>{
   const done=commitReport(book,r,canEditReport,x=>{applyReport(x,typed,r);const from=x.lang;setLanguage(book,x,to);reportAudit(x,'Language changed','Report language · '+from+' → '+to)});
   if(!done)return;askBox.close();render();openReport(book,structuredClone(done.r),true)
  })
 };
 form.onchange=e=>{if(e.target.matches('.target select[name^=s]')){const why=e.target.nextElementSibling;why.hidden=e.target.value!=='skip';e.target.closest('.target').querySelector('.field-error')?.remove()}};
 for(const el of form.querySelectorAll('textarea')){el.oninput=()=>{el.style.height='auto';el.style.height=el.scrollHeight+5+'px';const c=el.nextElementSibling;if(c)c.textContent=el.value.length.toLocaleString('en')+' characters'};el.oninput()}
 form.querySelector('[data-act=sendReport]')?.addEventListener('click',e=>{e.stopPropagation();form.dataset.send='yes';form.requestSubmit()});
 form.querySelector('[data-act=return]')?.addEventListener('click',e=>{e.stopPropagation();
  const v=Object.fromEntries(new FormData(form)),{changes}=applyReport(structuredClone(r),v,r);
  ask('Send back',(changes.length?note('Your edits to this report are saved with the comment.'):'')+field('Comment *',area('comment','','required data-required="Enter a comment so the teacher knows what to change."')),'Send back',({comment})=>{
   let to='lead';
   const done=commitReport(book,r,canEditReport,x=>{const {changes}=applyReport(x,v,r);if(changes.length)reportAudit(x,'Edited',changes.join(' / '));to=x.sentRole||'lead';Object.assign(x,{state:'Sent back',feedback:comment.trim(),feedbackBy:'Centre Director · '+directorOf(book.cls),feedbackAt:now()});reportAudit(x,'Sent back',comment.trim())});
   if(!done)return;notify('reports7',[to],'Report sent back',r.name+' · '+term.label,id);closeAll();render();toast('Sent back')
  })})
}
// What is still missing, as links that jump to it.
function showGaps(form,r,bad){
 const missing=()=>r.goals.filter(g=>{const s=form.elements['s'+g.key];const v=s.value;return !v||v==='skip'&&(!form.elements['r'+g.key].value||!form.elements['n'+g.key].value.trim())}),left=missing().length,box=form.querySelector('.error');
 const go=el=>{const d=el.closest('details');if(d)d.open=true;el.scrollIntoView({block:'center'});el.focus()};
 box.innerHTML=[left&&['goals',left===1?'1 objective not marked yet.':left+' objectives not marked yet.'],!r.summary.trim()&&['summary','The summary is missing.']].filter(Boolean).map(([k,t])=>'<button type="button" data-gap="'+k+'">'+t+'</button>').join('');
 for(const b of box.children)b.onclick=()=>{const g=b.dataset.gap==='goals'?missing()[0]:null;if(g)go(form.elements['s'+g.key]);else if(b.dataset.gap!=='goals')go(form.elements[b.dataset.gap])};
 if(bad.length)go(form.elements['n'+bad[0]])
}
