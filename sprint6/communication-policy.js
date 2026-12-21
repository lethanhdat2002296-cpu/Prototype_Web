// BBA-180. The centre's current policy controls all posts. Links are snapshots.
const Communication = (()=>{
  const key='s6-comms-settings-v1';
  const day=at=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Singapore'}).format(new Date(at));
  const defaults=k=>({value:k==='expiry'?7:true,unit:k==='expiry'?'days':null,enabledOn:null,by:'System',at:'',scope:'Default'});
  function record(db,centre,k){
    const r=db?.communication?.[centre]?.[k];
    return r||defaults(k);
  }
  function canUse(db,centre,k,published){
    const policy=record(db,centre,k);
    return !!policy.value&&(!policy.enabledOn||published>=policy.enabledOn);
  }
  function change(db,centres,k,value,unit,scope,by,at,remove=false){
    db.communication??={};
    const label=r=>k==='expiry'?r.value+' '+r.unit:r.value?'On':'Off';
    for(const c of centres){
      const before=record(db,c.name,k);
      const after=remove?defaults(k):{value,unit:k==='expiry'?unit:null,scope,by,at,enabledOn:k!=='expiry'&&value?day(at):null};
      db.communication[c.name]??={};
      if(remove){
        delete db.communication[c.name][k];
        if(!Object.keys(db.communication[c.name]).length)delete db.communication[c.name];
      }
      else db.communication[c.name][k]=after;
      const action=remove?'Delete':before.by==='System'?'Create':'Update';
      db.history.unshift({action,setting:{download:'Parents can download photos',reactions:'Parents can like posts',expiry:'Link expiry'}[k],key:k,country:c.country,centre:c.name,
        scope:'Centre · '+c.name,appliedTo:scope,before:label(before),after:label(after),effectiveFrom:day(at),by,at});
    }
  }
  function expiry(policy,at){
    const amount=Number(policy.value);
    if(!Number.isSafeInteger(amount)||amount<=0||!['hours','days'].includes(policy.unit))return null;
    const time=new Date(at).getTime()+amount*(policy.unit==='days'?24:1)*3600000;
    return Number.isFinite(+new Date(time))?new Date(time).toISOString():null;
  }
  function share(db,centre,type,by,recipient,at){
    const expires=expiry(record(db,centre,'expiry'),at);
    if(!expires)throw new Error('Invalid duration');
    return {id:crypto.randomUUID(),centre,type,by,recipient,at,expires,title:'Our school garden',content:'We planted sunflower seeds and measured our first seedlings today.'};
  }
  const expired=(link,at=Date.now())=>!(+new Date(at)<+new Date(link.expires));
  function artwork(){
    const flowers=[86,214,337,451,568].map((x,i)=>{
      const y=[183,126,199,114,170][i];
      return '<path d="M'+x+' '+y+'v206" stroke="#428463" stroke-width="9"/><g transform="translate('+x+' '+y+')">'+Array.from({length:10},(_,j)=>'<ellipse rx="16" ry="31" cy="-41" fill="'+(i%2?'#ffbb32':'#ffe058')+'" transform="rotate('+j*36+')"/>').join('')+'<circle r="28" fill="#844626"/></g>';
    }).join('');
    return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 650 360" width="650" height="360"><rect width="650" height="360" fill="#d9f2f7"/><path d="M0 260Q180 183 365 266T650 212V360H0Z" fill="#afd39c"/>'+flowers+'<path d="M0 304Q120 282 310 315T650 273V360H0Z" fill="#5fa87a"/></svg>');
  }
  return {key,day,defaults,record,canUse,change,expiry,share,expired,artwork};
})();