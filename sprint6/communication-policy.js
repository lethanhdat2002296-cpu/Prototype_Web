// BBA-180. The centre's current policy controls all posts. Links are snapshots.
const Communication = (()=>{
  const key='s6-comms-settings-v1';
  const day=at=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Singapore'}).format(new Date(at));
  // A legacy text-only setting stays in its scope and history until replaced.
  const activeRecord=(k,r)=>k==='watermark'&&r?.value&&!isLogo(r.image)?{...r,value:false}:r;
  const defaults=(k,db)=>activeRecord(k,db?.communicationDefaults?.[k])??{value:k==='expiry'?7:false,unit:k==='expiry'?'days':null,enabledOn:null,by:'System',at:'',scope:'Default'};
  // A country record (no centre chosen) is stored once and covers every centre of that country.
  const ALL='All Centres';
  const countryId=country=>'country:'+country;
  const isCountry=id=>typeof id==='string'&&id.startsWith('country:');
  const countryOf=id=>id.slice(8);
  const own=(db,t,k)=>t.level==='country'?db?.countryCommunication?.[t.country]?.[k]:db?.communication?.[t.name]?.[k];
  function record(db,centre,k,country){
    return activeRecord(k,(country&&db?.countryCommunication?.[country]?.[k])||db?.communication?.[centre]?.[k])||defaults(k,db);
  }
  const titles={watermark:'Watermark on downloaded photos',download:'Parents can download photos',reactions:'Parents can like posts',expiry:'Link expiry'};
  const label=(k,r)=>k==='expiry'?r.value+' '+r.unit:r.value?(k==='watermark'?'On · PNG · '+r.image.name:'On'):'Off';
  const isLogo=image=>typeof image?.name==='string'&&/\.png$/i.test(image.name)&&
    typeof image.src==='string'&&/^data:image\/png;base64,iVBORw0KGgo[A-Za-z0-9+/]*={0,2}$/.test(image.src);
  function watermarkFields(k,value,image){
    if(k!=='watermark'||value===false)return {};
    if(value!==true||!isLogo(image))throw Error('Invalid PNG watermark');
    return {image:{name:image.name,src:image.src}};
  }
  const sameMark=(a,b)=>a.image?.name===b.image?.name&&a.image?.src===b.image?.src;
  function setDefault(db,k,value,unit,by,at,centres,mark){
    if(!Object.hasOwn(titles,k)||(k==='expiry'?!expiry({value,unit},at):typeof value!=='boolean'))throw Error('Invalid default');
    const before=defaults(k,db);
    const after={value,...watermarkFields(k,value,mark),unit:k==='expiry'?unit:null,scope:'Default',by,at,
      enabledOn:k!=='expiry'&&k!=='watermark'&&value?(before.value?before.enabledOn:day(at)):null};
    if(before.value===value&&before.unit===after.unit&&sameMark(before,after))return false;
    const affected=centres.filter(c=>!db.countryCommunication?.[c.country]?.[k]&&!db.communication?.[c.name]?.[k]).map(c=>c.name);
    (db.communicationDefaults??={})[k]=after;
    db.history.unshift({action:'Update',setting:titles[k],key:k,level:'default',scope:'Default',appliedTo:'Default',
      country:'',centre:'All other centres',affected,before:label(k,before),after:label(k,after),effectiveFrom:day(at),by,at});
    return true;
  }
  // Each setting covers either the country or individual centres, never both.
  // The form passes an empty id for Create or the original id for Edit.
  // Internal writes omit it to allow updates, but never overlapping scopes.
  function conflict(db,targets,k,editing,centres=[]){
    const keys=new Set();
    for(const t of targets){
      const all=t.level==='country', id=all?countryId(t.country):t.name;
      if(keys.has(id))return 'duplicate';
      keys.add(id);
      if((!all||editing!==undefined)&&countryId(t.country)!==editing&&db.countryCommunication?.[t.country]?.[k])return 'country';
      if(all){
        if(targets.length>1||Object.entries(db.communication||{}).some(([name,settings])=>{
          if(name===editing||!settings[k])return false;
          return (settings[k].country||centres.find(c=>c.name===name)?.country)===t.country;
        }))return 'centres';
      }else if(editing!==undefined&&id!==editing&&db.communication?.[id]?.[k])return 'duplicate';
    }
    return '';
  }
  // Older demos allowed overrides. Retain each displaced record and its history
  // without letting it become active again after the country setting is removed.
  function archiveCovered(db,centres){
    let count=0;
    for(const {name,country} of centres){
      const saved=db.communication?.[name];
      if(!saved)continue;
      for(const k of Object.keys(saved)){
        if(!db.countryCommunication?.[country]?.[k])continue;
        (db.commScopeArchive??=[]).push({name,country,key:k,record:saved[k]});
        delete saved[k];
        count++;
      }
      if(!Object.keys(saved).length)delete db.communication[name];
    }
    return count;
  }
  function canUse(db,centre,k,published,country){
    const policy=record(db,centre,k,country);
    return !!policy.value&&(!policy.enabledOn||published>=policy.enabledOn);
  }
  // targets: centres ({name,country}) or one country target ({level:'country',country,centres}).
  // A country keeps one record, but every centre it covers gets its own history entry.
  function change(db,targets,k,value,unit,scope,by,at,remove=false,mark){
    const fields=remove?{}:watermarkFields(k,value,mark);
    if(!remove&&conflict(db,targets,k))throw Error('Overlapping communication settings');
    db.communication??={};
    db.countryCommunication??={};
    for(const t of targets){
      const country=t.level==='country',store=country?db.countryCommunication:db.communication,id=country?t.country:t.name;
      const existing=own(db,t,k),covered=country&&t.centres?.length?t.centres:[t.name||ALL];
      const values=()=>covered.map(name=>label(k,record(db,name,k,t.country))),before=values();
      if(remove){
        if(store[id]){
          delete store[id][k];
          if(!Object.keys(store[id]).length)delete store[id];
        }
      }else{
        store[id]??={};
        store[id][k]={country:t.country,value,...fields,unit:k==='expiry'?unit:null,scope:country?'Country':'Centre',by,at,enabledOn:k!=='expiry'&&k!=='watermark'&&value?day(at):null};
      }
      const after=values(),action=remove?'Delete':existing?'Update':'Create';
      db.history.unshift(...covered.map((name,i)=>({action,setting:titles[k],key:k,
        level:country?'country':'centre',country:t.country,centre:name,
        scope:country?'Country · '+t.country:'Centre · '+t.name,appliedTo:country?'Country':'Centre',before:before[i],after:after[i],effectiveFrom:day(at),by,at})));
    }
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
  function share(db,centre,type,by,recipient,at,country,post=posts[0]){
    const expires=expiry(record(db,centre,'expiry',country),at);
    if(!expires)throw new Error('Invalid duration');
    return {id:crypto.randomUUID(),centre,country,type,by,recipient,at,expires,title:post.title,content:post.content,published:published(post,at)};
  }
  // Checked on every download, so turning downloads off or on applies to links already shared.
  const canDownload=(db,link)=>canUse(db,link.centre,'download',link.published||day(link.at),link.country);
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
      const time=state==='expired'?onDay(end-life-26*hour):state==='valid'&&life>39*hour?onDay(end-24*hour):end-life*(state==='ending'?0.98:0.2);
      const at=new Date(Math.floor(time/300000)*300000).toISOString();
      return {...share(db,centre,type,by,recipient,at,country,posts.find(p=>p.id===id)),id:'demo-'+(i+1),demo:day(now)};
    });
    return [...links.filter(l=>!l.demo),...made];
  }
  const expired=(link,at=Date.now())=>!(+new Date(at)<+new Date(link.expires));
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
  return {key,conflict,archiveCovered,ALL,countryId,isCountry,countryOf,day,defaults,setDefault,record,canUse,change,expiry,posts,published,share,canDownload,demoLinks,expired,artwork,downloadArtwork,isLogo,sameMark};
})();
