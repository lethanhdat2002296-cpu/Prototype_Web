// Shared by SMS and the bundled Parents App prototype.
const pickupActive=r=>r && ['Pending','Approved'].includes(r.status) &&
  (r.relationshipType!=='Parent/guardian'||!Array.isArray(r.roles)||r.roles.includes('Pickup'));
const pickupSource=h=>h.source || (h.by.startsWith('Parent ·')?'Parents App':'SMS web');
const masked=v=>'••••'+v.slice(-4);
const pickupPhoto=(r,big=false)=>r.photo?'<img alt="'+esc(r.name)+'" class="pu-photo '+(big?'large':'')+'" src="'+esc(r.photo)+'">':'<span class="pu-none">No photo</span>';
function recordPickup(data,r,action,by,app=false,reason=''){
  const at=new Date().toISOString(),source=app?'Parents App':'SMS web';
  data.history.unshift({req:r.id,action,by,at,source,reason});
  const result=['Approved','Rejected','Removal requested'].includes(action);
  if(app||result){
    const recipient=result?'parent':'centre',channel=result?'Push + in-app':'In-app';
    (data.alerts??=[]).unshift({req:r.id,action,at,reason,recipient,channel});
  }
}
function requestRemoval(data,r,by){
  if(!pickupActive(r)||r.removal)return false;
  r.removal={by,at:new Date().toISOString(),id:crypto.randomUUID()};
  recordPickup(data,r,'Removal requested',by);
  return true;
}
function respondRemoval(data,r,token,by,confirm){
  if(!pickupActive(r)||!token||r.removal?.id!==token)return false;
  r.lastRemoval={...r.removal,confirmed:confirm,answeredAt:new Date().toISOString(),answeredBy:by};
  delete r.removal;
  if(confirm)Object.assign(r,{status:'Removed',removedBy:by,removedAt:r.lastRemoval.answeredAt});
  recordPickup(data,r,confirm?'Removal confirmed':'Removal declined',by,true);
  return true;
}
function commitPickup(data){
  try{localStorage.setItem(PICKUP_KEY,JSON.stringify(data));return true}
  catch{alert('Unable to save. Check available browser storage.');return false}
}
const relationOptions={
  'Parent/guardian':['Mother','Father','Legal Guardian','MSF Foster Parent','Head','Children Home','Any Other Caregiver'],
  'Authorised pickup':['Grandparent','Sibling','Uncle','Aunt','Cousin','Helper','Others']
};
const guardianRoles=['Primary contact','Emergency contact','Billing contact','Pickup'];
function relationTypeFor(r){
  return r.relationshipType||(!r.relation?'':relationOptions['Parent/guardian'].includes(r.relation)||['Parent','Guardian'].includes(r.relation)?'Parent/guardian':'Authorised pickup');
}
function typeFields(type,r={}){
  const parent=type==='Parent/guardian',roles=r.roles||['Emergency contact','Pickup'];
  const rel=({Grandfather:'Grandparent',Grandmother:'Grandparent','Domestic helper':'Helper','Older sibling (18+)':'Sibling',Other:'Others',Guardian:'Legal Guardian'})[r.relation]||r.relation;
  const choices=(relationOptions[type]||[]).map(v=>'<option value="'+esc(v)+'" '+(v===rel?'selected':'')+'>'+esc(v)+'</option>').join('');
  return '<label class="field"><span>Relationship *</span><select name="relation" '+(type?'':'disabled')+'><option value="">Select relationship</option>'+choices+'</select><small class="error" data-err="relation"></small></label>'+
    (parent?'<fieldset class="guardian-roles"><legend>Roles</legend>'+guardianRoles.map(v=>'<label><input type="checkbox" name="guardianRole" value="'+v+'" '+(roles.includes(v)?'checked ':'')+(v==='Pickup'&&(r.id||r.contactId)?'disabled':'')+'><span>'+v+'</span></label>').join('')+'</fieldset>':'');
}
document.addEventListener('change',e=>{
  if(!e.target.matches('#staff-pickup [name=relationshipType]'))return;
  const form=e.target.form;
  form.querySelector('.type-fields').innerHTML=typeFields(e.target.value,form.dataset.assign?{contactId:form.dataset.assign}:{});
  form.querySelector('[data-err=relationshipType]').textContent='';
});
function pickupFields(kids,r={},app=false,locked=false,picker=false){
  const field=(k,label,html)=>'<label class="field"><span>'+label+'</span>'+html+'<small class="error" data-err="'+k+'"></small></label>';
  const opt=(v,label,current)=>'<option value="'+esc(v)+'" '+(v===current?'selected':'')+'>'+esc(label)+'</option>';
  const input=(k,v,placeholder,type='text')=>'<input name="'+k+'" type="'+type+'" value="'+esc(v||'')+'" placeholder="'+esc(placeholder)+'" autocomplete="off" maxlength="90">';
  return '<div class="pu-fields">'+
    field('child','Child *','<select name="child" '+(locked?'disabled':'')+'>'+opt('','Select child',r.child)+kids.map(c=>opt(c.id,c.name,r.child)).join('')+'</select>')+
    (picker?contactField():'<div id="pu-suggestions"></div>'+
    '<div class="pu-upload"><div id="pu-preview">'+pickupPhoto(r)+'</div><div><strong>'+(app?'Face photo *':'Face photo (optional)')+'</strong><div class="pu-files"><label>Choose photo<input hidden type="file" accept="image/*" data-photo></label>'+(app?'<label>Take photo<input hidden type="file" accept="image/*" capture="user" data-photo></label>':'')+'</div><small class="error" data-err="photo"></small></div></div>'+
    field('name','Full name *',input('name',r.name,'Full name')))+
    field('relationshipType','Relationship type *','<select name="relationshipType" '+(r.id?'disabled':'')+'>'+opt('','Select type',relationTypeFor(r))+Object.keys(relationOptions).map(x=>opt(x,x,relationTypeFor(r))).join('')+'</select>')+
    '<div class="type-fields">'+typeFields(relationTypeFor(r),r)+'</div>'+
    (picker?'':field('idNo','NRIC / FIN / MyKad *',input('idNo','',r.idNo?masked(r.idNo):'S1234567A / 900101-01-1234','password'))+
    field('phone','Phone *',input('phone',r.phone,'+65 9123 4567','tel')))+
    (app?'<label class="pu-consent"><input type="checkbox" name="terms"> I authorise this person to collect my child after centre approval until I remove them. I agree to share these details with the centre for pickup verification.</label><small class="error" data-err="terms"></small>':'')+
    '<small class="error" data-err="form" role="alert"></small></div>';
}
function pickupIdLabel(form){
  const field=form.elements.idNo,child=childOf(form.elements.child.value);
  const my=child?.centre==='Small Wonder Kuala Lumpur';
  field.previousElementSibling.textContent=!child?'NRIC / FIN / MyKad *':my?'MyKad *':'NRIC / FIN *';
  if(!field.placeholder.includes('•'))field.placeholder=my?'900101-01-1234':'S1234567A';
  form.elements.phone.placeholder=my?'+60 12 345 6789':'+65 9123 4567';
}
document.addEventListener('change',async e=>{
  if(e.target.name==='child'&&e.target.form?.id==='staff-pickup')pickupIdLabel(e.target.form);
  const file=e.target.files?.[0],form=e.target.form;
  if(!file||!e.target.matches('[data-photo]'))return;
  const err=form.querySelector('[data-err=photo]'),token=Symbol();
  form.loading=token;err.textContent='Loading…';
  try{
    const img=await createImageBitmap(file),canvas=document.createElement('canvas');
    const ratio=Math.min(1,360/Math.max(img.width,img.height));
    canvas.width=img.width*ratio;canvas.height=img.height*ratio;
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close();
    if(form.loading!==token)return;
    form.photo=canvas.toDataURL('image/jpeg',.8);
    form.querySelector('#pu-preview').innerHTML=pickupPhoto({name:'Photo',photo:form.photo});
    err.textContent='';
  }catch{err.textContent='Choose a valid image.';e.target.value=''}
  finally{if(form.loading===token)form.loading=null}
});
function readPickup(form,data,allowed,old={},app=false){
  const value=k=>form.elements.namedItem(k)?.value.trim()||'';
  const child=value('child'),name=value('name'),relation=value('relation'),phone=value('phone'),photo=form.photo||old.photo||'';
  const idNo=(value('idNo')||old.idNo||'').toUpperCase().replace(/[\s-]/g,'');
  const idType=/^\d{12}$/.test(idNo)?'MyKad':/^[FGM]/.test(idNo)?'FIN':'NRIC';
  const errors={};
  if(!allowed.includes(child))errors.child='Select child';
  if(!name)errors.name='Enter a full name.';
  const relationshipType=app?'Authorised pickup':value('relationshipType');
  const roles=relationshipType==='Parent/guardian'?[...form.querySelectorAll('[name="guardianRole"]:checked')].map(x=>x.value):[];
  if(!Object.hasOwn(relationOptions,relationshipType))errors.relationshipType='Select type';
  else if(!relationOptions[relationshipType].includes(relation))errors.relation='Select relationship';
  if(form.loading||app&&!photo)errors.photo='Choose a valid image.';
  const malaysia=childOf(child)?.centre==='Small Wonder Kuala Lumpur';
  if(!(malaysia?/^\d{12}$/:/^[STFGM]\d{7}[A-Z]$/).test(idNo))errors.idNo='Enter a valid NRIC, FIN or MyKad.';
  else if(data.requests.some(r=>r.child===child && pickupActive(r) && r.id!==old.id && r.idNo.toUpperCase().replace(/[\s-]/g,'')===idNo))errors.idNo='This person is already on the pickup list for this child.';
  if(!(malaysia?/^(?:\+?60|0)1\d{8,9}$/:/^(?:\+?65)?[3689]\d{7}$/).test(phone.replace(/[\s-]/g,'')))errors.phone='Enter a valid phone number.';
  if(form.dataset.contact==='none'){for(const k of ['name','idNo','phone'])delete errors[k];errors.contact='Select a contact or create a new one.'}
  if(app&&!form.elements.terms.checked)errors.terms='Accept the terms to continue.';
  for(const el of form.querySelectorAll('[data-err]'))el.textContent=errors[el.dataset.err]||'';
  if(Object.keys(errors).length){form.querySelector('[data-err]:not(:empty)').scrollIntoView({block:'center'});return}
  return {child,name,relationshipType,...(relationshipType==='Parent/guardian'?{roles}:{}),relation,idType,idNo,phone,photo};
}
function addPickup(data,fields,by,app=false,original=''){
  const now=new Date().toISOString();
  const r={...fields,...(app?{relationshipType:'Authorised pickup'}:{}),id:'r'+data.next++,submittedAt:now,submittedBy:by,source:app?'Parents App':'SMS web',original,terms:app,status:app?'Pending':'Approved',decidedAt:app?'':now,decidedBy:app?'':by,reason:''};
  data.requests.unshift(r);recordPickup(data,r,'Added',by,app);
  return r;
}
