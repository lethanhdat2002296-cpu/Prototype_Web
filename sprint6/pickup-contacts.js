// Contact picker of the Relationship form (FRS-S6-05 BR-019, CRUD Contact 0.1).
// The list is the Contacts screen (crm-data.js) plus people already on pickup or guardian
// records. One ID number is one Contact; the check covers every centre.
'use strict';
const contactKey=v=>String(v||'').toUpperCase().replace(/[\s-]/g,'');
function contactDirectory(db,crm){
  const list=new Map();
  const put=(key,c,centre)=>{
    const seen=list.get(key);
    if(!seen){list.set(key,{...c,key,centres:centre?[centre]:[...c.centres]});return}
    if(centre&&!seen.centres.includes(centre))seen.centres.push(centre);
    for(const k of ['idNo','idType','phone','photo'])seen[k]||=c[k];
    if(!seen.crmId&&c.createdAt<seen.createdAt)Object.assign(seen,{code:c.code,createdAt:c.createdAt,source:c.source});
  };
  for(const c of crm.contacts)put(contactKey(c.idNumber)||c.id,{crmId:c.id,code:c.id,email:c.email,dob:c.dob,occupation:c.occupation,gender:c.gender,source:c.source,createdAt:c.createdAt,name:c.fullName,idType:c.idType,idNo:c.idNumber,phone:c.phone,photo:c.photo||'',centres:c.centres});
  const people=[...db.requests].sort((a,b)=>b.submittedAt.localeCompare(a.submittedAt)).concat(Object.values(db.guardians||{}));
  for(const p of people){
    const centre=childOf(p.child)?.centre;
    if(centre&&p.idNo)put(contactKey(p.idNo),{name:p.name,idType:p.idType,idNo:p.idNo,phone:p.phone,photo:p.photo||'',
      code:/^r\d+$/.test(p.id||'')?'C-'+(2000+Number(p.id.slice(1))):'',createdAt:p.submittedAt||'',source:p.source||'Parents App'},centre);
  }
  return [...list.values()].sort((a,b)=>a.name.localeCompare(b.name));
}
// Children of a contact, joined by ID number and never by name. Used by the Contacts screen.
function contactChildren(db,contact){
  const key=contactKey(contact.idNo),found=new Map();
  if(!key)return [];
  const add=(p,status,guardian)=>{
    const child=childOf(p.child);
    if(child&&contactKey(p.idNo)===key&&!found.has(child.id))found.set(child.id,{child,relation:p.relation,status,type:guardian?'Parent/guardian':relationTypeFor(p)});
  };
  for(const r of db.requests)if(pickupActive(r))add(r,r.status,(familyPickupLinks[r.child]||[]).includes(r.id)||(r.contactId||'').startsWith('guardian-'));
  for(const g of Object.values(db.guardians||{}))add(g,'No approval required',true);
  return [...found.values()];
}
// ID numbers already in the child's relationships. These people are not added twice.
const linkedContacts=(db,people)=>new Set(people.map(p=>contactKey(p.request?.idNo||p.idNo||db.requests.find(r=>r.id===p.linked)?.idNo)).filter(Boolean));
function createContact(crm,fields,centre,at){
  const c={id:'C-'+crm.next.C++,fullName:fields.name,phone:normPhone(fields.phone),email:'',idType:fields.idType,idNumber:fields.idNo,photo:fields.photo,centres:[centre],createdAt:at,source:'Child record'};
  crm.contacts.unshift(c);
  return c;
}
// Choosing a contact never overwrites its details. It only fills blanks and shares the centre.
function useContact(crm,person,fields,centre){
  const c=person.crmId&&crm.contacts.find(x=>x.id===person.crmId);
  if(!c)return;
  if(!c.centres.includes(centre))c.centres.push(centre);
  if(!c.idNumber)Object.assign(c,{idType:fields.idType,idNumber:fields.idNo});
  c.phone||=normPhone(fields.phone);
  c.photo||=fields.photo;
}
// Personal details are shared, so an edit reaches the contact and its other children.
function syncContact(db,crm,request,before,fields,by){
  const key=contactKey(before.idNo),same=p=>contactKey(p.idNo)===key;
  const {name,idType,idNo,phone,photo}=fields;
  const c=crm.contacts.find(x=>key&&contactKey(x.idNumber)===key);
  if(c)Object.assign(c,{fullName:name,idType,idNumber:idNo,phone:normPhone(phone),photo});
  for(const g of Object.values(db.guardians||{}))if(key&&same(g))Object.assign(g,{name,idType,idNo,phone,photo});
  for(const r of db.requests)if(key&&r!==request&&pickupActive(r)&&same(r)){
    Object.assign(r,{name,idType,idNo,phone,photo});
    recordPickup(db,r,'Edited',by,false,'Shared contact updated');
  }
}

