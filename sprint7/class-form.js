'use strict';
const differences=(names,before,after,show=x=>x)=>Object.keys(names).filter(k=>String(before[k]??'')!==String(after[k]??'')).map(k=>change(names[k],show(before[k],k),show(after[k],k))).join(' / ');
const nothingChanged=()=>{closeAll();toast('No changes to save.')};
const trainers=distinct(classes7.map(t=>t.trainer));
const facilities=brand=>Enrichment7.centres.filter(x=>x.brand===brand).map(x=>x.name);
const suggestions=(name,values,v='',attr='')=>inp(name,v,'search','autocomplete="off" list="options-'+name+'" required '+attr)+'<datalist id="options-'+name+'">'+opts(values.map(x=>[x,x,1]))+'</datalist>';
const dayPicks=form=>[...form.querySelectorAll('#weekday-options [aria-selected=true]')].map(x=>+x.dataset.day);
function weekdayLookup(days=[]){
 const choices=[1,2,3,4,5,6,0].map(n=>'<button type="button" role="option" tabindex="-1" id="weekday-'+n+'" data-day="'+n+'" aria-selected="'+days.includes(n)+'">'+days7[n]+'</button>').join('');
 return '<div class="wide group weekday-field"><label for="weekday-query">Weekdays *</label>'+
  '<div class="weekday-box"><div class="weekday-input"><span class="weekday-chips"></span>'+
  icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>')+
  inp('findDay','','text','id="weekday-query" role="combobox" autocomplete="off" aria-required="true" aria-expanded="false" aria-autocomplete="list" aria-controls="weekday-options" placeholder="Filter weekdays"')+
  '<span class="weekday-arrow"></span></div><div id="weekday-options" role="listbox" aria-multiselectable="true" hidden>'+choices+'<small hidden>No results</small></div></div></div>'
}
function bindWeekdayLookup(form,refresh){
 const input=form.elements.findDay,field=input.closest('.weekday-field'),box=field.querySelector('.weekday-input');
 const list=field.querySelector('[role=listbox]'),options=[...list.querySelectorAll('[role=option]')];
 let current=null;
 const visible=()=>options.filter(b=>!b.hidden);
 const matchText=s=>s.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase();
 function highlight(b){
  current?.classList.remove('highlight');current=b;
  if(!b){input.removeAttribute('aria-activedescendant');return}
  b.classList.add('highlight');input.setAttribute('aria-activedescendant',b.id);
  b.scrollIntoView({block:'nearest'})
 }
 function show(open){
  highlight(null);list.hidden=!open;input.setAttribute('aria-expanded',String(open));
  if(!open){input.value='';return}
  const q=matchText(input.value);
  for(const b of options)b.hidden=![b.textContent,days7[b.dataset.day]].some(s=>matchText(s).includes(q));
  list.lastElementChild.hidden=visible().length>0;
  const r=box.getBoundingClientRect(),dialog=modal.getBoundingClientRect();
  const below=dialog.bottom-modal.querySelector('footer').offsetHeight-r.bottom-10,above=r.top-dialog.top-modal.querySelector('header').offsetHeight-10;
  const flip=below<list.scrollHeight&&above>below;
  list.classList.toggle('above',flip);
  list.style.maxHeight=Math.max(90,flip?above:below)+'px';
  if(q)highlight(visible()[0])
 }
 function chips(){
  box.querySelector('.weekday-chips').innerHTML=dayPicks(form).map(n=>'<button type="button" data-remove="'+n+'"><span>'+days7[n]+'</span><span aria-hidden="true">×</span><span class="weekday-sr">Remove</span></button>').join('')
 }
 function toggle(b){
  b.setAttribute('aria-selected',String(b.getAttribute('aria-selected')!=='true'));
  input.value='';chips();refresh();
  if(dayPicks(form).length){input.removeAttribute('aria-invalid');field.querySelector('.field-error')?.remove()}
  input.focus({preventScroll:true});show(true);highlight(b)
 }
 box.onmousedown=e=>{if(e.target!==input)e.preventDefault()};
 box.onclick=e=>{
  const remove=e.target.closest('[data-remove]');
  if(remove){const closed=list.hidden;toggle(options.find(b=>b.dataset.day===remove.dataset.remove));if(closed)show(false);return}
  if(e.target.closest('.weekday-arrow')&&!list.hidden){show(false);return}
  input.focus();show(true)
 };
 input.onfocus=()=>show(true);
 input.oninput=()=>show(true);
 list.onmousedown=e=>e.preventDefault();
 list.onclick=e=>{const b=e.target.closest('[role=option]');if(b)toggle(b)};
 field.onfocusout=e=>{if(!field.contains(e.relatedTarget))show(false)};
 form.addEventListener('pointerdown',e=>{if(!field.contains(e.target))show(false)});
 input.onkeydown=e=>{
  if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();show(false);return}
  if(e.key==='Backspace'&&!input.value){const last=options.filter(b=>b.getAttribute('aria-selected')==='true').at(-1);if(last)toggle(last);return}
  if(!['ArrowDown','ArrowUp','Enter'].includes(e.key))return;
  e.preventDefault();if(list.hidden)show(true);
  const rows=visible();if(!rows.length)return;
  if(e.key==='Enter'){toggle(current||rows[0]);return}
  const i=rows.indexOf(current),dir=e.key==='ArrowDown'?1:-1;
  highlight(rows[i<0?(dir===1?0:rows.length-1):(i+dir+rows.length)%rows.length])
 };
 chips()
}
function planFor(term,created,days){
 if(!term||!created||!Academic.validDate(created)||!days.length)return [];
 const after=Academic.addDays(created,1);
 return sessions({days},after>term.from?after:term.from,term.to)
}
// Keep recorded schedules intact. After the last planned date, repeat the
// selected weekdays in order without building an array the size of the input.
function sessionProjection(term,dates,days,count,frozenThrough='',excluded=[]){
 if(!Number.isSafeInteger(count)||count<1)return {error:'Enter a whole number of 1 or more.'};
 if(!term||!dates.length||!days.length)return {error:'No sessions remain. Choose another term or weekday.'};
 const within=dates.filter(d=>d<=term.to).length;
 const anchor=frozenThrough>dates.at(-1)?frozenThrough:dates.at(-1),week=sessions({days},Academic.addDays(anchor,1),Academic.addDays(anchor,7));
 function at(i){
  if(i<dates.length)return dates[i];
  let extra=i-dates.length;
  const next=()=>Academic.addDays(week[extra%week.length],7*Math.floor(extra/week.length));
  for(const d of excluded)if(d>anchor&&d<=next()&&days.includes(new Date(d+'T00:00Z').getUTCDay()))extra++;
  return next()
 }
 const last=at(count-1);
 if(!Academic.validDate(last))return {error:'The session count is too large.'};
 const overflow=Math.max(0,count-within);
 const examples=Array.from({length:Math.min(overflow,4)},(_,i)=>at(within+i));
 if(overflow>4)examples.splice(3,1,'…',last);
 return {within,last,overflow,examples,at}
}
function countHint(plan,term){
 const hint='<span>'+plan.within+(plan.within===1?' session fits':' sessions fit')+' in this term.</span>';
 if(!plan.overflow)return hint+' <span>Last session</span> '+date(plan.last);
 const extra=plan.overflow+(plan.overflow===1?' session':' sessions')+' after '+date(term.to);
 return hint+'<span class="session-warning"><span>'+extra+'</span> ('+plan.examples.map(d=>d==='…'?d:date(d)).join(', ')+')</span>'
}
// Backdating the demo creation date must not bring expired terms back into the picker.
const selectableTerms=(centre,asOf=new Date().toLocaleDateString('sv-SE'))=>availableTerms(centre).filter(q=>q.to>=asOf);
const coursePricing=()=>'<section class="wide course-pricing">'+
 field('Price model *','<output id="fee-model"></output>')+
 field('Fee item *',suggestions('fee',[],'','placeholder="Search by name or code" aria-describedby="price-info"'))+
 field('Fee per session','<output id="fee-preview" aria-live="polite">—</output>')+
 '<div id="price-info" aria-live="polite"></div><div id="month-quotes" class="wide"></div></section>';
