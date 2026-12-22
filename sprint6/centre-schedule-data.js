'use strict';
// A weekly school schedule uses centre-local times. Report periods and visit slots
// have independent calendars and are never changed by these commands.
const CentreSchedule = (() => {
  const key = 's5-centre-school-schedules-v1';
  const weekdays = [1,2,3,4,5];
  const validTime = value => /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  function seed(){
    return {next:5, history:[], rows:[
      {id:1,centre:'Small Wonder Tampines',days:[...weekdays],start:'08:00',end:'17:00'},
      {id:2,centre:'Small Wonder Bukit Timah',days:[...weekdays],start:'07:30',end:'18:30'},
      {id:3,centre:'Small Wonder Bukit Timah',days:[6],start:'08:00',end:'12:00'},
      {id:4,centre:'Small Wonder Kuala Lumpur',days:[...weekdays],start:'07:30',end:'18:00'}
    ]};
  }
  function validate(org,rows,entry,country){
    if(!country)return 'country';
    if(!Object.hasOwn(org,entry.centre)||org[entry.centre].country!==country)return 'centre';
    if(!Array.isArray(entry.days)||!entry.days.length||entry.days.some(d=>!Number.isInteger(d)||d<1||d>7))return 'days';
    if(!validTime(entry.start)||!validTime(entry.end)||entry.start>=entry.end)return 'time';
    if(rows.some(r=>r.id!==entry.id&&r.centre===entry.centre&&r.start<entry.end&&entry.start<r.end&&r.days.some(d=>entry.days.includes(d))))return 'overlap';
    return '';
  }
  function change(db,org,{action,id,fields,country,actor}){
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
    return {db:{next:db.next+Number(action==='add'),rows,history:[event,...db.history]}};
  }
  return {key,seed,validate,change,weekdays};
})();
if(typeof module!=='undefined')module.exports=CentreSchedule;
