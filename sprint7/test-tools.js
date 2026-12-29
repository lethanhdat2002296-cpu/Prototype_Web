'use strict';
// Demo controls of Enrichment courses. They are for trying the prototype and are not part of BBA-210/207/208:
// a test date and time, a ready-made class, and a reset of the sample data. No other screen uses the test date.
const CLOCK_KEY='bba-s7-test-clock-v1',CLOCK={date:today,time:'09:30'},CLOCK_RANGE=['2026-01-01','2027-12-31'];
// Hidden unless the address has demo=1, for example index.html?sprint=7&tab=enrichment&demo=1. While hidden, the screen works on the default date.
let demoTools=(()=>{try{return new URLSearchParams(parent.location.search).get('demo')==='1'}catch{return false}})();
const validTime=t=>/^([01]\d|2[0-3]):[0-5]\d$/.test(t||'');
const testDay=d=>Academic.validDate(d)&&d>=CLOCK_RANGE[0]&&d<=CLOCK_RANGE[1];
function testClock(){const c=read(CLOCK_KEY,null);return demoTools&&c&&testDay(c.date)&&validTime(c.time)?c:{...CLOCK,last:c?.last}}
function applyClock(){today=testClock().date;Enrichment7.setToday(today)}
function setClock(day,time){localStorage.setItem(CLOCK_KEY,JSON.stringify({date:day,time}));applyClock()}
const resetClock=()=>{localStorage.removeItem(CLOCK_KEY);applyClock()};
// Records saved on this screen carry the test date. Two records of the same minute stay in order.
function testNow(){
 const c=testClock(),at=c.date+' '+c.time,n=c.last?.startsWith(at)?Math.min(59,+c.last.slice(-2)+1):0,sec=String(n).padStart(2,'0');
 localStorage.setItem(CLOCK_KEY,JSON.stringify({...c,last:at+':'+sec}));return date(c.date)+', '+c.time+':'+sec
}
const addMinutes=(time,n)=>{const [h,m]=time.split(':').map(Number),at=Math.min(1439,h*60+m+n);return [Math.floor(at/60),at%60].map(x=>String(x).padStart(2,'0')).join(':')};
const nextSession=t=>sessions(t,Academic.addDays(today,1),t.lastSession||t.term?.to||Academic.addDays(today,60))[0];
function testBar(t){
 if(page!=='enrichment'||!demoTools)return '';
 const c=testClock(),picked=t&&tab==='sessions'&&openSession(t).d,next=t&&nextSession(t),moved=c.date!==CLOCK.date||c.time!==CLOCK.time;
 return '<form class="demo test-bar" novalidate><small>Demo controls</small><div class="bar">'+
  field('Test date',inp('testDate',c.date,'date','min="'+CLOCK_RANGE[0]+'" max="'+CLOCK_RANGE[1]+'"'))+field('Test time',inp('testTime',c.time,'time'))+'<button type="submit">Apply</button>'+
  (picked?btn('During this session','testDuring',picked)+btn('After this session','testAfter',picked):'')+(next?btn('Next session','testNext',next):'')+(moved?btn('Default date','testDefault'):'')+
  (t?'':'<span class="grow"></span>'+btn('＋ Sample class','testClass')+btn('Reset data','testReset'))+'</div></form>'
}
function bindTestBar(){
 const f=$('.test-bar');if(!f)return;
 f.onsubmit=ev=>{
  ev.preventDefault();const {testDate:d,testTime:c}=f.elements;f.querySelectorAll('.field-error').forEach(x=>x.remove());
  const wrong=[!testDay(d.value)&&['testDate','Choose a date in 2026 or 2027.'],!validTime(c.value)&&['testTime','Enter a time.']].filter(Boolean);
  if(wrong.length)return wrong.forEach(([name,msg])=>fieldError(f,name,msg));
  jumpTo(d.value,c.value)
 }
}
function jumpTo(day,time,session=''){
 setClock(day,time);
 // The attendance tab follows the date.
 delete filters.month;delete filters.session;if(session)Object.assign(filters,{month:session.slice(0,7),session});
 render();toast('Test date applied.')
}
function testAction(a,id){
 const t=room(openedRoom),[start,end]=t?(id&&a!=='testDefault'?sessionTime(t,id):t.time).split('–'):[];
 if(a==='testDuring'||a==='testNext')jumpTo(id,start,id);
 else if(a==='testAfter')jumpTo(id,addMinutes(end,5),id);
 else if(a==='testDefault'){resetClock();jumpTo(CLOCK.date,CLOCK.time)}
 else if(a==='testClass')sampleClassForm();
 else if(a==='testReset')resetForm();
 else return false;
 return true
}
// ---- A class that is ready to try -----------------------------------------
const SAMPLE_STATES=['In progress','Not started','Ended'];
const sampleKids=centre=>children.filter(k=>k.centre===centre&&(!k.left||k.left>=today));
// Fields and records are the ones the course form saves, so the class can be edited or closed like any other.
function makeSampleClass({centre,trainer,state,count}){
 const later=state==='Not started',over=state==='Ended',terms=availableTerms(centre);
 const target=Academic.addDays(today,later?7:over?-14:0),past=terms.filter(q=>q.from<=target).at(-1),term=later&&(!past||past.to<target)?terms.find(q=>q.from>target):past;
 if(!term)return null;
 const lo=Academic.addDays(today,later?7:over?-42:-28),from=lo>term.from?lo:term.from,to=Academic.addDays(over?today:later?from:today,over?-1:28);
 // The test date is a class day, and there is a second one later in the week.
 const wd=new Date(today+'T00:00Z').getUTCDay(),days=distinct([wd,(wd+3)%7||1]).sort(),excludedDates=Enrichment7.holidays[Enrichment7.country[centre]];
 const dates=sessions({days,excludedDates},from,to);if(!dates.length)return null;
 let n=1;while(rooms().some(x=>x.name==='Sample class '+n))n++;
 const book=bookOf(),keys=Enrichment7.feeChoices(centre,book),fee=keys.find(k=>Enrichment7.resolvePrice(k,centre,today,undefined,Enrichment7.feeAt(k,today,book).unit,book).amount!=null)||keys[0],created=Academic.addDays(from,-7);
 // The first hour of the day when the trainer is free.
 const time=Array.from({length:9},(_,i)=>[9+i,10+i].map(h=>String(h).padStart(2,'0')+':00').join('–')).find(x=>!trainerClash(null,trainer,dates,x))||'18:00–19:00',endsAt=time.split('–')[1];
 const line=(at,by,action,info)=>({at:date(at)+', 08:30:00',by,action,info}),by=roleName();
 const t={id:uid(),course:uid(),custom:true,sample:true,name:'Sample class '+n,programme:'Sample class '+n,description:'Sample data for testing.',brand:brandOf({centre}),centre,trainer,classroom:'Sample room '+n,level:ALL,time,days,capacity:12,schedule:weekdays({days})+' · '+time,
  excludedDates,startDate:from,endDate:dates.at(-1)<term.to?dates.at(-1):term.to,term,created,first:dates[0],lastSession:dates.at(-1),sessionCount:dates.length,fee,model:modelFor(fee),log:[line(created,by,'Created','')]};
 // Every child status and attendance status is there as soon as there are enough children.
 const away=[Academic.addDays(today,-1),Academic.addDays(today,1)],upcoming=dates.find(d=>d>today)||dates.at(-1),quit=dates.filter(d=>d<today).at(-3);
 const free=sampleKids(centre).filter(k=>!k.left),plain=free.filter(k=>!Enrichment7.onLeave({child:k.name},today)&&!pause({child:k.name},today)),names=[...plain,...free.filter(k=>!plain.includes(k))].slice(0,count).map(k=>k.name);
 const kids=names.map((child,i)=>{
  const rec={id:uid(),room:t.id,child,start:dates[0],end:''};
  if(state==='In progress'){
   if(i===1)rec.leaves=[away];if(i===2)rec.pauses=[away];
   if(i===4)rec.start=upcoming;if(i===5&&quit)rec.end=quit
  }
  rec.log=[...(rec.end?[line(rec.end,by,'End enrolment','End date · — → '+date(rec.end)+' / Removed from the class')]:[]),line(Academic.addDays(created,1),by,'Enrolled','Start date · '+date(rec.start))];return rec
 });
 // The latest session before the test date has no attendance yet, so late marking can be tried too.
 const held=dates.filter(d=>d<today),registers={};
 for(const [i,d] of held.slice(0,over?held.length:-1).entries()){
  const marks=Object.fromEntries(kids.filter(r=>r.start<=d&&(!r.end||r.end>=d)).map((r,j)=>[r.id,Enrichment7.onLeave(r,d)?'On leave':(i+j)%6===5||pause(r,d)?'Absent':'Present']));
  registers[t.id+':'+d]={marks,log:[{at:date(d)+', '+endsAt+':00',by:trainer,action:'Taken',info:kids.filter(r=>marks[r.id]).map(r=>r.child+' · — → '+marks[r.id]).join(' / ')}]}
 }
 return {t,kids,registers}
}
function sampleClassForm(){
 const centres=Enrichment7.centres.map(c=>c.name).filter(c=>sampleKids(c).length);
 const f=openForm('Add sample class','<div class="two">'+field('Centre *',sel('centre',centres.map(c=>[c,c,1]),filters.centre||centreSG,'required'))+field('Trainer *',sel('trainer',trainers.map(x=>[x,x,1]),trainerName()||trainers[0],'required'))+
  field('Status on the test date *',sel('state',SAMPLE_STATES,'In progress','required'))+field('Children *',inp('count','6','number','min="1" max="12" step="1" required')+'<small></small>')+'</div>'+
  note('The class comes with children and past attendance. A class in progress has a session on the test date.'),'Create',v=>{
  const n=Number(v.count),most=limit_();
  if(!Number.isInteger(n)||n<1||n>most)return fieldError(f,'count','Enter a number from 1 to '+most+'.');
  const made=makeSampleClass({...v,count:n});
  if(!made)return fieldError(f,'state','No term fits this status on the test date.');
  db.rooms??=structuredClone(classes7);db.rooms.push(made.t);db.courses.push({id:made.t.course,name:made.t.name,levels:[],status:'Active',provider:'',description:made.t.description});
  db.students.push(...made.kids);Object.assign(db.registers,made.registers);
  save('Sample class created.');enterClass(made.t.id,'sessions')
 });
 const limit_=()=>Math.min(12,sampleKids(f.elements.centre.value).filter(k=>!k.left).length),show=()=>{f.elements.count.nextElementSibling.textContent='1 – '+limit_();if(+f.elements.count.value>limit_())f.elements.count.value=limit_()};
 f.elements.centre.oninput=show;show()
}
// ---- Back to the starting data ---------------------------------------------
function resetForm(){
 const mine=rooms().filter(t=>!classes7.some(x=>x.id===t.id)).length;
 openForm('Reset data',facts([['Classes you created',mine],['Test date',date(CLOCK.date)+' · '+CLOCK.time]])+note('All programmes, classes, enrolments, attendance and history on this screen go back to the starting data.',true)+note('Fee items, invoices and progress reports are kept.'),'Reset',()=>{
  const fresh=createData();
  for(const k of ['courses','students','registers','samples'])db[k]=fresh[k];
  delete db.rooms;delete db.requests;delete db.programmes;delete db.deletedPrograms;openedProgramme='';markDraft={};previousList=null;openedRoom='';tab='courses';filters={};pageNo=1;
  resetClock();save('Sample data restored.')
 })
}
