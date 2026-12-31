'use strict';
const differences=(names,before,after,show=x=>x)=>Object.keys(names).filter(k=>String(before[k]??'')!==String(after[k]??'')).map(k=>change(names[k],show(before[k],k),show(after[k],k))).join(' / ');
const nothingChanged=()=>{closeAll();toast('No changes to save.')};
const trainers=distinct(classes7.map(t=>t.trainer));
const facilities=brand=>Enrichment7.centres.filter(x=>x.brand===brand).map(x=>x.name);
// One searchable pick list for the whole form. The typed text stays, and the form checks it when saving.
const plain=x=>x.normalize('NFD').replace(/\p{M}/gu,'').trim().toLowerCase();
const lookupField=(label,name,values,v='',attr='required',wide=false)=>'<div class="field'+(wide?' wide':'')+'"><label for="lookup-'+name+'"><span>'+esc(label)+'</span></label><div class="lookup" data-options="'+esc(JSON.stringify(values))+'"><div class="lookup-input">'+
 icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>')+inp(name,v,'text','id="lookup-'+name+'" role="combobox" autocomplete="off" aria-autocomplete="list" aria-expanded="false" aria-controls="options-'+name+'" '+attr)+
 '<span class="lookup-arrow"></span></div><div class="lookup-list" id="options-'+name+'" role="listbox" hidden></div></div></div>';
const setOptions=(form,name,values)=>form.elements[name].closest('.lookup').dataset.options=JSON.stringify(values);
// Open below the box, or above it when there is more room there.
function placeList(box,list){
 const r=box.getBoundingClientRect(),dialog=modal.getBoundingClientRect();
 const below=dialog.bottom-modal.querySelector('footer').offsetHeight-r.bottom-10,above=r.top-dialog.top-modal.querySelector('header').offsetHeight-10;
 list.style.maxHeight='';const flip=below<list.scrollHeight&&above>below;
 list.classList.toggle('above',flip);list.style.maxHeight=Math.min(290,Math.max(90,flip?above:below))+'px'
}
function bindLookups(form){
 for(const box of form.querySelectorAll('.lookup')){
  const input=box.querySelector('input'),list=box.querySelector('.lookup-list'),frame=box.querySelector('.lookup-input');
  let current=null,typed=false;
  const rows=()=>[...list.querySelectorAll('button')];
  const mark=b=>{current?.classList.remove('highlight');current=b;if(b){b.classList.add('highlight');input.setAttribute('aria-activedescendant',b.id);b.scrollIntoView({block:'nearest'})}else input.removeAttribute('aria-activedescendant')};
  const close=()=>{mark(null);list.hidden=true;input.setAttribute('aria-expanded','false')};
  function open(){
   if(input.disabled||input.readOnly)return;
   const all=JSON.parse(box.dataset.options).map(x=>Array.isArray(x)?x:[x,'']),q=typed?plain(input.value):'';
   const found=all.filter(x=>x.some(t=>plain(t).includes(q))),exact=all.some(x=>x.some(t=>t&&plain(t)===plain(input.value)));
   if(typed&&exact)return close();
   const extra='create' in input.dataset&&input.value.trim()&&!exact;
   list.innerHTML=found.map(([v,hint,unit],i)=>'<button type="button" role="option" tabindex="-1" id="'+list.id+'-'+i+'" data-value="'+esc(v)+'" aria-selected="'+(v===input.value)+'"><span '+RAW+'>'+esc(v)+'</span>'+(hint?'<small><span '+RAW+'>'+esc(hint)+'</span>'+(unit?' · <span>'+esc(unit)+'</span>':'')+'</small>':'')+'</button>').join('')+
    (extra?'<button type="button" role="option" tabindex="-1" id="'+list.id+'-new" data-value="'+esc(input.value.trim())+'" aria-selected="false"><span>Use</span> <b '+RAW+'>'+esc(input.value.trim())+'</b></button>':'')+(found.length||extra?'':'<small>No results</small>');
   list.hidden=false;input.setAttribute('aria-expanded','true');placeList(frame,list);mark(typed&&found.length?rows()[0]:null)
  }
  const choose=b=>{typed=false;input.value=b.dataset.value;input.dispatchEvent(new Event('input',{bubbles:true}));typed=false;close()};
  input.addEventListener('input',e=>{if(!e.isTrusted&&!e.inputType&&input.value===current?.dataset.value)return;typed=true;open()});
  frame.onmousedown=e=>{if(e.target!==input)e.preventDefault()};
  // Focus alone does not open the list, so it never hides a message below the box.
  frame.onclick=e=>{if(!list.hidden&&e.target!==input)return close();input.focus();if(list.hidden){typed=false;open()}};
  list.onmousedown=e=>e.preventDefault();
  list.onclick=e=>{const b=e.target.closest('button');if(b){mark(b);choose(b)}};
  box.addEventListener('focusout',e=>{if(!box.contains(e.relatedTarget))close()});
  input.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();return close()}
   if(e.key==='Enter'&&!list.hidden){e.preventDefault();if(current)choose(current);return}
   if(!['ArrowDown','ArrowUp'].includes(e.key))return;
   e.preventDefault();if(list.hidden){typed=false;open()}
   const all=rows(),i=all.indexOf(current),step=e.key==='ArrowDown'?1:-1;if(all.length)mark(all[i<0?(step>0?0:all.length-1):(i+step+all.length)%all.length])
  })
 }
}
// A searchable pick list for several values. The picks show as chips in the box.
const PICK_ICON=icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>');
const pickOptions=(id,values,picked)=>values.map(([v,text])=>'<button type="button" role="option" tabindex="-1" id="'+id+'-'+esc(String(v).replace(/\W+/g,'-'))+'" data-value="'+esc(v)+'" data-text="'+esc(text)+'" aria-selected="'+picked.includes(v)+'">'+esc(text)+'</button>').join('')+'<small hidden>No results</small>';
const pickField=(label,id,name,placeholder,values,picked)=>'<div class="wide group weekday-field" data-picks="'+id+'"><label for="'+id+'-query">'+label+'</label>'+
  '<div class="weekday-box"><div class="weekday-input"><span class="weekday-chips"></span>'+PICK_ICON+
  inp(name,'','text','id="'+id+'-query" role="combobox" autocomplete="off" aria-required="'+label.endsWith('*')+'" aria-expanded="false" aria-autocomplete="list" aria-controls="'+id+'-options" placeholder="'+placeholder+'"')+
  '<span class="weekday-arrow"></span></div><div id="'+id+'-options" class="pick-options" role="listbox" aria-multiselectable="true" hidden>'+pickOptions(id,values,picked)+'</div></div></div>';