const itemLabel=(key,keys)=>keys.some(k=>key!==k&&feeName(k).toLowerCase()===feeName(key).toLowerCase())?feeName(key)+' · '+bookOf()[key].code:feeName(key);
const findItem=(keys,query)=>keys.find(key=>[itemLabel(key,keys),bookOf()[key].code].some(s=>s.toLowerCase()===query.trim().toLowerCase()));
function bindPricing(form,t,model){
 const {centre,fee}=form.elements;
 const preview=form.querySelector('#fee-preview'),info=form.querySelector('#price-info');
 form.querySelector('#fee-model').textContent=model;
 preview.previousElementSibling.textContent=feeTitle(model);
 const keys=()=>Enrichment7.feeChoices(centre.value,unitFor(model),bookOf());
 const selected=()=>findItem(keys(),fee.value);
 const manualPrice=t&&!t.fee&&Object.hasOwn(t,'price');
 if(t&&!manualPrice)fee.value=itemLabel(defaultFee(t),keys());
 function updateChoices(){
  fee.disabled=!Enrichment7.country[centre.value];
  fee.placeholder=fee.disabled?'Select a centre first':'Search by name or code';
  const options=keys();
  form.querySelector('#options-fee').innerHTML=options.map(k=>'<option data-no-i18n value="'+esc(itemLabel(k,options))+'" label="'+esc(bookOf()[k].code)+'"></option>').join('');
  if(!selected())fee.value=''
 }
 function show(first){
  const key=selected();
  const asOf=first&&(model==='Per session'?first.slice(0,7)+'-01':first);
  const quote=key&&asOf&&Enrichment7.resolvePrice(key,centre.value,asOf,undefined,unitFor(model),bookOf());
  preview.textContent=quote?(quote.reason||currency(quote.amount,moneyCode({centre:centre.value}))):'—';
  info.classList.toggle('missing',quote?.reason==='No effective price');
  const notes=[];
  if(quote){
   if(quote.scope)notes.push(quote.scope==='Centre'?'Centre price':'Brand price');
   notes.push('<span>'+(model==='Per session'&&(!t||t.term)?'First billing month':'Price date')+'</span> '+date(asOf));
   if(quote.reason==='No effective price')notes.push('Check the price dates and applicable criteria in the price book.');
   else notes.push('Excluding tax')
  }else if(manualPrice&&!key)notes.push('<span>Legacy fee</span> '+currency(t.price,moneyCode(t)),'Choose a fee item to replace the manual amount.');
  else if(key)notes.push('Select a term and weekdays to preview the price.');
  if(t&&key&&members(t).length){
   if(manualPrice)notes.push('Saving replaces the manual fee for unsent charges.');
   else if(key!==defaultFee(t))notes.push('Existing enrolments keep their fee item.')
  }
  info.innerHTML=notes.map(s=>'<span>'+s+'</span>').join('');
  if(key&&window.frameElement&&!window.s7Screen&&parent.openFeeBook){
   const link=document.createElement('button');
   link.type='button';link.className='link';link.textContent='View price book';
   link.onclick=()=>parent.openFeeBook({key,centre:centre.value,asOf:asOf||today});
   info.append(link)
  }
 }
 fee.onblur=()=>{if(selected())fee.value=itemLabel(selected(),keys())};
 function months(plan,count){
  const panel=form.querySelector('#month-quotes'),key=selected();
  panel.replaceChildren();
  if(!key||!plan||model!=='Per session'||count>1000)return;
  const totals=new Map();
  for(let i=0;i<count;i++){
   const month=plan.at(i).slice(0,7);
   totals.set(month,(totals.get(month)||0)+1)
  }
  const money=n=>esc(currency(n,moneyCode({centre:centre.value})));
  const rows=Array.from(totals,([month,n])=>{
   const q=Enrichment7.resolvePrice(key,centre.value,month+'-01',undefined,'Session',bookOf());
   const source=q.scope==='Centre'?'Centre price':q.scope==='Brand'?'Brand price':'—';
   return '<tr><td>'+month.slice(5)+'/'+month.slice(0,4)+'</td><td>'+n+'</td><td>'+source+'</td><td>'+(q.reason||money(q.amount))+'</td><td>'+(q.reason?'—':money(q.amount*n))+'</td></tr>'
  });
  panel.innerHTML='<strong>Estimated fees per child for full enrolment (before tax)</strong><table><thead><tr><th>Month</th><th>Number of sessions</th><th>Price source</th><th>Fee per session</th><th>Amount</th></tr></thead><tbody>'+rows.join('')+'</tbody></table>'
 }
 return {selected,updateChoices,show,months}
}
function applyCourseFee(item,fee){
 // Old custom classes used a placeholder, not an actual registration item.
 if(!item.fee&&Object.hasOwn(item,'price')){
  for(const r of members(item))if(r.fee==='Class fee'){
   audit(r,'Edited',change('Fee item',r.fee,feeName(fee)));r.fee=fee
  }
 }
 delete item.price;
 item.fee=fee
}
function classForm(t){
 const c=t&&courseFor(t.course),locked=!!t&&(members(t).length>0||waitingFor(t).length>0||Object.keys(db.registers).some(k=>k.startsWith(t.id+':'))),legacy=t&&!t.term;
 const selected=t&&classTerm(t);
 const fixed=locked||legacy?'readonly':'',model=c?.model||'Per session',created=t?.created||(legacy&&selected?Academic.addDays(selected.from,-1):today);
 const from=t?.time.split('–')[0],to=t?.time.split('–')[1];
 const body='<div class="two course-editor">'+
 field('Class name *',inp('name',t?.name,'text','required maxlength="150"'))+field('Course type *',sel('type',['Enrichment'],'Enrichment','required'))+
 field('Centre *',suggestions('centre',Enrichment7.centres.map(c=>c.name),t?.centre,fixed))+
 field('Trainer *',suggestions('trainer',trainers,t?.trainer))+
 field('Description',area('description',t?.description??c?.description),true)+
 field('Term *',sel('term',[],null,'required'))+field('Capacity',inp('capacity',t?.capacity||12,'number','min="1" step="1" required'))+
 weekdayLookup(t?.days)+
 field('Start time *',inp('from',from,'time','required'))+field('End time *',inp('to',to,'time','required'))+
 inp('created',created,'hidden')+
 field('Start date *',inp('startDate','','date','required '+fixed))+
 field('End date',inp('endDate','','date','readonly'))+
 field('Exclude public holidays',inp('skip','yes','checkbox',t&&!t.excludedDates?'':'checked'))+
 field('Number of sessions *',inp('count','','number','min="1" step="1" required aria-label="Number of sessions *" aria-describedby="session-hint"')+'<small id="session-hint" aria-live="polite"></small>')+
 coursePricing()+'</div>';
 let terms=[],manual=t?.sessionCount!=null,initialCount;
 const f=openForm(t?'Edit course':'Create course',body,'Save',(v,fd,form)=>{
  const name=v.name.trim(),days=dayPicks(form),term=terms.find(q=>q.id===v.term);
  const programName=!t||(t.custom&&programme(t)===t.name)?name:programme(t);
  const errors=[];
  v.brand=brandOf({centre:v.centre});
  if(!legacy&&term&&(v.startDate<term.from||v.startDate>term.to||v.startDate<=created))errors.push(['startDate','Choose dates within the class period.']);
  if(!facilities(v.brand).includes(v.centre))errors.push(['centre','Choose a centre belonging to this brand.']);
  if(!trainers.includes(v.trainer))errors.push(['trainer','Select a trainer from the list.']);
  if(!term)errors.push(['term',REQUIRED]);
  if(!days.length)errors.push(['findDay',REQUIRED]);
  if(!t&&v.created>today)errors.push(['created','The creation date cannot be in the future.']);
  if(v.to<=v.from)errors.push(['to','End time must be after start time.']);
  if(!Number.isInteger(+v.capacity)||+v.capacity<1)errors.push(['capacity','Enter a whole number of 1 or more.']);
  const fee=pricing.selected();
  if(!fee)errors.push(['fee','Choose a valid fee item.']);
  if(rooms().some(x=>x!==t&&x.centre===v.centre&&classTerm(x)?.id===v.term&&x.name.toLowerCase()===name.toLowerCase()))errors.push(['name','This class already exists for this centre and term.']);
  if(!showErrors(form,errors))return;
  const dates=plan(),time=v.from+'–'+v.to;
  const count=Number(v.count),projection=sessionProjection(term,dates,days,count,locked||legacy?today:'',excluded());
  const error=projection.error||protectedDateError(projection.last);
  if(error){hint.innerHTML='';return fieldError(form,'count',error)}
  const customCount=manual&&(count!==dates.length||!!t?.sessionCount);
  if(locked&&members(t).some(r=>presentSeats(t,r.start)>+v.capacity))return fieldError(form,'capacity','Capacity cannot be lower than existing enrolment.');
  const next={name,programme:programName,description:v.description.trim(),brand:v.brand,centre:v.centre,trainer:v.trainer,time,days,capacity:+v.capacity,fee,schedule:weekdays({days})+' · '+time};
  next.excludedDates=e.skip.checked?excluded():undefined;
  next.startDate=v.startDate;
  if(!legacy)Object.assign(next,{term,created:v.created,first:dates[0],lastSession:projection.last,sessionCount:customCount?count:undefined});
  if(customCount)Object.assign(next,{sessionCount:count,lastSession:projection.last});
  const before=t?{...t,count:initialCount,programme:programme(t),brand:brandOf(t),fee:!t.fee&&Object.hasOwn(t,'price')?currency(t.price,moneyCode(t)):defaultFee(t),capacity:t.capacity||12,description:t.description??c.description,termLabel:termName(selected),model:c.model}:{};
  const diff=differences({startDate:'Start date',lastSession:'End date',excludedDates:'Exclude public holidays',name:'Class name',programme:'Programme',centre:'Centre',brand:'Brand',description:'Description',trainer:'Trainer',schedule:'Schedule',count:'Number of sessions',termLabel:'Term',model:'Price model',fee:'Fee item',capacity:'Capacity'},before,{...next,count,termLabel:termName(term),model},(v,k)=>k==='fee'&&v?feeName(v):v);
  if(!diff)return nothingChanged();
  if(t&&(locked||legacy)&&(t.time!==time||String(t.days)!==String(days))){
   const effective=Academic.addDays(today,1);
   next.patterns=[...(t.patterns||[{from:'0001-01-01',days:t.days,time:t.time}]).filter(p=>p.from<effective),{from:effective,time,days}];
   if(!legacy)next.first=t.first&&t.first<=today?t.first:dates[0]
  }
  const item=t?ownRoom(t):{id:uid(),course:uid(),custom:true};
  if(!t){
   db.rooms??=structuredClone(classes7);db.rooms.push(item);
   db.courses.push({id:item.course,name:programName,levels:[...levels],model,status:'Active',provider:'',description:next.description})
  }else if(t.custom)Object.assign(c,{name:programName,description:next.description});
  applyCourseFee(item,fee);
  Object.assign(item,next);audit(item,t?'Edited':'Created',diff);
  if(!t){previousList=null;openedRoom=item.id;tab='overview';filters={};pageNo=1;sorted={i:-1,dir:1}}
  save()
 },true);
 const e=f.elements,pricing=bindPricing(f,t,model);
 f.refreshCatalogue=()=>{pricing.updateChoices();refresh()};
 e.fee.oninput=()=>{
  e.fee.removeAttribute('aria-invalid');e.fee.closest('.field').querySelector('.field-error')?.remove();
  refresh()
 };
 bindWeekdayLookup(f,refresh);
 function excluded(){
  if(!e.skip.checked)return [];
  const out=new Set(t?.excludedDates?.filter(d=>d<=today)||[]);
  for(const h of holidayList())if((h.countries||[h.country]).includes(Enrichment7.country[e.centre.value])){
   for(let d=h.from;d<=(h.to||h.from);d=Academic.addDays(d,1))if(!locked||d>today)out.add(d)
  }
  return [...out].sort()
 }
 function plan(){
  const term=terms.find(q=>q.id===e.term.value),days=dayPicks(f);
  if(!term)return [];
  if(legacy||locked){
   const start=t.first||term.from,skip=excluded();
   return [...sessions({...t,lastSession:null},start,today),...planFor({...term,from:e.startDate.value},today,days).filter(d=>!skip.includes(d))]
  }
  const skip=excluded();
  return e.startDate.value>=term.from?planFor({...term,from:e.startDate.value},created,days).filter(d=>!skip.includes(d)):[]
 }
 function protectedDateError(last){
  if(!t)return '';
  if(Object.keys(db.registers).some(key=>key.startsWith(t.id+':')&&key.split(':')[1]>last))return 'Keep all sessions with recorded attendance.';
  if(members(t).some(r=>r.start>last))return 'The last session cannot be before a student’s start date.';
  return ''
 }
 const hint=f.querySelector('#session-hint');
 function refresh(){
  const dates=plan(),term=terms.find(q=>q.id===e.term.value),days=dayPicks(f);
  e.endDate.value='';
  pricing.months();
  pricing.show(model==='Per session'?(legacy?today:dates[0]):term?.from);
  if(initialCount===undefined)initialCount=t?.sessionCount??dates.length;
  if(!manual)e.count.value=dates.length||'';
  e.count.removeAttribute('aria-invalid');
  e.count.closest('.field').querySelector('.field-error')?.remove();
  hint.innerHTML='';
  if(!term||!days.length||!e.created.value)return;
  if(!dates.length){hint.textContent='No sessions remain. Choose another term or weekday.';return}
  if(!e.count.value)return;
  const projection=sessionProjection(term,dates,days,Number(e.count.value),locked||legacy?today:'',excluded());
  const error=projection.error||protectedDateError(projection.last);
  if(!legacy&&!error)pricing.months(projection,Number(e.count.value));
  e.endDate.value=projection.last||'';
  hint.innerHTML=error?'<span class="session-warning">'+esc(error)+'</span>':countHint(projection,term)
 }
 if(manual)e.count.value=t.sessionCount;
 e.count.oninput=()=>{manual=true;refresh()};
 function syncCentre(){
  terms=fixed&&selected?[selected]:selectableTerms(e.centre.value);
  const selectedId=t&&terms.some(q=>q.id===selected?.id)?selected.id:terms.find(q=>q.to>e.created.value)?.id;
  e.term.innerHTML=opts([['',terms.length?'Choose':'No terms available'],...terms.map(q=>[q.id,termName(q)+' · '+date(q.from)+' – '+date(q.to)])],selectedId);
  pricing.updateChoices();syncDates()
 }
 function syncDates(){
  const term=terms.find(q=>q.id===e.term.value);
  e.startDate.value=term?(t&&term.id===selected?.id&&(t.startDate||t.first)||[term.from,Academic.addDays(created,1)].sort().at(-1)):'';
  refresh()
 }
 e.centre.oninput=syncCentre;
 e.term.oninput=syncDates;
 e.startDate.oninput=e.skip.oninput=refresh;
 syncCentre()
}
