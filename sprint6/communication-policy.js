// BBA-180. The centre's current policy controls all posts. Links are snapshots.
const Communication = (()=>{
  const key='s6-comms-settings-v1';
  const day=at=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Singapore'}).format(new Date(at));
  const defaults=k=>({value:k==='expiry'?7:true,unit:k==='expiry'?'days':null,enabledOn:null,by:'System',at:'',scope:'Default'});
  // A country record (no centre chosen) is stored once and covers every centre of that country.
  // A centre's own record takes precedence; centres without one use the country record, then the default.
  const ALL='All Centres';
  const countryId=country=>'country:'+country;
  const isCountry=id=>typeof id==='string'&&id.startsWith('country:');
  const countryOf=id=>id.slice(8);
  const own=(db,t,k)=>t.level==='country'?db?.countryCommunication?.[t.country]?.[k]:db?.communication?.[t.name]?.[k];
  function record(db,centre,k,country){
    return db?.communication?.[centre]?.[k]||(country&&db?.countryCommunication?.[country]?.[k])||defaults(k);
  }
  function canUse(db,centre,k,published,country){
    const policy=record(db,centre,k,country);
    return !!policy.value&&(!policy.enabledOn||published>=policy.enabledOn);
  }
  // targets: centres ({name,country}) or one country target ({level:'country',country}).
  function change(db,targets,k,value,unit,scope,by,at,remove=false){
    db.communication??={};
    db.countryCommunication??={};
    const label=r=>k==='expiry'?r.value+' '+r.unit:r.value?'On':'Off';
    const effective=t=>t.level==='country'?own(db,t,k)||defaults(k):record(db,t.name,k,t.country);
    for(const t of targets){
      const country=t.level==='country',store=country?db.countryCommunication:db.communication,id=country?t.country:t.name;
      const existing=own(db,t,k),before=effective(t);
      if(remove){
        if(store[id]){
          delete store[id][k];
          if(!Object.keys(store[id]).length)delete store[id];
        }
      }else{
        store[id]??={};
        store[id][k]={value,unit:k==='expiry'?unit:null,scope:country?'Country':'Centre',by,at,enabledOn:k!=='expiry'&&value?day(at):null};
      }
      const after=effective(t),action=remove?'Delete':existing?'Update':'Create';
      db.history.unshift({action,setting:{download:'Parents can download photos',reactions:'Parents can like posts',expiry:'Link expiry'}[k],key:k,
        level:country?'country':'centre',country:t.country,centre:country?ALL:t.name,
        scope:country?'Country · '+t.country:'Centre · '+t.name,appliedTo:country?'Country':'Centre',before:label(before),after:label(after),effectiveFrom:day(at),by,at});
    }
  }
  function expiry(policy,at){
    const amount=Number(policy.value);
    if(!Number.isSafeInteger(amount)||amount<=0||!['hours','days'].includes(policy.unit))return null;
    const time=new Date(at).getTime()+amount*(policy.unit==='days'?24:1)*3600000;
    return Number.isFinite(+new Date(time))?new Date(time).toISOString():null;
  }
  function share(db,centre,type,by,recipient,at,country){
    const expires=expiry(record(db,centre,'expiry',country),at);
    if(!expires)throw new Error('Invalid duration');
    return {id:crypto.randomUUID(),centre,country,type,by,recipient,at,expires,title:'Our school garden',content:'We planted sunflower seeds and measured our first seedlings today.'};
  }
  const expired=(link,at=Date.now())=>!(+new Date(at)<+new Date(link.expires));
  function artwork(){
    const flowers=[86,214,337,451,568].map((x,i)=>{
      const y=[183,126,199,114,170][i];
      return '<path d="M'+x+' '+y+'v206" stroke="#428463" stroke-width="9"/><g transform="translate('+x+' '+y+')">'+Array.from({length:10},(_,j)=>'<ellipse rx="16" ry="31" cy="-41" fill="'+(i%2?'#ffbb32':'#ffe058')+'" transform="rotate('+j*36+')"/>').join('')+'<circle r="28" fill="#844626"/></g>';
    }).join('');
    return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 650 360" width="650" height="360"><rect width="650" height="360" fill="#d9f2f7"/><path d="M0 260Q180 183 365 266T650 212V360H0Z" fill="#afd39c"/>'+flowers+'<path d="M0 304Q120 282 310 315T650 273V360H0Z" fill="#5fa87a"/></svg>');
  }
  return {key,ALL,countryId,isCountry,countryOf,day,defaults,record,canUse,change,expiry,share,expired,artwork};
})();