const picksOf=(form,id)=>[...form.querySelectorAll('#'+id+'-options [aria-selected=true]')].map(x=>x.dataset.value);
const dayPicks=form=>picksOf(form,'weekday').map(Number);
const weekdayLookup=(days=[])=>pickField('Weekdays *','weekday','findDay','Filter weekdays',[1,2,3,4,5,6,0].map(n=>[n,days7[n]]),days);
// alone: a value that stands for all others, so it is never picked together with them.
function bindPicks(form,id,changed,alone=''){
 const field=form.querySelector('[data-picks="'+id+'"]'),input=field.querySelector('input'),box=field.querySelector('.weekday-input'),list=field.querySelector('[role=listbox]');
 let current=null;
 const options=()=>[...list.querySelectorAll('[role=option]')],isOn=b=>b.getAttribute('aria-selected')==='true',visible=()=>options().filter(b=>!b.hidden),off=()=>input.disabled||input.readOnly;
 function highlight(b){
  current?.classList.remove('highlight');current=b;
  if(!b){input.removeAttribute('aria-activedescendant');return}
  b.classList.add('highlight');input.setAttribute('aria-activedescendant',b.id);
  b.scrollIntoView({block:'nearest'})
 }
 function show(open){
  open=open&&!off();
  highlight(null);list.hidden=!open;input.setAttribute('aria-expanded',String(open));
  if(!open){input.value='';return}
  const q=plain(input.value);
  for(const b of options())b.hidden=![b.textContent,b.dataset.text].some(s=>plain(s).includes(q));
  list.lastElementChild.hidden=visible().length>0;
  placeList(box,list);
  if(q)highlight(visible()[0])
 }
 function chips(){
  box.querySelector('.weekday-chips').innerHTML=options().filter(isOn).map(b=>off()?'<span class="chip"><span>'+esc(b.dataset.text)+'</span></span>':'<button type="button" data-remove="'+esc(b.dataset.value)+'"><span>'+esc(b.dataset.text)+'</span><span aria-hidden="true">×</span><span class="weekday-sr">Remove</span></button>').join('')
 }
 function toggle(b){
  const on=!isOn(b);b.setAttribute('aria-selected',String(on));
  if(on&&alone)for(const x of options())if(x!==b&&(x.dataset.value===alone||b.dataset.value===alone))x.setAttribute('aria-selected','false');
  input.value='';chips();changed();
  if(options().some(isOn)){input.removeAttribute('aria-invalid');field.querySelector('.field-error')?.remove()}
  input.focus({preventScroll:true});show(true);highlight(b)
 }
 box.onmousedown=e=>{if(e.target!==input)e.preventDefault()};
 box.onclick=e=>{
  if(off())return;
  const remove=e.target.closest('[data-remove]');
  if(remove){const closed=list.hidden;toggle(options().find(b=>b.dataset.value===remove.dataset.remove));if(closed)show(false);return}
  if(e.target.closest('.weekday-arrow')&&!list.hidden){show(false);return}
  input.focus();show(true)
 };
 input.oninput=()=>show(true);
 list.onmousedown=e=>e.preventDefault();
 list.onclick=e=>{const b=e.target.closest('[role=option]');if(b)toggle(b)};
 field.addEventListener('focusout',e=>{if(!field.contains(e.relatedTarget))show(false)});
 form.addEventListener('pointerdown',e=>{if(!field.contains(e.target))show(false)});
 input.onkeydown=e=>{
  if(off())return;
  if(e.key==='Escape'&&!list.hidden){e.preventDefault();e.stopPropagation();show(false);return}
  if(e.key==='Backspace'&&!input.value){const last=options().filter(isOn).at(-1);if(last)toggle(last);return}
  if(!['ArrowDown','ArrowUp','Enter'].includes(e.key))return;
  e.preventDefault();if(list.hidden)show(true);
  const rows=visible();if(!rows.length)return;
  if(e.key==='Enter'){toggle(current||rows[0]);return}
  const i=rows.indexOf(current),dir=e.key==='ArrowDown'?1:-1;
  highlight(rows[i<0?(dir===1?0:rows.length-1):(i+dir+rows.length)%rows.length])
 };
 chips();
 return {fill(values,picked){list.innerHTML=pickOptions(id,values,picked);chips()}}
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
 if(!term||!days.length)return {error:NO_SESSIONS};
 const within=dates.filter(d=>d<=term.to).length;
 const before=dates.at(-1)||Academic.addDays(term.from,-1),anchor=frozenThrough>before?frozenThrough:before,week=sessions({days},Academic.addDays(anchor,1),Academic.addDays(anchor,7));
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
 skipped=skipped.filter(d=>d<=plan.last);
 const lines=skipped.length?['<span>Public holidays skipped</span>: '+skipped.map(date).join(', ')]:[];
 if(!plan.overflow)lines.push('<span>Last session</span> '+date(plan.last));
 else{
  const extra='<span>'+plan.overflow+(plan.overflow===1?' session':' sessions')+' after '+date(end)+'</span> ('+plan.examples.map(d=>d==='…'?d:date(d)).join(', ')+').';
  lines.push(plan.overflow>skipped.length?'<span class="session-warning">'+extra+'</span>':extra)
 }
 return lines.map(x=>'<div>'+x+'</div>').join('')
}
// A term that has ended cannot be chosen.
const selectableTerms=(centre,asOf=today)=>availableTerms(centre).filter(q=>q.to>=asOf);
const coursePricing=()=>'<section class="wide course-pricing">'+
 lookupField('Fee item *','fee',[],'','required placeholder="Search by name or code" aria-describedby="price-info"')+
 '<div class="field"><span id="fee-label"></span><output id="fee-preview" aria-live="polite" aria-labelledby="fee-label">—</output></div>'+
 '<div id="price-info" aria-live="polite"></div></section>';
