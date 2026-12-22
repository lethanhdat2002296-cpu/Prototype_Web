'use strict';
// Who receives the invoices of a child: the parent or a company.
const BILL_TO_KEY='s6-child-bill-to';
// Sample companies; each centre picks from the companies of its own country.
const BILL_COMPANIES=[
  {id:'sg-1',country:'SG',name:'ABC Technology Pte Ltd',reg:'201900001A',email:'accounts@abc-technology.example',address:'10 Sample Road, #05-01, Singapore 000010'},
  {id:'sg-2',country:'SG',name:'Sunrise Logistics Pte Ltd',reg:'201500002B',email:'finance@sunrise-logistics.example',address:'22 Sample Avenue, #02-08, Singapore 000022'},
  {id:'sg-3',country:'SG',name:'Greenfield Consulting Pte Ltd',reg:'202100003C',email:'billing@greenfield.example',address:'35 Sample Street, #11-03, Singapore 000035'},
  {id:'my-1',country:'MY',name:'Maju Engineering Sdn Bhd',reg:'201901000001',email:'akaun@maju-engineering.example',address:'8 Jalan Contoh, 50000 Kuala Lumpur'},
  {id:'my-2',country:'MY',name:'Harmoni Trading Sdn Bhd',reg:'202001000002',email:'finance@harmoni.example',address:'15 Jalan Sampel, 50000 Kuala Lumpur'}
];
const billCompanies=country=>BILL_COMPANIES.filter(x=>x.country===country);
const billToOf=(saved,id)=>saved[id]||{type:'Parent',company:''};
const canEditBillTo=()=>canEditChild()||role==='hqfinance';

const billCompanyFields=[['Registration number','reg'],['Billing email','email'],['Billing address','address']];
// The company is listed only when it receives the invoices; for Parent there is nothing more to show.
function billToSection(c){
  const value=billToOf(store(BILL_TO_KEY,{}),c.id),company=BILL_COMPANIES.find(x=>x.id===value.company);
  const cols=[['Recipient','<strong>'+value.type+'</strong>'],...(company?[['Company name','<strong data-no-i18n>'+esc(company.name)+'</strong>'],
    ...billCompanyFields.map(([label,key])=>[label,'<span data-no-i18n>'+esc(company[key])+'</span>'])]:[])];
  return '<section class="panel bill-to"><div class="panel-head"><h2>Bill to</h2>'+(canEditBillTo()?btn('Edit','edit-bill-to','','small',' aria-label="Edit bill to"'):'')+'</div>'+
    '<div class="scroll"><table><thead><tr>'+cols.map(x=>'<th>'+x[0]+'</th>').join('')+'</tr></thead><tbody><tr>'+cols.map(x=>'<td>'+x[1]+'</td>').join('')+'</tr></tbody></table></div></section>';
}
function editBillTo(){
  const c=child();
  if(!canEditBillTo()||!FINANCE[c.finance])return;
  const before=billToOf(store(BILL_TO_KEY,{}),c.id),list=billCompanies(c.country);
  editor.innerHTML='<form class="dialog narrow"><div class="dialog-head"><h2 id="editor-title">Edit bill to</h2><button type="button" data-cancel class="dialog-close" aria-label="Close">×</button></div>'+
    '<div class="dialog-body"><fieldset class="bill-type"><legend>Bill to</legend>'+['Parent','Company'].map(t=>
      '<label><input type="radio" name="type" value="'+t+'"'+(t===before.type?' checked':'')+'> <span>'+t+'</span></label>').join('')+'</fieldset>'+
    '<div class="bill-company"><label class="field"><span><span>Company</span> <b>*</b></span><select name="company"><option value="">Select company</option>'+
      list.map(x=>'<option value="'+x.id+'"'+(x.id===before.company?' selected':'')+' data-no-i18n>'+esc(x.name)+'</option>').join('')+'</select></label><dl class="kv"></dl></div>'+
    '<div class="ch-error" role="alert"></div></div><div class="dialog-foot">'+btn('Cancel','cancel','','quiet',' data-cancel')+'<button type="submit" class="btn primary">Save changes</button></div></form>';
  const form=editor.querySelector('form'),select=form.elements.company,error=form.querySelector('.ch-error');
  const current=()=>({type:form.elements.type.value,company:form.elements.type.value==='Company'?select.value:''});
  const changed=()=>{const now=current();return now.type!==before.type||now.company!==before.company};
  const show=()=>{
    const now=current(),company=list.find(x=>x.id===now.company);
    const box=form.querySelector('.bill-company');box.hidden=now.type!=='Company';
    box.querySelector('dl').innerHTML=company?billCompanyFields.map(([label,key])=>'<dt>'+label+'</dt><dd data-no-i18n>'+esc(company[key])+'</dd>').join(''):'';
  };
  guardCancel(form,changed);
  form.oninput=()=>{error.textContent='';select.setCustomValidity('');show()};
  form.onsubmit=e=>{
    e.preventDefault();
    if(!canEditBillTo()||child()!==c)return;
    const next=current();
    if(next.type==='Company'&&!next.company){
      select.setCustomValidity(document.documentElement.lang==='vi'?'Vui lòng chọn công ty.':'Select a company.');select.reportValidity();return;
    }
    if(!changed()){editor.close();return}
    const saved=store(BILL_TO_KEY,{}),latest=billToOf(saved,c.id);
    if(latest.type!==before.type||latest.company!==before.company){error.textContent='This record has changed. Please try again.';return}
    saved[c.id]=next;
    try{localStorage.setItem(BILL_TO_KEY,JSON.stringify(saved))}catch{error.textContent='Could not save changes.';return}
    const label=v=>v.type+(v.company?' · '+BILL_COMPANIES.find(x=>x.id===v.company).name:'');
    auditChild(c.id,'Edit bill to',[label(before)+' → '+label(next)]);
    editor.close();render();$('[data-action=edit-bill-to]')?.focus();toast('Changes saved.');
  };
  show();editor.showModal();
}
