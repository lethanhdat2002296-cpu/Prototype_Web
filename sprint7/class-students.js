'use strict';
const NO_FEE='Select an active fee item on the course before adding students.';
const FEE_STOPPED='The fee item of this class is no longer available, so no child can be added.';
const END_BEFORE='The end date cannot be before the start date.';
const eligible=t=>children.filter(k=>k.centre===t.centre&&brandOf(k)===brandOf(t)&&(!k.left||k.left>=today)&&(classLevel(t)===ALL||classLevel(t).split(', ').includes(k.level)));
const startFor=t=>t.first&&t.first>today?t.first:today;
function departureWarning(k){
 return k?.left&&k.left>=today?note(k.name+' is leaving the centre on '+k.left+'. Add them only if the family still wants the programme until then.',true):''
}
const lastPossibleDay=(t,k,end)=>[end,t.lastSession||t.term?.to,k.left].filter(Boolean).sort()[0]||'9999-12-31';
function placeError(t,k,start,end='',edit=null,planned=[]){
 if(!edit&&isShut(t))return 'This class is closed or has ended.';
 if(!edit&&!Object.hasOwn(t,'price')&&!Enrichment7.feeChoices(t.centre,bookOf()).includes(defaultFee(t)))return inUse(t)?FEE_STOPPED:NO_FEE;
 if(!eligible(t).includes(k))return 'Check the child’s centre, brand and level.';
 if(!Academic.validDate(start)||end&&!Academic.validDate(end))return 'Use YYYY-MM-DD.';
 if(end&&end<start)return END_BEFORE;
 if(t.term&&(start<(t.startDate||t.term.from)||start<=t.created||start>Enrichment7.enrolmentEnd(t)||end&&end>Enrichment7.enrolmentEnd(t)))return 'Choose dates within the class period.';
 if(k.left&&start>k.left)return 'Start date must be on or before the child’s last day at the centre.';
 const last=lastPossibleDay(t,k,end),others=[...members(t).filter(r=>r!==edit),...planned];
 const overlap=others.filter(r=>r.start<=last&&(!stopInfo(r).last||stopInfo(r).last>=start));
 if(overlap.some(r=>r.child===k.name))return 'This child is already in this class.';
 for(const d of [start,...overlap.map(r=>r.start).filter(d=>d>start)])if(overlap.filter(r=>r.start<=d&&(!stopInfo(r).last||stopInfo(r).last>=d)).length>=(t.capacity||12))return 'No places left for these dates.';
 if((t.term||t.lastSession||k.left)&&!sessions(t,start,last).length)return 'There are no sessions in this date range.';
 return ''
}
// Another enrichment class of the child at the same time. It is a warning only: the child can still be enrolled.
function childClash(t,k,start,end=''){
 if(!t||!k||!Academic.validDate(start)||end&&!Academic.validDate(end))return null;
 const last=lastPossibleDay(t,k,end);let first=null;
 for(const r of db.students){
  const x=r.child===k.name&&r.room!==t.id&&room(r.room);if(!x)continue;
  const from=r.start>start?r.start:start,to=[last,stopInfo(r).last].filter(Boolean).sort()[0];if(from>to)continue;
  const days=sessions(t,from,to),hit=firstClash([x],days,t.time,Object.fromEntries(days.map(d=>[d,sessionTime(t,d)])));
  if(hit&&(!first||hit.date<first.date))first=hit
 }
 return first
}
const clashWarning=(t,k,start,end)=>{const c=childClash(t,k,start,end);return c?note(k.name+' already has '+clashWhen(c)+'. The child can still be enrolled.',true):''};
function addPlace(t,k,start,action,extra={}){
 const rec={id:uid(),room:t.id,child:k.name,start,end:'',...extra};
 audit(rec,action,'Start date · '+date(start));
 db.students.push(rec);
 const pending=waitingFor(t).find(q=>q.child===k.name);if(pending)decide(pending,'Accepted');
 return rec
}
function enrolForm(t,r){
 const kids=eligible(t).filter(k=>!members(t).some(r=>r.child===k.name&&(!stopInfo(r).last||stopInfo(r).last>=lastPossibleDay(t,k))));
 const assignment=r?'<div class="wide">'+facts([['Child',r.child],['Main class',kid(r.child).home]])+'</div>':
  lookupField('Child *','child',kids.map(k=>[k.name,k.code]),'','required',true);
 const dates=field('Start date *',inp('start',r?.start||startFor(t),'date','required'),!r);
 const details=r?field('End date',inp('end',r.end,'date')):'';
 const f=openForm(r?'Edit enrolment':'Add child',facts([['Class name',t.name],['Centre',t.centre]])+
  '<div class="two">'+assignment+dates+details+'</div><div id="departure-warning" aria-live="polite"></div>','Save',(v,fd,form)=>{
  if(!canManage()||isShut(t))return;
  const k=kid(r?.child||v.child),errors=[];
  if(!r&&!kids.includes(k))errors.push(['child','Choose a child from the list.']);
  if(!showErrors(form,errors))return;
  const problem=placeError(t,k,v.start,v.end,r);if(problem)return [NO_FEE,FEE_STOPPED].includes(problem)?fail(problem):fieldError(form,problem===END_BEFORE?'end':'start',problem);
  if(r){
   const next={start:v.start,end:v.end};
   const diff=differences({start:'Start date',end:'End date'},r,next,date);
   if(!diff)return nothingChanged();
   Object.assign(r,next);if(!r.end)delete r.endReason;audit(r,'Edited',diff)
  }else addPlace(t,k,v.start,'Enrolled');
  filters={};pageNo=1;save()
 });
 const warn=()=>{f.querySelector('#departure-warning').innerHTML=departureWarning(kid(r?.child||f.elements.child.value))+clashWarning(t,kid(r?.child||f.elements.child.value),f.elements.start.value,f.elements.end?.value)};
 if(!r)f.elements.child.oninput=warn;
 f.elements.start.oninput=warn;if(r)f.elements.end.oninput=warn;
 warn()
}
function learningAction(a,id){
 if(a==='newProgramme'&&canManage())return programmeForm();
 if(['programme','editProgramme','dropProgramme'].includes(a))return programmeAction(a,id);
 if(page==='enrichment'&&testAction(a,id))return;
 const selected=room(openedRoom),t=['course','edit','shut'].includes(a)?room(id):selected;
 if(a==='back')return enterClass('','courses');
 if(a==='create'&&canManage())return classForm();
 if(!visibleClass(t))return;
 if(a==='course')return enterClass(id);
 const r=members(t).find(x=>x.id===id);
 if(a==='student'&&r){
  const end=stopInfo(r);
  return openForm(r.child,facts([['Child ID',kid(r.child).code],['Main class',kid(r.child).home],['Home centre',kid(r.child).centre],['Class',t.name],['Schedule',t.schedule],['Start date',date(r.start)],['End date',date(end.last)],['Status',status(r)],...(r.endReason?[['Reason for ending enrolment',r.endReason]]:[])])+historyBox(r),'',null,false,canManage()&&!isShut(t)&&!ended(r)?primary('Edit','enrol',id):'')
 }
 if(!canManage())return;
 if(isShut(t))return;
 if(a==='edit')return classForm(t);
 if(a==='shut')return openForm('Close class',facts([['Class name',t.name],['Centre',t.centre],['Last day',date(today)]])+note('This closes the class and ends its enrolments. Previous attendance is kept.',true)+field('Reason for closure *',area('why','','required')),'Confirm',(v,fd,form)=>{
 if(!v.why.trim())return fieldError(form,'why',REQUIRED);
 const item=ownRoom(t);item.closed=today;item.closeReason=v.why.trim();item.closedAt=now();
 for(const r of members(item))if(stopInfo(r).reason==='Class closed')audit(r,'Class closed',date(today)+' · '+item.closeReason);
 audit(item,'Class closed',date(today)+' · '+item.closeReason);save()
 });
 if(a==='import')return importForm(t);
 if(a==='end'&&r&&!ended(r))return openForm('End enrolment',facts([['Child',r.child],['Class',t.name]])+note('The end date is the last day of class.')+field('End date *',inp('end',r.end,'date','required'))+field('Reason for ending enrolment',area('why',r.endReason)),'Confirm',(v,fd,form)=>{
  const error=placeError(t,kid(r.child),r.start,v.end,r);if(error)return fieldError(form,'end',error);
  const why=v.why.trim();if(v.end===r.end&&why===(r.endReason||''))return nothingChanged();
  const info=change('End date',date(r.end),date(v.end))+' / Removed from the class'+(why?' / Reason for ending enrolment · '+why.replaceAll(' / ','/'):'');r.end=v.end;if(why)r.endReason=why;else delete r.endReason;audit(r,'End enrolment',info);save()
 });
 if(a==='enrol'&&(!id||r&&!ended(r)))enrolForm(t,r)
}