const itemLabel=(key,keys)=>keys.some(k=>key!==k&&feeName(k).toLowerCase()===feeName(key).toLowerCase())?feeName(key)+' · '+bookOf()[key].code:feeName(key);
const findItem=(keys,query)=>keys.find(key=>[itemLabel(key,keys),bookOf()[key].code].some(s=>s.toLowerCase()===query.trim().toLowerCase()));
function bindPricing(form,t,used){
 const {centre,fee}=form.elements;
 const preview=form.querySelector('#fee-preview'),info=form.querySelector('#price-info');
 const keys=()=>Enrichment7.feeChoices(centre.value,bookOf());
 const manualPrice=t&&!t.fee&&Object.hasOwn(t,'price');
 // A class in use keeps its fee item for good, even when Finance has stopped it (BR-012).
 const selected=()=>used?(manualPrice?'':defaultFee(t)):findItem(keys(),fee.value);
 if(t&&!manualPrice)fee.value=itemLabel(defaultFee(t),keys());
 function updateChoices(){
  const options=keys();
  fee.disabled=!Enrichment7.country[centre.value]||used&&manualPrice;
  fee.placeholder=fee.disabled?'Select a centre first':options.length?'Search by name or code':'No fee item for this centre';
  setOptions(form,'fee',options.map(k=>[itemLabel(k,options),bookOf()[k].code,Enrichment7.feeAt(k,today,bookOf()).unit]));
  if(!used&&!selected())fee.value='';
  fee.readOnly=used
 }
 // Only what needs action is shown under the fee: a missing price or the effect on a saved class.
 function show(){
  const key=selected(),quote=key&&levelQuote(key,centre.value,modelFor(key),form.elements.level.value||ALL);
  const stopped=used&&!!key&&!keys().includes(key),missing=!stopped&&key&&missingClassPrice(key,centre.value,form.elements.level.value||ALL),notes=stopped?[FEE_STOPPED]:[];
  form.querySelector('#fee-label').textContent=key?feeTitle(modelFor(key)):'Fee';
  preview.textContent=missing?NO_PRICE:quote?quote.reason||currency(quote.amount,moneyCode({centre:centre.value})):'—';
  info.classList.toggle('missing',missing||stopped);
  if(missing)notes.push('Check the price dates and applicable criteria in the price book.');
  if(manualPrice&&!key)notes.push('<span>Legacy fee</span> '+currency(t.price,moneyCode(t)),...(used?[]:['Choose a fee item to replace the manual amount.']));
  info.innerHTML=notes.map(s=>'<span>'+s+'</span>').join('');
  if(missing&&window.frameElement&&!window.s7Screen&&parent.openFeeBook){
   const link=document.createElement('button');
   link.type='button';link.className='link';link.textContent='View price book';
   link.onclick=()=>parent.openFeeBook({key,centre:centre.value,asOf:today});
   info.append(link)
  }
 }
 fee.onblur=()=>{if(selected())fee.value=itemLabel(selected(),keys())};
 return {selected,updateChoices,show}
}
function applyCourseFee(item,fee){delete item.price;item.fee=fee}
// Two classes cannot be in the same classroom at the same time. Real class days are compared, moved sessions included.
// Back-to-back sessions do not clash.
function firstClash(others,dates,time,times={}){
 if(!dates.length)return null;
 const wanted=new Set(dates);
 let first=null;
 for(const x of others){
  const until=x.term||x.lastSession?dates.at(-1):[dates.at(-1),classTerm(x)?.to].filter(Boolean).sort()[0];
  const d=sessions(x,dates[0],until).find(d=>{const [a,b]=sessionTime(x,d).split('–'),[from,to]=(times[d]||time).split('–');return wanted.has(d)&&from<b&&a<to});
  if(d&&(!first||d<first.date))first={cls:x,date:d,time:sessionTime(x,d)}
 }
 return first
}
function roomClash(t,centre,classroom,dates,time,times={}){
 const name=plain(classroom);return name?firstClash(rooms().filter(x=>x!==t&&x.centre===centre&&plain(x.classroom||'')===name),dates,time,times):null
}
// A trainer cannot teach two classes at the same time, in any classroom or centre.
const trainerClash=(t,trainer,dates,time,times={})=>firstClash(rooms().filter(x=>x!==t&&plain(x.trainer)===plain(trainer)),dates,time,times);
const clashWhen=c=>c.cls.name+' on '+date(c.date)+' from '+c.time.replace('–',' to ');
const NO_SESSIONS='No sessions remain. Choose another term or weekday.';
const missingClassPrice=(key,centre,level)=>level.split(', ').some(l=>levelQuote(key,centre,modelFor(key),l).reason===NO_PRICE);
function classForm(t,copy){
 const seed=t||copy;
 const c=t&&courseFor(t.course),locked=!!t&&inUse(t),legacy=t&&!t.term;
 const selected=t&&classTerm(t);
 const fixed=locked||legacy?'readonly':'',created=t?.created||(legacy&&selected?Academic.addDays(selected.from,-1):today);
 const from=seed?.time.split('–')[0],to=seed?.time.split('–')[1];
 const body='<div class="two course-editor">'+
 field('Class name *',inp('name',copy?copy.name+' (2)':seed?.name,'text','required maxlength="150"'))+field('Course type *',sel('type',['Enrichment'],'Enrichment','required'))+
 lookupField('Centre *','centre',Enrichment7.centres.map(c=>c.name),seed?.centre,'required '+fixed)+
 field('Enrichment programme *',sel('programme',[],'','required'))+
 inp('level',seed?classLevel(seed):'','hidden')+pickField('Level *','level','findLevel','Search levels',[],[])+
 lookupField('Trainer *','trainer',trainers,seed?.trainer,'required data-create')+
 lookupField('Classroom','classroom',[],seed?.classroom,'maxlength="100" data-create placeholder="Type or select a classroom"')+
 field('Term *',sel('term',[],null,fixed?'disabled':'required'))+field('Capacity *',inp('capacity',seed?.capacity||12,'number','min="1" step="1" required'))+
 weekdayLookup(seed?.days)+
 field('Start time *',inp('from',from,'time','required'))+field('End time *',inp('to',to,'time','required'))+
 inp('created',created,'hidden')+
 field('Start date *',inp('startDate','','date','required '+fixed))+
 field('End date *',inp('endDate','','date',legacy?'readonly':'required'))+
 field('Exclude public holidays',inp('skip','yes','checkbox',t&&!t.excludedDates?'':'checked'))+
 field('Number of sessions *',inp('count','','number','min="1" step="1" required aria-label="Number of sessions *" aria-describedby="session-hint"')+'<small id="session-hint" aria-live="polite"></small>')+
 '<details class="session-hours wide" id="session-hours" open hidden><summary>Session times<small data-custom-count></small></summary><p>Each session uses the class times unless you change it below.</p>'+
 '<div class="time-tools"><div class="time-quick" role="group" aria-label="Select sessions"></div><div class="bar time-set"><strong data-picked></strong>'+field('Start time',inp('bulkFrom','','time'))+field('End time',inp('bulkTo','','time'))+'<button type="button" data-set-times>Apply to selected</button><button type="button" class="link" data-clear-times>Use class times</button></div></div><div data-time-list></div></details>'+
 coursePricing()+'</div>';
 let terms=[],initialCount;
 const f=openForm(t?'Edit course':'Create course',body,'Save',(v,fd,form)=>{
  const name=v.name.trim(),days=dayPicks(form),term=currentTerm(),fee=pricing.selected();
  const chosen=programmesOf().find(x=>x.id===v.programme),programName=chosen.name;
  v.brand=brandOf({centre:v.centre});
  const dates=plan(),time=v.from+'–'+v.to;
  const count=Number(v.count),projection=sessionProjection(range(),dates,days,count,locked||legacy?today:'',excluded());
  const error=projection.error||protectedDateError(projection.last);
  if(error){hint.innerHTML='';fieldError(form,'count',error)?.focus();return}
  const customCount=legacy&&count!==initialCount;
  if(locked&&members(t).some(r=>presentSeats(t,r.start)>+v.capacity))return fieldError(form,'capacity','Capacity cannot be lower than existing enrolment.');
  const next={name,programme:programName,brand:v.brand,centre:v.centre,trainer:v.trainer.trim(),classroom:v.classroom.trim(),level:v.level,levels:undefined,time,days,capacity:+v.capacity,schedule:weekdays({days})+' · '+time};
  next.excludedDates=e.skip.checked?excluded():undefined;
  next.sessionTimes=activeTimes();
  next.startDate=v.startDate;
  if(!legacy)next.endDate=v.endDate;
  if(!legacy)Object.assign(next,{term,created:v.created,first:projection.at(0),lastSession:projection.last,sessionCount:count});
  if(customCount)Object.assign(next,{sessionCount:count,lastSession:projection.last});
  const before=t?{...t,level:classLevel(t),startDate:t.startDate||v.startDate,endDate:t.endDate||t.term?.to,count:initialCount,programme:programme(t),brand:brandOf(t),fee:!t.fee&&Object.hasOwn(t,'price')?currency(t.price,moneyCode(t)):defaultFee(t),capacity:t.capacity||12,termLabel:termName(selected)}:{};
  let diff=differences({startDate:'Start date',endDate:'End date',excludedDates:'Exclude public holidays',name:'Class name',programme:'Programme',centre:'Centre',brand:'Brand',trainer:'Trainer',classroom:'Classroom',level:'Level',schedule:'Schedule',count:'Number of sessions',termLabel:'Term',fee:'Fee item',capacity:'Capacity'},before,{...next,fee:locked?before.fee:fee,count,termLabel:termName(term)},(v,k)=>k==='fee'&&v?feeName(v):['startDate','endDate'].includes(k)?date(v):k==='excludedDates'?(v?'Yes':'No'):v);
  const changes=[...new Set([...Object.keys(t?.sessionTimes||{}),...Object.keys(next.sessionTimes)])].sort().filter(d=>t?.sessionTimes?.[d]!==next.sessionTimes[d]).map(d=>change(date(d),t?.sessionTimes?.[d]||t?.time||time,next.sessionTimes[d]||time));
  diff=[diff,...changes].filter(Boolean).join(' / ');
  if(!diff)return nothingChanged();
  if(t&&(locked||legacy)&&(t.time!==time||String(t.days)!==String(days))){
   const effective=Academic.addDays(today,1);
   next.patterns=[...(t.patterns||[{from:'0001-01-01',days:t.days,time:t.time}]).filter(p=>p.from<effective),{from:effective,time,days}];
   if(!legacy)next.first=t.first&&t.first<=today?t.first:dates[0]
  }
  const own_=ownProgrammes();next.programmeId=chosen.id;own_.find(x=>x.id===chosen.id).used=true;
  const item=t?ownRoom(t):{id:uid(),course:uid(),custom:true};
  // The class reads the description of its programme.
  if(item.programmeId!==chosen.id)delete item.description;
  if(!t){
   db.rooms.push(item);
   db.courses.push({id:item.course,name:programName,levels:[],status:'Active',provider:'',description:chosen.description})
  }else if(t.custom)Object.assign(c,{name:programName});
  if(!locked){applyCourseFee(item,fee);item.model=modelFor(fee)}
  Object.assign(item,next);audit(item,t?'Edited':'Created',diff);
  if(!t){previousList=null;openedRoom=item.id;tab='overview';filters={};pageNo=1;sorted={i:-1,dir:1}}
  save()
 },true);
 const e=f.elements,pricing=bindPricing(f,t,locked);
 f.refreshCatalogue=()=>{pricing.updateChoices();pricing.show()};
 e.level.oninput=()=>pricing.show();
 e.fee.oninput=()=>{
  e.fee.removeAttribute('aria-invalid');e.fee.closest('.field').querySelector('.field-error')?.remove();
  pricing.show()
 };
 bindPicks(f,'weekday',refresh);
 const levelPicks=bindPicks(f,'level',()=>{e.level.value=picksOf(f,'level').join(', ');pricing.show()},ALL);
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
  if(known&&!programmeChoices().some(x=>x.id===e.programme.value))add('programme',REQUIRED);
  if(!e.level.value)add('findLevel',REQUIRED);else if(!fixed&&known&&!e.level.value.split(', ').every(n=>[ALL,...levelsOf(centre)].includes(n)))add('findLevel','Choose a value from the list.');
  if(!e.trainer.value.trim())add('trainer',REQUIRED);
  if(name&&rooms().some(x=>x!==t&&x.centre===centre&&classTerm(x)?.id===e.term.value&&x.name.toLowerCase()===name))add('name','This class already exists for this centre and term.');
  if(!days.length)add('findDay',REQUIRED);
  if(e.from.value&&e.to.value&&e.to.value<=e.from.value)add('to','End time must be after start time.');
  if(e.capacity.value&&!whole(e.capacity.value))add('capacity','Enter a whole number of 1 or more.');
  else if(locked&&members(t).some(r=>presentSeats(t,r.start)>+e.capacity.value))add('capacity','Capacity cannot be lower than existing enrolment.');
  if(days.length&&range().from&&range().to&&!out.some(x=>/Date$/.test(x[0]))&&!plannedCount(plan()))add('count',NO_SESSIONS);
  else if(e.count.value&&!whole(e.count.value))add('count','Enter a whole number of 1 or more.');
  for(const [day,slot] of Object.entries(activeTimes())){
   const [start,end]=slot.split('–');
   if(!start||!end||start>=end){
    hours.open=true;
    add((start?'until_':'begin_')+day,!start||!end?REQUIRED:'End time must be after start time.');
    break
   }
  }
  const time=e.from.value+'–'+e.to.value,ready=!out.length,coming=ready?classDays().filter(d=>!t||d>today):[];
  const clash=ready&&roomClash(t,centre,e.classroom.value,coming,time,activeTimes()),taught=ready&&trainerClash(t,e.trainer.value,coming,time,activeTimes());
  if(clash){
   const free=freeFrom(clash,centre,time);
   add('classroom','This classroom is already used by '+clash.cls.name+' on '+date(clash.date)+', '+clash.time+'. '+(free?'Choose another classroom or time, or start from '+date(free)+'.':'Choose another classroom, date or time.'))
  }
  if(taught)add('trainer','This trainer already teaches '+clashWhen(taught)+'. Choose another time or trainer.');
  if(!locked&&!pricing.selected())add('fee',e.fee.value.trim()?'Choose a valid fee item.':REQUIRED);
  if(!locked&&pricing.selected()&&missingClassPrice(pricing.selected(),centre,e.level.value||ALL))add('fee',NO_PRICE);
  if(ready&&locked)for(const r of members(t)){
   const conflict=childClash({...t,days:dayPicks(f),time,sessionTimes:activeTimes()},kid(r.child),r.start,[r.end,kid(r.child).left].filter(Boolean).sort()[0],null,coming);
   if(conflict){add('from',r.child+' · '+clashWhen(conflict));break}
  }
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
   if(to<term.from||(to>term.to&&to!==extension&&to!==t?.endDate))out.push(['endDate','End date must be within the selected term.']);
   else if(from&&to<from)out.push(['endDate',END_BEFORE])
  }
  return out
 }
 const range=()=>({from:e.startDate.value,to:e.endDate.value});
 function plan(q=range()){
  const days=dayPicks(f),skip=excluded();
  if(!q.from||!q.to||!Academic.validDate(q.from)||!Academic.validDate(q.to))return [];
  const ahead=planFor(q,legacy||locked?today:created,days).filter(d=>!skip.includes(d));
  return legacy||locked?[...sessions(t,t.first||q.from,today),...ahead]:ahead
 }
 // Regular class days between the two dates that a public holiday takes away.
 const skippedDays=()=>planFor(range(),legacy||locked?today:created,dayPicks(f)).filter(d=>excluded().includes(d));
 const plannedCount=dates=>dates.length+skippedDays().length;
 // Every class day for the number of sessions entered.
 function classDays(q=range()){
  const n=Number(e.count.value),p=sessionProjection(q,plan(q),dayPicks(f),n,locked||legacy?today:'',excluded());
  return p.error?[]:Array.from({length:Math.min(n,1000)},(_,i)=>p.at(i))
 }
 function protectedDateError(last){
  if(!t)return '';
  if(Object.keys(db.registers).some(key=>key.startsWith(t.id+':')&&key.split(':')[1]>last))return 'Keep all sessions with recorded attendance.';
  if(members(t).some(r=>r.start>last))return 'The last session cannot be before a student’s start date.';
  return ''
 }
 // A classroom is free again after the last session of the other class. Finds the first start date that fits, up to the end date.
 function freeFrom(clash,centre,time){
  const to=e.endDate.value;
  if(fixed)return '';
  for(let from=Academic.addDays(clash.date,1);from<=to;){
   if(!plan({from,to}).length)return '';
   const days=classDays({from,to});if(!days.length)return '';
   const next=roomClash(t,centre,e.classroom.value,days,time,times);
   if(!next)return from;
   from=Academic.addDays(next.date,1)
  }
  return ''
 }
 const hours=f.querySelector('#session-hours'),timeList=hours.querySelector('[data-time-list]');
 const times={...t?.sessionTimes};
 const baseTime=()=>e.from.value+'–'+e.to.value;
 const frozen=d=>!!t&&(d<=today||!!db.registers[t.id+':'+d]);
 let shown=[];
 const activeTimes=()=>Object.fromEntries(Object.entries(times).filter(([d,v])=>frozen(d)||shown.includes(d)&&v!==baseTime()));
 const ticked=new Set(),dayOf=d=>new Date(d+'T00:00Z').getUTCDay(),open_=()=>shown.filter(d=>!frozen(d)),isCustom=d=>!frozen(d)&&!!times[d]&&times[d]!==baseTime();
 // Tick sessions one by one, all of them, or every session of a weekday, then set their times once.
 function drawTools(){
  const free=open_(),days=distinct(free.map(dayOf)),groups=[['all','All sessions',free],...(days.length>1?days.sort((a,b)=>(a||7)-(b||7)).map(n=>[String(n),days7[n],free.filter(d=>dayOf(d)===n)]):[])];
  hours.querySelector('.time-tools').hidden=!free.length;
  hours.querySelector('.time-quick').innerHTML=groups.map(([k,name,list])=>'<button type="button" data-quick="'+k+'" aria-pressed="'+(list.length>0&&list.every(d=>ticked.has(d)))+'"><span>'+name+'</span> <small>'+list.length+'</small></button>').join('');
  hours.querySelector('.time-set').hidden=!ticked.size;
  hours.querySelector('[data-picked]').textContent=ticked.size+(ticked.size===1?' session selected':' sessions selected');
  hours.querySelector('[data-clear-times]').disabled=![...ticked].some(isCustom);
  const own=shown.filter(isCustom).length;hours.querySelector('[data-custom-count]').textContent=own?own+(own===1?' session with its own time':' sessions with their own time'):'';
  const all=timeList.querySelector('[data-tick-all]');if(all){all.checked=free.length>0&&ticked.size===free.length;all.indeterminate=ticked.size>0&&!all.checked;all.disabled=!free.length}
  for(const x of timeList.querySelectorAll('[data-tick]')){x.checked=ticked.has(x.dataset.tick);x.closest('tr').classList.toggle('picked',x.checked)}
 }
 const ownTime=d=>isCustom(d)?'<span class="own-time"><span class="pill blue">Own time</span><button type="button" class="link" data-revert="'+d+'" aria-label="Use class times · '+date(d)+'" title="Use class times">↺</button></span>':'';
 function drawHours(dates){
  shown=dates;hours.hidden=!dates.length;
  for(const d of [...ticked])if(!dates.includes(d)||frozen(d))ticked.delete(d);
  if(!dates.length){timeList.replaceChildren();return}
  const scroll=timeList.querySelector('.scroll')?.scrollTop||0;
  timeList.innerHTML=grid(['<input type="checkbox" data-tick-all aria-label="Select all">','Session','Date','Weekdays','Start time','End time',''],dates.map((d,i)=>{
   const fixed=frozen(d),slot=fixed?sessionTime(t,d):times[d]||baseTime(),[a,b]=slot.split('–');
   const box=(name,value)=>inp(name+d,value,'time','aria-label="'+date(d)+' '+(name==='begin_'?'From':'To')+'"');
   return [fixed?'':'<input type="checkbox" data-tick="'+d+'" aria-label="'+date(d)+'">',String(i+1),date(d),days7[dayOf(d)],fixed?a:box('begin_',a),fixed?b:box('until_',b),'<span data-own="'+d+'">'+ownTime(d)+'</span>']
  }));
  timeList.querySelector('.scroll').scrollTop=scroll;drawTools()
 }
 timeList.oninput=ev=>{
  const day=ev.target.name.split('_')[1];if(!day)return;
  times[day]=e['begin_'+day].value+'–'+e['until_'+day].value;
  timeList.querySelector('[data-own="'+day+'"]').innerHTML=ownTime(day);drawTools()
 };
 hours.addEventListener('change',ev=>{
  const x=ev.target;
  if(x.matches('[data-tick-all]')){ticked.clear();if(x.checked)open_().forEach(d=>ticked.add(d))}
  else if(x.matches('[data-tick]'))x.checked?ticked.add(x.dataset.tick):ticked.delete(x.dataset.tick);
  else return;
  suggest();drawTools()
 });
 // The boxes start with the time the ticked sessions share, or with the class times.
 function suggest(){
  const slots=distinct([...ticked].map(d=>times[d]||baseTime())),[a,b]=(slots.length===1?slots[0]:baseTime()).split('–');
  e.bulkFrom.value=a;e.bulkTo.value=b;for(const x of [e.bulkFrom,e.bulkTo]){x.removeAttribute('aria-invalid');x.closest('.field').querySelector('.field-error')?.remove()}
 }
 hours.addEventListener('click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  if(b.dataset.quick){
   const list=open_().filter(d=>b.dataset.quick==='all'||String(dayOf(d))===b.dataset.quick),on=list.every(d=>ticked.has(d));
   for(const d of list)on?ticked.delete(d):ticked.add(d);
   suggest();return drawTools()
  }
  if(b.dataset.revert){delete times[b.dataset.revert];return drawHours(shown)}
  if('clearTimes' in b.dataset)for(const d of ticked)delete times[d];
  else if('setTimes' in b.dataset){
   const a=e.bulkFrom.value,z=e.bulkTo.value;
   if(!a||!z)return fieldError(f,a?'bulkTo':'bulkFrom',REQUIRED)?.focus();
   if(z<=a)return fieldError(f,'bulkTo','End time must be after start time.')?.focus();
   for(const d of ticked)if(a+'–'+z===baseTime())delete times[d];else times[d]=a+'–'+z
  }else return;
  ticked.clear();drawHours(shown)
 });
 e.from.oninput=e.to.oninput=()=>drawHours(shown);
 const hint=f.querySelector('#session-hint');
 let baseline='',extension='',initial=true;
 function writeDate(input,value){
  input.value=value;
  input.previousElementSibling.value=value.split('-').reverse().join('/')
 }
 function refresh(mode){
  if((!initial||copy)&&!legacy){
   if(mode?.target===e.startDate||mode?.target===e.endDate||mode==='dates'){
    if(mode?.target===e.endDate||mode==='dates')baseline=e.endDate.value;
   }
   if(extension&&e.endDate.value===extension)writeDate(e.endDate,baseline);
   extension='';
   if(mode!=='count')e.count.value=range().from&&range().to&&dayPicks(f).length&&!dateErrors().length?plan().length||'':'';
   if(mode==='count'&&range().from&&range().to&&!dateErrors().length&&+e.count.value>plan().length&&dayPicks(f).length){
    const projected=sessionProjection(range(),plan(),dayPicks(f),Number(e.count.value),locked?today:'',excluded());
    if(projected.last>range().to){extension=projected.last;writeDate(e.endDate,extension)}
   }
  }
  const term=currentTerm(),days=dayPicks(f),wrong=dateErrors(),dates=wrong.length?[]:plan();
  for(const name of ['startDate','endDate','count']){
   e[name].removeAttribute('aria-invalid');e[name].closest('.field').querySelector('.field-error')?.remove()
  }
  for(const [name,msg] of wrong)fieldError(f,name,msg);
  pricing.show();
  drawHours([]);
  hint.innerHTML='';
  if(wrong.length)return;
  if(!term||!days.length||!range().from||!range().to)return;
  if(!plannedCount(dates)){hint.textContent=NO_SESSIONS;return}
  if(!e.count.value)return;
  const projection=sessionProjection(range(),dates,days,Number(e.count.value),locked||legacy?today:'',excluded());
  const error=projection.error||protectedDateError(projection.last);
  if(!error)drawHours(classDays());
  if(extension)e.endDate.max=extension;else if(term)e.endDate.max=term.to;
  hint.innerHTML=error?'<span class="session-warning">'+esc(error)+'</span>':countHint(projection,range().to,skippedDays())+(projection.last>term.to?' <span class="session-warning">Ends after the selected term.</span>':'')
 }
 e.count.oninput=()=>refresh('count');
 function syncCentre(){
  terms=fixed&&selected?[selected]:selectableTerms(e.centre.value);
  const selectedId=t&&terms.some(q=>q.id===selected?.id)?selected.id:terms.find(q=>q.to>e.created.value)?.id;
  e.term.innerHTML=opts([['',terms.length?'Choose':Enrichment7.country[e.centre.value]?'No terms available':'Select a centre first'],...terms.map(q=>[q.id,termName(q)+' · '+date(q.from)+' – '+date(q.to)])],selectedId);
  const open=levelsOf(e.centre.value),known=open.length>0;
  const programmes=programmeChoices();
  e.programme.innerHTML=opts([['',!known?'Select a centre first':programmes.length?'Choose':'No active programme at this centre'],...programmes.map(x=>[x.id,x.name+(x.status==='Active'?'':' · Inactive'),1])],seed?.centre===e.centre.value?programmeOf(seed).id:'');
  e.programme.disabled=!known;
  const values=[ALL,...open],picks=e.level.value.split(', ').filter(v=>values.includes(v));
  e.level.value=picks.join(', ');
  e.findLevel.disabled=!known;e.findLevel.readOnly=!!fixed;e.findLevel.placeholder=!known?'Select a centre first':fixed?'':'Search levels';
  levelPicks.fill(known?values.map(v=>[v,v]):[],picks);
  setOptions(f,'classroom',distinct(rooms().filter(x=>programmeSites(x).includes(e.centre.value)).map(x=>x.classroom).filter(Boolean)).sort());
  if(initial&&copy&&copy.centre===e.centre.value)e.fee.value=itemLabel(defaultFee(copy),Enrichment7.feeChoices(copy.centre,bookOf()));
  pricing.updateChoices();syncDates()
 }
 // Suggest term dates, then allow an explicit count to extend the end.
 function syncDates(){
  const term=currentTerm();
  for(const input of [e.startDate,e.endDate]){input.min=term?.from||'';input.max=term?.to||''}
  if(!legacy&&(!initial||!t)){
   const nextDay=Academic.addDays(created,1);
   if(!fixed)writeDate(e.startDate,term?(term.from>nextDay?term.from:nextDay):'');
   writeDate(e.endDate,term?.to||'')
  }
  baseline=e.endDate.value;extension='';
  refresh();initial=false
 }
 // Active programmes of the centre. A saved class also keeps its own programme when it is inactive.
 function programmeChoices(){const mine=t&&programmeOf(t).id;return programmesOf().filter(x=>programmeSites(x).includes(e.centre.value)&&(x.status==='Active'||x.id===mine))}
 e.centre.oninput=syncCentre;
 e.term.oninput=syncDates;
 e.startDate.oninput=e.endDate.oninput=e.skip.oninput=refresh;
 if(t){
  e.startDate.value=t.startDate||t.first||selected?.from||'';e.endDate.value=t.endDate||selected?.to||'';
  terms=[selected].filter(Boolean);
  initialCount=legacy?t.sessionCount??plan().length:sessions(t,t.first,t.lastSession||t.term.to).length;
  e.count.value=initialCount
 }
 for(const input of [e.startDate,e.endDate]){
  const text=document.createElement('input');
  text.type='text';text.placeholder='DD/MM/YYYY';text.maxLength=10;text.readOnly=input.readOnly;
  text.autocomplete='off';text.className='course-date-text';
  input.classList.add('course-date-picker');input.tabIndex=-1;
  input.before(text);
  const display=()=>{text.value=input.value.split('-').reverse().join('/')};
  display();
  input.addEventListener('input',display);
  input.onclick=event=>{if(!input.readOnly&&input.showPicker){event.preventDefault();input.showPicker()}};
  text.oninput=()=>{
   const parts=text.value.match(/^([0-9]{2})[/]([0-9]{2})[/]([0-9]{4})$/);
   input.value=parts?parts[3]+'-'+parts[2]+'-'+parts[1]:'';
   refresh({target:input})
  };
  text.onblur=()=>{if(text.value&&!input.value)fieldError(f,input.name,'DD/MM/YYYY')};
  text.onkeydown=event=>{if(event.altKey&&event.key==='ArrowDown'&&!input.readOnly)input.showPicker?.()}
 }
 syncCentre()
}
