'use strict';
// A weekly school schedule uses centre-local times. Report periods and visit slots
// have independent calendars and are never changed by these commands.
const CentreSchedule = (() => {
  // Preserve schedules and audit entries saved before the move to Sprint 6.
  const key = 's5-centre-school-schedules-v1';
  const weekdays = [1,2,3,4,5];
  const baseline = db => db.baseline || {days:[...weekdays],start:'07:00',end:'17:00'};
  // An explicit timetable replaces the entire week, including days off.
  function effectiveRows(db,org){
    const assigned=new Set(db.rows.map(r=>r.centre));
    const inherited=Object.keys(org).map((centre,i)=>({...baseline(db),centre,id:-(i+1),inherited:true}))
      .filter(r=>!assigned.has(r.centre));
    return [...db.rows,...inherited];
  }
  const validTime = value => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  function seed(){
    return {next:5, history:[], rows:[
      {id:1,centre:'Small Wonder Tampines',days:[...weekdays],start:'08:00',end:'17:00'},
      {id:2,centre:'Small Wonder Bukit Timah',days:[...weekdays],start:'07:30',end:'18:30'},
      {id:3,centre:'Small Wonder Bukit Timah',days:[6],start:'08:00',end:'12:00'},
      {id:4,centre:'Small Wonder Kuala Lumpur',days:[...weekdays],start:'07:30',end:'18:00'}
    ]};
  }
  function validateHours(entry){
    if(!Array.isArray(entry.days)||!entry.days.length||entry.days.some(d=>!Number.isInteger(d)||d<1||d>7))return 'days';
    if(!validTime(entry.start)||!validTime(entry.end)||entry.start>=entry.end)return 'time';
    return '';
  }
  function validate(org,rows,entry,country){
    if(!country)return 'country';
    if(!Object.hasOwn(org,entry.centre)||org[entry.centre].country!==country)return 'centre';
    const error=validateHours(entry);
    if(error)return error;
    if(rows.some(r=>r.id!==entry.id&&r.centre===entry.centre&&r.start<entry.end&&entry.start<r.end&&r.days.some(d=>entry.days.includes(d))))return 'overlap';
    return '';
  }
  function change(db,org,{action,id,fields,country,actor}){
    if(action==='baseline'){
      const error=validateHours(fields);
      if(error)return {error};
      const before=baseline(db),after={days:[...new Set(fields.days)].sort(),start:fields.start,end:fields.end};
      if(before.start===after.start&&before.end===after.end&&before.days.join()===after.days.join())return {error:'unchanged'};
      const affected=effectiveRows(db,org).filter(r=>r.inherited).map(r=>r.centre);
      const event={action,actor,at:new Date().toISOString(),before,after,affected};
      return {db:{...db,baseline:after,history:[event,...db.history]}};
    }
    const before=action==='add'?undefined:db.rows.find(r=>r.id===id);
    if(!['add','edit','delete'].includes(action)||(action!=='add'&&!before))return {error:'stale'};
    let after=null;
    if(action!=='delete'){
      after={id:before?.id??db.next,centre:fields.centre,days:[...new Set(fields.days)].sort(),start:fields.start,end:fields.end};
      const error=validate(org,db.rows,after,country);
      if(error)return {error};
    }
    const rows=action==='add'?[after,...db.rows]:action==='delete'?db.rows.filter(r=>r!==before):db.rows.map(r=>r===before?after:r);
    const event={action,actor,at:new Date().toISOString(),before,after};
    return {db:{...db,next:db.next+Number(action==='add'),rows,history:[event,...db.history]}};
  }
  return {key,seed,validate,change,weekdays,baseline,effectiveRows};
})();
if(typeof module!=='undefined')module.exports=CentreSchedule;
