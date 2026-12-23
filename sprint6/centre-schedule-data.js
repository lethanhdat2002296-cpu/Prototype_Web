'use strict';
// A weekly school schedule uses centre-local times. Report periods and visit slots
// have independent calendars and are never changed by these commands.
// As in Communication settings (BBA-180), a centre takes its own schedule first, then
// the brand, the country and finally the default. One schedule is the whole week.
const CentreSchedule = (() => {
  // Schedules and audit entries saved by earlier versions are read from the same key.
  const key='s5-centre-school-schedules-v1';
  const weekdays=[1,2,3,4,5];
  const LEVELS=['centre','brand','country'];
  const title={centre:'Centre',brand:'Brand',country:'Country'};
  const standard=()=>[{days:[...weekdays],start:'07:00',end:'17:00'}];
  const validTime=value=>/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  const normal=hours=>hours.map(h=>({days:[...new Set(h.days)].sort(),start:h.start,end:h.end}))
    .sort((a,b)=>a.days[0]-b.days[0]||a.start.localeCompare(b.start));
  const empty=()=>({version:2,base:null,levels:{centre:{},brand:{},country:{}},all:{},skips:{},history:[]});

  // Returns the first problem as {error, at}, where at is the position of the school hours.
  function validate(hours){
    if(!Array.isArray(hours)||!hours.length)return {error:'days',at:0};
    for(const [at,h] of hours.entries()){
      if(!Array.isArray(h.days)||!h.days.length||h.days.some(d=>!Number.isInteger(d)||d<1||d>7))return {error:'days',at};
      if(!validTime(h.start)||!validTime(h.end)||h.start>=h.end)return {error:'time',at};
      if(hours.slice(0,at).some(x=>x.start<h.end&&h.start<x.end&&x.days.some(d=>h.days.includes(d))))return {error:'overlap',at};
    }
    return null;
  }
  const base=db=>db.base||{hours:standard(),by:'System',at:''};
  const itemOf=(org,level,centre)=>level==='centre'?centre:org[centre][level];
  // An item saved by name outranks All at the same level.
  function resolve(db,org,centre){
    const skip=db.skips[centre];
    for(const level of LEVELS){
      const own=db.levels[level][itemOf(org,level,centre)];
      if(level==='centre'&&own)return {...own,level:title[level]};
      const found=!skip?.[level]&&(own||db.all[level]);
      if(found)return {...found,level:title[level]};
    }
    return {...base(db),level:'Default'};
  }
  const snapshot=(db,org,names)=>names.map(centre=>({centre,before:resolve(db,org,centre)}));
  function log(db,org,rows,{action,level,by,at,note=''}){
    const entries=[];
    for(const {centre,before} of rows){
      const after=resolve(db,org,centre);
      if(before.level===after.level&&same(before.hours,after.hours))continue;
      entries.push({action,level,centre,note,before:before.hours,after:after.hours,beforeLevel:before.level,afterLevel:after.level,by,at});
    }
    db.history.unshift(...entries);
  }
  function setDefault(db,org,hours,by,at){
    const before=base(db),after=normal(hours);
    if(validate(after))throw Error('Invalid schedule');
    if(same(before.hours,after))return false;
    const affected=Object.keys(org).filter(c=>resolve(db,org,c).level==='Default');
    db.base={hours:after,by,at};
    db.history.unshift({action:'Update',level:'default',affected,before:before.hours,after,beforeLevel:'Default',afterLevel:'Default',by,at});
    return true;
  }
  const centresOf=(org,level,item)=>Object.keys(org).filter(c=>itemOf(org,level,c)===item);
  // All is stored once so centres added later follow it. Items saved by name are kept.
  function change(db,org,{level,items,all=false,hours,by,at}){
    const value=normal(hours),known=Object.keys(org).map(c=>LEVELS.includes(level)&&itemOf(org,level,c));
    if(validate(value))throw Error('Invalid schedule');
    if(!LEVELS.includes(level)||!items.length||items.some(i=>!known.includes(i)))throw Error('Choose one level');
    const names=items.flatMap(item=>centresOf(org,level,item)),rows=snapshot(db,org,names);
    if(all)db.all[level]={hours:value,by,at};
    else for(const item of items)db.levels[level][item]={hours:value,by,at};
    // Saving a level again also applies it to centres that skipped that level.
    for(const centre of names){
      if(!db.skips[centre]||all&&db.levels[level][itemOf(org,level,centre)])continue;
      if(level==='centre')delete db.skips[centre];
      else db.skips[centre][level]=false;
    }
    log(db,org,rows,{action:'Setting',level,by,at});
  }
  // Remove skips the centre level. Restore skips every level, for these centres only.
  function withdraw(db,org,names,restore,by,at){
    const rows=snapshot(db,org,names);
    for(const {centre,before} of rows){
      if(before.level==='Default'||!restore&&before.level!=='Centre')continue;
      delete db.levels.centre[centre];
      db.skips[centre]={centre:true,brand:restore,country:restore};
    }
    log(db,org,rows,{action:'Update',level:'centre',by,at,note:restore?'Restored to default':'Follows the level above'});
  }
  // Earlier versions kept one row per set of hours, at centre level only.
  function upgrade(old){
    const db=empty(),pick=r=>({days:r.days,start:r.start,end:r.end}),list=r=>r?[pick(r)]:[];
    const history=old.history||[];
    if(old.baseline){
      const last=history.find(h=>h.action==='baseline');
      db.base={hours:normal([old.baseline]),by:last?.actor||'System',at:last?.at||''};
    }
    for(const centre of new Set((old.rows||[]).map(r=>r.centre))){
      const last=history.find(h=>h.action!=='baseline'&&(h.after||h.before)?.centre===centre);
      db.levels.centre[centre]={hours:normal(old.rows.filter(r=>r.centre===centre)),by:last?.actor||'System',at:last?.at||''};
    }
    db.history=history.map(h=>h.action==='baseline'?
      {action:'Update',level:'default',affected:h.affected||[],before:list(h.before),after:list(h.after),beforeLevel:'Default',afterLevel:'Default',by:h.actor,at:h.at}:
      {action:h.action==='add'?'Setting':'Update',level:'centre',centre:(h.after||h.before).centre,note:'',before:list(h.before),after:list(h.after),beforeLevel:'',afterLevel:'',by:h.actor,at:h.at});
    return db;
  }
  function seed(org){
    const db=empty(),by='HQ Admin',week=(start,end)=>({days:[...weekdays],start,end});
    const add=(at,level,item,hours)=>change(db,org,{level,items:[item],hours,by,at});
    add('2026-12-14T02:00:00Z','country','Malaysia',[week('07:30','18:00')]);
    add('2026-12-15T02:10:00Z','brand','Agape',[week('07:30','17:30')]);
    add('2026-12-16T03:00:00Z','centre','Small Wonder Tampines',[week('08:00','17:00')]);
    add('2026-12-17T03:20:00Z','centre','Small Wonder Bukit Timah',[week('07:30','18:30')]);
    add('2026-12-18T06:45:00Z','centre','Small Wonder Bukit Timah',[week('07:30','18:30'),{days:[6],start:'08:00',end:'12:00'}]);
    return db;
  }
  const load=(raw,org)=>{
    const data=raw&&JSON.parse(raw);
    return !data?seed(org):data.version===2?data:upgrade(data);
  };
  return {key,LEVELS,title,standard,same,normal,validate,base,resolve,setDefault,change,withdraw,upgrade,seed,load,centresOf};
})();
if(typeof module!=='undefined')module.exports=CentreSchedule;
