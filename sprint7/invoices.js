'use strict';
// BBA-209, Sprint 8. "Create enrichment fees" collects the children of one centre whose class is charged by month
// or by session, and saves one unconfirmed invoice per child. The other tabs are the screens of BBA-210/207/208.
const invoiceScreen=()=>page==='charges'&&!trainerName();
const canInvoice=()=>page==='charges'&&['hq','team','finance'].includes(role);
const FEE_TYPES=['Per month','Per session'],BILLED='Already invoiced',ON_LEAVE='Temporary withdrawal';
// Sample Fee Scheme (BBA-1171). A part month is prorated by the class days of that month, and days on
// temporary withdrawal are not charged (BBA-128 BR-005, BR-007 and BR-010, BBA-142 BR-020).
const SCHEME='<p class="muted"><span>A part month is charged by class day. Days on temporary withdrawal are not charged.</span> <span>Amounts exclude GST, discounts and subsidies.</span></p>';
// The sample run is always built from the starting data, so later changes to a class never rewrite it.
let sample;
function invoicesOf(data=db){
 if(data.invoices)return data.invoices;
 if(!sample){
  const first=createData();sample=[];
  for(const [name,centre,type,at,by] of [
   ['Enrichment November 2026',centreSG,'Per session','30/11/2026, 17:30:00','HQ Enrichment team'],
   ['Monthly clubs · November',centreSG,'Per month','30/11/2026, 17:42:00','HQ Enrichment team'],
   ['Enrichment KL · November',centreMY,'Per session','01/12/2026, 09:05:00','Finance'],
   ['Art Studio KL · November',centreMY,'Per month','01/12/2026, 09:12:00','Finance'],
   ['Enrichment November 2026',bukit,'Per session','01/12/2026, 10:20:00','Finance'],
   ['Agape enrichment · November','Agape Little Uni','Per session','02/12/2026, 14:15:00','HQ Admin']
  ]){const v={name,centre,type,from:'2026-11-01',to:'2026-11-30'};sample.push(...buildInvoices(feeLines(first,v,sample),v,sample.length+1,at,by))}
 }
 return sample
}
const invoicedLines=()=>invoicesOf().flatMap(x=>x.lines);
// One line for each enrolment and month. A day that is already on an invoice is never charged again.
function feeLines(data,{centre,from,to,type},existing=invoicesOf(data)){
 const billed=new Set(existing.flatMap(x=>x.lines.flatMap(l=>l.days.map(d=>l.ref+':'+d)))),lines=[];
 for(const r of data.students){
  const t=room(r.room,data);
  if(!t||t.centre!==centre||modelOf(t,data)!==type)continue;
  const lo=r.start>from?r.start:from,hi=[Enrichment7.stopInfo(r,t).last,classEnd(t),to].filter(Boolean).sort()[0];
  for(let first=lo.slice(0,7)+'-01';first<=hi;first=Academic.addDays(monthEnd(first.slice(0,7)),1)){
   const last=monthEnd(first.slice(0,7)),monthly=type==='Per month';
   // A monthly fee covers the class days up to the end date. A day moved from a holiday adds no extra fee.
   const scheduled=sessions({...t,closed:undefined},first,monthly&&t.endDate&&t.endDate<last?t.endDate:last);
   const dates=scheduled.filter(d=>lo<=d&&d<=hi);
   if(!dates.length)continue;
   const isBilled=d=>billed.has(r.id+':'+d),done=dates.filter(isBilled).length,leave=dates.filter(d=>!isBilled(d)&&pause(r,d)).length;
   const days=dates.filter(d=>!isBilled(d)&&!pause(r,d)),quantity=monthly?days.length/scheduled.length:days.length;
   const fee=defaultFee(t),quote=quoteFor(t,fee,first,type,pricedAs(t,kid(r.child)),bookOf(data)),unit=quote.amount;
   const reason=!days.length?(leave?ON_LEAVE:BILLED):unit==null?NO_PRICE:'';
   lines.push({ref:r.id,child:r.child,cls:t.name,room:t.id,brand:brandOf(t),centre,fee,feeName:quote.feeName||feeName(fee,bookOf(data)),model:type,month:first.slice(0,7),
    dates,days,leave,done,scheduled:scheduled.length,quantity,unit,quote,currency:moneyCode(t),amount:reason?null:roundMoney(unit*quantity),reason})
  }
 }
 return lines.sort((a,b)=>a.child.localeCompare(b.child)||a.month.localeCompare(b.month)||a.cls.localeCompare(b.cls))
}
const invoiceId=n=>'#'+String(n).padStart(4,'0');
function buildInvoices(lines,v,next,at,by){
 const good=lines.filter(x=>!x.reason);
 return distinct(good.map(x=>x.child)).map((child,i)=>{
  const own=good.filter(x=>x.child===child),amount=roundMoney(own.reduce((n,x)=>n+x.amount,0)),{currency:code,brand}=own[0];
  return {no:next+i,id:invoiceId(next+i),child,centre:v.centre,brand,name:v.name,from:v.from,to:v.to,type:v.type,lines:own,amount,currency:code,status:'Unconfirmed',at,by,
   log:[{at,by,action:'Created',info:'Fee name · '+v.name+' / '+currency(amount,code)}]}
 })
}
// Deleted invoices keep their number, and their days can be invoiced again (BBA-132 BR-011, BR-014).
const nextInvoice=()=>Math.max(0,...[...invoicesOf(),...(db.deletedInvoices||[])].map(x=>x.no))+1;
const invoiceHistory=()=>[...invoicesOf(),...(db.deletedInvoices||[])].filter(x=>match('brand',x.brand)&&match('centre',x.centre)).flatMap(x=>x.log.map(l=>({...l,what:x.id+' · '+x.child,cls:distinct(x.lines.map(y=>y.cls)).join(', '),centre:x.centre})));
const monthName=m=>new Date(m+'-01T00:00Z').toLocaleString('en',{month:'long',year:'numeric',timeZone:'UTC'});
const shown=n=>String(+n.toFixed(6));
const quantityCell=x=>x.reason?'—':shown(x.quantity)+(x.model==='Per month'&&x.days.length!==x.scheduled?'<small>'+x.days.length+' of '+x.scheduled+' class days</small>':'');
const lineNotes=x=>x.reason?pill(x.reason):[x.leave&&'<small>'+x.leave+' on leave, not charged</small>',x.done&&'<small>'+x.done+' already invoiced</small>'].filter(Boolean).join('')||'—';
const linesGrid=(lines,withChild)=>grid([...(withChild?['Child']:[]),'Class','Fee item','Month','Quantity','Unit price','Amount','Notes'],
 lines.map(x=>[...(withChild?[own(x.child)]:[]),own(x.cls),own(x.feeName),'<span>'+monthName(x.month)+'</span>',quantityCell(x),currency(x.unit,x.currency),currency(x.amount,x.currency),lineNotes(x)]));
