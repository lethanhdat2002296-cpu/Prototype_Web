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
 if(!term||!dates.length||!days.length)return {error:NO_SESSIONS};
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
// Sessions that fall on a public holiday move to the next class days, even past the end date.
function countHint(plan,end,skipped=[]){
 const lines=skipped.length?['<span>Public holidays skipped</span>: '+skipped.map(date).join(', ')]:[];
 if(!plan.overflow)lines.push('<span>Last session</span> '+date(plan.last));
 else{
  const extra='<span>'+plan.overflow+(plan.overflow===1?' session':' sessions')+' after '+date(end)+'</span> ('+plan.examples.map(d=>d==='…'?d:date(d)).join(', ')+').';
  lines.push(plan.overflow>skipped.length?'<span class="session-warning">'+extra+'</span>':extra)
 }
 return lines.map(x=>'<div>'+x+'</div>').join('')
}
// Backdating the demo creation date must not bring expired terms back into the picker.
const selectableTerms=(centre,asOf=new Date().toLocaleDateString('sv-SE'))=>availableTerms(centre).filter(q=>q.to>=asOf);
const coursePricing=(model,fixed)=>'<section class="wide course-pricing">'+
 field('Price model *',sel('model',models,model,fixed?'disabled':'required'))+
 field('Fee item *',suggestions('fee',[],'','placeholder="Search by name or code" aria-describedby="price-info"'))+
 '<div class="field"><span id="fee-label"></span><output id="fee-preview" aria-live="polite" aria-labelledby="fee-label">—</output></div>'+
 '<div id="price-info" aria-live="polite"></div></section>';