// ---- Form ----------------------------------------------------------------
const contactErr=k=>'<small class="error" data-err="'+k+'"></small>';
const contactLine=c=>[c.idNo&&(c.idType||'ID')+' '+masked(c.idNo),c.phone].filter(Boolean).map(esc).join(' · ');
function contactField(){
  return '<div class="field ct-field"><label for="ct-search">Contact *</label><div class="ct-pick">'+
    '<input id="ct-search" type="text" role="combobox" aria-expanded="false" aria-controls="ct-list" aria-autocomplete="list" autocomplete="off" maxlength="90" placeholder="Search by name, phone or ID">'+
    '<div class="ct-panel" hidden><div id="ct-list" role="listbox" aria-label="Contacts"></div><button type="button" class="ct-new" data-contact-new>＋ Create new contact</button></div></div>'+
    contactErr('contact')+'</div><div class="ct-part"></div>';
}
const contactPhoto=()=>'<div class="pu-upload"><div id="pu-preview">'+pickupPhoto({})+'</div><div><strong>Face photo (optional)</strong><div class="pu-files"><label>Choose photo<input hidden type="file" accept="image/*" data-photo></label></div>'+contactErr('photo')+'</div></div>';
const contactInput=(k,label,placeholder,type='text',value='')=>'<label class="field"><span>'+label+'</span><input name="'+k+'" type="'+type+'" value="'+esc(value)+'" placeholder="'+placeholder+'" autocomplete="off" maxlength="90">'+contactErr(k)+'</label>';
// person: a directory entry, 'new' (name = first value) or null while nothing is chosen.
function showContact(form,person,centre='',name=''){
  const my=centre==='Small Wonder Kuala Lumpur',part=form.querySelector('.ct-part');
  const idInput=()=>contactInput('idNo',my?'MyKad *':'NRIC / FIN *',my?'900101-01-1234':'S1234567A','password');
  const phoneInput=()=>contactInput('phone','Phone *',my?'+60 12 345 6789':'+65 9123 4567','tel');
  form.photo='';form.loading=null;form.person=person;
  form.dataset.contact=!person?'none':person==='new'?'new':'existing';
  form.querySelector('[data-err=contact]').textContent='';
  const box=form.querySelector('.ct-pick'),search=form.querySelector('#ct-search');
  search.value=!person?'':person==='new'?'':person.name;
  search.readOnly=!!person;
  search.placeholder=person==='new'?'New contact':'Search by name, phone or ID';
  box.querySelector('.ct-clear')?.remove();
  if(person)box.insertAdjacentHTML('beforeend','<button type="button" class="ct-clear" data-contact-clear aria-label="Change contact">×</button>');
  if(!person)part.innerHTML='';
  else if(person==='new')part.innerHTML=contactInput('name','Full name *','Full name','text',name)+idInput()+phoneInput()+contactPhoto();
  else{
    const share=!person.centres.includes(centre);
    part.innerHTML='<div class="ct-card"><span id="pu-preview">'+pickupPhoto(person)+'</span><div><strong data-no-i18n>'+esc(person.name)+'</strong><small data-no-i18n>'+contactLine(person)+'</small>'+contactErr('photo')+'</div>'+
      (person.photo?'':'<div class="pu-files"><label>Choose photo<input hidden type="file" accept="image/*" data-photo></label></div>')+'</div>'+
      '<input type="hidden" name="name" value="'+esc(person.name)+'">'+
      (person.idNo?'<input type="hidden" name="idNo" value="">':idInput())+
      (person.phone?'<input type="hidden" name="phone" value="'+esc(person.phone)+'">':phoneInput())+
      (person.idNo?contactErr('idNo'):'')+(person.phone?contactErr('phone'):'')+
      (share?'<p class="ct-note"><span>This contact belongs to:</span> <span data-no-i18n>'+esc(person.centres.join(', '))+'</span>. <span>Saving also shares it with this child’s centre.</span></p>':'');
  }
}
function showDuplicate(form,person,linked){
  form.querySelector('.ct-dup')?.remove();
  form.querySelector('.ct-part').insertAdjacentHTML('beforeend','<div class="ct-dup" role="alert"><p>'+(linked?'This contact is already in the child’s relationships. Use Add pickup role on that row.':'A contact with this ID number already exists.')+'</p><div class="ct-card">'+pickupPhoto(person)+'<div><strong data-no-i18n>'+esc(person.name)+'</strong><small data-no-i18n>'+contactLine(person)+'</small><small data-no-i18n>'+esc(person.centres.join(', '))+'</small></div>'+(linked?'':'<button type="button" class="btn" data-contact-use>Use this contact</button>')+'</div></div>');
  form.querySelector('.ct-dup').scrollIntoView({block:'nearest'});
}
// Binds the picker of one open dialog. source() returns the current directory and linked IDs.
function bindContactPicker(form,centre,source,signal){
  const search=form.querySelector('#ct-search'),panel=form.querySelector('.ct-panel'),list=form.querySelector('#ct-list');
  let shown=[],at=-1;
  const place=()=>{
    const r=search.getBoundingClientRect(),h=panel.offsetHeight,below=innerHeight-r.bottom-10;
    Object.assign(panel.style,{left:r.left+'px',width:r.width+'px',top:(below>=h||below>=r.top?r.bottom+4:Math.max(6,r.top-h-4))+'px'});
  };
  const close=()=>{panel.hidden=true;search.setAttribute('aria-expanded','false');search.removeAttribute('aria-activedescendant');at=-1};
  const draw=()=>{
    const {people,linked}=source(),q=norm(search.value),digits=contactKey(search.value);
    shown=people.filter(p=>p.centres.includes(centre)&&(!q||norm(p.name).includes(q)||(digits.length>2&&(contactKey(p.idNo).includes(digits)||normPhone(p.phone).includes(digits)))));
    list.innerHTML=shown.map((p,i)=>{
      const off=p.idNo&&linked.has(contactKey(p.idNo));
      return '<button type="button" role="option" id="ct-o'+i+'" aria-selected="false" data-contact-at="'+i+'"'+(off?' disabled':'')+'>'+pickupPhoto(p)+'<span><strong data-no-i18n>'+esc(p.name)+'</strong><small data-no-i18n>'+contactLine(p)+'</small></span>'+(off?'<em>Already added</em>':'')+'</button>';
    }).join('')||'<p class="empty">No matching contact.</p>';
  };
  const open=()=>{if(search.readOnly)return;draw();panel.hidden=false;search.setAttribute('aria-expanded','true');place()};
  const choose=p=>{const name=p==='new'?search.value.trim():'';close();showContact(form,p,centre,/\d/.test(name)?'':name);
    (form.querySelector('.ct-part input:not([type=hidden]):not([hidden])')||form.elements.relationshipType).focus()};
  search.addEventListener('focus',open);search.addEventListener('click',open);search.addEventListener('input',()=>{at=-1;open()});
  search.addEventListener('keydown',e=>{
    if(search.readOnly)return;
    const options=[...list.querySelectorAll('[role=option]:not(:disabled)'),panel.querySelector('.ct-new')];
    if(['ArrowDown','ArrowUp'].includes(e.key)){
      e.preventDefault();if(panel.hidden)return open();
      at=(at+(e.key==='ArrowDown'?1:-1)+options.length)%options.length;
      panel.querySelectorAll('.at').forEach(x=>{x.classList.remove('at');x.setAttribute('aria-selected','false')});
      options[at].classList.add('at');options[at].id||='ct-new';
      if(options[at].matches('[role=option]'))options[at].setAttribute('aria-selected','true');
      search.setAttribute('aria-activedescendant',options[at].id);options[at].scrollIntoView({block:'nearest'});
    }else if(e.key==='Enter'){e.preventDefault();if(!panel.hidden&&at>=0)options[at].click()}
  });
  form.addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden){e.stopPropagation();e.preventDefault();close();search.focus();close()}});
  form.addEventListener('focusout',e=>{if(e.relatedTarget&&!e.relatedTarget.closest('.ct-pick'))close()});
  form.addEventListener('click',e=>{
    const t=e.target;
    if(t.closest('[data-contact-new]'))choose('new');
    else if(t.closest('[data-contact-at]'))choose(shown[t.closest('[data-contact-at]').dataset.contactAt]);
    else if(t.closest('[data-contact-clear]')){showContact(form,null);search.focus()}
    else if(t.closest('[data-contact-use]')&&form.duplicate)choose(form.duplicate);
  });
  document.addEventListener('mousedown',e=>{if(!panel.hidden&&!e.target.closest('.ct-pick'))close()},{signal});
  document.addEventListener('scroll',e=>{if(form.isConnected&&!panel.hidden&&!panel.contains(e.target))place()},{signal,capture:true});
  window.addEventListener('resize',()=>{if(form.isConnected&&!panel.hidden)place()},{signal});
  showContact(form,null);
}
