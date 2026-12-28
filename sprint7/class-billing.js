'use strict';
// BBA-209. The course screens of BBA-210/207/208 with one more tab: the charges of the open class.
const billingScreen=()=>page==='charges'&&!trainerName();
const CHARGE_STATES=['To review','Needs attention','Sent'];
function periodsFor(t){
 syncBillingPeriods();
 if(courseFor(t.course).model==='Per term')return periods.filter(p=>p.term&&(t.term?p.from===t.term.from&&p.to===t.term.to:p.id==='T4'));
 const from=t.first||'2026-09-01',to=t.closed||(courseFor(t.course).model==='Per month'&&t.endDate)||t.lastSession||t.term?.to||today;
 return periods.filter(p=>!p.term&&p.from<=to&&p.to>=from).sort((a,b)=>b.from.localeCompare(a.from))
}
const classCharges=(t,p)=>charges(db,p).filter(x=>members(t).some(r=>r.id===x.ref));
const hasCharges=(t,p)=>periodsFor(t).some(q=>q.id===p)&&classCharges(t,p).some(x=>role!=='finance'||x.status==='Sent');
const billingFilter=()=>filter('bill',(syncBillingPeriods(),periods).filter(p=>isClosed(p.id)).map(p=>[p.id,p.label]),'All billing periods');
const currentPeriod=t=>{const all=periodsFor(t);return all.find(p=>p.id===filters.period)||all.find(p=>isClosed(p.id))||all.at(-1)};
// Before the period ends the same calculation is shown as an estimate.
function chargeRows(t,p){
 const closed=isClosed(p.id);
 return classCharges(t,p.id).map(x=>closed||x.status==='Sent'?x:{...x,status:'Estimate'}).filter(x=>role!=='finance'||x.status==='Sent')
}
const quantityOf=x=>x.quantity??(x.model==='Per session'?x.days.length:1);
const shown=n=>String(+n.toFixed(6));
const datesOf=x=>x.dates||x.days;
const calculation=x=>x.reason?'—':(x.model==='Per session'?x.days.length+' × ':quantityOf(x)===1?'1 × ':x.days.length+' ÷ '+x.scheduled+' × ')+currency(x.unit,x.currency);
function billingTab(t){
 const p=currentPeriod(t);
 if(!p)return note('No billing period for this class yet.');
 const model=courseFor(t.course).model,ratio=['Per month','Per term'].includes(model),closed=isClosed(p.id),edit=canManage()&&closed;
 const all=chargeRows(t,p),rows=all.filter(x=>search(x.child)&&match('status',x.status));
 return '<div class="bar"><h2 class="grow">'+esc(p.label)+'</h2><span class="bill-total"><span>Total amount</span> <strong>'+totals(rows)+'</strong></span>'+(edit?primary('Send to invoicing','send','','hidden'):'')+'</div>'+
 (closed?'':note('This is an estimate. Charges are created on the last day of the period.'))+
 list('Charges',[edit?inp('pickAll','1','checkbox','aria-label="Select all"'):'','Child','Sessions charged','Sessions attended',...(ratio?['Quantity']:[]),'Unit price','Amount','Status','Actions'],rows.map(x=>{
  const r=members(t).find(r=>r.id===x.ref),leave=datesOf(x).length-x.days.length;
  return [edit&&x.status==='To review'?inp('pick',x.key,'checkbox','aria-label="'+esc(x.child)+'"'):'',
   btn(x.child,'charge',x.key,'link',RAW)+'<small>'+date(r.start)+(stopInfo(r).last?' – '+date(stopInfo(r).last):'')+'</small>',
   x.days.length+(leave?'<small>'+leave+' on leave, not charged</small>':''),x.marks.filter(attended).length,
   ...(ratio?[(x.reason?'—':shown(quantityOf(x)))+(x.scheduled&&x.scheduled!==x.days.length?'<small>'+x.days.length+' of '+x.scheduled+' class days</small>':'')]:[]),
   currency(x.unit,x.currency),currency(x.amount,x.currency),pill(x.status)+(x.reason?'<small>'+esc(x.reason)+'</small>':''),
   actionMenu(x.child,x.key,[['View','charge'],x.reason&&(x.reason===NO_PRICE&&bookOf()[x.fee]?['View fee item','feeItem']:['View enrolment','enrolment'])])]
 }),sel('period',periodsFor(t).map(x=>[x.id,x.label]),p.id,'aria-label="Period" data-filter')+filter('status',closed?CHARGE_STATES:['Estimate'],'All statuses'))+
 '<p class="muted">'+schemeLine(t)+'</p>'+
 (canManage()&&!closed?demo(btn('Simulate period end','periodEnd')):'')
}
const schemeLine=t=>{const s=feeScheme(t);return '<span>Fee scheme applied</span> · <span '+RAW+'>'+esc(s.name+' · '+s.version)+'</span> · <span>'+s.method+'</span> · <span>'+s.leave+'</span>. <span>Amounts exclude GST, discounts and subsidies.</span>'};
function chargeDetails(t,p,x){
 const r=members(t).find(r=>r.id===x.ref),end=[stopInfo(r).last,p.to].filter(Boolean).sort()[0],s=feeScheme(t),session=x.model==='Per session';
 openForm('Charge details',facts([['Child',x.child],['Centre',x.centre],['Class',x.cls],['Billing period',date(p.from)+' – '+date(p.to)],['Chargeable period',date([r.start,p.from].sort().at(-1))+' – '+date(end)],
  ['Fee item',x.feeName||x.fee],['Price model',x.model],['Price date',date(x.quote?.asOf||p.from)],['Price source',x.quote?.scope],['Unit price',currency(x.unit,x.currency)]])+
  '<div class="kv"><span>Fee scheme applied</span><strong><span '+RAW+'>'+esc(s.name+' · '+s.version)+'</span> · <span>'+s.method+'</span></strong></div>'+
  facts([[session?'Sessions charged':'Class days charged',x.days.length+(session?'':' / '+(x.scheduled??x.days.length))],['Quantity',x.reason?'':shown(quantityOf(x))],['Calculation',calculation(x)],['Amount',currency(x.amount,x.currency)],['Status',x.status]])+
  (x.reason?'<div class="note warn"><span>'+esc(x.reason)+'</span> '+(x.reason===NO_PRICE&&bookOf()[x.fee]?btn('View fee item','feeItem',x.key,'link'):btn('View enrolment','enrolment',x.key,'link'))+'</div>':'')+
  note('Attendance is for reference only. Charges use scheduled sessions.')+
  grid(['Date','Attendance','Charged',...(session?['Amount']:[])],datesOf(x).map((d,j)=>{
   const on=x.days.includes(d);
   return [date(d)+(holidayOn(d,x.centre)?' '+pill('Public holiday'):''),pill(x.marks[j]),on?'Yes':'No',...(session?[on&&!x.reason?currency(x.unit,x.currency):'—']:[])]
  }))+historyBox(x))
}
function bindBilling(t){
 const p=currentPeriod(t);if(!p)return;
 const rows=chargeRows(t,p),edit=canManage()&&isClosed(p.id);
 const picks=()=>$$('[name=pick]:checked').map(el=>rows.find(r=>r.key===el.value));
 const sync=()=>{const n=picks().length,count=$$('[name=pick]').length,all=$('[name=pickAll]');if(!all)return;all.checked=!!count&&n===count;all.indeterminate=n>0&&n<count;all.disabled=!count;$('[data-act=send]').hidden=!n};
 main.onchange=e=>{if(e.target.name==='pickAll')$$('[name=pick]').forEach(el=>el.checked=e.target.checked);sync()};sync();
 act=(a,id)=>{
  const x=rows.find(x=>x.key===id);
  if(a==='periodEnd'){
   if(!canManage()||isClosed(p.id))return;
   (db.closedPeriods??=[]).push(p.id);
   notify('charges',['hq','team'],'Enrichment charges created',p.label+' · '+countOf(charges(db,p.id)),p.id);return save('Period closed.')
  }
  if(a==='enrolment'&&x){closeAll();tab='students';filters={};render();return learningAction('student',x.ref)}
  if(a==='feeItem'&&x&&bookOf()[x.fee]){
   const item=bookOf()[x.fee],prices=item.prices.filter(q=>q.country===Enrichment7.country[x.centre]&&q.brand===x.brand&&(!q.centre||q.centre===x.centre));
   return (modal.open?ask:openForm)('Fee item',facts([['Fee item',item.code+' · '+(x.feeName||x.fee)],['Centre',x.centre],['Price date',date(p.from)]])+
    grid(['Scope','Level','From','To','Unit price'],prices.map(q=>[own(q.centre||q.brand),q.level||'—',date(q.from),date(q.to),currency(q.amount,x.currency)]))+
    note('Check the price dates and applicable criteria in the price book.',true),'')
  }
  if(a==='charge'&&x)return chargeDetails(t,p,x);
  if(a==='send'){
   const chosen=picks();if(!edit||!chosen.length)return;
   return openForm('Send to invoicing',facts([['Class',t.name],['Period',p.label],['Children',String(new Set(chosen.map(r=>r.child)).size)],['Charges',String(chosen.length)],['Total',totals(chosen)]])+grid(['Child','Calculation','Amount'],chosen.map(r=>[own(r.child),calculation(r),currency(r.amount,r.currency)])),'Confirm',()=>sendCharges(chosen,p.id,p.label))
  }
  learningAction(a,id)
 }
}