const itemLabel=(key,keys)=>keys.some(k=>key!==k&&feeName(k).toLowerCase()===feeName(key).toLowerCase())?feeName(key)+' · '+bookOf()[key].code:feeName(key);
const findItem=(keys,query)=>keys.find(key=>[itemLabel(key,keys),bookOf()[key].code].some(s=>s.toLowerCase()===query.trim().toLowerCase()));
function bindPricing(form,t){
 const {centre,fee,model}=form.elements;
 const preview=form.querySelector('#fee-preview'),info=form.querySelector('#price-info');
 const keys=()=>Enrichment7.feeChoices(centre.value,unitFor(model.value),bookOf());
 const selected=()=>findItem(keys(),fee.value);
 const manualPrice=t&&!t.fee&&Object.hasOwn(t,'price');
 if(t&&!manualPrice)fee.value=itemLabel(defaultFee(t),keys());
 function updateChoices(){
  const options=keys();
  form.querySelector('#fee-label').textContent=feeTitle(model.value);
  fee.disabled=!Enrichment7.country[centre.value];
  fee.placeholder=fee.disabled?'Select a centre first':options.length?'Search by name or code':'No fee item for this price model';
  form.querySelector('#options-fee').innerHTML=options.map(k=>'<option data-no-i18n value="'+esc(itemLabel(k,options))+'" label="'+esc(bookOf()[k].code)+'"></option>').join('');
  if(!selected())fee.value=''
 }
 // Only what needs action is shown under the fee: a missing price or the effect on a saved class.
 function show(first){
  const key=selected();
  const asOf=first&&(model.value==='Per term'?first:first.slice(0,7)+'-01');
  const quotes=key&&asOf?levelQuotes(key,centre.value,asOf,model.value,[...form.querySelectorAll('[name=levels]:checked')].map(x=>x.value)):[];
  const missing=quotes.some(q=>q.reason===NO_PRICE),notes=[];
  preview.innerHTML=quotes.map(q=>'<div>'+quoteText(q,centre.value,quotes.length>1)+'</div>').join('')||'—';
  info.classList.toggle('missing',missing);
  if(missing)notes.push('Check the price dates and applicable criteria in the price book.');
  if(manualPrice&&!key)notes.push('<span>Legacy fee</span> '+currency(t.price,moneyCode(t)),'Choose a fee item to replace the manual amount.');
  if(t&&key&&members(t).length){
   if(manualPrice)notes.push('Saving replaces the manual fee for unsent charges.');
   else if(key!==defaultFee(t))notes.push('Existing enrolments keep their fee item.')
  }
  info.innerHTML=notes.map(s=>'<span>'+s+'</span>').join('');
  if(missing&&window.frameElement&&!window.s7Screen&&parent.openFeeBook){
   const link=document.createElement('button');
   link.type='button';link.className='link';link.textContent='View price book';
   link.onclick=()=>parent.openFeeBook({key,centre:centre.value,asOf});
   info.append(link)
  }
 }
 fee.onblur=()=>{if(selected())fee.value=itemLabel(selected(),keys())};
 return {selected,updateChoices,show}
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
const NO_SESSIONS='No sessions remain. Choose another term or weekday.';
function classForm(t){
 const c=t&&courseFor(t.course),locked=!!t&&(members(t).length>0||waitingFor(t).length>0||Object.keys(db.registers).some(k=>k.startsWith(t.id+':'))),legacy=t&&!t.term;
 const selected=t&&classTerm(t);
 const fixed=locked||legacy?'readonly':'',fixedModel=locked||!!t&&!t.custom,created=t?.created||(legacy&&selected?Academic.addDays(selected.from,-1):today);
 const from=t?.time.split('–')[0],to=t?.time.split('–')[1];
 const body='<div class="two course-editor">'+
 field('Class name *',inp('name',t?.name,'text','required maxlength="150"'))+field('Course type *',sel('type',['Enrichment'],'Enrichment','required'))+
 field('Centre *',suggestions('centre',Enrichment7.centres.map(c=>c.name),t?.centre,fixed))+
 field('Trainer *',suggestions('trainer',trainers,t?.trainer))+
 field('Classroom',inp('classroom',t?.classroom,'text','maxlength="100" autocomplete="off" list="options-classroom" placeholder="Type or select a classroom"')+'<datalist id="options-classroom"></datalist>',true)+
 '<div class="wide group"><strong>Level</strong><div class="checks">'+levels.map(l=>'<label>'+inp('levels',l,'checkbox',t&&classLevels(t).includes(l)?'checked':'')+' '+esc(l)+'</label>').join('')+'</div><small>Leave blank for all levels.</small></div>'+
 field('Description',area('description',t?.description??c?.description),true)+
 field('Term *',sel('term',[],null,fixed?'disabled':'required'))+field('Capacity *',inp('capacity',t?.capacity||12,'number','min="1" step="1" required'))+
 weekdayLookup(t?.days)+
 field('Start time *',inp('from',from,'time','required'))+field('End time *',inp('to',to,'time','required'))+
 inp('created',created,'hidden')+
 field('Start date *',inp('startDate','','date','required '+fixed))+
 field('End date *',inp('endDate','','date',legacy?'readonly':'required'))+
 field('Exclude public holidays',inp('skip','yes','checkbox',t&&!t.excludedDates?'':'checked'))+
 field('Number of sessions *',inp('count','','number','min="1" step="1" required aria-label="Number of sessions *" aria-describedby="session-hint"')+'<small id="session-hint" aria-live="polite"></small>')+
 coursePricing(c?.model||'Per session',fixedModel)+'</div>';
 // A saved class keeps its own number of sessions until the dates or weekdays give the same number.
 const savedCount=t&&!legacy?sessions(t,t.first,t.lastSession||t.term.to).length:t?.sessionCount;
 let terms=[],manual=savedCount!=null,initialCount=savedCount;
 const f=openForm(t?'Edit course':'Create course',body,'Save',(v,fd,form)=>{
  const name=v.name.trim(),days=dayPicks(form),term=currentTerm(),fee=pricing.selected();
  const programName=!t||(t.custom&&programme(t)===t.name)?name:programme(t);
  v.brand=brandOf({centre:v.centre});
  const dates=plan(),time=v.from+'–'+v.to;
  const count=Number(v.count),projection=sessionProjection(range(),dates,days,count,locked||legacy?today:'',excluded());
  const error=projection.error||protectedDateError(projection.last);
  if(error){hint.innerHTML='';fieldError(form,'count',error)?.focus();return}
  const model=e.model.value,customCount=manual&&count!==plannedCount(dates);
  if(locked&&members(t).some(r=>presentSeats(t,r.start)>+v.capacity))return fieldError(form,'capacity','Capacity cannot be lower than existing enrolment.');
  const next={name,programme:programName,description:v.description.trim(),brand:v.brand,centre:v.centre,trainer:v.trainer,classroom:v.classroom.trim(),levels:fd.getAll('levels'),time,days,capacity:+v.capacity,fee,schedule:weekdays({days})+' · '+time};
  next.excludedDates=e.skip.checked?excluded():undefined;
  next.startDate=v.startDate;
  if(!legacy)next.endDate=v.endDate;
  if(!legacy)Object.assign(next,{term,created:v.created,first:dates[0],lastSession:projection.last,sessionCount:customCount?count:undefined});
  if(customCount)Object.assign(next,{sessionCount:count,lastSession:projection.last});
  const before=t?{...t,levels:classLevels(t),startDate:t.startDate||v.startDate,endDate:t.endDate||t.term?.to,count:initialCount,programme:programme(t),brand:brandOf(t),fee:!t.fee&&Object.hasOwn(t,'price')?currency(t.price,moneyCode(t)):defaultFee(t),capacity:t.capacity||12,description:t.description??c.description,termLabel:termName(selected),model:c.model}:{};
  const diff=differences({startDate:'Start date',endDate:'End date',excludedDates:'Exclude public holidays',name:'Class name',programme:'Programme',centre:'Centre',brand:'Brand',description:'Description',trainer:'Trainer',classroom:'Classroom',levels:'Level',schedule:'Schedule',count:'Number of sessions',termLabel:'Term',model:'Price model',fee:'Fee item',capacity:'Capacity'},before,{...next,count,termLabel:termName(term),model},(v,k)=>k==='fee'&&v?feeName(v):['startDate','endDate'].includes(k)?date(v):k==='excludedDates'?(v?'Yes':'No'):k==='levels'?(v||[]).join(', '):v);
  if(!diff)return nothingChanged();
  if(t&&(locked||legacy)&&(t.time!==time||String(t.days)!==String(days))){
   const effective=Academic.addDays(today,1);
   next.patterns=[...(t.patterns||[{from:'0001-01-01',days:t.days,time:t.time}]).filter(p=>p.from<effective),{from:effective,time,days}];
   if(!legacy)next.first=t.first&&t.first<=today?t.first:dates[0]
  }
  const item=t?ownRoom(t):{id:uid(),course:uid(),custom:true};
  if(!t){
   db.rooms??=structuredClone(classes7);db.rooms.push(item);
   db.courses.push({id:item.course,name:programName,levels:next.levels,model,status:'Active',provider:'',description:next.description})
  }else if(t.custom)Object.assign(c,{name:programName,description:next.description,model});
  applyCourseFee(item,fee);
  Object.assign(item,next);audit(item,t?'Edited':'Created',diff);
  if(!t){previousList=null;openedRoom=item.id;tab='overview';filters={};pageNo=1;sorted={i:-1,dir:1}}
  save()
 },true);
 const e=f.elements,pricing=bindPricing(f,t);
 e.model.onchange=()=>{pricing.updateChoices();refresh()};
 f.refreshCatalogue=()=>{pricing.updateChoices();refresh()};
 for(const box of f.querySelectorAll('[name=levels]'))box.onchange=()=>refresh();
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
 const currentTerm=()=>terms.find(q=>q.id===e.term.value);
 f.checks=()=>{
  const out=dateErrors(),add=(name,msg)=>out.push([name,msg]),whole=x=>/^\d+$/.test(x)&&+x>0,days=dayPicks(f);
  const name=e.name.value.trim().toLowerCase(),centre=e.centre.value,known=Enrichment7.centres.some(c=>c.name===centre);
  if(centre&&!known)add('centre','Choose a value from the list.');
  if(e.trainer.value&&!trainers.includes(e.trainer.value))add('trainer','Choose a value from the list.');
  if(name&&rooms().some(x=>x!==t&&x.centre===centre&&classTerm(x)?.id===e.term.value&&x.name.toLowerCase()===name))add('name','This class already exists for this centre and term.');
  if(!days.length)add('findDay',REQUIRED);
  if(e.from.value&&e.to.value&&e.to.value<=e.from.value)add('to','End time must be after start time.');
  if(e.capacity.value&&!whole(e.capacity.value))add('capacity','Enter a whole number of 1 or more.');
  else if(locked&&members(t).some(r=>presentSeats(t,r.start)>+e.capacity.value))add('capacity','Capacity cannot be lower than existing enrolment.');
  if(days.length&&range().from&&range().to&&!out.some(x=>/Date$/.test(x[0]))&&!plan().length)add('count',NO_SESSIONS);
  else if(e.count.value&&!whole(e.count.value))add('count','Enter a whole number of 1 or more.');
  if(!pricing.selected())add('fee',e.fee.value.trim()?'Choose a valid fee item.':REQUIRED);
  return out
 };
 // Start and end date belong to the same term. Sessions moved from a holiday may still fall after the end date.
 function dateErrors(){
  const term=currentTerm(),from=e.startDate.value,to=e.endDate.value,out=[];
  if(legacy||!term)return out;
  if(!fixed&&from){
   if(from<term.from||from>term.to)out.push(['startDate','Start date must be within the selected term.']);
   else if(from<=e.created.value)out.push(['startDate','Start date must be after the class creation date.'])
  }
  if(to){
   if(to<term.from||to>term.to)out.push(['endDate','End date must be within the selected term.']);
   else if(from&&to<from)out.push(['endDate',END_BEFORE])
  }
  return out
 }
 const range=()=>({from:e.startDate.value,to:e.endDate.value});
 function plan(skip=excluded()){
  const days=dayPicks(f),q=range();
  if(!q.from||!q.to)return [];
  const ahead=planFor(q,legacy||locked?today:created,days).filter(d=>!skip.includes(d));
  return legacy||locked?[...sessions(t,t.first||q.from,today),...ahead]:ahead
 }
 // Regular class days between the two dates that a public holiday takes away.
 const skippedDays=()=>planFor(range(),legacy||locked?today:created,dayPicks(f)).filter(d=>excluded().includes(d));
 const plannedCount=dates=>dates.length+skippedDays().length;
 function protectedDateError(last){
  if(!t)return '';
  if(Object.keys(db.registers).some(key=>key.startsWith(t.id+':')&&key.split(':')[1]>last))return 'Keep all sessions with recorded attendance.';
  if(members(t).some(r=>r.start>last))return 'The last session cannot be before a student’s start date.';
  return ''
 }
 const hint=f.querySelector('#session-hint');
 function refresh(){
  const dates=plan(),term=currentTerm(),days=dayPicks(f),wrong=dateErrors();
  for(const name of ['startDate','endDate','count']){
   e[name].removeAttribute('aria-invalid');e[name].closest('.field').querySelector('.field-error')?.remove()
  }
  for(const [name,msg] of wrong)fieldError(f,name,msg);
  pricing.show(e.model.value==='Per term'?term?.from:legacy?today:dates[0]);
  hint.innerHTML='';
  if(wrong.length)return;
  initialCount??=plannedCount(dates);
  if(!manual)e.count.value=dates.length?plannedCount(dates):'';
  if(!term||!days.length||!range().from||!range().to)return;
  if(!dates.length){hint.textContent=NO_SESSIONS;return}
  if(!e.count.value)return;
  const projection=sessionProjection(range(),dates,days,Number(e.count.value),locked||legacy?today:'',excluded());
  const error=projection.error||protectedDateError(projection.last);
  hint.innerHTML=error?'<span class="session-warning">'+esc(error)+'</span>':countHint(projection,range().to,skippedDays())
 }
 if(manual)e.count.value=savedCount;
 e.count.oninput=()=>{manual=true;refresh()};
 function syncCentre(){
  terms=fixed&&selected?[selected]:selectableTerms(e.centre.value);
  const selectedId=t&&terms.some(q=>q.id===selected?.id)?selected.id:terms.find(q=>q.to>e.created.value)?.id;
  e.term.innerHTML=opts([['',terms.length?'Choose':Enrichment7.country[e.centre.value]?'No terms available':'Select a centre first'],...terms.map(q=>[q.id,termName(q)+' · '+date(q.from)+' – '+date(q.to)])],selectedId);
  f.querySelector('#options-classroom').innerHTML=opts(distinct(rooms().filter(x=>x.centre===e.centre.value).map(x=>x.classroom).filter(Boolean)).sort().map(x=>[x,x,1]));
  pricing.updateChoices();syncDates()
 }
 function syncDates(){
  const term=currentTerm();
  const saved=t&&term?.id===selected?.id;
  e.startDate.value=term?(saved&&(t.startDate||t.first)||[term.from,Academic.addDays(created,1)].sort().at(-1)):'';
  e.endDate.value=term?(saved&&t.endDate||term.to):'';
  for(const input of [e.startDate,e.endDate]){input.min=term?.from||'';input.max=term?.to||''}
  refresh()
 }
 e.centre.oninput=syncCentre;
 e.term.oninput=syncDates;
 e.startDate.oninput=e.endDate.oninput=e.skip.oninput=refresh;
 syncCentre()
}
