'use strict';
const differences=(names,before,after,show=x=>x)=>Object.keys(names).filter(k=>String(before[k]??'')!==String(after[k]??'')).map(k=>change(names[k],show(before[k],k),show(after[k],k))).join(' / ');
const nothingChanged=()=>{closeAll();toast('No changes to save.')};
const trainers=distinct(classes7.map(t=>t.trainer));
const facilities=brand=>Enrichment7.centres.filter(x=>x.brand===brand).map(x=>x.name);
const suggestions=(name,values,v='',attr='')=>inp(name,v,'search','autocomplete="off" list="options-'+name+'" required '+attr)+'<datalist id="options-'+name+'">'+opts(values.map(x=>[x,x,1]))+'</datalist>';
const dayPicks=form=>[...form.querySelectorAll('[name=days]:checked')].map(x=>+x.value);
function planFor(term,created,days){
 if(!term||!created||!Academic.validDate(created)||!days.length)return [];
 const after=Academic.addDays(created,1);
 return sessions({days},after>term.from?after:term.from,term.to)
}
function classForm(t){
 const c=t&&courseFor(t.course),locked=!!t&&(members(t).length>0||waitingFor(t).length>0||Object.keys(db.registers).some(k=>k.startsWith(t.id+':'))),legacy=t&&!t.term;
 const selected=t&&classTerm(t),brand=t?brandOf(t):'',brands=distinct(Enrichment7.centres.map(x=>x.brand));
 const fixed=locked||legacy?'readonly':'',model=c?.model||models[0],created=t?.created||(legacy&&selected?Academic.addDays(selected.from,-1):today);
 const price=t?roomFee(t):'',from=t?.time.split('–')[0],to=t?.time.split('–')[1];
 const body='<div class="two course-editor">'+
 field('Class name *',inp('name',t?.name,'text','required maxlength="150"'))+field('Course type *',sel('type',['Enrichment'],'Enrichment','required'))+
 field('Brand *',suggestions('brand',brands,brand,fixed))+field('Centre *',suggestions('centre',facilities(brand),t?.centre,fixed))+
 field('Programme',inp('programme',t?programme(t):'','text','placeholder="Defaults to the class name" maxlength="120" list="programmes"')+'<datalist id="programmes">'+opts(distinct(db.courses.filter(c=>c.status==='Active').map(c=>c.name)))+'</datalist>')+
 field('Trainer *',suggestions('trainer',trainers,t?.trainer))+
 field('Description',area('description',t?.description??c?.description),true)+
 field('Price model *',sel('model',locked||legacy?[model]:models,model,'required'))+
 field(feeTitle(model),inp('price',price,'number','min="0.01" step="0.01" placeholder="Set the fee for this centre"'))+
 field('Term *',sel('term',[],null,'required'))+field('Capacity',inp('capacity',t?.capacity||12,'number','min="1" step="1" required'))+
 '<div class="wide group" data-required="days"><div class="weekday-filter"><strong>Weekdays *</strong>'+inp('findDay','','search','placeholder="Filter weekdays" aria-label="Filter weekdays"')+'</div><div class="day-picks">'+[1,2,3,4,5,6,0].map(n=>'<label>'+inp('days',n,'checkbox',t?.days.includes(n)?'checked':'')+'<span>'+days7[n]+'</span></label>').join('')+'</div></div>'+
 field('Start time *',inp('from',from,'time','required'))+field('End time *',inp('to',to,'time','required'))+
 field('Creation date (demo)',inp('created',created,'date',t?'readonly':'required max="'+today+'"'))+
 field('Number of sessions *',inp('count','','number','min="1" required readonly'))+
 '<div class="wide note" id="course-plan" aria-live="polite"></div></div>';
 let terms=[];
 const f=openForm(t?'Edit course':'Create course',body,'Save',(v,fd,form)=>{
  const name=v.name.trim(),programName=v.programme.trim()||name,days=dayPicks(form),term=terms.find(q=>q.id===v.term);
  const errors=[];
  if(!brands.includes(v.brand))errors.push(['brand','Select a brand from the list.']);
  if(!facilities(v.brand).includes(v.centre))errors.push(['centre','Choose a centre belonging to this brand.']);
  if(!trainers.includes(v.trainer))errors.push(['trainer','Select a trainer from the list.']);
  if(!term)errors.push(['term',REQUIRED]);
  if(!t&&v.created>today)errors.push(['created','The creation date cannot be in the future.']);
  if(v.to<=v.from)errors.push(['to','End time must be after start time.']);
  if(!Number.isInteger(+v.capacity)||+v.capacity<1)errors.push(['capacity','Enter a whole number of 1 or more.']);
  if(form.elements.price.validity.badInput||v.price&&(+v.price<=0||form.elements.price.validity.stepMismatch))errors.push(['price','Enter a positive amount with up to two decimals.']);
  if(rooms().some(x=>x!==t&&x.centre===v.centre&&classTerm(x)?.id===v.term&&x.name.toLowerCase()===name.toLowerCase()))errors.push(['name','This class already exists for this centre and term.']);
  if(!showErrors(form,errors))return;
  const dates=plan(),time=v.from+'–'+v.to,price=v.price?+v.price:null;
  if(!dates.length)return fieldError(form,'count','No sessions remain. Choose another term or weekday.');
  if(locked&&members(t).some(r=>presentSeats(t,r.start)>+v.capacity))return fieldError(form,'capacity','Capacity cannot be lower than existing enrolment.');
  const next={name,programme:programName,description:v.description.trim(),brand:v.brand,centre:v.centre,trainer:v.trainer,time,days,capacity:+v.capacity,price,schedule:weekdays({days})+' · '+time};
  if(!legacy)Object.assign(next,{term,created:v.created,first:dates[0]});
  const before=t?{...t,programme:programme(t),brand:brandOf(t),price:roomFee(t),capacity:t.capacity||12,description:t.description??c.description,termLabel:termName(selected),model:c.model}:{};
  const diff=differences({name:'Class name',programme:'Programme',centre:'Centre',brand:'Brand',description:'Description',trainer:'Trainer',schedule:'Schedule',termLabel:'Term',model:'Price model',price:'Fee',capacity:'Capacity'},before,{...next,termLabel:termName(term),model:v.model});
  if(!diff)return nothingChanged();
  if(t&&locked&&(t.time!==time||String(t.days)!==String(days))){
   const effective=Academic.addDays(today,1);
   next.patterns=[...(t.patterns||[{from:'0001-01-01',days:t.days,time:t.time}]).filter(p=>p.from<effective),{from:effective,time,days}];
   next.first=t.first&&t.first<=today?t.first:dates[0]
  }
  const item=t?ownRoom(t):{id:uid(),course:uid(),custom:true};
  if(!t){
   db.rooms??=structuredClone(classes7);db.rooms.push(item);
   db.courses.push({id:item.course,name:programName,levels:[...levels],model:v.model,status:'Active',provider:'',description:next.description})
  }else if(t.custom)Object.assign(c,{name:programName,description:next.description,model:v.model});
  if(legacy&&price===roomFee(t)&&!Object.hasOwn(t,'price'))delete next.price;
  Object.assign(item,next);audit(item,t?'Edited':'Created',diff+' / Sessions · '+dates.length);
  if(!t){previousList=null;openedRoom=item.id;tab='overview';filters={};pageNo=1;sorted={i:-1,dir:1}}
  save()
 },true);
 const e=f.elements;
 e.findDay.oninput=()=>{
  const query=e.findDay.value.trim().toLowerCase();
  for(const el of f.querySelectorAll('.day-picks label')){
   const input=el.querySelector('input');
   el.hidden=!input.checked&&![el.textContent,days7[input.value]].some(x=>x.toLowerCase().includes(query))
  }
 };
 function plan(){
  const term=terms.find(q=>q.id===e.term.value),days=dayPicks(f);
  if(!term)return [];
  if(legacy){
   const last=[term.to,...Object.keys(db.registers).filter(k=>k.startsWith(t.id+':')).map(k=>k.split(':')[1])].sort().at(-1);
   return [...sessions(t,term.from,today<last?today:last),...planFor(term,today,days)]
  }
  if(locked)return [...sessions(t,t.first,today),...planFor(term,today,days)];
  return planFor(term,e.created.value,days)
 }
 function refresh(){
  const dates=plan();e.count.value=dates.length;
  const q=terms.find(t=>t.id===e.term.value);
  const hint=!q?'Select a centre and term.':!dayPicks(f).length?'Select weekdays to see the schedule.':!dates.length?'No sessions remain. Choose another term or weekday.':locked?'Schedule changes apply from tomorrow.':'Sessions start after the creation date and include the term end date.';
  $('#course-plan').innerHTML='<span>'+hint+'</span>'+(dates.length?'<div class="class-dates">'+dates.map(d=>'<span>'+date(d)+'</span>').join('')+'</div>':'')
 }
 function syncCentre(){
  terms=fixed&&selected?[selected]:availableTerms(e.centre.value);
  const selectedId=t&&terms.some(q=>q.id===selected?.id)?selected.id:terms.find(q=>q.to>e.created.value)?.id;
  e.term.innerHTML=opts([['',terms.length?'Choose':'No terms available'],...terms.map(q=>[q.id,termName(q)+' · '+date(q.from)+' – '+date(q.to)])],selectedId);
  e.price.previousElementSibling.textContent=feeTitle(e.model.value)+' ('+moneyCode({centre:e.centre.value})+')';refresh()
 }
 e.brand.oninput=()=>{if(fixed)return;e.centre.value='';e.centre.disabled=!brands.includes(e.brand.value);$('#options-centre').innerHTML=opts(facilities(e.brand.value));syncCentre()};
 e.centre.disabled=!brand;e.centre.oninput=syncCentre;
 e.created.oninput=()=>{if(!e.term.value)syncCentre()};
 f.addEventListener('input',ev=>{
  if(['days','term','created'].includes(ev.target.name))refresh();
  if(ev.target===e.model)e.price.previousElementSibling.textContent=feeTitle(e.model.value)+' ('+moneyCode({centre:e.centre.value})+')'
 });syncCentre()
}
