// BBA-180. Download deadlines belong to posts. Permissions are checked at access time.
const Communication = (()=>{
  const key='s6-comms-settings-v1';
  const day=at=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Singapore'}).format(new Date(at));
  // A legacy text-only setting stays in its scope and history until replaced.
  const activeRecord=(k,r)=>k==='watermark'&&r?.value&&!isLogo(r.image)?{...r,value:false}:r;
  const defaults=(k,db)=>activeRecord(k,db?.communicationDefaults?.[k])??{value:k==='expiry'?7:k==='removal'?0:false,unit:k==='expiry'?'days':null,enabledOn:null,by:'System',at:'',scope:'Default'};
  // Country settings apply to centres without a more specific setting.
  const ALL='All Centres';
  const countryId=country=>'country:'+country;
  const isCountry=id=>typeof id==='string'&&id.startsWith('country:');
  const countryOf=id=>id.slice(8);
  // The brand map is saved with the settings so that
  // pages without the centre list (the shared link page) resolve the same value.
  const brandOf=(db,centre)=>db?.centreBrands?.[centre];
  const dated=['download','reactions'];
  // BR-002. The activation date belongs to the centre, whichever level the value comes from.
  function record(db,centre,k,country){
    const r=resolve(db,centre,k,country),days=db?.communicationEnabled?.[centre];
    return r.value&&dated.includes(k)&&days&&Object.hasOwn(days,k)?{...r,enabledOn:days[k]}:r;
  }
  function stamp(db,rows,k,at){
    if(!dated.includes(k))return;
    for(const {name,country,before} of rows){
      if(name===ALL)continue;
      const days=((db.communicationEnabled??={})[name]??={});
      if(resolve(db,name,k,country).value)days[k]=before.value?before.enabledOn:day(at);
      else delete days[k];
    }
  }
  // BR-001/005. A specific item outranks All at the same level.
  function resolve(db,centre,k,country){
    const skip=db?.communicationExceptions?.[centre]?.[k];
    const local=db?.communication?.[centre]?.[k]||(!skip?.centre&&db?.allCommunication?.centre?.[k]);
    if(local)return {...activeRecord(k,local),scope:'Centre'};
    const brand=brandOf(db,centre);
    const branded=brand&&!skip?.brand&&(db?.brandCommunication?.[brand]?.[k]||db?.allCommunication?.brand?.[k]);
    if(branded)return {...activeRecord(k,branded),scope:'Brand'};
    const national=country&&!skip?.country&&(db?.countryCommunication?.[country]?.[k]||db?.allCommunication?.country?.[k]);
    if(national)return {...activeRecord(k,national),scope:'Country'};
    const base=defaults(k,db);
    return skip?.country?{...base,by:'System'}:base;
  }
  const titles={approval:'Post approval',removal:'Photo removal policy',watermark:'Watermark on downloaded photos',download:'Parents can download photos',reactions:'Parents can like posts',expiry:'Photo download period'};
  const label=(k,r)=>k==='removal'?(r.value?r.value+' months':'Immediately'):k==='expiry'?r.value+' '+r.unit:r.value?(k==='watermark'?'On · PNG · '+r.image.name:'On'):'Off';
  const isLogo=image=>typeof image?.name==='string'&&/\.png$/i.test(image.name)&&
    typeof image.src==='string'&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(image.src);
  function watermarkFields(k,value,image){
    if(k!=='watermark'||value===false)return {};
    if(value!==true||!isLogo(image))throw Error('Invalid PNG watermark');
    return {image:{name:image.name,src:image.src}};
  }
  const sameMark=(a,b)=>a.image?.name===b.image?.name&&a.image?.src===b.image?.src;
  // Persist the old duration in the existing audit trail for backdated test posts.
  const priorPeriod=(k,r)=>k==='expiry'?{previousPeriod:{value:r.value,unit:r.unit,scope:r.scope}}:{};
  function setDefault(db,k,value,unit,by,at,centres,mark){
    if(!Object.hasOwn(titles,k)||(k==='expiry'?!expiry({value,unit},at):k==='removal'?(!Number.isInteger(value)||value<0||value>95000):typeof value!=='boolean'))throw Error('Invalid default');
    const before=defaults(k,db);
    const after={value,...watermarkFields(k,value,mark),unit:k==='expiry'?unit:null,scope:'Default',by,at,
      enabledOn:k!=='expiry'&&k!=='watermark'&&value?(before.value?before.enabledOn:day(at)):null};
    if(before.value===value&&before.unit===after.unit&&sameMark(before,after))return false;
    const rows=centres.map(c=>({name:c.name,country:c.country,before:record(db,c.name,k,c.country)})).filter(x=>x.before.scope==='Default');
    const affected=rows.map(x=>x.name);
    (db.communicationDefaults??={})[k]=after;
    stamp(db,rows,k,at);
    db.history.unshift({action:'Update',setting:titles[k],key:k,level:'default',scope:'Default',appliedTo:'Default',
      country:'',centre:'All other centres',affected,...priorPeriod(k,before),before:label(k,before),after:label(k,after),effectiveFrom:day(at),by,at});
    return true;
  }
  function sameValue(a,b){
    return a.value===b.value&&a.unit===b.unit&&a.enabledOn===b.enabledOn&&sameMark(a,b);
  }
  function logChanges(db,rows,k,by,at,action,level,note=''){
    stamp(db,rows,k,at);
    const entries=[];
    for(const {name,country,before} of rows){
      const after=record(db,name,k,country);
      if(before.scope===after.scope&&sameValue(before,after))continue;
      entries.push({action,note,setting:titles[k],key:k,level,country,centre:name,
        scope:level==='country'?'Country · '+country:level==='brand'?'Brand · '+brandOf(db,name):'Centre · '+name,appliedTo:after.scope,
        ...priorPeriod(k,before),beforeLevel:before.scope,afterLevel:after.scope,before:label(k,before),after:label(k,after),effectiveFrom:day(at),by,at});
    }
    db.history.unshift(...entries);
  }
  // Remove skips the centre level. Restore skips every level, for this centre only.
  function withdraw(db,targets,k,by,at,restore){
    const rows=targets.map(t=>({...t,before:record(db,t.name,k,t.country)}));
    for(const {name,country,before} of rows){
      if(before.scope==='Default'||(!restore&&before.scope!=='Centre'))continue;
      const local=db.communication?.[name];
      if(local){delete local[k];if(!Object.keys(local).length)delete db.communication[name]}
      const exceptions=(db.communicationExceptions??={});
      (exceptions[name]??={})[k]={centre:true,brand:restore,country:restore,countryName:country};
    }
    logChanges(db,rows,k,by,at,'Update','centre',restore?'Restored to default':'Follows the level above');
  }
  function canUse(db,centre,k,published,country){
    const policy=record(db,centre,k,country);
    return !!policy.value&&(!policy.enabledOn||published>=policy.enabledOn);
  }
  // All is stored once so future items inherit it. Explicit declarations are retained.
  function change(db,targets,k,value,unit,scope,by,at,remove=false,mark,all=false){
    const level=['country','brand'].includes(targets[0]?.level)?targets[0].level:'centre',shared=level!=='centre';
    if(!targets.length||targets.some(t=>(['country','brand'].includes(t.level)?t.level:'centre')!==level))throw Error('Choose one level');
    if(!remove&&(!Object.hasOwn(titles,k)||(k==='expiry'?!expiry({value,unit},at):k==='removal'?(!Number.isInteger(value)||value<0||value>95000):typeof value!=='boolean')))throw Error('Invalid setting');
    const fields=remove?{}:watermarkFields(k,value,mark);
    const store=db[{country:'countryCommunication',brand:'brandCommunication',centre:'communication'}[level]]??={};
    db.communication??={};
    const id=t=>shared?t[level]:t.name;
    const rows=targets.flatMap(t=>(shared&&t.centres?.length?t.centres:[t.name||ALL])
      .map(c=>typeof c==='string'?{name:c,country:t.country}:c)
      .map(({name,country})=>({name,country,item:id(t),before:record(db,name,k,country)})));
    const put=(item,country)=>{
      const old=item[k];
      const enabledOn=dated.includes(k)&&value?(old?.value?old.enabledOn:day(at)):null;
      item[k]={country,value,...fields,unit:k==='expiry'?unit:null,scope:{country:'Country',brand:'Brand',centre:'Centre'}[level],by,at,enabledOn};
    };
    if(all){
      const rules=(db.allCommunication??={});
      put(rules[level]??={},null);
    }else for(const t of targets){
      const key=id(t);
      if(!remove)put(store[key]??={},t.country||null);
      else if(store[key]){
        delete store[key][k];
        if(!Object.keys(store[key]).length)delete store[key];
      }
    }
    // BR-012. Saving a level again applies it to centres that skipped it, without disturbing other levels.
    if(!remove)for(const {name,item} of rows){
      const skips=db.communicationExceptions?.[name];
      if(!skips?.[k]||all&&store[item]?.[k])continue;
      if(shared)skips[k][level]=false;
      else delete skips[k];
      if(!Object.keys(skips).length)delete db.communicationExceptions[name];
    }
    logChanges(db,rows,k,by,at,remove?'Update':'Setting',level,remove?'Follows the level above':'');
  }
  function expiry(policy,at){
    const amount=Number(policy.value);
    if(!Number.isSafeInteger(amount)||amount<=0||!['hours','days'].includes(policy.unit))return null;
    const time=new Date(at).getTime()+amount*(policy.unit==='days'?24:1)*3600000;
    return Number.isFinite(+new Date(time))?new Date(time).toISOString():null;
  }
  // Sample posts a school can share. Downloads depend on the publication date.
  const posts=[
    {id:'garden',title:'Our school garden',content:'We planted sunflower seeds and measured our first seedlings today.'},
    {id:'art',title:'Art corner: sunflower paintings',content:'The children painted the sunflowers from our garden for the class display.'},
    {id:'planting',title:'Sunflower planting day',content:'Families helped the children plant the first row of sunflowers.',published:'2026-12-18'}
  ];
  const published=(post,at)=>post.published||day(at);
  // Reconstruct the effective duration for older posts, including pre-migration records.
  function periodAt(db,centre,country,at){
    let period=record(db,centre,'expiry',country);
    const time=+new Date(at);
    for(const h of db?.history||[]){
      if(h.key!=='expiry'||!(Date.parse(h.at)>time)||!(h.centre===centre||h.affected?.includes(centre)))continue;
      const old=/^(\d+) (hours|days)$/.exec(h.before);
      if(h.previousPeriod)period=h.previousPeriod;
      else if(old)period={value:Number(old[1]),unit:old[2],scope:h.beforeLevel||'Default'};
    }
    return period;
  }
  function snapshot(db,post,at=Date.now()){
    const publishedAt=post.publishedAt||(post.published?post.published+'T00:00:00+08:00':post.at||at);
    const period=post.period||periodAt(db,post.centre,post.country,publishedAt);
    const downloadUntil=post.downloadUntil||expiry(period,publishedAt);
    if(!downloadUntil)throw Error('Invalid duration');
    return {publishedAt:new Date(publishedAt).toISOString(),published:day(publishedAt),downloadUntil,
      period:{value:period.value,unit:period.unit,scope:period.scope}};
  }
  function share(db,centre,type,by,recipient,at,country,post=posts[0]){
    const dates=snapshot(db,{...post,centre,country},at);
    return {id:crypto.randomUUID(),centre,country,type,by,recipient,at,...dates,title:post.title,content:post.content};
  }
  function postAccess(db,post,at=Date.now()){
    const {centre,country}=post,dates=snapshot(db,post,at);
    const {published,publishedAt,downloadUntil}=dates,time=+new Date(at);
    const visible=time>=Date.parse(publishedAt),elapsed=time>=Date.parse(downloadUntil);
    const downloads=visible&&!elapsed&&canUse(db,centre,'download',published,country);
    return {
      ...dates,elapsed,downloads,likes:visible&&canUse(db,centre,'reactions',published,country),
      watermarked:downloads&&!!record(db,centre,'watermark',country).value,
      likeKey:'s6-preview-liked:'+JSON.stringify([country,centre,publishedAt,post.title])
    };
  }
  const canDownload=(db,post,at)=>postAccess(db,post,at).downloads;
  // Demo links keep every state visible: dates move with the current day, ids stay the same.
  const DEMO=[
    ['Small Wonder Bukit Timah','Download','art','Parent','Priya Nair','valid'],
    ['Small Wonder Bukit Timah','Download','planting','Parent','Priya Nair','valid'],
    ['Small Wonder Bukit Timah','Post','garden','Teacher','Priya Nair','ending'],
    ['Small Wonder Bukit Timah','Download','garden','Parent','Priya Nair','expired'],
    ['Small Wonder Tampines','Download','garden','Parent','Rachel Lee','valid'],
    ['Small Wonder Tampines','Post','art','Parent','Rachel Lee','valid'],
    ['Small Wonder Tampines','Other','garden','Teacher','Rachel Lee','expired'],
    ['Agape Little Uni','Post','art','Parent','Sarah Lim','valid'],
    ['Agape Little Uni','Post','garden','Parent','Sarah Lim','expired'],
    ['Agape Clementi','Post','garden','Teacher','Daniel Goh','valid'],
    ['Agape Clementi','Download','art','Parent','Daniel Goh','expired'],
    ['Small Wonder Kuala Lumpur','Download','garden','Parent','Nurul Aziz','valid'],
    ['Small Wonder Kuala Lumpur','Download','art','Parent','Nurul Aziz','expired'],
    ['Agape Petaling Jaya','Other','art','Teacher','Farah Rahman','valid'],
    ['Agape Petaling Jaya','Post','garden','Parent','Farah Rahman','expired']
  ];
  function demoLinks(db,links,centres,now){
    if(links.some(l=>l.demo===day(now)))return links;
    const made=DEMO.map(([centre,type,id,recipient,by,state],i)=>{
      const country=centres.find(c=>c.name===centre).country,policy=record(db,centre,'expiry',country);
      const hour=3600000,life=policy.value*(policy.unit==='days'?24:1)*hour,end=Date.parse(now);
      // School hours on a given day, a few minutes apart for each link.
      const onDay=time=>Date.parse(day(time)+'T09:05:00+08:00')+i*25*60000;
      const time=state==='expired'?onDay(end-Math.max(life,7*24*hour)-26*hour):state==='valid'&&life>39*hour?onDay(end-24*hour):end-life*(state==='ending'?0.98:0.2);
      const at=new Date(Math.floor(time/300000)*300000).toISOString();
      return {...share(db,centre,type,by,recipient,at,country,posts.find(p=>p.id===id)),id:'demo-'+(i+1),demo:day(now)};
    });
    return [...links.filter(l=>!l.demo),...made];
  }
  const expired=(link,at=Date.now())=>!!link.expires&&!(+new Date(at)<+new Date(link.expires));
  function downloadArtwork(db,centre,country){
    const mark=record(db,centre,'watermark',country);
    return artwork(mark.value?mark.image:null);
  }
  function artwork(content){
    // Fit the logo into 15% of the photo width with a 24px bottom/right inset.
    const logo=isLogo(content)?'<image x="528.5" y="24" width="97.5" height="312" preserveAspectRatio="xMaxYMax meet" opacity="0.3" href="'+content.src+'"/>':'';
    const flowers=[86,214,337,451,568].map((x,i)=>{
      const y=[183,126,199,114,170][i];
      return '<path d="M'+x+' '+y+'v206" stroke="#428463" stroke-width="9"/><g transform="translate('+x+' '+y+')">'+Array.from({length:10},(_,j)=>'<ellipse rx="16" ry="31" cy="-41" fill="'+(i%2?'#ffbb32':'#ffe058')+'" transform="rotate('+j*36+')"/>').join('')+'<circle r="28" fill="#844626"/></g>';
    }).join('');
    return 'data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 650 360" width="650" height="360"><rect width="650" height="360" fill="#d9f2f7"/><path d="M0 260Q180 183 365 266T650 212V360H0Z" fill="#afd39c"/>'+flowers+'<path d="M0 304Q120 282 310 315T650 273V360H0Z" fill="#5fa87a"/>'+logo+'</svg>');
  }
  return {key,withdraw,sameValue,ALL,countryId,isCountry,countryOf,day,defaults,setDefault,record,canUse,change,expiry,posts,published,snapshot,share,canDownload,postAccess,demoLinks,expired,artwork,downloadArtwork,isLogo,sameMark};
})();
