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
// released: the state of the period in the release calendar. While it is Held, parents see nothing of the period, whatever the date.
// due: an approved report goes to parents. The period is released and its release date has come: the date of the release setup of
// the class, or the last day of the period without one. So a report approved earlier waits for the date, and a Held one for the release.
// closed: the period has ended and is released. Nothing new is created or marked in it; what was sent can still be completed.
const storedReport=(cls,year,period)=>db.classReports?.find(e=>e.cls===cls.id&&(e.year||+e.id.split('|')[1])===year&&(e.period===period||e.months?.includes(period)));
// terms: the periods that have started. periods: every period of the academic year.
function reportBook(cls,periodId,year=thisYear()){
 // Without a calendar a saved report is still read by term, but no new one can be created.
 const cal=releaseCalendar(cls,year);
 const periods=reportingPeriods(cls,cal,year),terms=periods.filter(t=>t.from<=today),term=periods.find(t=>t.id===periodId)||terms.at(-1)||periods[0];
 if(!term)return null;
 const release=Academic.savedFor(cal?.periods||{},term.id,term.label.split(' · ')[0],periods.map(t=>t.id)),released=!!release?.released,entry=storedReport(cls,year,term.id),plan=setupFor(cls,term.label);
 // A report the user created starts empty. The sample progress belongs to the sample reports.
 const blank=term.from>today||!!entry?.made?.includes(year+'|'+term.id),teachers=entry?.teachers?.length?entry.teachers:teachersOf(cls);
 const templates=templatesFor(cls,term).filter(t=>t.status!=='Draft'),scale=scaleFor(cls);
 // Each language is a checklist of its own, never a translation of another one (BBA-114 BR-002).
 const languages=templates.map(t=>({lang:t.language,name:t.name+' v'+t.version,goals:t.goals.map(([domain,section,text],i)=>({key:t.id+'_'+i,domain,section,text,lang:t.language}))}));
 return {cls,terms,periods,term,released,releasedOn:release?.date||'',plan,releaseDate:plan?.date||term.to,releaseTime:plan?.time||'',calendarDue:term.to<=today,due:released&&(plan?planDue(plan):term.to<=today),closed:released&&term.to<today,blank,teachers,languages,type:cal?.type||'Termly',scale:scale?.levels||[],scaleName:scale?.scale.name||'',group:teachers.length>1}
}
const PLANS=[{id:'plan-1',centres:['Agape Little Uni'],classes:['*'],periods:['Term 4 · 2026'],date:'2026-12-28',time:'18:00',log:[{action:'Created',by:'HQ Admin',info:'',at:'15/12/2026, 09:30:00'}]},{id:'plan-2',centres:['Small Wonder Bukit Timah'],classes:['*'],periods:['Term 4 · 2026'],date:'2026-12-16',time:'18:00',log:[{action:'Created',by:'HQ Admin',info:'',at:'10/12/2026, 10:05:00'}]}];
const releasePlans=()=>db.releasePlans||structuredClone(PLANS);
const planCovers=(p,cls,label)=>p.periods.includes(label)&&(p.centres[0]==='*'||p.centres.includes(centreOf(cls)))&&(p.classes[0]==='*'||p.classes.includes(cls.id));
const setupFor=(cls,label)=>releasePlans().find(p=>planCovers(p,cls,label));
// The date has come, but the release calendar still holds a period of the setup, so its reports wait.
const planHeld=p=>classes.some(c=>p.periods.some(label=>planCovers(p,c,label)&&periodsOf(c,+label.slice(-4)).some(x=>x.label===label&&!reportBook(c,x.id,x.year).released)));
const planDue=p=>p.date<today||p.date===today&&p.time<=new Date().toLocaleTimeString('en-GB',{timeZone:'Asia/Singapore',hour:'2-digit',minute:'2-digit'}),planState=p=>!planDue(p)?'Scheduled':planHeld(p)?'Held':'Released';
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
const withinLimit=r=>[r.summary,...Object.values(r.comments||{}),...Object.values(r.notes||{})].every(x=>!x||x.length<=500);
const reportReady=r=>withinLimit(r)&&r.goals.length&&markedCount(r)===r.goals.length&&!remarksLeft(r).length&&r.summary.trim();
const reportState=r=>r.locked?'':r.state||(markedCount(r)||r.summary||[...Object.values(r.notes),...Object.values(r.comments)].some(Boolean)?'Draft':'Not started');
function parentReport(r){
 if(r.state!=='Published')return null;
 return {name:r.name,label:r.label,summary:r.summary,comments:r.comments,objectives:r.goals.map(g=>{
  const level=r.scale.find(l=>l.id===r.scores[g.key]);
  return {objective:g.text,remarks:r.notes[g.key],rating:level?.show===false?'':level?.name}
 })}
}
function publishIfReleased(book,r,at=now(),sample=false){
 if(r.state!=='Approved'||!book.released||!book.due)return false;
 r.state='Published';
 if(!sample){
  const key=reportKey(book,r.name);
  (db.familyReports??={})[key]=parentReport(r);
  if(r.recalled||!notices().some(n=>n.target===key&&n.title==='Progress report published'))notify('reports7',['parent:'+r.name],'Progress report published',r.name+' · '+book.term.label,key)
 }
 r.log.unshift({at,action:'Published',by:book.plan?'Release reports':'Release calendar',info:'Parents notified · '+r.name});return true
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
function reportRecord(book,name){
 if(db.withdrawnStudents?.includes(name)||childStatus(name)==='Withdrawn')return {name,locked:true};
 const id=reportKey(book,name),saved=db.reports[id]&&withoutSkips(splitLanguages(book,db.reports[id])),{cls,term,scale,languages}=book;
 const included=db.extraStudents?.[id];
 if(saved&&!included&&Academic.addDays(ClassPosts.removalDate(JOINED[name]||'2025-06-01',db.reportMonths??MIN_MONTHS),-1)>term.from)return {...saved,locked:true};
 if(saved){if(publishIfReleased(book,saved))localStorage.setItem(storageKey,JSON.stringify(db));return saved}
 const joined=JOINED[name]||'2025-06-01',opens=Academic.addDays(ClassPosts.removalDate(joined,db.reportMonths??MIN_MONTHS),-1);
 const at=cls.children.indexOf(name),past=term.to<today&&term!==book.terms.at(-1),step=book.blank||included?'none':past?'approved':(STAGES[cls.stage]||[])[at],
  started=step&&step!=='none',known=started&&at===2&&languages[1]?languages[1].lang:'English',own=languages.find(l=>l.lang===known)||languages[0];
 const r={name,scale,lang:own?.lang||'',...emptyPart(own),log:[],by:'',from:term.from,label:term.label};
 if(!included&&opens>term.from)return {...r,locked:true,joined};
 if(!r.goals.length||!scale.length||!started)return r;
 const made=sampleReport(book,r,step,past);
 // Once parents have it, a sample report is kept like any other, so holding the period again does not undo the publication.
 if(!past&&made.state==='Published'){db.reports[id]=made;localStorage.setItem(storageKey,JSON.stringify(db))}
 return made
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
 r.state='Approved';r.log.unshift({by:'Centre Director',action:'Approved',info:'Approved',at:at(past?term.to:'2026-12-18','18:10:00')});// A report that was already with parents stays there when a later release date is set.
 publishIfReleased(book,r,at(book.calendarDue?book.releasedOn||term.to:book.releaseDate,'20:00:00'),true);
 return r
}
const canEditReport=r=>!r.locked&&r.goals.length&&r.scale.length&&(role==='cd'?reportState(r)==='Submitted':['lead','teacher','hqadmin'].includes(role)&&!['Submitted','Approved','Published'].includes(reportState(r)));
// Reports are created and changed while the period is Held. Once it is Released they can only be viewed.
// A report already sent for approval can still be finished: the director approves or returns it, and a returned one is corrected.
const editableIn=book=>r=>canEditReport(r)&&(['cd','hqadmin'].includes(role)||book.teachers.includes(reportUser()))&&(!book.closed||['Submitted','Returned'].includes(r.state));
const canSubmit=book=>['lead','teacher'].includes(role)&&(!book||book.teachers.includes(reportUser()));
const mayMark=b=>['cd','hqadmin'].includes(role)||b.teachers.includes(reportUser());
const canBulk=()=>['lead','teacher','hqadmin'].includes(role);
const maySummarise=mayMark;
// When parents see an approved report.
const releaseDay=x=>date(x.date)+(x.time?', '+x.time:''),bookDay=book=>releaseDay({date:book.releaseDate,time:book.releaseTime}),releaseText=book=>!book.released?'Held · Waiting for calendar release':'Parents see it on '+bookDay(book);
const summaryLabel=r=>'Summary ('+r.lang+')';
// Copies what this user typed onto a record. Only fields that differ from the opened version count, so another teacher's saved part stays.
function applyReport(r,v,opened){
 const changes=[],level=(rec,k)=>rec.scale.find(l=>l.id===rec.scores[k])?.name;
 for(const g of r.goals){
  const k=g.key;if(!Object.hasOwn(v,'s'+k))continue;
  const next={score:v['s'+k],note:v['n'+k].trim()};
  if(next.score===(opened.scores[k]||'')&&next.note===(opened.notes[k]||''))continue;
 if(next.score===(opened.scores[k]||''))next.score=r.scores[k];if(next.note===(opened.notes[k]||''))next.note=r.notes[k]||'';  const old=level(r,k),oldNote=r.notes[k];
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
const canCreateReport=()=>role==='hqadmin';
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
 return book?.term.id===entry.period?[{entry,book,records:reportNames(book).map(n=>reportRecord(book,n)).filter(r=>!r.locked)}]:[]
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
 const two=canSeeReleases()?tabs([['all','All reports'],['releases','Release reports']]):'';
 if(tab==='releases'&&two)return releasePage(two);
 tab='all';
 const raw=x=>distinct(x).map(n=>[n,n,1]),brand=all.filter(x=>match('brand',x.book.cls.brand)),centre=brand.filter(x=>match('centre',centreOf(x.book.cls)));
 const rows=centre.map(x=>({...x,p:progressOf(x.records)})).filter(({entry,book})=>match('cls',book.cls.name)&&(!filters.teacher||entry.teachers.includes(filters.teacher))&&match('year',String(entry.year))&&search([book.cls.brand,centreOf(book.cls),book.cls.name,...entry.teachers].join(' ')))
  // The Centre Director sees the classes with reports to decide on first.
  .sort((a,b)=>(role==='cd'?!!b.p.n.Submitted-!!a.p.n.Submitted:0)||stamp(b.entry.log.at(-1).at).localeCompare(stamp(a.entry.log.at(-1).at)));
 main.innerHTML=two+title('Progress reports','Learning · Progress reports',setupLinks+(canCreateReport()?btn('Minimum months','months')+primary('＋ Create report','create'):''))+(role==='cd'?demo(field('Centre of the director',sel('director',distinct(classes.map(centreOf)).sort().map(n=>[n,n,1]),directorCentre,'data-filter'))):'')+'<div class="course-list report-list">'+
 list('All reports',['Centre','Class','Teacher',PERIOD,'Children',...REPORT_STATES,'Created by','Created on','Actions'],rows.map(({entry,records,book:{cls,term,released},p})=>[
  own(centreOf(cls))+'<small>'+own(cls.brand)+'</small>',btn(cls.name,'report',entry.id,'link',RAW)+'<small>'+esc(cls.level)+'</small>',teacherCell(entry.teachers),'<span data-order="'+term.to+'">'+esc(term.label)+'</span>',
  '<span data-order="'+records.length+'">'+records.length+'</span>',...REPORT_STATES.map(x=>countCell(p.n[x])),...createdCells(entry.log),
  actionMenu(cls.name+' '+term.label,entry.id,[['View','report']])]),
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
const childActions=(book,r)=>role==='cd'&&editableIn(book)(r)?[['Edit','mark'],['Approve','approve'],['Send back','return']]:
 [['View','view'],...extraActions(book,r),['lead','teacher','hqadmin'].includes(role)&&['Past reports','past'],editableIn(book)(r)&&['Mark report','mark'],canSubmit(book)&&editableIn(book)(r)&&reportReady(r)&&['Submit report','submit']];
// Everything that can be done with the class sits in one menu that is always there, also when no report can change right now.
function classCommands(book,records){
 const n=picked.size,what=n?'selected ('+n+')':'whole class';
 return [...(canBulk()?distinct(records.map(r=>r.lang).filter(Boolean)).map(l=>['Mark '+what+' · '+l,'bulkMark:'+l]):[]),
  ...(canSubmit(book)?[['Submit '+what,'bulkSubmit']]:[]),...(canCreateReport()?[['Assign teachers','duties'],...(!book.closed?[['Refresh students','refresh']]:[])]:[]),...(role==='cd'?[['Approve '+what,'bulkApprove']]:[])]
}
function classReportPage({entry,book,records}){
 const {cls,term,released,languages,scale}=book,open=records.filter(editableIn(book)),works=canBulk()||role==='cd';
 if(!['children','history'].includes(tab))tab='children';
 picked=new Set([...picked].filter(n=>open.some(r=>r.name===n)));
 const top=btn('‹ All reports','back','','link')+title(cls.name+' · '+term.label,[centreOf(cls),cls.level,book.type,periodDates(term)].join(' · '),pill(released?'Released':'Held')+(book.closed&&!book.plan?'':'<small class="release-text">Release date · '+bookDay(book)+'</small>')+
  (works?btn('⋯','menu','class','class-menu','aria-label="Actions for '+esc(cls.name)+'" aria-haspopup="menu" aria-expanded="false" data-items="'+esc(JSON.stringify(classCommands(book,records)))+'"'):''))+tabs([['children','Child list'],['history','History']]);
 if(tab==='history'){
  // Submitted is a status; the step in the history is called by what was done.
  const lines=[...entry.log.map(l=>({...l,child:''})),...records.flatMap(r=>r.log.map(l=>({...l,child:r.name})))].map(l=>({...l,action:{Submitted:'Sent for approval',Resubmitted:'Sent for approval again','Sent back':'Returned'}[l.action]||l.action})),events=lines.filter(l=>match('event',l.action)&&search([l.child,l.action,l.by,l.info].join(' '))).sort((a,b)=>stamp(b.at).localeCompare(stamp(a.at)));
  main.innerHTML=top+list('History',['When','Child','Action','Details','By'],events.map(l=>[timeCell(l.at),own(l.child),esc(l.action),'<div class="class-log">'+(l.info||'—').split(' / ').map(logLine).join(' / ')+'</div>',own(l.by)]),filter('event',distinct(lines.map(l=>l.action)),'All actions'));return
 }
 const rows=records.slice().sort((a,b)=>a.name.localeCompare(b.name)).filter(r=>search(r.name)&&match('status',reportState(r))&&match('lang',r.lang));
 main.innerHTML=top+stateTiles(progressOf(records))+(role==='hqadmin'&&records.some(r=>r.state==='Submitted')?demo('<span>Only the Centre Director can approve.</span>'+btn('Open as Centre Director','asDirector',entry.id)):'')+(book.closed?note(open.length?'This period is released. Only reports already sent for approval can still be completed.':'This period is released. Its reports can only be viewed.'):'')+
 (!languages.length||!scale.length?note(reportSetupError(book),true):'')+
 list('Child list',[...(works?[tickAll()]:[]),'Child','Child status','Report language','Objectives','Status','Last edited by','Actions'],rows.map(r=>{
  const id=reportKey(book,r.name),box=works?[tick(r.name,r.name,!editableIn(book)(r))]:[];
  return [...box,btn(r.name,'open',id,'link',RAW),pill(childStatus(r.name)),'<span>'+esc(r.lang)+'</span><small>'+own(r.template)+'</small>','<span data-order="'+markedCount(r)+'">'+markedCount(r)+' / '+r.goals.length+'</span>',pill(reportState(r))+(r.state==='Submitted'?'<small>'+own(role==='cd'?r.sentBy:directorOf(cls))+(r.sentAt?' · '+r.sentAt.split(',')[0]:'')+'</small>':r.state==='Published'&&!released?'<small>Held · Parents cannot see it</small>':r.state==='Returned'&&r.feedback?'<small class="about">'+own(r.feedback)+'</small>':r.state==='Approved'?'<small>'+esc(releaseText(book))+'</small>':''),own(r.by),actionMenu(r.name,id,childActions(book,r))]
 }),filter('lang',distinct(records.map(r=>r.lang)).filter(Boolean),'All languages')+filter('status',REPORT_STATES,'All statuses'));
 if(works)bindTicks(()=>{$('.class-menu').dataset.items=JSON.stringify(classCommands(book,records))})
}
function reportAction(all,a,id){
 if(a==='months'&&canCreateReport())return openForm('Minimum months',field('Months at centre',inp('months',db.reportMonths??3,'number','required min=0')),'Save',v=>{if(!Number.isInteger(+v.months)||+v.months<0)return fail('Invalid number');db.reportMonths=+v.months;save('Saved')}); if(a==='asDirector')return openAsDirector(centreOf(classes.find(c=>c.id===id.split('|')[0])),id);
 if(a==='back')return enterReport('');
 if(a==='create'&&canCreateReport())return createReportForm();
 if(/^plan-/.test(a))return releaseAction(a.slice(5),id);
 const [c,y,t,name]=id.split('|'),key=[c,y,t].join('|'),x=all.find(x=>x.entry.id===(openedBook||key));
 if(!x){
  // A notice can be about another centre than the one shown.
  const cls=classes.find(k=>k.id===c);if(role!=='cd'||!cls||centreOf(cls)===directorCentre)return;
  directorCentre=centreOf(cls);render();return act(a,id)
 }
 if(a==='report'||a==='view'&&!name)return enterReport(x.entry.id);



 const open=x.records.filter(editableIn(x.book)),chosen=picked.size?open.filter(r=>picked.has(r.name)):open;
 const none=(heading,why)=>openForm(heading,facts([['Class',x.book.cls.name],[PERIOD,x.book.term.label]])+note(why));
 if(a.startsWith('bulkMark:')&&canBulk()){
  const lang=a.slice(9),mine=chosen.filter(r=>r.lang===lang);
  return mine.length?bulkMark(x.book,lang,mine.map(r=>structuredClone(r))):none('Mark the class · '+lang,'No report can be marked now. Reports waiting for approval, approved or published are read-only. A returned report can be marked again.')
 }
 if(a==='bulkSubmit'&&canSubmit(x.book))return chosen.length?bulkSubmit(x.book,chosen):none('Submit reports','No report is ready to send.');
 if(a==='bulkApprove'&&role==='cd')return chosen.length?bulkApprove(chosen.map(r=>({book:x.book,r}))):none('Approve reports','No report is waiting for approval.');
 if(a==='refresh'&&canCreateReport()&&!x.book.closed)return refreshStudents(x.book);
 if(a==='duties'&&canCreateReport())return dutyForm(x);
 const {book,records}=x,r=records.find(r=>r.name===name);if(!r)return;
 if(extraActions(book,r).some(it=>it[1]===a))return extraAction(book,r,a);
 if(a==='past'&&['lead','teacher','hqadmin'].includes(role)){
 const past=classReports().flatMap(e=>{
 const c=classes.find(z=>z.id===e.cls);if(!c||centreOf(c)!==centreOf(book.cls))return [];
 const b=reportBook(c,e.period,e.year);if(!b||b.term.to>=book.term.from||!c.children.includes(name)&&!db.reports[reportKey(b,name)])return [];
 const old=reportRecord(b,name);return old.locked?[]:[{b,old}]
 }).sort((x,y)=>y.b.term.to.localeCompare(x.b.term.to));
 return openForm('Past reports · '+name,past.map(({b,old})=>'<details><summary>'+esc(b.term.label+' · '+b.cls.name+' · '+reportState(old))+'</summary>'+grid(['Objective','Rating','Remarks'],old.goals.map(g=>[own(g.text),own(old.scale.find(l=>l.id===old.scores[g.key])?.name),own(old.notes[g.key])]))+facts([...Object.entries(old.comments),['Summary',old.summary],['Signature',old.signature]])+'</details>').join('')||note('No past reports.'),'',null,true)
 } if(a==='submit'&&canSubmit(book)&&editableIn(book)(r))return submitReport(book,structuredClone(r),{});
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
 if(!book.languages.some(l=>l.lang==='English'))return 'No published English checklist.';
 return '';
}
const centreTeachers=cls=>distinct([...teachersOf(cls),...classes.filter(c=>centreOf(c)===centreOf(cls)).flatMap(teachersOf)]);
function createReportForm(){
 data=setup();
 const sites=Object.entries(ReportSamples.checklistSites).flatMap(([brand,list])=>list.map(name=>({brand,name})));
 const mine=myClasses(),entries=classReports();
 // The periods of the release calendar. One that has ended and is released is not offered, and one with a report cannot be chosen again.
 const choices=(cls,year,list=entries)=>releaseCalendar(cls,year)?periodsOf(cls,year).filter(p=>!reportBook(cls,p.id,year).closed).map(p=>({p,why:list.some(e=>e.id===entryKey(cls,p))?'Already created':''})):[];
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
// ---- Release reports --------------------------------------------------------------
// HQ decides when parents see the reports of chosen centres and classes. A class with a setup follows it; every other class
// follows the release calendar. '*' stands for all, so a class added later is covered too.
const canSeeReleases=()=>['hqadmin','cd','view'].includes(role),centreNames=()=>distinct(classes.map(centreOf)).sort();
const planNames=(list,all,name=x=>x)=>list[0]==='*'?all:list.map(name).join(', '),classOf=id=>classes.find(c=>c.id===id)?.name||id;
function releasePage(top){
 const mine=releasePlans().filter(p=>role!=='cd'||p.centres[0]==='*'||p.centres.includes(directorCentre)).filter(p=>(!filters.centre||p.centres[0]==='*'||p.centres.includes(filters.centre))&&(!filters.state||planState(p)===filters.state)&&search([planNames(p.centres,'All centres'),planNames(p.classes,'All classes',classOf),...p.periods].join(' ')));
 const names=(list,all,name)=>list[0]==='*'?esc(all):own(planNames(list,all,name));
 main.innerHTML=top+title('Release reports','Learning · Progress reports',setupLinks+(role==='hqadmin'?primary('＋ Set release date','plan-new'):''))+note('Held periods block publication. Without a custom date, the last day of the period applies.')+
 list('Release setups',['Centres','Classes',PERIOD,'Release date','Status','Created by','Created on','Actions'],mine.sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).map(p=>[
  names(p.centres,'All centres'),names(p.classes,'All classes',classOf),p.periods.map(x=>'<span>'+esc(x)+'</span>').join('<br>'),'<span data-order="'+p.date+p.time+'">'+releaseDay(p)+'</span>',pill(planState(p)),...createdCells(p.log),
  actionMenu(planNames(p.centres,'All centres')+' '+releaseDay(p),p.id,[['View','plan-view'],role==='hqadmin'&&['Edit','plan-edit'],role==='hqadmin'&&['Delete','plan-delete']])]),
  (role==='cd'?'':filter('centre',centreNames().map(n=>[n,n,1]),'All centres'))+filter('state',['Scheduled','Held','Released'],'All statuses'))
}
const planFacts=p=>facts([['Centres',planNames(p.centres,'All centres')],['Classes',planNames(p.classes,'All classes',classOf)],[PERIOD,p.periods.join(', ')],['Release date',releaseDay(p)]]);
function releaseAction(a,id){
 const p=releasePlans().find(p=>p.id===id);
 if(a==='new'&&role==='hqadmin')return planForm(null);
 if(!p)return;
 if(a==='view')return openForm('Release setup',pill(planState(p))+planFacts(p)+planReach(p)+historyBox(p),'',null,true);
 if(role!=='hqadmin')return;
 if(a==='edit')return planForm(p);
 if(a==='delete')ask('Delete release setup',planFacts(p)+note('These classes follow the release calendar again. Reports already published stay with parents.',true),'Delete',()=>{
  db=read(storageKey,null)||db;db.releasePlans=releasePlans().filter(x=>x.id!==id);save('Release setup deleted.')
 })
}
// How many reports a setup reaches, said in words before it is saved.
function planReach(p){
 const hit=openReports().filter(x=>planCovers(p,x.book.cls,x.book.term.label)),all=hit.flatMap(x=>x.records.map(reportState)),n=s=>all.filter(x=>x===s).length,wait=all.length-n('Approved')-n('Published');
 return '<div class="note">'+[hit.length?countText(hit.length,'class report','class reports')+' in this setup.':'No report has been created for this choice yet.',n('Approved')&&n('Approved')+' approved. Publication requires calendar release and the scheduled date.',wait&&wait+' not approved yet. They follow this date once approved.',n('Published')&&n('Published')+' already published. They do not change.'].filter(Boolean).map(t=>'<div>'+esc(t)+'</div>').join('')+'</div>'
}
function planForm(old){
 const all=[['*','All centres'],...centreNames().map(n=>[n,n])];
 const f=openForm(old?'Edit release date':'Set release date',pickField('Centres *','centres','findCentre','Search centres',all,old?.centres||[])+pickField('Classes *','classes','findClass','Search classes',[],[])+pickField(PERIOD+' *','periods','findPeriod','Search terms / months',[],[])+
  '<div class="two">'+field('Release date *',inp('date',old?.date||'','date','required'))+field('Time *',inp('time',old?.time||'18:00','time','required'))+'</div><div id="plan-reach" aria-live="polite"></div>','Save',()=>{
  const p=picked_();db=read(storageKey,null)||db;const list=releasePlans(),was=list.find(x=>x.id===old?.id);
  if(old&&!was){closeAll();return render()}
  // A class has one release date for each period, so two setups never disagree.
  for(const other of list.filter(x=>x.id!==old?.id))for(const c of classes)for(const t of p.periods)if(planCovers(p,c,t)&&planCovers(other,c,t))return fieldError(f,'findClass',c.name+' already has a release date for '+t+'. Edit that setup instead.');
  const text=x=>[planNames(x.centres,'All centres'),planNames(x.classes,'All classes',classOf),x.periods.join(', '),releaseDay(x)],diff=old?['Centres','Classes',PERIOD.replace(' / ',' or '),'Release date'].map((k,i)=>text(old)[i]!==text(p)[i]&&change(k,text(old)[i],text(p)[i])).filter(Boolean):[];
  if(old&&!diff.length)return nothingChanged();
  const item={...(was||{id:'plan-'+Date.now().toString(36),log:[]}),...p};audit(item,old?'Edited':'Created',diff.join(' / '));item.log[0].by=reportUser();
  db.releasePlans=old?list.map(x=>x.id===old.id?item:x):[...list,item];filters={};pageNo=1;save('Release date saved.')
 },true),e=f.elements;
 const picked_=()=>({centres:picksOf(f,'centres'),classes:picksOf(f,'classes'),periods:picksOf(f,'periods'),date:e.date.value,time:e.time.value});
 f.checks=()=>[['centres','findCentre'],['classes','findClass'],['periods','findPeriod']].filter(([k])=>!picksOf(f,k).length).map(([k,name])=>[name,REQUIRED]);
 const reach=()=>{const p=picked_();f.querySelector('#plan-reach').innerHTML=p.centres.length&&p.classes.length&&p.periods.length&&p.date?planReach(p):''};
 bindPicks(f,'centres',refill,'*');const classPicks=bindPicks(f,'classes',terms,'*'),termPicks=bindPicks(f,'periods',reach);
 function refill(first){
  const c=picksOf(f,'centres'),here=classes.filter(k=>c[0]==='*'||c.includes(centreOf(k))),keep=first===old&&old?old.classes:picksOf(f,'classes');
  classPicks.fill(c.length?[['*','All classes'],...here.map(k=>[k.id,k.name+' · '+(c.length>1||c[0]==='*'?centreOf(k):k.level)])]:[],keep.filter(id=>id==='*'||here.some(k=>k.id===id)));
  e.findClass.disabled=!c.length;e.findClass.placeholder=c.length?'Search classes':'Select a centre first';terms(first)
 }
 // The periods of the release calendars of the chosen classes: terms, half-years or months.
 function terms(first){
  const c=picksOf(f,'centres'),k=picksOf(f,'classes'),here=classes.filter(x=>(c[0]==='*'||c.includes(centreOf(x)))&&(k[0]==='*'||k.includes(x.id))),keep=first===old&&old?old.periods:picksOf(f,'periods'),found=new Map();
  for(const x of here)for(const y of [thisYear(),thisYear()+1])if(releaseCalendar(x,y))for(const t of periodsOf(x,y))if(!reportBook(x,t.id,y).closed)found.set(t.label,t.from);
  for(const t of old?.periods||[])if(here.length&&!found.has(t))found.set(t,'');
  const labels=[...found].sort((a,b)=>a[1].localeCompare(b[1])).map(x=>x[0]);
  termPicks.fill(labels.map(t=>[t,t]),keep.filter(t=>labels.includes(t)));e.findPeriod.disabled=!here.length;e.findPeriod.placeholder=here.length?'Search terms / months':'Select a class first';reach()
 }
 e.date.addEventListener('input',reach);e.time.addEventListener('input',reach);refill(old)
}
// One language, one rating for each objective, given to every chosen child. A single child is marked in the report of the child.
function bulkMark(book,lang,records){
 const goals=[...new Map(records.flatMap(r=>r.goals).map(g=>[g.key,g])).values()],domains=distinct(goals.map(g=>g.domain)),scale=records[0].scale,has=(r,g)=>r.goals.some(x=>x.key===g.key);
 // What every child already has is shown, so a class can be marked again.
 const shared=x=>distinct(x).length===1?x[0]:'',summing=maySummarise(book,records[0]),written=records.filter(r=>r.summary.trim()).length,unfinished=records.some(r=>markedCount(r)<r.goals.length||!r.summary.trim());
 const table=d=>'<details open><summary>'+esc(d)+' · '+goals.filter(g=>g.domain===d).length+'</summary><div class="target-table class-table">'+grid(['Sub-domain','Objective','Already rated','Rating for the class'],goals.filter(g=>g.domain===d).map(g=>{
  const all=records.filter(r=>has(r,g));
  return [own(g.section),own(g.text),all.filter(r=>r.scores[g.key]).length+' / '+all.length,sel('c'+g.key,[['','No change'],...scale.map(l=>[l.id,l.name,1])],shared(all.map(r=>r.scores[g.key]||'')),(mayMark(book,g)?'':'disabled ')+'aria-label="'+esc('Rating · '+g.text)+'"')]
 }))+'</div></details>';
 const bulkForm=openForm('Mark the class · '+lang,facts([['Class',book.cls.name],[PERIOD,book.term.label],['Rating scale',book.scaleName],['Children',records.length+' · '+records.map(r=>r.name).join(', ')]])+
  '<label class="mark-blank">'+inp('blank','1','checkbox','')+'<span>Only fill what is still empty. Untick to replace what is already there.</span></label>'+(goals.every(g=>mayMark(book,g))?'':note('You can rate only the domains assigned to you.'))+domains.map(table).join('')+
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
 },true);reportCounters(bulkForm)
}
// Who works on the report, and which domain each teacher rates. The domains count for every report of the class that is not sent yet.
function dutyForm({entry,book}){
 const cls=book.cls;
 const f=openForm('Assign teachers',facts([['Class',cls.name],['Homeroom teacher',cls.leads.join(', ')]])+pickField('Teachers *','teachers','findTeacher','Search teachers',centreTeachers(cls).map(t=>[t,t]),book.teachers)+
  note('Assigned teachers can rate all children and domains.'),'Save',v=>{
  const teachers=picksOf(f,'teachers'),people=v=>v.join(', '),diff=[people(teachers)!==people(book.teachers)&&change('Teachers',people(book.teachers),people(teachers))].filter(Boolean);
  if(!diff.length)return nothingChanged();

  const list=classReports(),item=list.find(x=>x.id===entry.id);item.teachers=teachers;audit(item,'Teachers assigned',diff.join(' / '));item.log[0].by=reportUser();db.classReports=list;save('Teachers assigned.')
 });


 f.checks=()=>picksOf(f,'teachers').length?[]:[['findTeacher',REQUIRED]];
 bindPicks(f,'teachers',()=>{});
}
// Every complete report is approved in one go. One that lost content since it was sent stays, with what is missing.
function bulkApprove(items){
 const ready=items.filter(x=>reportReady(x.r));
 openForm('Approve reports',grid(['Child','Class',PERIOD,'Result'],items.map(({book,r})=>[own(r.name),own(book.cls.name),esc(book.term.label),reportReady(r)?pill(book.due?'Published':'Approved')+(book.due?'':'<small>'+esc(releaseText(book))+'</small>'):gapsOf(r).map(t=>'<small>'+t+'</small>').join('')]))+
  note(ready.length?'Reports are published only after calendar release and the scheduled date.':'No report is ready to approve.',!ready.length),ready.length?'Approve ('+ready.length+')':'',()=>{
  let n=0;for(const book of new Set(ready.map(x=>x.book)))n+=commitReports(book,ready.filter(x=>x.book===book).map(x=>structuredClone(x.r)),(r,o,live)=>approveReport(live,r));
  picked=new Set();closeAll();render();toast(countText(n,'report','reports')+' approved.')
 },true)
}
function approveReport(book,r){
 if(!reportReady(r))return false;
 r.approvedAt=now();r.state='Approved';reportAudit(r,'Approved',book.due?'':releaseText(book));publishIfReleased(book,r)
}
const remarksText=n=>n&&(n===1?'1 required remark is missing.':n+' required remarks are missing.');
const gapsOf=r=>{const left=r.goals.length-markedCount(r);return [left&&(left===1?'1 objective not marked yet.':left+' objectives not marked yet.'),remarksText(remarksLeft(r).length),!r.summary.trim()&&'The summary is missing.'].filter(Boolean)};
const signatureField=()=>field('Signature *',inp('signature','','text','required placeholder="Full name"'));
function bulkSubmit(book,records){
 const ready=records.filter(r=>['Draft','Returned'].includes(reportState(r))&&reportReady(r)),{cls,term}=book;
 openForm('Submit reports',facts([['Class',cls.name],[PERIOD,term.label],['Centre Director',directorOf(cls)]])+
  (ready.length?signatureField():'')+grid(['Child','Report language','Status','Result'],records.map(r=>[own(r.name),esc(r.lang),pill(reportState(r)),reportReady(r)?pill('Submitted'):gapsOf(r).map(t=>'<small>'+t+'</small>').join('')]))+
  note(ready.length?'Reports that are not finished stay with the teacher. Submitted reports become read-only.':'No report is ready to send.',!ready.length),ready.length?'Submit ('+ready.length+')':'',v=>{
  const n=commitReports(book,ready.map(r=>structuredClone(r)),(r,o,b)=>markSubmitted(r,o,b,v.signature));
  if(n)tellDirector(book,'Reports waiting for you',cls.name+' · '+term.label+' · '+n,bookKey(book));
  picked=new Set();closeAll();render();toast(countText(n,'report','reports')+' submitted.')
 },true)
}
function markSubmitted(r,opened,book,signature){ if(!signature?.trim()||!reportReady(r)||!canSubmit(book))return false;
 const again=r.state==='Returned';
 Object.assign(r,{signature:signature.trim(),state:'Submitted',feedback:'',feedbackBy:'',feedbackAt:'',sentBy:reportUser(),sentRole:role,sentAt:now()});
 reportAudit(r,again?'Resubmitted':'Submitted','Centre Director · '+directorOf(book.cls)+' · '+r.signature)
}
const tellDirector=(book,heading,text,target)=>notify('reports7',['cd'],heading,centreOf(book.cls)+' · '+text,target);
// Saves several reports in one go. A report that was sent or approved meanwhile is left out.
function commitReports(book,opened,edit){
 db=read(storageKey,null)||createData();book=reportBook(book.cls,book.term.id,book.term.year)||book;
 let n=0;
 for(const o of opened){
  const r=structuredClone(reportRecord(book,o.name));
  if(!editableIn(book)(r))continue;
  if(r.template!==o.template||edit(r,o,book)===false||!withinLimit(r))continue;r.by=reportUser();db.reports[reportKey(book,r.name)]=r;n++
 }
 if(n){db.rev=(db.rev||0)+1;localStorage.setItem(storageKey,JSON.stringify(db))}
 return n
}
// Always works on the latest saved record, so two windows cannot overwrite each other.
function commitReport(book,opened,allowed,edit){
 db=read(storageKey,null)||createData();book=reportBook(book.cls,book.term.id,book.term.year)||book;
 const r=structuredClone(reportRecord(book,opened.name));
 if(allowed(r)&&!editableIn(book)(r)){closeAll();render();toast('This period is released. Its reports can only be viewed.');return null}
 if(!allowed(r)||r.template!==opened.template){closeAll();render();toast('This report has already been processed. · '+reportState(r));return null}
 const result=edit(r);if(result===false||!withinLimit(r)){fail('Check required fields.');return null}
 r.by=reportUser();db.reports[reportKey(book,r.name)]=r;db.rev=(db.rev||0)+1;localStorage.setItem(storageKey,JSON.stringify(db));
 return {r,...result}
}
const reportAudit=(r,action,info='')=>r.log.unshift({at:now(),by:reportUser(),action,info});
function submitReport(book,opened,typed){
 ask('Submit report',facts([['Child',opened.name],[PERIOD,book.term.label],['Centre Director',directorOf(book.cls)]])+signatureField()+note('The report becomes read-only after submission.'),'Submit',v=>{
  const done=commitReport(book,opened,canEditReport,r=>{applyReport(r,typed,opened);return markSubmitted(r,opened,book,v.signature)});
  if(!done)return;tellDirector(book,'Report waiting for you',opened.name+' · '+book.term.label+' · '+reportUser(),reportKey(book,opened.name));closeAll();render();toast('Submitted')
 })
}
function openReport(book,r,edit){
 const id=reportKey(book,r.name),director=role==='cd'&&edit,{term,released}=book;
 // The language decides the checklist, so the teacher in charge can still change it while the report is open for edits.
 const domains=[...new Set(r.goals.map(g=>g.domain))];
 const card=domains.map((domain,j)=>{
 const members=r.goals.filter(g=>g.domain===domain),can=edit&&members.some(g=>mayMark(book,g));
 // One row for each objective: rating and remarks side by side.
 return '<details open><summary>'+esc(domain)+' · '+members.length+'</summary><div class="target-table">'+grid(['Sub-domain','Objective','Rating','Remarks'],members.map(g=>{
  const off=edit&&mayMark(book,g)?'':'disabled',k=g.key;
  return [own(g.section),own(g.text),sel('s'+k,[['','Choose rating'],...r.scale.map(l=>[l.id,l.name,1])],r.scores[k],off+' aria-label="'+esc('Rating · '+g.text)+'"'),inp('n'+k,r.notes[k],'text',off+' placeholder="Remarks" aria-label="'+esc('Remarks · '+g.text)+'"')]
 }))+'</div>'+field('Domain comment',area('comment'+j,r.comments[domain],can?'':'disabled'))+'</details>'
 }).join('');
 const summary=field(summaryLabel(r),area('summary',r.summary,edit&&maySummarise(book,r)?'':'disabled')+'<small class="counter"></small>');
 const form=openForm(r.name+' · '+term.label,pill(reportState(r))+(r.feedback?'<div class="note warn"><b>'+own(r.feedback)+'</b><small>'+esc((r.feedbackBy||'Centre Director')+(r.feedbackAt?' · '+r.feedbackAt:''))+'</small></div>':'')+
 facts([['Class',book.cls.name],['Teacher',[...book.cls.leads,book.cls.co].filter(Boolean).join(', ')],[PERIOD,periodDates(term)]])+
 facts([['Report language',r.lang],['Signature',r.signature||'—']])+
 '<div class="kv"><span>Checklist template</span><strong>'+own(r.template)+'</strong></div>'+facts([['Rating scale',book.scaleName]])+
 (role==='cd'?facts([['Sent by',r.sentBy?r.sentBy+' · '+r.sentAt:''],['Last edited by',r.by],['Reporting period',released?'Released':'Held']]):'')+
 (edit&&!director&&!r.goals.every(g=>mayMark(book,g))?note('You can rate only the domains assigned to you.'+(role==='lead'?' Use Assign teachers in the ⋯ menu of the class to change who rates a domain.':'')):'')+(r.state==='Approved'?note(releaseText(book)):'')+(director?note(book.due?'Approval publishes this report to parents.':releaseText(book)):r.state==='Submitted'&&role!=='cd'?note('Waiting for the Centre Director to approve this report or send it back.')+(role==='hqadmin'?demo(btn('Open as Centre Director','asDirector',id)):''):'')+card+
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
 },true,director?btn('Send back','return',id,'danger')+btn('Save changes','saveEdit',id):edit&&canSubmit(book)?btn('Submit report','sendReport',id):!edit&&editableIn(book)(r)?primary('Edit','mark',id):'');







 // The remarks box says so when the chosen level needs a remark.
 for(const g of r.goals){const box=form.elements['s'+g.key],to=form.elements['n'+g.key],sync=()=>{const on=asksRemark(r,box.value);to.placeholder=on?'Remark required':'Remarks';to.setAttribute('aria-required',on)};box.addEventListener('input',sync);sync()}
 reportCounters(form);
 form.querySelector('[data-act=sendReport]')?.addEventListener('click',e=>{e.stopPropagation();form.dataset.send='yes';form.requestSubmit()});
 // The Centre Director can keep corrections without deciding yet. The report still waits for approval.
 form.querySelector('[data-act=saveEdit]')?.addEventListener('click',e=>{e.stopPropagation();
  const v=Object.fromEntries(new FormData(form)),{changes}=applyReport(structuredClone(r),v,r);if(!changes.length)return nothingChanged();
  const done=commitReport(book,r,canEditReport,x=>{applyReport(x,v,r);reportAudit(x,'Edited',changes.join(' / '))});if(!done)return;closeAll();render();toast('Saved')});
 form.querySelector('[data-act=return]')?.addEventListener('click',e=>{e.stopPropagation();
  returnOne(book,r,Object.fromEntries(new FormData(form)))})
}
// One child: approve or send back, from the menu of the child or from the open report. v holds edits made in the report.
function approveOne(book,r,v){
 const {term}=book;
 ask('Approve report',facts([['Child',r.name],[PERIOD,term.label],['Status after approval',book.due?'Published':'Approved']]),'Approve',()=>{
  const done=commitReport(book,r,canEditReport,x=>{const {changes}=applyReport(x,v,r);if(changes.length)reportAudit(x,'Edited',changes.join(' / '));return approveReport(reportBook(book.cls,term.id,term.year),x)});
  if(!done)return;closeAll();render();toast('Approved')
 })
}
function returnOne(book,r,v){
 const {changes}=applyReport(structuredClone(r),v,r);
 ask('Send back',facts([['Child',r.name],[PERIOD,book.term.label]])+(changes.length?note('Your edits to this report are saved with the comment.'):'')+field('Comment *',area('comment','','required data-required="Enter a comment so the teacher knows what to change."')),'Send back',({comment})=>{
  let to='lead';
  const done=commitReport(book,r,canEditReport,x=>{const {changes}=applyReport(x,v,r);if(changes.length)reportAudit(x,'Edited',changes.join(' / '));to=x.sentRole||'lead';Object.assign(x,{signature:'',state:'Returned',feedback:comment.trim(),feedbackBy:'Centre Director · '+directorOf(book.cls),feedbackAt:now()});reportAudit(x,'Returned',comment.trim())});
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

function reportCounters(form){
 for(const el of form?.querySelectorAll?.('textarea,input[name^="n"]')||[]){
  if(!el.name||!(/^(summary|comment|n)/.test(el.name)))continue;
  el.maxLength=500;
  let counter=el.nextElementSibling;
  if(!counter?.classList.contains('counter')){
   counter=document.createElement('small');counter.className='counter';el.after(counter)
  }
  const sync=()=>{
   if(el.tagName==='TEXTAREA'){el.style.height='auto';el.style.height=el.scrollHeight+5+'px'}
   counter.textContent=el.value.length+' / 500';counter.style.color=el.value.length>500?'#bc152e':''
  };
  el.addEventListener('input',sync);sync()
 }
}
function reportNames(book){
 const prefix=bookKey(book)+'|';
 const extras=Object.keys(db.extraStudents||{}).filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length));
 return distinct([...book.cls.children,...extras]).filter(n=>childStatus(n)!=='Withdrawn'&&!db.withdrawnStudents?.includes(n))
}
function transferCandidates(book){
 const present=new Set(reportNames(book));
 return classes.filter(c=>c.id!==book.cls.id).flatMap(c=>c.children.filter(n=>!present.has(n)&&childStatus(n)!=='Withdrawn'&&!db.withdrawnStudents?.includes(n)).map(n=>({name:n,source:c,external:centreOf(c)!==centreOf(book.cls)})))
}
function refreshStudents(book){
 const candidates=transferCandidates(book);
 if(!candidates.length)return openForm('Refresh students',note('No new students.'));
 const f=openForm('Refresh students',facts([['Class',book.cls.name],[PERIOD,book.term.label]])+
 note('Demo transfer list. Select only students who moved into this class. Original reports stay with the previous class.')+
 pickField('Students *','incoming','findIncoming','Search students',candidates.map((x,i)=>[String(i),x.name+' · '+x.source.name+' · '+centreOf(x.source)]),[])+
 field('Reason for exception',area('reason',''))+note('A reason is required for a centre transfer below the minimum enrolment period.'),'Save',v=>{
  const chosen=picksOf(f,'incoming').map(i=>candidates[i]);
  if(!chosen.length)return fail('Select students.');
  if(distinct(chosen.map(x=>x.name)).length!==chosen.length)return fail('Duplicate student.');
  if(chosen.some(x=>belowMinimum(book,x))&&!v.reason.trim())return fail('Enter a reason for the exception.');
  for(const x of chosen){
   const id=reportKey(book,x.name);
   (db.extraStudents??={})[id]={source:x.source.id,reason:v.reason.trim(),at:now(),by:reportUser()};
   const rec=db.reports[id]??=reportRecord(book,x.name);
   reportAudit(rec,'Student added',centreOf(x.source)+' · '+x.source.name+' · '+v.reason.trim())
  }
  save()
 },true);
 bindPicks(f,'incoming',()=>{})
}
function belowMinimum(book,x){
 const start=x.external?today:JOINED[x.name]||'2025-06-01';
 return Academic.addDays(ClassPosts.removalDate(start,db.reportMonths??3),-1)>book.term.from
}
function extraActions(book,r){
 const state=reportState(r),actions=[];
 if((role==='hqadmin'||role==='cd'&&centreOf(book.cls)===directorCentre)&&['Approved','Published'].includes(state))actions.push(['Recall','recall']);
 if(canSubmit(book)&&editableIn(book)(r)){
  if(['Draft','Returned'].includes(state)&&hasAssessment(r))actions.push(['Clear assessment','clearAssessment']);
  if(!hasAssessment(r)&&book.languages.length>1)actions.push(['Change template','template'])
 }
 return actions
}
function hasAssessment(r){
 return !!(markedCount(r)||r.summary||Object.values(r.comments).some(Boolean)||Object.values(r.notes).some(Boolean))
}
function extraAction(book,r,action){
 const key=reportKey(book,r.name),recall=action==='recall',clear=action==='clearAssessment';
 const body=recall?field('Reason *',area('reason','','required')):clear?note('Clear all ratings, remarks, comments and summary for this child? This cannot be undone.',true):
 field('Checklist template',sel('template',book.languages.map(l=>[l.lang,l.name+' · '+l.lang]),r.lang));
 openForm(extraActions(book,r).find(item=>item[1]===action)[0],facts([['Child',r.name],[PERIOD,book.term.label]])+body,'Confirm',v=>{
  const q=structuredClone(r);
  if(recall){
   if(!v.reason.trim())return fail('Enter a reason.');
   recallReport(q,key,v.reason.trim())
  }else if(clear){
   Object.assign(q,emptyPart({name:r.template,goals:r.goals}),{kept:{},state:r.state==='Returned'?'Returned':'',signature:''});
   reportAudit(q,'Assessment cleared',r.template)
  }else{
   const lang=book.languages.find(l=>l.lang===v.template);
   if(!lang||lang.lang===r.lang)return nothingChanged();
   Object.assign(q,emptyPart(lang),{lang:lang.lang,kept:{}});
   reportAudit(q,'Template changed',r.template+' → '+lang.name)
  }
  q.by=reportUser();db.reports[key]=q;save();if(recall&&db.reports[key]===q)notify('reports7',distinct([q.sentRole||'lead',...book.teachers.flatMap(x=>x===LEAD?['lead']:x===ASSISTANT?['teacher']:[])]),'Report recalled',q.name+' · '+book.term.label,key)
 })
}
function recallReport(q,key,reason){
 if(!['hqadmin','cd'].includes(role)||!reason.trim()||!['Approved','Published'].includes(q.state))return false;
 delete db.familyReports?.[key];
 Object.assign(q,{state:'Returned',signature:'',approvedAt:'',recalled:true,feedback:reason,feedbackBy:reportUser(),feedbackAt:now()});
 reportAudit(q,'Recalled',reason);return true
}
