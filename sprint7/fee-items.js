'use strict';
// BBA-84. The fee item and each combination of price criteria have independent timelines.
window.FeeItems=(()=>{
 const {centres,feeAt}=Enrichment7;
 const categories=['Tuition','Registration','Deposit','Resource','Book','Insurance','Enrichment','Trial','Late fee','Ad-hoc'];
 const units=['Month','Term','Semester','Week','Day','Session','Hour','Course','Item','Set','Trip','Each'];
 const types=['Over Time','At a Point in Time'],methods=['Monthly','Per School Day','On Invoice Date'];
 const taxes=['Taxable','Zero-rated','Non-taxable'],programmes=['Full day','Half day','Extended day'];
 const nationalities={'Singapore':['Singapore Citizen','Permanent Resident','Foreigner'],'Malaysia':['Malaysian','Permanent Resident','Foreigner']};
 const dimensions=['country','brand','centre','level','programmeType','citizenship'];
 const signature=p=>JSON.stringify(dimensions.map(k=>p[k]||''));
 const canWrite=()=>role==='hq'||role==='finance';
 const dayBefore=d=>Academic.addDays(d,-1);
 const nowItem=k=>feeAt(k,today,bookOf());
 const keys=()=>Object.keys(bookOf());
 const names=()=>centres.map(c=>[c.name,c.name,1]);
 const codeName=k=>bookOf()[k].code+' · '+feeName(k);
 const options=(select,rows,val)=>{select.innerHTML=opts(rows,val)};
 const choices=(items,empty='Not selected')=>[['',empty],...items];
 const itemChoices=(activeOnly=false)=>keys().filter(k=>!activeOnly||nowItem(k)?.active).map(k=>[k,codeName(k),1]);
 const money=p=>currency(p.amount,p.country==='Malaysia'?'MYR':'SGD');
 const ascending=(a,b)=>a.from.localeCompare(b.from);
 const status84=f=>!f?'Scheduled':f.active?'Active':'Inactive';
 const seedBy='HQ Admin';
 function normalise(key,raw){
  if(raw.versions)return raw;
  const {prices,code,...v}=raw;
  return {code,versions:[{...v,name:key,from:'2026-01-01',version:1,type:'Over Time',method:'Monthly',tax:'Taxable',by:seedBy}],
   prices:prices.map((p,i)=>({...p,id:code+'-'+i,by:seedBy})),log:[]}
 }
 const item=k=>normalise(k,bookOf()[k]);
 const latest=k=>item(k).versions.at(-1);
 function commit(key,f,action,detail){
  if(!canWrite())return;
  audit(f,action,detail);
  db.feeBook??=structuredClone(fees);
  db.feeBook[key]=f;
  db.revision84=db.rev+1;
  save()
 }
 function usage(key){
  const classes=rooms().filter(t=>defaultFee(t)===key||members(t).some(r=>r.fee===key));
  const refs=db.students.filter(r=>r.fee===key);
  return {classes,refs,linked:!!(classes.length||refs.length||Object.values(db.sent).some(x=>x.fee===key))}
 }
 function usedPrice(key,p){
  function matches(x){
   if(x.fee!==key)return false;
   const q=x.quote;
   if(q?.priceId)return q.priceId===p.id;
   const d=q?.asOf||periodOf(x.period)?.from;
   return !!d&&d>=p.from&&(!p.to||d<=p.to)&&p.amount===x.unit&&x.brand===p.brand&&Enrichment7.country[x.centre]===p.country&&(!p.centre||x.centre===p.centre)&&(!q?.scope||q.scope===(p.centre?'Centre':'Brand'))
  }
  if(Object.values(db.sent).some(matches))return true;
  return periods.some(q=>isClosed(q.id)&&charges(db,q.id).some(matches))
 }
 function impact(key){
  const {classes,refs}=usage(key);
  return '<h2>Linked classes</h2>'+grid(['Class','Centre','Students'],classes.map(t=>[own(t.name),own(t.centre),refs.filter(r=>r.room===t.id).length]))+
   note('Inactive items cannot be used for new prices or charges. Sent charges stay unchanged.',true)
 }
 function summary(f){
  return facts([['Item code',f.code],['Fee item',f.name],['Owning centre',f.owner||'Global'],['Fee category',f.group],['Unit',f.unit],
   ['Revenue recognition type',f.type],['Revenue recognition method',f.method],['Tax treatment',f.tax],['Post to finance system',f.post?'Yes':'No'],
   ['Can be paid from CDA',f.cda?'Yes':'No'],['Effective from',date(f.from)],['Status',status84(f)]])+'<div class="kv"><span>Remarks</span>'+own(f.remarks)+'</div>'
 }
 function viewItem(key){
  const f=item(key),v=f.versions.filter(x=>x.from<=today).at(-1)||latest(key);
  openForm('Fee item',summary({...v,code:f.code})+historyBox(f),'',null,false,
   btn('See impact','impact',key)+btn('View price book','book',key)+(canWrite()?primary('New version','revise',key):''))
 }
 function itemForm(key){
  const old=key&&item(key),v=old?latest(key):{},locked=old&&usage(key).linked;
  const fixed=locked?'disabled':'';
  const pick=(label,n,arr,attr='')=>field(label,sel(n,choices(arr),v[n],attr));
  const check=(label,n)=>'<label>'+inp(n,'yes','checkbox',v[n]?'checked':'')+' <span>'+label+'</span></label>';
  const body='<div class="two fee-form">'+field('Item code *',inp('code',old?.code,'text','required placeholder="Enter item code" maxlength="40" '+(old?'readonly':'')))+
   field('Name *',inp('name',v.name,'text','required placeholder="Enter name" maxlength="150"'))+
   field('Owning Centre / Global',sel('owner',[['','Global'],...names()],v.owner))+   pick('Category','group',categories,fixed)+
   pick('Revenue recognition type *','type',types,'required '+fixed)+pick('Revenue recognition method *','method',methods,'required '+fixed)+
   pick('Unit','unit',v.unit==='Package'?[...units,'Package']:units)+   pick('Tax treatment','tax',taxes)+
   field('Effective from *',inp('from',today,'date','required min="'+today+'"'))+field('Status *',sel('status',['Active','Inactive'],old?status84(v):'Active','required'))+
   field('Remarks',inp('remarks',v.remarks,'text','maxlength="500" placeholder="Enter remarks"'),true)+
   '<div class="fee-checks">'+check('Post to finance system','post')+check('Can be paid from CDA','cda')+'</div>'+'</div>'+

   (locked?note('Linked items keep their category and revenue recognition settings.'):'')+
   '<div class="fee-hint"></div>';
  const form=openForm(old?'New fee item version':'Create fee item',body,'Save',(values,fd,f)=>{
   if(!canWrite())return;
   const code=values.code.trim(),errors=[];
   if(old?code!==old.code:keys().some(k=>item(k).code.toUpperCase()===code.toUpperCase()))errors.push(['code','This item code is already in use.']);
   if(!Academic.validDate(values.from)||values.from<today)errors.push(['from','Select today or a later date.']);
   if(!showErrors(f,errors))return;
   const {name,owner,unit,tax,remarks,from}=values;
   const next={name:name.trim(),owner,unit,tax,remarks:remarks.trim(),from,active:values.status==='Active',post:!!values.post,cda:!!values.cda,
    type:locked?v.type:values.type,method:locked?v.method:values.method,group:locked?v.group:values.group,
    by:roleName(),version:(old?.versions.length||0)+1};
   const saveVersion=()=>{
    const record=old?structuredClone(old):{code,prices:[],versions:[]};
    record.versions.push(next);record.versions.sort(ascending);
    const id=key||uid();
    commit(id,record,old?'New version':'Created',code+' · '+next.name+' · '+date(from)+' · '+status84(next));
   };
   if(locked&&!next.active)return ask('Set item to inactive?',impact(key),'Confirm',saveVersion);
   saveVersion()
  },false,old?btn('See impact','impact',key):'');
  const hint=()=>{form.querySelector('.fee-hint').innerHTML=form.elements.group.value==='Enrichment'&&form.elements.unit.value!=='Session'?note('Choose Session to use this item for per-session courses.') :''};
  form.onchange=hint;hint()
 }
 // Versions are sorted by effective date, not entry time. A backfilled price never overwrites a scheduled one.
 function rebuild(prices){
  const groups=new Map();
  for(const p of prices){
   const key=signature(p);
   if(!groups.has(key))groups.set(key,[]);
   groups.get(key).push(p)
  }
  for(const versions of groups.values()){
   versions.sort(ascending).forEach((p,i)=>{
    p.to=versions[i+1]?dayBefore(versions[i+1].from):'';
   })
  }
  return [...groups.values()]
 }
 function updatePrices(prices,change,removeId){
  const next=structuredClone(prices).filter(p=>p.id!==removeId);
  if(change){
   if(next.some(p=>signature(p)===signature(change)&&p.from===change.from))return null;
   next.push({...change})
  }
  rebuild(next);
  return next
 }
 const criteria=p=>[p.level,p.programmeType,p.citizenship].filter(Boolean).map(esc).join(' · ')||'All';
 function history(key,focus){
  const f=item(key);
  const versions=grid(['Version','Name','Status','Effective from','Set by'],[...f.versions].reverse().map(v=>[v.version,own(v.name),pill(status84(v)),date(v.from),own(v.by)]));
  const prices=grid(['Brand','Centre','Criteria','Unit price','From','To','Set by'],f.prices.filter(p=>!focus||signature(focus)===signature(p)).sort((a,b)=>ascending(b,a)).map(p=>[own(p.brand),p.centre?own(p.centre):'All centres',criteria(p),money(p),date(p.from),date(p.to),own(p.by)]));
  openForm('Version history','<h2>'+own(codeName(key))+'</h2>'+(!focus?versions:'')+'<h3>Price history</h3>'+prices+historyBox(f),'',null,true)
 }
 function priceForm(key,p,edit=false){
  const current=key&&nowItem(key);
  const owner=centres.find(c=>c.name===current?.owner);
  const simple=(title,n,rows)=>field(title,sel(n,rows,p?.[n],'required'));
  const body='<div class="two fee-form">'+field('Fee item *',sel('fee',choices(itemChoices(true)),key,'required'))+
   simple('Country *','country',choices(Object.keys(nationalities)))+
   simple('Brand *','brand',[])+   field('Price scope *',sel('scope',choices(['Brand','Centre']),p?p.centre?'Centre':'Brand':'','required'))+
   simple('Centre *','centre',[])+
   field('Level',sel('level',choices(levels,'All levels'),p?.level))+
   field('Programme type',sel('programmeType',choices(programmes,'All programme types'),p?.programmeType))+
   field('Citizenship',sel('citizenship',[],''))+
   field('Price excluding tax *',inp('amount',p?.amount,'number','placeholder="Enter price excluding tax" required min="0" step="0.01"'))+
   field('Currency',inp('currency','','text','readonly'))+
   field('From *',inp('from',edit?p.from:p?.suggestedDate||today,'date','required min="'+today+'"'))+field('To',inp('until',p?.to||'—','text','readonly')+'<small>Set by the system when a new version of this configuration is saved.</small>')+
   '</div><div class="fee-hint" aria-live="polite"></div>';
  const f=openForm(edit?'Edit price':'Create price version',body,'Save',(v,fd,form)=>{
   const e=form.elements;
   const k=e.fee.value,raw=bookOf()[k],chosen=nowItem(k),errors=[];
   if(!canWrite()||!raw||!chosen?.active||!feeAt(k,v.from,bookOf())?.active)return fail('Choose an active fee item.');
   const candidate=readPrice();
   if(edit&&(!p||k!==key||usedPrice(key,p)))return fail('Linked prices require a new version.');
   if(!Academic.validDate(v.from)||v.from<today)errors.push(['from','Select today or a later date.']);
   if(e.amount.validity.badInput||e.amount.validity.stepMismatch||!Number.isFinite(candidate.amount)||candidate.amount<0)errors.push(['amount','Enter a non-negative price with up to two decimals.']);
   const site=centres.some(c=>c.country===candidate.country&&c.brand===candidate.brand&&(!candidate.centre||candidate.centre===c.name));
   if(!site||(!candidate.centre&&v.scope==='Centre')||(chosen.owner&&chosen.owner!==candidate.centre))errors.push(['brand','Check the owning centre and price scope.']);
   if(!showErrors(form,errors))return;
   const record=structuredClone(item(k));
   const updated=updatePrices(record.prices,{...candidate,id:edit?p.id:uid(),by:roleName()},edit?p.id:null);
   if(!updated)return fieldError(form,'from','This configuration already has a price on this date.');
   record.prices=updated;
   commit(k,record,edit?'Edited':'Create price version',(candidate.centre||candidate.brand)+' · '+date(v.from)+' · '+(edit?money(p)+' → ':'')+money(candidate))
  });
  const e=f.elements;
  function readPrice(){
   return {country:e.country.value,brand:e.brand.value,centre:e.scope.value==='Centre'?e.centre.value:null,level:e.level.value,programmeType:e.programmeType.value,
    citizenship:e.citizenship.value,from:e.from.value,amount:Number(e.amount.value)}
  }
  function hint(){
   const candidate=readPrice(),k=e.fee.value;
   const prev=k&&item(k).prices.filter(row=>signature(row)===signature(candidate)&&(!edit||row.id!==p.id)&&row.from<candidate.from).sort(ascending).at(-1);
   f.querySelector('.fee-hint').innerHTML=prev&&Academic.validDate(candidate.from)?'<div class="note"><span>Previous price ends on</span> '+date(dayBefore(candidate.from))+' · '+money(prev)+'</div>':''
  }
  function sync(init=false){
   const owner=centres.find(c=>c.name===nowItem(e.fee.value)?.owner);
   if(owner){e.country.value=owner.country;e.scope.value='Centre'}
   const country=e.country.value;
   const brands=distinct(centres.filter(c=>c.country===country).map(c=>c.brand));
   options(e.brand,choices(brands),owner?.brand||(init?p?.brand:e.brand.value));
   const bySite=e.scope.value==='Centre';
   options(e.centre,choices(facilities(e.brand.value).filter(c=>Enrichment7.country[c]===country).map(c=>[c,c,1])),owner?.name||(init?p?.centre:e.centre.value));
   e.centre.closest('label').hidden=!bySite;
   e.centre.required=bySite;
   options(e.citizenship,choices(nationalities[country]||[],'All citizenships'),init?p?.citizenship:e.citizenship.value);
   e.currency.value=country?(country==='Malaysia'?'MYR':'SGD'):'';
   e.fee.disabled=!!(edit||p);
   for(const n of ['country','brand','scope','centre'])e[n].disabled=!!owner;
   e.citizenship.disabled=!country;
   e.brand.disabled||=!country;e.centre.disabled||=!bySite||!e.brand.value;
   hint()
  }
  if(!p)e.country.value=owner?.country||filters.country||'';
  f.onchange=ev=>['fee','scope','brand','country'].includes(ev.target.name)?sync():hint();
  sync(true)
 }
 function priceView(key,p){
  const linked=usedPrice(key,p);
  openForm('Price details',facts([['Fee item',codeName(key)],['Country',p.country],['Brand',p.brand],['Centre',p.centre||'All centres'],['Level',p.level||'All levels'],
   ['Programme type',p.programmeType||'All programme types'],['Citizenship',p.citizenship||'All citizenships'],['Price excluding tax',money(p)],['From',date(p.from)],['To',date(p.to)],['Set by',p.by]])+
   (linked?note('Linked prices require a new version.'):''),
   '',null,false,btn('View history','priceHistory',p.id)+(canWrite()&&nowItem(key)?.active?primary('New version','copyPrice',p.id):''))
 }
 function remove(key,p){
  if(usedPrice(key,p))return fail('Linked prices require a new version.');
  openForm('Delete price?',facts([['Fee item',codeName(key)],['Scope',p.centre||p.brand],['From',date(p.from)],['Unit price',money(p)]])+note('The previous version will apply again if available.',true),'Delete',()=>{
   if(!canWrite()||usedPrice(key,p))return fail('Linked prices require a new version.');
   const record=structuredClone(item(key));
   record.prices=updatePrices(record.prices,null,p.id);
   commit(key,record,'Deleted',(p.centre||p.brand)+' · '+date(p.from)+' · '+money(p))
  })
 }
 function checker(key,query={}){
  const centre=query.centre||nowItem(key)?.owner||centreSG;
  const body='<div class="two fee-form">'+field('Fee item',sel('fee',itemChoices(),key),true)+
   field('Centre',sel('centre',names(),centre))+field('Price date',inp('asOf',query.asOf||today,'date'))+
   field('Level',sel('level',choices(levels,'All levels')))+field('Programme type',sel('programmeType',choices(programmes,'All programme types')))+
   field('Citizenship',sel('citizenship',[]))+'</div><div id="price-result" aria-live="polite"></div>';
  const f=openForm('Check price',body,'',null,false,canWrite()?primary('Create price version','fromCheck') :''),e=f.elements;
  const create=f.querySelector('[data-act=fromCheck]');
  function calculate(change){
   const k=e.fee.value,asOf=e.asOf.value,site=e.centre.value,country=Enrichment7.country[site],output=f.querySelector('#price-result');
   if(change)options(e.citizenship,choices(nationalities[country],'All citizenships'),'');
   if(create)create.hidden=true;
   if(!asOf||!k){output.replaceChildren();return}
   const criteria={level:e.level.value,programmeType:e.programmeType.value,citizenship:e.citizenship.value};
   const q=Enrichment7.resolvePrice(k,site,asOf,undefined,null,bookOf());
   const partial=Object.values(criteria).some(Boolean);
   const result=partial?Enrichment7.resolvePrice(k,site,asOf,criteria,null,bookOf()):q;
   const def=feeAt(k,asOf,bookOf());
   const upcoming=item(k).prices.filter(p=>p.country===country&&p.brand===brandOf({centre:site})&&(!p.centre||p.centre===site)&&p.from>asOf&&Object.entries(criteria).every(([name,value])=>!value||!p[name]||p[name]===value)).sort(ascending)[0];
   if(create&&nowItem(k)?.active&&(!def?.owner||def.owner===site)){
    create.hidden=false;
    create.onclick=()=>priceForm(k,{...criteria,brand:brandOf({centre:site}),country,centre:site,suggestedDate:asOf<today?today:asOf})
   }
   const reason=!def?.active?'Fee item is not active on this date.':result.reason;
   output.innerHTML=reason?note(reason,true)+(reason==='Varies by child'?note('Select the applicable child criteria to see the price.'):def?.active&&upcoming?facts([['Next price starts',date(upcoming.from)],['Unit price',money(upcoming)]]):''):
    '<div class="note"><strong>'+currency(result.amount,moneyCode({centre:site}))+'</strong> · <span>Excluding tax</span></div>'+
    facts([['Price source',result.scope==='Centre'?'Centre price':'Brand price'],['From',date(result.from)],['To',date(result.to)]]);
   output.innerHTML+=note('Courses use the price on the first day of each billing month.')
  }
  f.oninput=ev=>calculate(ev.target===e.centre);
  calculate(true)
 }
 function openBook(query={}){
  closeAll();db=read(storageKey,null)||createData();tab='book';filters=query.key?{fee:query.key}:{};pageNo=1;sorted={i:-1,dir:1};folded=false;
  render();
  if(query.centre)checker(query.key,query)
 }
 function render(){
  syncBillingPeriods();
  if(!tab)tab=window.frameElement&&new URLSearchParams(parent.location.search).get('book')==='1'?'book':'items';
  const prices=tab==='book',edit=canWrite();
  const head=title(prices?'Price book':'Fee items',
   '',
   btn('Check price','check',filters.fee||'')+(edit?primary(prices?'＋ Create price version':'＋ Create fee item',prices?'addPrice':'addItem',filters.fee||''):''));
  const index=new Map(); const tick=id=>inp('row',id,'checkbox','aria-label="Select row"'),all=inp('allRows','yes','checkbox','aria-label="Select all"');
  if(!prices){
   const rows=[];
   for(const k of keys()){
    const f=nowItem(k),v=f||latest(k);
    if(!search(item(k).code+' '+v.name)||!match('state',status84(f))||!match('category',v.group)||!match('owner',v.owner||'Global'))continue; const meta=item(k).versions.filter(x=>x.from<=today).at(-1)||v;
    const pending=latest(k).from>today;
    rows.push([tick(k),own(item(k).code),btn(v.name,'item',k,'link',RAW)+(pending?'<small><span>Scheduled</span> · '+date(latest(k).from)+'</small>':''),
     v.owner?own(v.owner):'Global',esc(v.group||'—'),esc(v.unit||'—'),esc(meta.tax||'—'),date(v.from),pill(status84(f)),pill(meta.post?'Yes':'No'),pill(meta.cda?'Yes':'No'),
     actionMenu(v.name,k,[['View','item'],['View prices','book'],edit&&['New version','revise'],edit&&f?.active&&['Create price version','addPrice'],['See impact','impact'],['View history','versions']])])
   }
   main.innerHTML=head+list('All fee items',[all,'Item code','Name','Owning Centre / Global','Category','Unit','Tax treatment','Effective from','Status','Post to finance system','Can be paid from CDA','Actions'],rows,
    filter('state',['Active','Inactive','Scheduled'],'Status')+filter('category',categories,'Category'))
  }else{
   const rows=[];
   for(const k of keys()){
    if(!match('fee',k))continue;
    const record=item(k);
    const groups=rebuild(structuredClone(record.prices));
    for(const group of groups){
     const p=group.at(-1);
     if(!search([codeName(k),p.brand,p.centre].join(' '))||!dimensions.every(d=>match(d,p[d])))continue;
     index.set(p.id,[k,p]);
     const enabled=edit&&nowItem(k)?.active;
     const writable=edit&&!usedPrice(k,p);
     rows.push([tick(p.id),btn(record.code,'price',p.id,'link',RAW),esc(p.country),own(p.brand),p.centre?'Centre':'Brand',own(p.centre),
      p.amount.toLocaleString('en-US',{minimumFractionDigits:2}),p.country==='Malaysia'?'MYR':'SGD',esc(p.level||'—'),esc(p.programmeType||'—'),esc(p.citizenship||'—'),btn(String(group.length),'priceHistory',p.id,'link'),date(p.from),date(p.to),own(p.note),
      actionMenu(record.code+' '+(p.centre||p.brand)+' '+date(p.from),p.id,[['View','price'],enabled&&['New version','copyPrice'],enabled&&writable&&['Edit','editPrice'],['View history','priceHistory'],writable&&['Delete','delete']])])
    }
   }
   const sites=centres.filter(c=>match('country',c.country));
   const extra=filter('fee',itemChoices(),'All fee items')+filter('country',Object.keys(nationalities),'All countries')+
    filter('brand',distinct(sites.map(s=>s.brand)),'All brands')+filter('centre',sites.filter(c=>match('brand',c.brand)).map(c=>[c.name,c.name,1]),'All centres')+
    filter('level',levels,'All levels')+filter('programmeType',programmes,'All programme types')+filter('citizenship',distinct(Object.values(nationalities).flat()),'All citizenships');
   main.innerHTML=head+list('All prices',[all,'Fee item','Country','Brand','Price scope','Centre','Price','Currency','Level','Programme type','Citizenship','Version','From','To','Note','Actions'],rows,extra)
  }
  if(main.querySelector){
   main.querySelector('[name=q]').placeholder=prices?'Search fee item':'Search fee items';
   const check=main.querySelector('[name=allRows]'),rows=[...main.querySelectorAll('[name=row]')];
   check.disabled=!rows.length;
   main.onchange=ev=>{
    if(ev.target===check)rows.forEach(r=>r.checked=check.checked);
    check.checked=rows.every(r=>r.checked);check.indeterminate=!check.checked&&rows.some(r=>r.checked)
   };
   if(window.frameElement&&!window.frameElement.hidden&&parent.location.protocol.startsWith('http')){
    const u=new URL(parent.location.href);
    if(prices)u.searchParams.set('book','1');else u.searchParams.delete('book');
    parent.history.replaceState(null,'',u)
   }
   if(window.frameElement)parent.document.querySelectorAll('[data-s6nav="feeitems"]').forEach(el=>el.classList.toggle('active',el.dataset.view===tab))
  }
  act=(a,id)=>{
   const [k,p]=index.get(id)||[];
   if(a==='book')return openBook({key:id});
   if(a==='check')return checker(id||keys()[0]);
   if(a==='item')return viewItem(id);
   if(a==='impact')return (modal.open?ask:openForm)('See impact',impact(id));
   if(a==='versions')return history(id);
   if(a==='price'&&p)return priceView(k,p);
   if(a==='priceHistory'&&p)return history(k,p);
   if(!canWrite())return;
   if(a==='addItem')return itemForm();
   if(a==='revise')return itemForm(id);
   if(a==='addPrice')return priceForm(id&&nowItem(id)?.active?id:undefined);
   if(a==='copyPrice'&&p)return priceForm(k,p);
   if(a==='editPrice'&&p&&!usedPrice(k,p))return priceForm(k,p,true);
   if(a==='delete'&&p)return remove(k,p)
  }
 }
 return {render,openBook,updatePrices,rebuild,signature,usage,usedPrice,normalise}
})();

if(page==='feeitems')window.addEventListener('fee-view',e=>{closeAll();dispatch('tab',e.detail)});
