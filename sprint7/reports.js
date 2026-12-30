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
function releaseCalendar(cls,year,store){
 const saved=store||read('bba117-release-calendar-v1',null),years=Academic.yearsOf(cls.brand,cls.centre);
 return ReportSamples.addCalendars(saved?.calendars?saved:{calendars:[]}).calendars.find(c=>{
  if(c.brand!==cls.brandId||(c.centre!==cls.centre&&c.centre!==centreOf(cls)))return false;
  const y=Academic.pickYear(years,c.yearId,c.year);return !!y&&yearNumber(y)===year
 })
}
// One class in one reporting period: its goals, rating scale, release state and one record per child.
// released: HQ closed the period, so nothing new is created or changed in it.
// due: its last day, the release date, has come, so an approved report goes to parents at once.
const storedReport=(cls,year,period)=>db.classReports?.find(e=>e.cls===cls.id&&(e.year||+e.id.split('|')[1])===year&&(e.period===period||e.months?.includes(period)));
// terms: the periods that have started. periods: every period of the academic year.
function reportBook(cls,periodId,year=thisYear()){
 // Without a calendar a saved report is still read by term, but no new one can be created.
 const cal=releaseCalendar(cls,year);
 const periods=reportingPeriods(cls,cal,year),terms=periods.filter(t=>t.from<=today),term=periods.find(t=>t.id===periodId)||terms.at(-1)||periods[0];
 if(!term)return null;
 const release=Academic.savedFor(cal?.periods||{},term.id,term.label.split(' · ')[0],periods.map(t=>t.id)),released=!!release?.released,entry=storedReport(cls,year,term.id);
 // A report the user created starts empty. The sample progress belongs to the sample reports.
 const blank=term.from>today||!!entry?.made?.includes(year+'|'+term.id),teachers=entry?.teachers?.length?entry.teachers:teachersOf(cls);
 const templates=templatesFor(cls,term).filter(t=>t.status!=='Draft'),scale=scaleFor(cls);
 // Each language is a checklist of its own, never a translation of another one (BBA-114 BR-002).
 const languages=templates.map(t=>({lang:t.language,name:t.name+' v'+t.version,goals:t.goals.map(([domain,section,text],i)=>({key:t.id+'_'+i,domain,section,text,lang:t.language}))}));
 return {cls,terms,periods,term,released,releasedOn:release?.date||'',due:term.to<=today,blank,teachers,languages,type:cal?.type||'Termly',scale:scale?.levels||[],scaleName:scale?.scale.name||'',group:teachers.length>1}
}
const bookKey=book=>[book.cls.id,book.term.year,book.term.id].join('|'),reportKey=(book,name)=>bookKey(book)+'|'+name;
// Several teachers can work on the reports of a class. Each one rates the domains assigned to them, so one child can be rated by several.
const teachersOf=cls=>distinct([...cls.leads,cls.co].filter(Boolean));
const ownerOf=({cls,teachers},g)=>{
 const given=db.reportDuties?.[cls.id]?.[g.lang+'|'+g.domain];if(teachers.includes(given))return given;
 return teachers.includes(cls.co)&&(g.lang!=='English'||g.domain==='Numeracy')?cls.co:cls.leads.find(t=>teachers.includes(t))||teachers[0]
};
// A rating is one of the levels of the rating scale. There is no other state.
const marked=(r,g)=>!!r.scores[g.key];
const markedCount=r=>r.goals.filter(g=>marked(r,g)).length;
// A level of the rating scale can ask for a remark. The report cannot be sent until it is written.
const asksRemark=(r,id)=>!!r.scale?.find(l=>l.id===id)?.remark;
const remarksLeft=r=>r.goals.filter(g=>asksRemark(r,r.scores[g.key])&&!(r.notes[g.key]||'').trim());
const reportReady=r=>r.goals.length&&markedCount(r)===r.goals.length&&!remarksLeft(r).length&&r.summary.trim();
const reportState=r=>r.locked?'':r.state||(markedCount(r)||r.summary||[...Object.values(r.notes),...Object.values(r.comments)].some(Boolean)?'Draft':'Not started');
function publishIfReleased(book,r,at=now()){
 if(r.state!=='Approved'||!book.released&&!book.due)return false;
 r.state='Published';r.log.unshift({at,action:'Published',by:'Release calendar',info:'Parents notified · '+r.name});return true
}
// A report follows one language: its checklist, ratings, comments and summary. What was written in another language is kept with that language.
const PART=['goals','template','scores','notes','comments','summary'],emptyPart=l=>({goals:l?.goals||[],template:l?.name||'',scores:{},notes:{},comments:{},summary:''});
function setLanguage(book,r,lang){
 const next=book.languages.find(l=>l.lang===lang);
 if(!next||r.lang===lang)return;
 const kept={...r.kept,[r.lang]:Object.fromEntries(PART.map(k=>[k,r[k]]))};
 Object.assign(r,kept[lang]||emptyPart(next),{lang});delete kept[lang];r.kept=kept
}
// Records saved when one report still held every language.
function splitLanguages(book,r){
 if(r.lang)return r;
 const langs=distinct(r.goals.map(g=>g.lang)),part=l=>({...Object.fromEntries(['scores','notes','comments'].map(k=>[k,{...r[k]}])),goals:r.goals.filter(g=>g.lang===l),template:book.languages.find(x=>x.lang===l)?.name||'',summary:(l==='Chinese'?r.zh:r.en)||''});
 const lang=langs.includes('English')?'English':langs[0]||'English',kept=Object.fromEntries(langs.filter(l=>l!==lang).map(l=>[l,part(l)]));
 Object.assign(r,part(lang),{lang,kept});delete r.en;delete r.zh;return r
}
const OLD_STATES={'With the director':'Submitted','Sent back':'Returned',Scheduled:'Approved'};
// Skip was a choice before. Those objectives are unrated now, and their remarks stay.
function withoutSkips(r){r.state=OLD_STATES[r.state]||r.state;if(!r.state)delete r.state;for(const x of [r,...Object.values(r.kept||{})]){for(const k in x.scores)if(x.scores[k]==='skip')delete x.scores[k];delete x.reasons}return r}
// A child keeps the language of the latest earlier report.
const languageOf=(book,name)=>Object.entries(db.reports).filter(([k,r])=>k.startsWith(book.cls.id+'|')&&k.endsWith('|'+name)&&r.lang&&r.from<=book.term.from).sort((a,b)=>b[1].from.localeCompare(a[1].from))[0]?.[1].lang||'';
function reportRecord(book,name){
 const id=reportKey(book,name),saved=db.reports[id]&&withoutSkips(splitLanguages(book,db.reports[id])),{cls,term,scale,languages}=book;
 if(saved){if(publishIfReleased(book,saved))localStorage.setItem(storageKey,JSON.stringify(db));return saved}
 const joined=JOINED[name]||'2025-06-01',opens=Academic.addDays(ClassPosts.removalDate(joined,MIN_MONTHS),-1);
 const at=cls.children.indexOf(name),past=term.to<today&&term!==book.terms.at(-1),step=book.blank?'none':past?'approved':(STAGES[cls.stage]||[])[at],
  started=step&&step!=='none',known=started?'':languageOf(book,name),own=languages.find(l=>l.lang===known)||languages[at===2&&languages[1]?1:0];
 const r={name,scale,lang:own?.lang||'',...emptyPart(own),log:[],by:'',from:term.from,label:term.label};
 if(opens>term.from)return {...r,locked:true,joined};
 return r.goals.length&&scale.length&&started?sampleReport(book,r,step,past):r
}
// Where the child is in the class, as on the Enrolment tab of the child record (BBA-67 BR-004).
const CHILD_STATUS={'Isla Ng':'Temporary withdrawal','Farhan Malik':'Temporary withdrawal','Rhea Kapoor':'Temporary withdrawal'},childStatus=name=>CHILD_STATUS[name]||'Inprocess';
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
  r.scores[g.key]=scale[Math.min(levels-1,x%5===0?0:x%3===0?levels-1:1)].id;if(x%6===0||asksRemark(r,r.scores[g.key]))r.notes[g.key]=WORDS.note[x%3]
 });
 if(step!=='part')r.summary=(WORDS[r.lang]||WORDS.English)[seed%4];
 r.by=lead;r.log=[{by:lead,action:'Draft saved',info:'',at:at(day(0),'16:30:00')}];
 if(cls.co&&goals.some(g=>ownerOf(book,g)===cls.co)){r.log.unshift({by:cls.co,action:'Draft saved',info:'',at:at(day(0),'17:05:00')});r.by=cls.co}
 if(['part','ready'].includes(step))return r;
 const sentAt=at(past?day(0):'2026-12-16','10:'+String(5+seed%50).padStart(2,'0')+':00');
 r.log.unshift({by:lead,action:'Submitted',info:director,at:sentAt});r.by=lead;
 if(step==='sent')return Object.assign(r,{state:'Submitted',sentBy:lead,sentRole:'lead',sentAt});
 r.by='Centre Director';
 if(step==='back'){Object.assign(r,{state:'Returned',feedback:'Please include a recent example of group work.',feedbackBy:director,feedbackAt:'17/12/2026, 14:40:00'});r.by=lead;r.log.unshift({by:'Centre Director',action:'Returned',info:r.feedback,at:r.feedbackAt});return r}
 r.state='Approved';r.log.unshift({by:'Centre Director',action:'Approved',info:'Approved',at:at(past?term.to:'2026-12-18','18:10:00')});publishIfReleased(book,r,at(book.releasedOn||term.to,'20:00:00'));
 return r
}
const canEditReport=r=>!r.locked&&r.goals.length&&r.scale.length&&(role==='cd'?reportState(r)==='Submitted':['lead','teacher','hqadmin'].includes(role)&&!['Submitted','Approved','Published'].includes(reportState(r)));
// Reports are created and changed while the period is Held. Once it is Released they can only be viewed.
// A report already sent for approval can still be finished: the director approves or returns it, and a returned one is corrected.
const editableIn=book=>r=>canEditReport(r)&&(!book.released||['Submitted','Returned'].includes(r.state));
const canSubmit=()=>['lead','hqadmin'].includes(role);
const mayMark=(book,g)=>['cd','hqadmin'].includes(role)||!book.group&&role==='lead'||ownerOf(book,g)===reportUser();
const canBulk=()=>['lead','teacher','hqadmin'].includes(role);
const maySummarise=(book,r)=>['cd','hqadmin','lead'].includes(role)||!book.group||r.lang!=='English';
// When parents see an approved report.
const releaseText=book=>'Parents see it on '+date(book.term.to);
const summaryLabel=r=>'Summary ('+r.lang+')';
// Copies what this user typed onto a record. Only fields that differ from the opened version count, so another teacher's saved part stays.
function applyReport(r,v,opened){
 const changes=[],level=(rec,k)=>rec.scale.find(l=>l.id===rec.scores[k])?.name;
 for(const g of r.goals){
  const k=g.key;if(!Object.hasOwn(v,'s'+k))continue;
  const next={score:v['s'+k],note:v['n'+k].trim()};
  if(next.score===(opened.scores[k]||'')&&next.note===(opened.notes[k]||''))continue;
  const old=level(r,k),oldNote=r.notes[k];
  if(next.score)r.scores[k]=next.score;else delete r.scores[k];r.notes[k]=next.note;
  if(old!==level(r,k))changes.push(change(g.text,old,level(r,k)));
  if((oldNote||'')!==next.note)changes.push(change(g.text+' · Remarks',oldNote,next.note))
 }
 const text=(label,box,k,value,before)=>{if(value===undefined||value===(before||'')||value===(box[k]||''))return;changes.push(change(label,box[k],value));box[k]=value};
 [...new Set(r.goals.map(g=>g.domain))].forEach((d,j)=>text('Domain comment · '+d,r.comments,d,v['comment'+j],opened.comments[d]));
 text(summaryLabel(r),r,'summary',v.summary,opened.summary);
 return {changes}
}
// ---- Class reports --------------------------------------------------------------
// One report is one class in one reporting period. Its children are marked inside it.
// A Centre Director approves the reports of one centre (BR-012). The demo can act as the director of any centre.
let directorCentre='Small Wonder Tampines';
const myClasses=()=>classes.filter(c=>role==='lead'?c.leads.includes(LEAD):role==='teacher'?teachersOf(c).includes(ASSISTANT):role==='cd'?centreOf(c)===directorCentre:true);
const canCreateReport=()=>['lead','hqadmin'].includes(role);
// One report is one class in one period of its release calendar: a month, a term or a half-year. Each one is a row of the list.
const periodsOf=(cls,year=thisYear())=>reportBook(cls,'',year)?.periods||[];
const entryKey=(cls,p)=>[cls.id,p.year,p.id].join('|');
function classReports(){
 if(!db.classReports)return ReportSamples.books.flatMap(([id,back,on])=>{
  const cls=classes.find(c=>c.id===id),p=periodsOf(cls).filter(p=>p.from<=today).at(-1-back);
  return p?[{id:entryKey(cls,p),cls:id,year:p.year,period:p.id,teachers:teachersOf(cls),log:[{at:date(on)+', 09:15:00',by:cls.leads[0],action:'Created',info:''}]}]:[]
 });
 const out=new Map();
 for(const e of db.classReports){
  const cls=classes.find(c=>c.id===e.cls),year=e.year||+e.id.split('|')[1]||thisYear();if(!cls)continue;
  const all=periodsOf(cls,year),wanted=e.months||[e.period];let mine=all.filter(p=>wanted.includes(p.id));
  if(!mine.length){
   // The release type of the calendar changed since the report was created: use the periods of the same dates.
   const m=String(e.period).match(/^month-(\d+)-(\d+)$/),t=m?{from:m[1]+'-'+m[2].padStart(2,'0')+'-28',to:m[1]+'-'+m[2].padStart(2,'0')+'-28'}:termsFor(cls).find(t=>t.id===e.period);
   mine=t?all.filter(p=>p.from<=t.to&&p.to>=t.from&&p.from<=today):[]
  }
  // Months were kept together in one report before. Each one is a report of its own.
  const {months,teacher,...rest}=e;
  for(const p of mine){
   const id=entryKey(cls,p);if(out.has(id))continue;
   const log=structuredClone(e.log||[]).filter(l=>l.action!=='Created'||!l.info||l.info===p.label||!mine.some(x=>x.label===l.info));
   out.set(id,{...rest,id,year,period:p.id,teachers:e.teachers?.length?e.teachers:teachersOf(cls),log})
  }
 }
 return [...out.values()]
}
// A child under the minimum time at the centre has no report and is not listed.
// A teacher works on the reports of the own classes, and on every report they were chosen for.
const mayOpen=(entry,cls)=>myClasses().includes(cls)||{lead:LEAD,teacher:ASSISTANT}[role]&&entry.teachers.includes({lead:LEAD,teacher:ASSISTANT}[role]);
const openReports=()=>classReports().flatMap(entry=>{
 const cls=classes.find(c=>c.id===entry.cls);if(!cls||!mayOpen(entry,cls))return [];
 const book=reportBook(cls,entry.period,entry.year);
 return book?.term.id===entry.period?[{entry,book,records:cls.children.map(n=>reportRecord(book,n)).filter(r=>!r.locked)}]:[]
});
const REPORT_STATES=['Not started','Draft','Submitted','Returned','Approved','Published'];
// How many reports are in each status.
function progressOf(records){
 const states=records.map(reportState),n=Object.fromEntries(REPORT_STATES.map(s=>[s,states.filter(x=>x===s).length]));
 return {n,all:states.length,sent:n.Submitted+n.Approved+n.Published,untouched:n['Not started']===states.length}
}
const countCell=n=>'<span class="count'+(n?'':' none')+'" data-order="'+n+'">'+n+'</span>';
const stateTiles=p=>'<div class="grid state-tiles">'+REPORT_STATES.map(s=>'<div class="tile"><small>'+s+'</small><div class="stat">'+p.n[s]+'</div></div>').join('')+'</div>';
const teacherCell=list=>own(list[0])+list.slice(1).map(t=>'<small>'+own(t)+'</small>').join('');
const setupLinks='<span class="setup-links"><a target="_top" href="../index.html?school=calendar&doc=reports">Release calendar</a><a target="_top" href="../index.html?school=checklists&doc=reports">Checklist templates</a><a target="_top" href="../index.html?school=scales&doc=reports">Rating scales</a></span>';
const periodDates=t=>date(t.from)+' – '+date(t.to);
let openedBook='',listBefore=null,picked=new Set();
function enterReport(id){
 if(id&&!openedBook)listBefore={filters,pageNo,sorted,tab};
 openedBook=id;picked=new Set();tab='children';filters={};pageNo=1;sorted={i:-1,dir:1};
 if(!id&&listBefore){({filters,pageNo,sorted,tab}=listBefore);listBefore=null}
 render()
}
function reportPage(){
 data=setup();main.onchange=null;
 const all=openReports(),opened=all.find(x=>x.entry.id===openedBook);
 act=(a,id)=>reportAction(all,a,id);
 if(opened)return classReportPage(opened);
 openedBook='';
 if(role==='cd'&&filters.director){directorCentre=filters.director;filters={};return reportPage()}
 tab='all';
 const raw=x=>distinct(x).map(n=>[n,n,1]),brand=all.filter(x=>match('brand',x.book.cls.brand)),centre=brand.filter(x=>match('centre',centreOf(x.book.cls)));
 const rows=centre.map(x=>({...x,p:progressOf(x.records)})).filter(({entry,book})=>match('cls',book.cls.name)&&(!filters.teacher||entry.teachers.includes(filters.teacher))&&match('year',String(entry.year))&&search([book.cls.brand,centreOf(book.cls),book.cls.name,...entry.teachers].join(' ')))
  // The Centre Director sees the classes with reports to decide on first.
  .sort((a,b)=>(role==='cd'?!!b.p.n.Submitted-!!a.p.n.Submitted:0)||stamp(b.entry.log.at(-1).at).localeCompare(stamp(a.entry.log.at(-1).at)));
 main.innerHTML=title('Progress reports','Learning · Progress reports',setupLinks+(role==='hqadmin'?btn('Release reports','release'):'')+(canCreateReport()?primary('＋ Create report','create'):''))+(role==='cd'?demo(field('Centre of the director',sel('director',distinct(classes.map(centreOf)).sort().map(n=>[n,n,1]),directorCentre,'data-filter'))):'')+'<div class="course-list report-list">'+
 list('All reports',['Centre','Class','Teacher',PERIOD,'Children',...REPORT_STATES,'Created by','Created on','Actions'],rows.map(({entry,records,book:{cls,term,released},p})=>[
  own(centreOf(cls))+'<small>'+own(cls.brand)+'</small>',btn(cls.name,'report',entry.id,'link',RAW)+'<small>'+esc(cls.level)+'</small>',teacherCell(entry.teachers),'<span data-order="'+term.to+'">'+esc(term.label)+'</span>',
  '<span data-order="'+records.length+'">'+records.length+'</span>',...REPORT_STATES.map(x=>countCell(p.n[x])),...createdCells(entry.log),
  actionMenu(cls.name+' '+term.label,entry.id,[['View','report'],canCreateReport()&&p.untouched&&!released&&['Delete','delete']])]),
  filter('brand',raw(all.map(x=>x.book.cls.brand)),'All brands')+filter('centre',raw(brand.map(x=>centreOf(x.book.cls))),'All centres')+filter('cls',raw(centre.map(x=>x.book.cls.name)),'All classes')+filter('teacher',raw(centre.flatMap(x=>x.entry.teachers)).sort(),'All teachers')+filter('year',distinct(centre.map(x=>String(x.entry.year))).sort(),'All academic years'))+'</div>'
}
// The demo changes role the way a user would, with the role box of the page.
function openAsDirector(centre,id){
 directorCentre=centre;closeAll();
 const box=window.frameElement?parent.document.querySelector('#role'):null;
 if(box&&[...box.options].some(o=>o.value==='cd')){box.value='cd';box.dispatchEvent(new Event('change',{bubbles:true}))}
 if(role!=='cd'){roleBox.value='cd';roleBox.onchange()}
 render();act('report',id.split('|').slice(0,3).join('|'));if(id.split('|')[3])act('open',id)
}
// Ticks of a table. picked keeps them while the page is drawn again.
const tickAll=()=>inp('pickAll','1','checkbox','aria-label="Select all"'),tick=(id,name,off=false)=>inp('pick',id,'checkbox',(off?'disabled ':picked.has(id)?'checked ':'')+'aria-label="'+esc(name)+'"');
function bindTicks(changed){
 const sync=()=>{
  const boxes=$$('[name=pick]:not(:disabled)'),n=boxes.filter(b=>b.checked).length,all=$('[name=pickAll]');
  if(all){all.checked=!!n&&n===boxes.length;all.indeterminate=n>0&&n<boxes.length;all.disabled=!boxes.length}
  changed()
 };
 main.onchange=e=>{
  if(e.target.name==='pickAll')for(const b of $$('[name=pick]:not(:disabled)')){b.checked=e.target.checked;b.checked?picked.add(b.value):picked.delete(b.value)}
  else if(e.target.name==='pick')e.target.checked?picked.add(e.target.value):picked.delete(e.target.value);
  else return;
  sync()
 };
 sync()
}
const partName=t=>t.label.split(' · ')[0];
const childActions=(book,r)=>[['View','view'],editableIn(book)(r)&&[role==='cd'?'Review report':'Mark report','mark'],...(role==='cd'&&editableIn(book)(r)?[['Approve','approve'],['Send back','return']]:[]),canSubmit()&&editableIn(book)(r)&&reportReady(r)&&['Submit report','submit']];
// Everything that can be done with the class sits in one menu that is always there, also when no report can change right now.
function classCommands(book,records){
 const n=picked.size,what=n?'selected ('+n+')':'whole class';
 return [...(canBulk()?distinct(records.map(r=>r.lang).filter(Boolean)).map(l=>['Mark '+what+' · '+l,'bulkMark:'+l]):[]),
  ...(canSubmit()?[['Submit '+what,'bulkSubmit'],['Assign teachers','duties']]:[]),...(role==='cd'?[['Approve '+what,'bulkApprove']]:[])]
}
function classReportPage({entry,book,records}){
 const {cls,term,released,languages,scale}=book,open=records.filter(editableIn(book)),works=canBulk()||role==='cd';
 if(!['children','history'].includes(tab))tab='children';
 picked=new Set([...picked].filter(n=>open.some(r=>r.name===n)));
 const top=btn('‹ All reports','back','','link')+title(cls.name+' · '+term.label,[centreOf(cls),cls.level,book.type,periodDates(term)].join(' · '),(released?pill('Released'):'<small class="release-text">Release date · '+date(term.to)+'</small>')+
  (works?btn('⋯','menu','class','class-menu','aria-label="Actions for '+esc(cls.name)+'" aria-haspopup="menu" aria-expanded="false" data-items="'+esc(JSON.stringify(classCommands(book,records)))+'"'):''))+tabs([['children','Child list'],['history','History']]);
 if(tab==='history'){
  // Submitted is a status; the step in the history is called by what was done.
  const lines=[...entry.log.map(l=>({...l,child:''})),...records.flatMap(r=>r.log.map(l=>({...l,child:r.name})))].map(l=>({...l,action:{Submitted:'Sent for approval',Resubmitted:'Sent for approval again','Sent back':'Returned'}[l.action]||l.action})),events=lines.filter(l=>match('event',l.action)&&search([l.child,l.action,l.by,l.info].join(' '))).sort((a,b)=>stamp(b.at).localeCompare(stamp(a.at)));
  main.innerHTML=top+list('History',['When','Child','Action','Details','By'],events.map(l=>[timeCell(l.at),own(l.child),esc(l.action),'<div class="class-log">'+(l.info||'—').split(' / ').map(logLine).join(' / ')+'</div>',own(l.by)]),filter('event',distinct(lines.map(l=>l.action)),'All actions'));return
 }
 const rows=records.slice().sort((a,b)=>a.name.localeCompare(b.name)).filter(r=>search(r.name)&&match('status',reportState(r))&&match('lang',r.lang));
 main.innerHTML=top+stateTiles(progressOf(records))+(role==='hqadmin'&&records.some(r=>r.state==='Submitted')?demo('<span>Only the Centre Director can approve.</span>'+btn('Open as Centre Director','asDirector',entry.id)):'')+(released?note(open.length?'This period is released. Only reports already sent for approval can still be completed.':'This period is released. Its reports can only be viewed.'):'')+
 (!languages.length||!scale.length?note(reportSetupError(book),true):'')+
 list('Child list',[...(works?[tickAll()]:[]),'Child','Child status','Report language','Objectives','Status','Last edited by','Actions'],rows.map(r=>{
  const id=reportKey(book,r.name),box=works?[tick(r.name,r.name,!editableIn(book)(r))]:[];
  return [...box,btn(r.name,'open',id,'link',RAW),pill(childStatus(r.name)),'<span>'+esc(r.lang)+'</span><small>'+own(r.template)+'</small>','<span data-order="'+markedCount(r)+'">'+markedCount(r)+' / '+r.goals.length+'</span>',pill(reportState(r))+(r.state==='Submitted'?'<small>'+own(role==='cd'?r.sentBy:directorOf(cls))+(r.sentAt?' · '+r.sentAt.split(',')[0]:'')+'</small>':r.state==='Returned'&&r.feedback?'<small class="about">'+own(r.feedback)+'</small>':r.state==='Approved'?'<small>'+esc(releaseText(book))+'</small>':''),own(r.by),actionMenu(r.name,id,childActions(book,r))]
 }),filter('lang',distinct(records.map(r=>r.lang)).filter(Boolean),'All languages')+filter('status',REPORT_STATES,'All statuses'));
 if(works)bindTicks(()=>{$('.class-menu').dataset.items=JSON.stringify(classCommands(book,records))})
}
function reportAction(all,a,id){
 if(a==='asDirector')return openAsDirector(centreOf(classes.find(c=>c.id===id.split('|')[0])),id);
 if(a==='back')return enterReport('');
 if(a==='create'&&canCreateReport())return createReportForm();
 if(a==='release'&&role==='hqadmin')return releaseForm();
 const [c,y,t,name]=id.split('|'),key=[c,y,t].join('|'),x=all.find(x=>x.entry.id===(openedBook||key));
 if(!x){
  // A notice can be about another centre than the one shown.
  const cls=classes.find(k=>k.id===c);if(role!=='cd'||!cls||centreOf(cls)===directorCentre)return;
  directorCentre=centreOf(cls);render();return act(a,id)
 }
 if(a==='report'||a==='view'&&!name)return enterReport(x.entry.id);
 if(a==='delete'&&canCreateReport()&&progressOf(x.records).untouched&&!x.book.released)return openForm('Delete report',facts([['Class',x.book.cls.name],['Centre',centreOf(x.book.cls)],[PERIOD,x.book.term.label]])+note('Delete this report?',true),'Delete',()=>{
  db.classReports=classReports().filter(e=>e.id!==id);save('Report deleted.')
 });
 const open=x.records.filter(editableIn(x.book)),chosen=picked.size?open.filter(r=>picked.has(r.name)):open;
 const none=(heading,why)=>openForm(heading,facts([['Class',x.book.cls.name],[PERIOD,x.book.term.label]])+note(why));
 if(a.startsWith('bulkMark:')&&canBulk()){
  const lang=a.slice(9),mine=chosen.filter(r=>r.lang===lang);
  return mine.length?bulkMark(x.book,lang,mine.map(r=>structuredClone(r))):none('Mark the class · '+lang,'No report can be marked now. Reports waiting for approval, approved or published are read-only. A returned report can be marked again.')
 }
 if(a==='bulkSubmit'&&canSubmit())return chosen.length?bulkSubmit(x.book,chosen):none('Submit reports','No report is ready to send.');
 if(a==='bulkApprove'&&role==='cd')return chosen.length?bulkApprove(chosen.map(r=>({book:x.book,r}))):none('Approve reports','No report is waiting for approval.');
 if(a==='duties'&&canSubmit())return dutyForm(x);
 const {book,records}=x,r=records.find(r=>r.name===name);if(!r)return;
 if(a==='submit'&&canSubmit()&&editableIn(book)(r))return submitReport(book,structuredClone(r),{});
 if(['approve','return'].includes(a)&&role==='cd'&&editableIn(book)(r)){
  const o=structuredClone(r);
  return a==='return'?returnOne(book,o,{}):reportReady(r)?approveOne(book,o,{}):bulkApprove([{book,r}])
 }
 if(['open','view','mark'].includes(a))openReport(book,structuredClone(r),(a==='mark'||a==='open'&&role==='cd')&&editableIn(book)(r))
}
// Brand, centre, class and the teacher in charge. Each choice narrows the next one.
function reportSetupError(book){
 if(!book.languages.length&&!book.scale.length)return 'No matching published checklist or rating scale.';
 if(!book.languages.length)return 'No matching published checklist.';
 if(!book.scale.length)return 'No rating scale for this centre or brand.';
 return '';
}
const centreTeachers=cls=>distinct([...teachersOf(cls),...classes.filter(c=>centreOf(c)===centreOf(cls)).flatMap(teachersOf)]);
function createReportForm(){
 data=setup();
 const sites=Object.entries(ReportSamples.checklistSites).flatMap(([brand,list])=>list.map(name=>({brand,name})));
 const mine=myClasses(),entries=classReports();
 // The Held periods of the release calendar. A released period is not offered, and one with a report cannot be chosen again.
 const choices=(cls,year,list=entries)=>releaseCalendar(cls,year)?periodsOf(cls,year).filter(p=>!reportBook(cls,p.id,year).released).map(p=>({p,why:list.some(e=>e.id===entryKey(cls,p))?'Already created':''})):[];
 const f=openForm('Create report','<div class="two">'+field('Brand *',sel('brand',[],'','required'))+field('Centre *',sel('centre',[],'','required'))+field('Class *',sel('cls',[],'','required'))+field('Academic year *',sel('year',[],'','required'))+field('Term / Month *',sel('period',[],'','required'))+pickField('Teachers *','teachers','findTeacher','Search teachers',[],[])+'</div>','Save',v=>{
  db=read(storageKey,null)||db;
  data=setup();
  const cls=mine.find(c=>c.id===v.cls),year=+v.year,found=choices(cls,year,classReports()).find(x=>x.p.id===v.period);
  // The calendar may have changed while the form was open.
  if(!found)return fieldError(f,'period','This period is released. Its reports can only be viewed.');
  const {p,why}=found,book=reportBook(cls,p.id,year),teachers=picksOf(f,'teachers');
  if(why)return fieldError(f,'period','This class already has a report for this period.');
  if(!book.languages.length||!book.scale.length)return fieldError(f,'cls',reportSetupError(book));
  const entry={id:entryKey(cls,p),cls:cls.id,year,period:p.id,teachers,made:[year+'|'+p.id]};audit(entry,'Created',teachers.join(', '));entry.log[0].by=reportUser();
  db.classReports=[...classReports(),entry];filters={};pageNo=1;sorted={i:-1,dir:1};tab='all';save('Report created.')
 });
 f.checks=()=>f.elements.cls.value&&!picksOf(f,'teachers').length?[['findTeacher',REQUIRED]]:[];
 const teacherPicks=bindPicks(f,'teachers',()=>{});let teachersFor='';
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
  // The teachers of the class are chosen already. Others of the centre can be added.
  if(teachersFor!==(cls?.id||'')){teachersFor=cls?.id||'';teacherPicks.fill(cls?centreTeachers(cls).map(t=>[t,t]):[],cls?teachersOf(cls):[])}
  e.findTeacher.disabled=!cls;e.findTeacher.placeholder=cls?'Search teachers':'Select a class first';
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
 const names=['brand','centre','cls','year','period'];
 // A field filled by an earlier choice no longer needs its message.
 for(const n of names)e[n].oninput=()=>{refresh();for(const k of names)if(e[k].value){e[k].removeAttribute('aria-invalid');e[k].closest('.field').querySelector('.field-error')?.remove()}};
 refresh()
}
// HQ sends the approved reports of a centre and period to parents before the release date. The other reports are not touched,
// and the period stays open, so what is approved later still goes out on the release date.
function releaseForm(){
 const all=openReports(),open=x=>progressOf(x.records).n,ready=x=>open(x).Approved,raw=x=>distinct(x).map(n=>[n,n,1]);
 const first=all.find(ready)||all[0],centres=raw(all.map(x=>centreOf(x.book.cls)).sort());
 const f=openForm('Release reports','<div class="two">'+field('Centre',sel('centre',centres,first&&centreOf(first.book.cls)))+field(PERIOD,sel('period',[],''))+'</div><div id="release-list"></div>','Release',()=>{
  const ids=[...f.querySelectorAll('[name=pickClass]:checked')].map(x=>x.value);if(!ids.length)return fail('Choose at least one class with approved reports.');
  const n=releaseNow(ids);closeAll();render();toast(n?countText(n,'report','reports')+' released to parents.':'No approved report to release.')
 },true),e=f.elements,box=f.querySelector('#release-list'),save=f.querySelector('footer [type=submit]');
 const inCentre=()=>all.filter(x=>centreOf(x.book.cls)===e.centre.value),shown=()=>inCentre().filter(x=>x.book.term.label===e.period.value);
 const count=()=>{const n=[...f.querySelectorAll('[name=pickClass]:checked')].reduce((n,b)=>n+ready(all.find(x=>x.entry.id===b.value)),0);save.textContent='Release ('+n+')';save.disabled=!n};
 function draw(){
  const rows=shown(),term=rows[0]?.book.term,any=rows.some(ready);
  box.innerHTML=(term?facts([['Release date',date(term.to)]]):'')+grid(['','Class','Children','Approved','Published','Not approved yet'],rows.map(x=>{const n=open(x),name=x.book.cls.name;return [inp('pickClass',x.entry.id,'checkbox',(n.Approved?'checked':'disabled')+' aria-label="'+esc(name)+'"'),own(name),x.records.length,countCell(n.Approved),countCell(n.Published),countCell(n['Not started']+n.Draft+n.Submitted+n.Returned)]}))+
   note(any?'Approved reports of the chosen classes go to parents now, before the release date. The other reports are not affected.':'No approved report is waiting in this period.',!any);
  count()
 }
 function periods(){const list=inCentre(),labels=distinct(list.map(x=>x.book.term.label));e.period.innerHTML=opts(labels.map(x=>[x,x]),(list.find(ready)||list[0])?.book.term.label);draw()}
 e.centre.oninput=periods;e.period.oninput=draw;box.onchange=()=>{f.querySelector('.error').textContent='';count()};periods()
}
function releaseNow(ids){
 db=read(storageKey,null)||createData();data=setup();let n=0;
 for(const {entry,book,records} of openReports().filter(x=>ids.includes(x.entry.id)))for(const o of records){
  if(o.state!=='Approved')continue;
  const r=structuredClone(o);r.state='Published';reportAudit(r,'Published','Parents notified · '+r.name);db.reports[reportKey(book,r.name)]=r;n++
 }
 if(n){db.rev=(db.rev||0)+1;localStorage.setItem(storageKey,JSON.stringify(db))}
 return n
}
// One language, one rating for each objective, given to every chosen child. A single child is marked in the report of the child.
function bulkMark(book,lang,records){
 const goals=[...new Map(records.flatMap(r=>r.goals).map(g=>[g.key,g])).values()],domains=distinct(goals.map(g=>g.domain)),scale=records[0].scale,has=(r,g)=>r.goals.some(x=>x.key===g.key);
 // What every child already has is shown, so a class can be marked again.
 const shared=x=>distinct(x).length===1?x[0]:'',summing=maySummarise(book,records[0]),written=records.filter(r=>r.summary.trim()).length,unfinished=records.some(r=>markedCount(r)<r.goals.length||!r.summary.trim());
 const table=d=>'<details open><summary>'+esc(d)+' · '+goals.filter(g=>g.domain===d).length+'</summary><div class="target-table class-table">'+grid(['Sub-domain','Objective','Teacher','Already rated','Rating for the class'],goals.filter(g=>g.domain===d).map(g=>{
  const all=records.filter(r=>has(r,g));
  return [own(g.section),own(g.text),own(ownerOf(book,g)),all.filter(r=>r.scores[g.key]).length+' / '+all.length,sel('c'+g.key,[['','No change'],...scale.map(l=>[l.id,l.name,1])],shared(all.map(r=>r.scores[g.key]||'')),(mayMark(book,g)?'':'disabled ')+'aria-label="'+esc('Rating · '+g.text)+'"')]
 }))+'</div></details>';
 openForm('Mark the class · '+lang,facts([['Class',book.cls.name],[PERIOD,book.term.label],['Rating scale',book.scaleName],['Children',records.length+' · '+records.map(r=>r.name).join(', ')]])+
  '<label class="mark-blank">'+inp('blank','1','checkbox',unfinished?'checked':'')+'<span>Only fill what is still empty. Untick to replace what is already there.</span></label>'+(goals.every(g=>mayMark(book,g))?'':note('You can rate only the domains assigned to you.'))+domains.map(table).join('')+
  field('Summary for the class ('+lang+')',area('summary',shared(records.map(r=>r.summary)),summing?'':'disabled'))+'<p class="muted"><span>Already written</span> '+written+' / '+records.length+'</p>'+
  (scale.some(l=>l.remark)?note('These levels need a remark in the report of each child: '+scale.filter(l=>l.remark).map(l=>l.name).join(', ')):'')+
  note('This screen gives the same ratings and summary to the whole class. To write for one child separately, save first, then open the report of that child.'),'Save draft',v=>{
  const given=goals.filter(g=>mayMark(book,g)&&v['c'+g.key]),summary=summing?v.summary.trim():'',edits=new Map();let kept=0;
  for(const r of records){
   const own_={};
   for(const g of given)if(has(r,g)&&r.scores[g.key]!==v['c'+g.key]){if(v.blank&&r.scores[g.key])kept++;else Object.assign(own_,{['s'+g.key]:v['c'+g.key],['n'+g.key]:r.notes[g.key]||''})}
   if(summary&&summary!==r.summary){if(v.blank&&r.summary.trim())kept++;else own_.summary=summary}
   if(Object.keys(own_).length)edits.set(r.name,own_)
  }
  if(!edits.size)return kept?fail('These children already have a rating or a summary. Untick “Only fill what is still empty” to replace them.'):nothingChanged();
  const n=commitReports(book,records.filter(r=>edits.has(r.name)),(r,opened)=>{applyReport(r,edits.get(r.name),opened);reportAudit(r,'Marked with the class','Report language · '+lang)});
  picked=new Set();closeAll();render();toast(countText(n,'report','reports')+' saved.')
 },true)
}
// Who works on the report, and which domain each teacher rates. The domains count for every report of the class that is not sent yet.
function dutyForm({entry,book}){
 const cls=book.cls,rows=book.languages.flatMap(l=>distinct(l.goals.map(g=>g.domain)).map(d=>({key:l.lang+'|'+d,lang:l.lang,domain:d}))),was=rows.map(x=>ownerOf(book,x));
 const f=openForm('Assign teachers',facts([['Class',cls.name],['Homeroom teacher',cls.leads.join(', ')]])+pickField('Teachers *','teachers','findTeacher','Search teachers',centreTeachers(cls).map(t=>[t,t]),book.teachers)+grid(['Report language','Domain','Teacher'],rows.map((x,i)=>[esc(x.lang),esc(x.domain),sel('d'+i,[],'','aria-label="'+esc(x.lang+' · '+x.domain)+'"')]))+
  note('Each teacher rates only the domains assigned to them. The homeroom teacher submits the report when every part is done.'),'Save',v=>{
  const teachers=picksOf(f,'teachers'),people=v=>v.join(', '),diff=[people(teachers)!==people(book.teachers)&&change('Teachers',people(book.teachers),people(teachers)),...rows.map((x,i)=>v['d'+i]!==was[i]&&change(x.lang+' · '+x.domain,was[i],v['d'+i]))].filter(Boolean);
  if(!diff.length)return nothingChanged();
  (db.reportDuties??={})[cls.id]=Object.fromEntries(rows.map((x,i)=>[x.key,v['d'+i]]));
  const list=classReports(),item=list.find(x=>x.id===entry.id);item.teachers=teachers;audit(item,'Teachers assigned',diff.join(' / '));item.log[0].by=reportUser();db.classReports=list;save('Teachers assigned.')
 });
 // A domain keeps its teacher while that teacher works on the report.
 const draw=()=>{const now_={...book,teachers:picksOf(f,'teachers')};rows.forEach((x,i)=>{const box=f.elements['d'+i],keep=box.value||was[i];box.innerHTML=opts(now_.teachers.map(t=>[t,t,1]),now_.teachers.includes(keep)?keep:now_.teachers.length?ownerOf(now_,x):'')})};
 f.checks=()=>picksOf(f,'teachers').length?[]:[['findTeacher',REQUIRED]];
 bindPicks(f,'teachers',draw);draw()
}
// Every complete report is approved in one go. One that lost content since it was sent stays, with what is missing.
function bulkApprove(items){
 const ready=items.filter(x=>reportReady(x.r));
 openForm('Approve reports',grid(['Child','Class',PERIOD,'Result'],items.map(({book,r})=>[own(r.name),own(book.cls.name),esc(book.term.label),reportReady(r)?pill(book.released||book.due?'Published':'Approved')+(book.released||book.due?'':'<small>'+esc(releaseText(book))+'</small>'):gapsOf(r).map(t=>'<small>'+t+'</small>').join('')]))+
  note(ready.length?'A report approved on or after the release date, the last day of its period, goes to parents at once. One approved earlier waits for that day.':'No report is ready to approve.',!ready.length),ready.length?'Approve ('+ready.length+')':'',()=>{
  let n=0;for(const book of new Set(ready.map(x=>x.book)))n+=commitReports(book,ready.filter(x=>x.book===book).map(x=>structuredClone(x.r)),(r,o,live)=>approveReport(live,r));
  picked=new Set();closeAll();render();toast(countText(n,'report','reports')+' approved.')
 },true)
}
function approveReport(book,r){
 r.approvedAt=now();r.state='Approved';reportAudit(r,'Approved',book.released||book.due?'':releaseText(book));publishIfReleased(book,r)
}
const remarksText=n=>n&&(n===1?'1 required remark is missing.':n+' required remarks are missing.');
const gapsOf=r=>{const left=r.goals.length-markedCount(r);return [left&&(left===1?'1 objective not marked yet.':left+' objectives not marked yet.'),remarksText(remarksLeft(r).length),!r.summary.trim()&&'The summary is missing.'].filter(Boolean)};
// Finished reports are sent together. The others stay as they are, with what is missing.
function bulkSubmit(book,records){
 const ready=records.filter(reportReady),{cls,term}=book;
 openForm('Submit reports',facts([['Class',cls.name],[PERIOD,term.label],['Centre Director',directorOf(cls)]])+
  grid(['Child','Report language','Status','Result'],records.map(r=>[own(r.name),esc(r.lang),pill(reportState(r)),reportReady(r)?pill('Submitted'):gapsOf(r).map(t=>'<small>'+t+'</small>').join('')]))+
  note(ready.length?'Reports that are not finished stay with the teacher. Submitted reports become read-only.':'No report is ready to send.',!ready.length),ready.length?'Submit ('+ready.length+')':'',()=>{
  const n=commitReports(book,ready.map(r=>structuredClone(r)),markSubmitted);
  if(n)tellDirector(book,'Reports waiting for you',cls.name+' · '+term.label+' · '+n,bookKey(book));
  picked=new Set();closeAll();render();toast(countText(n,'report','reports')+' submitted.')
 },true)
}
function markSubmitted(r,opened,book){
 const again=r.state==='Returned';
 Object.assign(r,{state:'Submitted',feedback:'',feedbackBy:'',feedbackAt:'',sentBy:reportUser(),sentRole:role,sentAt:now()});
 reportAudit(r,again?'Resubmitted':'Submitted','Centre Director · '+directorOf(book.cls))
}
const tellDirector=(book,heading,text,target)=>notify('reports7',['cd'],heading,centreOf(book.cls)+' · '+text,target);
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
 const r=structuredClone(reportRecord(book,opened.name));
 if(allowed(r)&&!editableIn(book)(r)){closeAll();render();toast('This period is released. Its reports can only be viewed.');return null}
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
 // The language decides the checklist, so the teacher in charge can still change it while the report is open for edits.
 const changeable=edit&&canSubmit()&&book.languages.length>1,domains=[...new Set(r.goals.map(g=>g.domain))];
 const card=domains.map((domain,j)=>{
 const members=r.goals.filter(g=>g.domain===domain),can=edit&&members.some(g=>mayMark(book,g));
 // One row for each objective: rating and remarks side by side.
 return '<details open><summary>'+esc(domain)+' · '+members.length+'</summary><div class="target-table">'+grid(['Sub-domain','Objective','Teacher','Rating','Remarks'],members.map(g=>{
  const off=edit&&mayMark(book,g)?'':'disabled',k=g.key;
  return [own(g.section),own(g.text),own(ownerOf(book,g)),sel('s'+k,[['','Choose rating'],...r.scale.map(l=>[l.id,l.name,1])],r.scores[k],off+' aria-label="'+esc('Rating · '+g.text)+'"'),inp('n'+k,r.notes[k],'text',off+' placeholder="Remarks" aria-label="'+esc('Remarks · '+g.text)+'"')]
 }))+'</div>'+field('Domain comment',area('comment'+j,r.comments[domain],can?'':'disabled'))+'</details>'
 }).join('');
 const summary=field(summaryLabel(r),area('summary',r.summary,edit&&maySummarise(book,r)?'':'disabled')+'<small class="counter"></small>');
 const form=openForm(r.name+' · '+term.label,pill(reportState(r))+(r.feedback?'<div class="note warn"><b>'+own(r.feedback)+'</b><small>'+esc((r.feedbackBy||'Centre Director')+(r.feedbackAt?' · '+r.feedbackAt:''))+'</small></div>':'')+
 facts([['Class',book.cls.name],['Teacher',[...book.cls.leads,book.cls.co].filter(Boolean).join(', ')],[PERIOD,periodDates(term)]])+
 (changeable?'<div class="two">'+field('Report language *',sel('lang',book.languages.map(l=>[l.lang,l.lang]),r.lang))+'</div>':facts([['Report language',r.lang]]))+
 '<div class="kv"><span>Checklist template</span><strong>'+own(r.template)+'</strong></div>'+facts([['Rating scale',book.scaleName]])+
 (role==='cd'?facts([['Sent by',r.sentBy?r.sentBy+' · '+r.sentAt:''],['Last edited by',r.by],['Reporting period',released?'Released':'Held']]):'')+
 (edit&&!director&&!r.goals.every(g=>mayMark(book,g))?note('You can rate only the domains assigned to you.'+(role==='lead'?' Use Assign teachers in the ⋯ menu of the class to change who rates a domain.':'')):'')+(r.state==='Approved'?note(releaseText(book)):'')+(director?note(released||book.due?'Approval publishes this report to parents.':'After approval, parents see this report on '+date(term.to)+'.'):r.state==='Submitted'&&role!=='cd'?note('Waiting for the Centre Director to approve this report or send it back.')+(role==='hqadmin'?demo(btn('Open as Centre Director','asDirector',id)):''):'')+card+
 summary,
 edit?director?'Approve':'Save draft':'',v=>{
 if(!edit)return;const send=form.dataset.send==='yes';form.dataset.send='';
 const draft=structuredClone(r),{changes}=applyReport(draft,v,r);
 if(director||send){
  if(!reportReady(draft))return showGaps(form,draft);
  return director?approveOne(book,r,v):submitReport(book,r,v)
 }
 if(!changes.length)return nothingChanged();
 const done=commitReport(book,r,canEditReport,x=>{applyReport(x,v,r);reportAudit(x,'Draft saved')});if(!done)return;
 closeAll();render();toast('Draft saved')
 },true,director?btn('Send back','return',id,'danger'):edit&&canSubmit()?btn('Submit report','sendReport',id):!edit&&editableIn(book)(r)?primary(role==='cd'?'Review report':'Edit','mark',id):'');
 if(changeable)form.elements.lang.oninput=()=>{
  const box=form.elements.lang,to=box.value,typed=Object.fromEntries(new FormData(form)),next=book.languages.find(l=>l.lang===to);box.value=r.lang;
  ask('Change report language',facts([['Child',r.name],['From',r.lang],['To',to]])+'<div class="kv"><span>Checklist template</span><strong>'+own(next.name)+'</strong></div>'+note('The report uses the checklist of the new language. What you marked so far is saved with the old one.'),'Change',()=>{
   const done=commitReport(book,r,canEditReport,x=>{applyReport(x,typed,r);const from=x.lang;setLanguage(book,x,to);reportAudit(x,'Language changed','Report language · '+from+' → '+to)});
   if(!done)return;askBox.close();render();openReport(book,structuredClone(done.r),true)
  })
 };
 // The remarks box says so when the chosen level needs a remark.
 for(const g of r.goals){const box=form.elements['s'+g.key],to=form.elements['n'+g.key],sync=()=>{const on=asksRemark(r,box.value);to.placeholder=on?'Remark required':'Remarks';to.setAttribute('aria-required',on)};box.addEventListener('input',sync);sync()}
 for(const el of form.querySelectorAll('textarea')){el.oninput=()=>{el.style.height='auto';el.style.height=el.scrollHeight+5+'px';const c=el.nextElementSibling;if(c)c.textContent=el.value.length.toLocaleString('en')+' characters'};el.oninput()}
 form.querySelector('[data-act=sendReport]')?.addEventListener('click',e=>{e.stopPropagation();form.dataset.send='yes';form.requestSubmit()});
 form.querySelector('[data-act=return]')?.addEventListener('click',e=>{e.stopPropagation();
  returnOne(book,r,Object.fromEntries(new FormData(form)))})
}
// One child: approve or send back, from the menu of the child or from the open report. v holds edits made in the report.
function approveOne(book,r,v){
 const {term}=book;
 ask('Approve report',facts([['Child',r.name],[PERIOD,term.label],['Status after approval',book.released||book.due?'Published':'Approved']]),'Approve',()=>{
  const done=commitReport(book,r,canEditReport,x=>{const {changes}=applyReport(x,v,r);if(changes.length)reportAudit(x,'Edited',changes.join(' / '));approveReport(reportBook(book.cls,term.id,term.year),x)});
  if(!done)return;closeAll();render();toast('Approved')
 })
}
function returnOne(book,r,v){
 const {changes}=applyReport(structuredClone(r),v,r);
 ask('Send back',facts([['Child',r.name],[PERIOD,book.term.label]])+(changes.length?note('Your edits to this report are saved with the comment.'):'')+field('Comment *',area('comment','','required data-required="Enter a comment so the teacher knows what to change."')),'Send back',({comment})=>{
  let to='lead';
  const done=commitReport(book,r,canEditReport,x=>{const {changes}=applyReport(x,v,r);if(changes.length)reportAudit(x,'Edited',changes.join(' / '));to=x.sentRole||'lead';Object.assign(x,{state:'Returned',feedback:comment.trim(),feedbackBy:'Centre Director · '+directorOf(book.cls),feedbackAt:now()});reportAudit(x,'Returned',comment.trim())});
  if(!done)return;notify('reports7',[to],'Report sent back',r.name+' · '+book.term.label,reportKey(book,r.name));closeAll();render();toast('Returned')
 })
}
// What is still missing, as links that jump to it.
function showGaps(form,r){
 const bare=()=>r.goals.filter(g=>asksRemark(r,form.elements['s'+g.key].value)&&!form.elements['n'+g.key].value.trim());
 const missing=()=>r.goals.filter(g=>!form.elements['s'+g.key].value),left=missing().length,box=form.querySelector('.error');
 const go=el=>{const d=el.closest('details');if(d)d.open=true;el.scrollIntoView({block:'center'});el.focus()};
 box.innerHTML=[left&&['goals',left===1?'1 objective not marked yet.':left+' objectives not marked yet.'],bare().length&&['remarks',remarksText(bare().length)],!r.summary.trim()&&['summary','The summary is missing.']].filter(Boolean).map(([k,t])=>'<button type="button" data-gap="'+k+'">'+t+'</button>').join('');
 for(const b of box.children)b.onclick=()=>{const kind=b.dataset.gap,g=kind==='goals'?missing()[0]:kind==='remarks'?bare()[0]:null;if(g)go(form.elements[(kind==='goals'?'s':'n')+g.key]);else if(kind==='summary')go(form.elements.summary)};
}