const countText=(n,one,many)=>n+' '+(n===1?one:many);

function invoicePage(){
 act=invoiceAction;
 const all=invoicesOf(),classes=x=>distinct(x.lines.map(y=>y.cls));
 const rows=all.filter(x=>match('centre',x.centre)&&match('type',x.type)&&match('run',x.name)&&search([x.id,x.child,x.name,...classes(x)].join(' '))).sort((a,b)=>b.no-a.no);
 main.innerHTML=courseTabs()+title('Enrichment invoices','Learning · Enrichment',canInvoice()?primary('＋ Create enrichment fees','fees'):'')+
 '<div class="course-list">'+list('All invoices',['Invoice ID','Child','Centre','Fee name','Period','Type','Classes','Amount','Status','Created by','Created on','Actions'],rows.map(x=>[
  btn(x.id,'invoice',x.id,'link',RAW),own(x.child),own(x.centre),own(x.name),'<span data-order="'+x.from+'">'+date(x.from)+' – '+date(x.to)+'</span>',esc(x.type),classes(x).map(own).join('<br>'),
  '<span data-order="'+x.amount+'">'+currency(x.amount,x.currency)+'</span>',pill(x.status),...createdCells([{action:'Created',at:x.at,by:x.by}]),
  actionMenu(x.id+' '+x.child,x.id,[['View','invoice'],canInvoice()&&x.status==='Unconfirmed'&&['Delete','delete']])]),
  filter('centre',distinct(all.map(x=>x.centre)),'All centres')+filter('type',FEE_TYPES,'All types')+filter('run',distinct(all.map(x=>x.name)).map(n=>[n,n,1]),'All fee names'))+'</div>'
}
function invoiceAction(a,id){
 const x=invoicesOf().find(x=>x.id===id);
 if(a==='fees'&&canInvoice())return feesForm();
 if(a==='invoice'&&x)return invoiceView(x);
 if(a==='delete'&&x&&canInvoice()&&x.status==='Unconfirmed')return openForm('Delete invoice',facts([['Invoice ID',x.id],['Child',x.child],['Fee name',x.name],['Amount',currency(x.amount,x.currency)]])+note('Delete this invoice? These class days can then be invoiced again.',true),'Delete',()=>{
  const list=db.invoices??=structuredClone(invoicesOf()),i=list.findIndex(y=>y.id===id),[gone]=list.splice(i,1);
  audit(gone,'Deleted','Fee name · '+gone.name+' / '+currency(gone.amount,gone.currency));
  (db.deletedInvoices??=[]).push(gone);save('Invoice deleted.')
 })
}
function invoiceView(x){
 const mark=(l,d)=>markOf(db.registers[l.room+':'+d]?.marks,{id:l.ref,child:l.child},d)||NOT_MARKED;
 openForm('Invoice details',facts([['Invoice ID',x.id],['Child',x.child],['Centre',x.centre],['Fee name',x.name],['Period',date(x.from)+' – '+date(x.to)],['Type',x.type],['Status',x.status]])+
  '<h2>Fees</h2>'+linesGrid(x.lines)+'<p class="bill-total"><span>Total amount</span> <strong>'+currency(x.amount,x.currency)+'</strong></p>'+SCHEME+
  '<details><summary>Class days</summary>'+note('Attendance is for reference only. Fees use scheduled sessions.')+grid(['Date','Class','Attendance','Charged'],x.lines.flatMap(l=>l.dates.map(d=>[date(d),own(l.cls),pill(mark(l,d)),l.days.includes(d)?'Yes':'No'])))+'</details>'+historyBox(x),'',null,true)
}
function feesForm(){
 const f=openForm('Create enrichment fees','<div class="two">'+
  field('Fee name *',inp('name','','text','required maxlength="150"'))+
  lookupField('Centre *','centre',Enrichment7.centres.map(c=>c.name),'','required')+
  field('From *',inp('from','','date','required'))+field('To *',inp('to','','date','required'))+
  field('Type *',sel('type',[['','Choose'],...FEE_TYPES],'','required'))+'</div><section id="fee-children" aria-live="polite"></section>','Create',v=>{
   const lines=collect(),made=buildInvoices(lines,{...v,name:v.name.trim()},nextInvoice(),now(),roleName());
   if(!made.length)return fail('No child can be invoiced for these details.');
   const skipped=skippedOf(lines,made);
   db.invoices??=structuredClone(invoicesOf());db.invoices.push(...made);
   filters={};pageNo=1;sorted={i:-1,dir:1};
   save(countText(made.length,'invoice','invoices')+' created.'+(skipped?' '+countText(skipped,'child','children')+' skipped.':''))
  },true);
 const e=f.elements,box=f.querySelector('#fee-children');
 const values=()=>({centre:e.centre.value,from:e.from.value,to:e.to.value,type:e.type.value});
 const collect=()=>feeLines(db,values());
 const skippedOf=(lines,made)=>distinct(lines.map(x=>x.child)).filter(c=>!made.some(x=>x.child===c)).length;
 f.checks=()=>{
  const v=values(),out=[];
  if(v.centre&&!Enrichment7.centres.some(c=>c.name===v.centre))out.push(['centre','Choose a value from the list.']);
  if(v.from&&v.to&&v.to<v.from)out.push(['to',END_BEFORE]);
  return out
 };
 // The children who will get an invoice, and the ones who will not with the reason (BBA-129 BR-010).
 function refresh(){
  const v=values(),ready=v.centre&&v.from&&v.to&&v.type&&!f.checks().length;
  if(!ready){box.innerHTML=note('Fill in the centre, period and type to see the children.');return}
  const lines=collect(),made=buildInvoices(lines,{...v,name:''},1,'',''),skipped=skippedOf(lines,made);
  box.innerHTML='<div class="bar"><h2 class="grow"><span>Children</span> ('+made.length+')</h2>'+(skipped?'<span>'+countText(skipped,'child','children')+' skipped.</span>':'')+
   '<span class="bill-total"><span>Total amount</span> <strong>'+totals(made)+'</strong></span></div>'+
   (lines.length?linesGrid(lines,true)+SCHEME:note('No child is enrolled in a class with this type in the period.'))
 }
 for(const n of ['centre','from','to','type'])e[n].addEventListener('input',refresh);
 refresh()
}
