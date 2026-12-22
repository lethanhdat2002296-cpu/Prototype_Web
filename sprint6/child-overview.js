'use strict';
// Display data for the existing prototype children. The internal ID stays stable across modules.
const childStore='s6-child-profiles-v1';
const childProfiles=store(childStore,{});
const childBasics={
  ethan:['2021-11-18','Male','Ms Aisha Rahman'],mia:['2020-02-08','Female','Ms Priya Nair'],
  chloe:['2022-08-24','Female','Ms Sarah Lim'],ava:['2021-01-25','Female','Ms Aisha Rahman'],
  baby:['','Female',''],adam:['2019-05-12','Male','Ms Noor Ahmad'],
  emma:['2020-03-07','Female','Ms Priya Nair'],miatan:['2025-12-09','Female','Ms Lily Tan'],
  noah:['2020-05-30','Male','Ms Priya Nair'],liam:['2021-07-15','Male','Ms Aisha Rahman'],
  'ava-bt':['2019-02-18','Female','Ms Alice Goh'],ben:['2019-12-04','Male','Ms Alice Goh'],zoe:['2021-06-17','Female','Ms June Tan']
};
function applyProfile(c,p){
  Object.assign(c,p);
  if(c.expected)c.enrol.expected=c.expected;
  if(FINANCE[c.finance])FINANCE[c.finance].method=c.method;
  const linked=childOf(familyOf(c).id);
  if(linked)linked.name=c.name;
}
function addChildRecord(p){
  const c={id:p.id,klass:'—',level:'—',status:'New',guardians:[],enrol:{},changes:[],enrichment:[]};
  CHILDREN.push(c);
  PICKUP_CHILDREN.push({id:p.id,name:p.name,centre:p.centre,klass:'—',parent:''});
  applyProfile(c,p);
}
CHILDREN.forEach((c,i)=>{
  const [dob,gender,teacher]=childBasics[c.id];
  const parts=c.name.split(' ');
  Object.assign(c,{code:'CH-2026-'+String(142+i).padStart(5,'0'),firstName:parts[0],lastName:parts.slice(1).join(' '),
    nickname:parts[0],dob,gender,teacher,nationality:c.country==='MY'?'Malaysia':'Singapore',
    race:c.id==='adam'?'Malay':'Chinese',method:FINANCE[c.finance]?.method||'',
    created:c.enrol.enrolled+'T09:32',createdBy:'Sarah Lim',updated:'2026-11-17T15:32',updatedBy:'Rachel Lee'});
  if(c.id==='ethan')c.medical='Cow milk protein (Lactose / Dairy) allergy. Dairy-free catering menu, soy/oat milk substitute only.';
  if(childProfiles[c.id])applyProfile(c,childProfiles[c.id]);
});
Object.values(childProfiles).filter(p=>p.isNew).forEach(addChildRecord);
const canEditChild=()=>['admin','cd','kl','cdbt'].includes(role);
const canReadId=()=>['admin','kl'].includes(role);
const childIcons={
 overview:'M3 10 12 3l9 7M5 9v11h14V9M10 20v-7h4v7',
 enrolment:'M3 5h18v14H3zM7 9h3v3H7zM7 15h3m4-6h4m-4 4h4',
 enrichment:'M12 2 15 8.5l7 .9-5 5 1.2 7-6.2-3.3-6.2 3.3 1.2-7-5-5 7-.9Z',
 pickup:'M15 20v-2c0-5-12-5-12 0v2M12.5 8a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 5a3 3 0 0 1 0 6m1 3q5 1 4 6',
 attendance:'M3 5h17v7M3 5v15h8M7 3v4m9-4v4M3 10h17m2 7a5 5 0 1 1-10 0 5 5 0 1 1 10 0m-5-3v3l2 1',
 finance:'M5 3h14v18l-3-2-4 2-4-2-3 2ZM9 8h6m-6 4h6m-6 4h4',
 health:'M12 21 4 13C-2 6 7 0 12 6c5-6 14 0 8 7Z',
 communication:'M15 14c-2 1-4 2-7 1l-5 2 1-4C0 7 5 3 10 3c5 0 8 3 7 7m-7 6q2 5 8 4l4 1-1-4q2-5-4-7',
 documents:'M5 2h9l5 5v15H5ZM14 2v6h5',
 calendar:'M4 5h16v16H4ZM8 3v5m8-5v5M4 11h16M8 15h2m4 0h2',
 flag:'M4 22V4c6-5 10 4 16-1v11c-6 5-10-4-16 1',
 wallet:'M20 9V6H5a2 2 0 0 0-2 2v11h17v-4m0-6h-5a3 3 0 0 0 0 6h6V9ZM5 6l11-4 1 4m-2 6h1',
 book:'M5 4a2 2 0 0 1 2-2h12v19H7a2 2 0 0 1-2-2ZM5 19a2 2 0 0 1 2-2h12M9 7h6m-6 4h5',
 edit:'m3 21 5-1L21 7l-4-4L4 16ZM14 6l4 4',
 eye:'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 hide:'M3 3l18 18M10 5q7-1 12 7l-3 4m-3 2Q8 22 2 12l4-5',
 down:'m6 9 6 6 6-6',search:'M18 10A8 8 0 1 1 2 10a8 8 0 0 1 16 0ZM16 16l6 6',
 filters:'M3 4h18l-7 9v7l-4-2v-5Z',list:'M3 6h2m3 0h13M3 12h2m3 0h13M3 18h2m3 0h13'
};
function chIcon(key){
  return '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+childIcons[key]+'"/></svg>';
}
function chDate(d){return d?d.slice(0,10).split('-').reverse().join('/'):'—'}
function chAge(c){
  if(!c.dob)return '—';
  const born=new Date(c.dob+'T00:00:00');
  const m=(TODAY.getFullYear()-born.getFullYear())*12+TODAY.getMonth()-born.getMonth()-Number(TODAY.getDate()<born.getDate());
  return [m>=12?Math.floor(m/12)+'y':'',m%12||m===0?m%12+'m':''].filter(Boolean).join(' ');
}
function chPhoto(c){
  const src=c.photo || (!c.isNew && !c.enrol.expected && samplePortrait({id:'r'+Number(c.code.slice(-4)),relation:c.gender==='Female'?'Mother':'Father'}));
  return src?'<img class="child-photo" src="'+esc(src)+'" alt="">':'<span class="child-photo">'+chIcon('pickup')+'</span>';
}
function chStatus(c){return '<span class="ch-status '+c.status+'">'+c.status+'</span>'}
function childTabs(){
  const keys=me().trainer?['enrichment']:['overview','enrolment','enrichment','pickup','attendance','finance','health','communication','documents'];
  return keys.filter(k=>me().tabs.includes(k)||k==='overview'||(k==='health'&&role!=='hqfinance')||(k==='documents'&&canEditChild()));
}
function chButton(icon,label,action,id='',cls='',extra=''){
  return '<button type="button" class="btn '+cls+'" data-action="'+action+'" data-id="'+esc(id)+'"'+extra+'>'+
    chIcon(icon)+'<span>'+esc(label)+'</span></button>';
}
function recordTop(c,tabs){
  const db=loadPickup();
  const counts={pickup:relationshipsFor({...familyOf(c),manage:canEditChild(),teacher:!!me().klass},db.requests,db.guardians).length,
    finance:FINANCE[c.finance]?financeTasks(FINANCE[c.finance]).length:0,health:c.medical?1:0,documents:c.ic?1:0};
  const navigation=tabs.map(k=>'<button type="button" data-action="tab" data-id="'+k+'" aria-current="'+(tab===k?'page':'false')+'" class="'+(tab===k?'active':'')+'">'+chIcon(k)+'<span>'+TAB_LABEL[k]+'</span>'+(counts[k]?'<span class="ch-count">'+counts[k]+'</span>':'')+'</button>').join('');
  const edit=canEditChild()?chButton('edit','Edit','edit-child',c.id,'ch-edit'):'';
  const more=rowMenu(c.name,[['All children','children'],...tabs.filter(k=>['pickup','enrolment','attendance'].includes(k)).map(k=>[TAB_LABEL[k],'jump',k])]);
  return '<nav class="tabs child-tabs" aria-label="Child record">'+navigation+'</nav>'+
    '<div class="record-head">'+chPhoto(c)+'<h1 data-no-i18n>'+esc(c.name)+'</h1>'+chStatus(c)+'<div class="record-actions">'+edit+more+'</div></div>'+
    (c.medical&&!me().trainer&&tabs.includes('health')?medicalAlert(c.medical):'');
}
function medicalAlert(text){
  const [allergy,...notes]=text.split(/(?<=\.)\s+/);
  const row=(label,value)=>'<div><strong>'+label+'</strong><span>'+esc(value)+'</span></div>';
  const body=row('Allergies',allergy)+(notes.length?row('Special instructions',notes.join(' ')):'');
  return '<aside class="ch-medical" aria-label="Medical alert">'+
    (text.length>175?'<details><summary>'+row('Allergies',allergy.slice(0,120)+'…')+'<span>View all</span></summary>'+body+'</details>':body)+'</aside>';
}
function chValue(label,content){
  return '<div><dt>'+label+'</dt><dd>'+(content||'—')+'</dd></div>';
}
function chSection(title,body){
  return '<details class="ch-section" open><summary>'+chIcon('down')+'<span>'+title+'</span></summary><dl>'+body+'</dl></details>';
}
function idDisplay(c){
  if(!c.ic)return '—';
  return '<span class="ch-number" data-no-i18n>•••••••••</span>'+(canReadId()?'<button class="ch-reveal" aria-label="Show identity number" aria-pressed="false" data-action="show-id">'+chIcon('eye')+'</button>':'');
}
function chStat(icon,label,value,sub=''){
  return '<div class="ch-stat"><i>'+chIcon(icon)+'</i><span>'+label+'</span><strong>'+esc(value||'—')+'</strong>'+sub+'</div>';
}
function overviewTab(c){
  const expected=c.enrol.expected;
  const classroom=!expected&&c.status==='Enrolled'&&c.enrol.start<=iso(TODAY)&&c.klass!=='—';
  const stats=chStat('calendar',expected?'Expected date of birth':'Date of birth',chDate(expected||c.dob),
    expected?'':'<div><span>Age</span> '+chAge(c)+'</div>')+
    chStat('flag','Citizenship',c.citizen)+
    (me().tabs.includes('finance')?chStat('wallet','Payment method',c.method):'')+
    chStat('book','Current class',classroom?c.klass.split(' · ').pop():'—',classroom?'<div><span>Level</span> '+esc(c.level)+' &nbsp; <span>Teacher</span> '+esc(c.teacher)+'</div>':'');
  const audit=(date,by)=>chDate(date)+' '+esc(date.slice(11,16))+' <span>by</span> <span class="ch-by" data-no-i18n>'+esc(by)+'</span>';
  return '<div class="ch-stats">'+stats+'</div><section class="panel ch-details">'+
    chSection('Child information',chValue('Child ID','<span class="ch-code">'+esc(c.code)+'</span>')+chValue('Nickname',esc(c.nickname))+
      chValue('IC-registered name','<span data-no-i18n>'+esc(c.name)+'</span>')+chValue('Gender',esc(c.gender))+
      chValue('Nationality',(c.nationality==='Singapore'?'<i class="sg-flag" aria-hidden="true"></i>':'')+esc(c.nationality))+chValue('Race',esc(c.race))+
      chValue('NRIC / Identity document number',idDisplay(c)))+
    chSection('Administration',chValue('Centre',esc(c.centre))+chValue('Created at',audit(c.created,c.createdBy))+chValue('Updated at',audit(c.updated,c.updatedBy)))+'</section>';
}
function childHealth(c){
  return '<section class="panel"><div class="panel-head"><h2>Health</h2></div><div class="panel-body">'+
    (c.medical?'<strong>Allergies</strong><p>'+esc(c.medical)+'</p>':empty('No medical alerts.'))+'</div></section>';
}
function childDocuments(c){
  return '<section class="panel ch-details">'+chSection('Documents',chValue('ID type',c.ic?(c.country==='MY'?'MyKad':'Birth certificate'):'—')+
    chValue('NRIC / Identity document number',idDisplay(c)))+'</section>';
}
function auditChild(id,action,fields=[]){
  const events=store('s6-child-audit',[]);
  events.unshift({id,action,fields,by:me().label,at:new Date().toISOString()});
  save('s6-child-audit',events);
}
function chOptions(list,value,placeholder){
  return '<option value="">'+placeholder+'</option>'+list.map(v=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(v)+'</option>').join('');
}
let listOpen=false;
const blankFilters=()=>({search:'',status:'',centre:'',level:'',klass:'',gender:'',citizen:''});
let filters=blankFilters(),listSort='',sortDir=1,advanced=false;
function openChildren(){
  if(editor.open)return;
  listOpen=true;payment=null;render();window.scrollTo(0,0);
}
function viewChild(id,section='overview'){
  if(!visibleChildren().some(c=>c.id===id))return;
  listOpen=false;childId=id;tab=section;page=1;payment=null;
  sub={enrichment:'all',comms:'messages',guardian:'',billing:'schedule',pay:'all'};
  render();window.scrollTo(0,0);
}
function childList(kids){
  const views=store('s6-child-views-'+role,[]);
  const filter=(key,label)=>'<select aria-label="'+label+'" data-filter="'+key+'">'+chOptions([...new Set(kids.map(c=>c[key]).filter(Boolean))],filters[key],label)+'</select>';
  const cols={code:'Child ID',name:'Child',status:'Status',dob:'Date of birth',age:'Age',parent:'Parent / Guardian',centre:'Centre',klass:'Class',level:'Level'};
  const parent=c=>me().trainer?'—':c.guardians[0]?.[0]||'—';
  const query=filters.search.trim().toLowerCase();
  const visible=kids.filter(c=>[c.code,c.name,...(me().trainer?[]:c.guardians.map(g=>g[0]))].some(v=>v.toLowerCase().includes(query))&&
    Object.entries(filters).every(([key,v])=>key==='search'||!v||c[key]===v));
  const field=c=>listSort==='parent'?parent(c):listSort==='age'?c.dob:c[listSort];
  if(listSort)visible.sort((a,b)=>String(field(a)||'').localeCompare(String(field(b)||''))*sortDir*(listSort==='age'?-1:1));
  const rows=visible.map(c=>{
    const access=!me().trainer||trainerCanOpen(c);
    const menu=access?rowMenu(c.name,[['View','view-child',c.id],canEditChild()&&['Edit','edit-child',c.id]]):'';
    return '<tr data-child="'+esc(c.id)+'"><td class="ch-code">'+esc(c.code)+'</td><td><button data-action="view-child" data-id="'+esc(c.id)+'" class="ch-name" data-no-i18n>'+chPhoto(c)+esc(c.name)+'</button></td><td>'+chStatus(c)+'</td>'+
      '<td>'+(access?chDate(c.dob):'—')+'</td><td>'+(access?chAge(c):'—')+'</td><td data-no-i18n>'+esc(parent(c))+'</td><td>'+esc(c.centre)+'</td><td>'+esc(c.klass.split(' · ').pop())+'</td><td>'+esc(c.level)+'</td><td>'+menu+'</td></tr>';
  }).join('');
  const statuses=['','Enrolled','New','Graduated'];
  const viewIndex=views.findIndex(v=>JSON.stringify(v.filters)===JSON.stringify(filters)&&v.sort===listSort&&v.direction===sortDir);
  return '<div class="head"><div><h1>Children</h1><div class="muted">Children converted from Enquiries. Registration and Enrolment Journey are retained.</div></div>'+
    (canEditChild()?btn('＋ New child','new-child','','primary'):'')+'</div>'+
    '<div class="ch-views">'+statuses.map((v,i)=>chButton(['list','overview','enrichment','book'][i],v||'All children','child-view',v,viewIndex<0&&filters.status===v?'active':'')).join('')+
    views.map((v,i)=>btn(v.name,'load-view',i,viewIndex===i?'active':'',' data-no-i18n')).join('')+'</div>'+
    '<section class="panel ch-list"><div class="ch-controls"><label>'+chIcon('search')+'<input id="child-search" type="search" placeholder="Search child name, ID or parent" aria-label="Search children" value="'+esc(filters.search)+'"></label>'+
    '<span><span>Total</span> <b>'+visible.length+'</b></span><div class="ch-tools">'+chButton('book','Save as new view','save-child-view')+rowMenu('Children',[['Clear filters','clear-child']])+'</div></div>'+
    '<div class="ch-filters">'+filter('status','All statuses')+filter('centre','All centres')+filter('level','All levels')+filter('klass','All classes')+
    chButton('filters','Advanced filter','advanced-child','','',' aria-expanded="'+advanced+'"')+
    (advanced?filter('gender','All genders')+filter('citizen','All citizenships'):'')+'</div>'+
    '<div class="scroll"><table><thead><tr>'+Object.entries(cols).map(([key,name])=>'<th><button data-action="child-sort" data-id="'+key+'"><span>'+name+'</span> '+(key===listSort?(sortDir===1?'↑':'↓'):'↑↓')+'</button></th>').join('')+
    '<th aria-label="Actions"></th></tr></thead><tbody>'+(rows||'<tr><td colspan="10" class="empty">No results</td></tr>')+'</tbody></table></div></section>';
}
const editor=$('#child-editor');
editor.onclose=()=>{if(!editor.open)editor.replaceChildren()};
function saveChildView(){
  const key='s6-child-views-'+role, views=store(key,[]);
  editor.innerHTML='<form class="dialog narrow"><div class="dialog-head"><h2 id="editor-title">Save as new view</h2></div>'+
    '<div class="dialog-body"><label class="field"><span>View name</span><input name="view" maxlength="48" required></label></div>'+
    '<div class="dialog-foot">'+btn('Cancel','cancel')+'<button type="submit" class="btn primary">Save</button></div></form>';
  const form=editor.querySelector('form');
  editor.oncancel=null;
  form.querySelector('[data-action=cancel]').onclick=()=>editor.close();
  form.onsubmit=e=>{
    e.preventDefault();
    const name=form.elements.view.value.trim();
    if(!name||views.some(v=>v.name.toLowerCase()===name.toLowerCase())){
      form.elements.view.setCustomValidity(document.documentElement.lang==='vi'?'Nhập tên mới cho chế độ xem.':'Enter a unique view name.');
      form.elements.view.reportValidity();return;
    }
    views.push({name,filters,sort:listSort,direction:sortDir});
    save(key,views);editor.close();render();
  };
  form.oninput=()=>form.elements.view.setCustomValidity('');
  editor.showModal();
}
function editChild(id){
  if(!canEditChild())return;
  const kids=visibleChildren(), c=kids.find(x=>x.id===id);
  if(id&&!c)return;
  const record=c||{centre:kids[0].centre},expected=!!c?.enrol.expected;
  const input=(key,label,required=false,choices=null,type='text')=>{
    const val=key==='expected'?record.enrol.expected:record[key]||'';
    const attr=' name="'+key+'"'+(required?' required':'');
    const control=choices?'<select'+attr+'>'+chOptions(choices,val,'Choose')+'</select>':
      '<input'+attr+' type="'+type+'" value="'+esc(val)+'" maxlength="80"'+(type==='date'?(expected?' min="':' max="')+iso(TODAY)+'"':'')+'>';
    return '<label class="field"><span><span>'+label+'</span>'+(required?' <b>*</b>':'')+'</span>'+control+'</label>';
  };
  const masked=record.ic&&!canReadId();
  editor.innerHTML='<form class="dialog" autocomplete="off"><div class="dialog-head"><h2 id="editor-title">'+(c?'Edit':'New child')+'</h2><button type="button" data-cancel class="dialog-close" aria-label="Close">×</button></div>'+
    '<div class="dialog-body"><h3>Child information</h3><div class="field"><span>Photo</span><label class="ch-upload">'+
    (c?chPhoto(c):'<span class="child-photo">'+chIcon('pickup')+'</span>')+
    '<span><strong>Upload avatar</strong><small>PNG, JPG up to 2 MB</small></span><input type="file" accept="image/jpeg,image/png"></label></div>'+
    '<div class="fields two">'+input('firstName','First name',true)+input('lastName','Last name',true)+input('nickname','Nickname')+
    (expected?input('expected','Expected date of birth',true,null,'date'):input('dob','Date of birth',true,null,'date'))+
    input('gender','Gender',true,['Male','Female'])+input('nationality','Nationality',false,['Singapore','Malaysia','Vietnam','China','India','Other'])+
    input('citizen','Citizenship',true,['Singapore Citizen','Permanent Resident','Malaysian','Foreigner'])+input('race','Race',false,['Chinese','Malay','Indian','Other'])+
    (masked?'<label class="field"><span>NRIC / Identity document number</span><input disabled value="•••••••••"></label>':
      input('ic','NRIC / Identity document number',!!record.ic||!c))+
    input('method','Payment method',false,[...new Set(['GIRO','GIRO CDA','PayNow','Bank transfer','Cash',record.method].filter(Boolean))])+'</div>'+
    '<h3>Administration</h3><div class="fields two"><label class="field"><span>Centre</span><input disabled value="'+esc(record.centre)+'"></label></div>'+
    '<div class="ch-error" role="alert"></div></div><div class="dialog-foot">'+btn('Cancel','cancel','','quiet',' data-cancel')+
    '<button type="submit" class="btn primary">'+(c?'Save changes':'Create')+'</button></div></form>';
  const form=editor.querySelector('form'),upload=form.querySelector('input[type=file]'),error=form.querySelector('.ch-error');
  let dirty=false,photo=c?.photo||'';
  function cancel(){
    if(!dirty){editor.close();return}
    const discard=$('#child-discard');
    discard.showModal();
    discard.onclose=()=>{if(discard.returnValue==='discard')editor.close();discard.returnValue=''};
  }
  editor.oncancel=e=>{e.preventDefault();cancel()};
  form.querySelectorAll('[data-cancel]').forEach(b=>b.onclick=cancel);
  form.oninput=e=>{dirty=true;e.target.setCustomValidity('')};
  upload.onchange=async()=>{
    const file=upload.files[0];if(!file)return;
    const submit=form.querySelector('[type=submit]');
    error.textContent='';submit.disabled=true;
    try{
      if(!['image/jpeg','image/png'].includes(file.type)||file.size>2097152)throw Error();
      const img=await createImageBitmap(file);
      const canvas=document.createElement('canvas'),scale=Math.min(1,240/Math.max(img.width,img.height));
      canvas.width=img.width*scale;canvas.height=img.height*scale;
      canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);img.close();
      photo=canvas.toDataURL('image/jpeg',.88);
      const preview=new Image();preview.className='child-photo';preview.src=photo;preview.alt='';
      form.querySelector('.child-photo').replaceWith(preview);
    }catch{error.textContent='Choose a PNG or JPG up to 2 MB.';upload.value=''}
    finally{submit.disabled=false}
  };
  form.onsubmit=e=>{
    e.preventDefault();
    if(!canEditChild()||c&&!visibleChildren().includes(c))return;
    const data=Object.fromEntries([...new FormData(form)].map(([key,v])=>[key,v.trim()]));
    for(const el of form.querySelectorAll('[required]')){
      if(!el.value.trim()){el.setCustomValidity(document.documentElement.lang==='vi'?'Vui lòng nhập thông tin.':'Required.');el.reportValidity();return}
    }
    if(data.ic&&CHILDREN.some(x=>x!==c&&x.ic.toLowerCase()===data.ic.toLowerCase())){
      error.textContent='This document number is already in use.';return;
    }
    const now=new Date(), stamp=iso(now)+'T'+now.toTimeString().slice(0,5);
    const patch={...data,photo,name:data.firstName+' '+data.lastName};
    const changed=Object.keys(patch).filter(k=>(record[k]||'')!==patch[k]);
    if(c&&!changed.length){editor.close();return}
    const key=c?.id||'child-'+crypto.randomUUID();
    const saved=store(childStore,{});
    if(c&&JSON.stringify(saved[key])!==JSON.stringify(childProfiles[key])){error.textContent='This record has changed. Please try again.';return}
    const nextCode=142+Object.keys(childBasics).length+Object.values(saved).filter(x=>x.isNew).length;
    const base=c?saved[key]:{id:key,isNew:true,code:'CH-'+TODAY.getFullYear()+'-'+String(nextCode).padStart(5,'0'),centre:record.centre,
      country:kids[0].country,created:stamp,createdBy:me().label,teacher:''};
    const profile={...base,...patch,updated:stamp,updatedBy:me().label};
    saved[key]=profile;
    try{localStorage.setItem(childStore,JSON.stringify(saved))}catch{error.textContent='Could not save changes.';return}
    childProfiles[key]=profile;
    if(c)applyProfile(c,profile);else addChildRecord(profile);
    auditChild(key,c?'Edit':'Create',changed);editor.close();
    if(c)render();else viewChild(key);
    toast(c?'Changes saved.':'Child created.');
  };
  editor.showModal();
}
function handleChildAction(a,id,el){
  if(a==='children')openChildren();
  else if(a==='view-child')viewChild(id);
  else if(a==='edit-child')editChild(id);
  else if(a==='new-child')editChild();
  else if(a==='show-id'){
    if(!canReadId())return;
    const show=el.getAttribute('aria-pressed')!=='true';
    el.setAttribute('aria-pressed',String(show));el.setAttribute('aria-label',show?'Hide identity number':'Show identity number');
    el.previousElementSibling.textContent=show?child().ic:'•••••••••';
    el.innerHTML=chIcon(show?'hide':'eye');
    if(show)auditChild(childId,'View identity document number');
  }
  else if(a==='save-child-view')saveChildView();
  else if(a==='load-view'){
    const v=store('s6-child-views-'+role,[])[id];
    if(v){filters=v.filters;listSort=v.sort;sortDir=v.direction;advanced=!!(filters.gender||filters.citizen);render()}
  }
  else if(a==='clear-child'){filters=blankFilters();advanced=false;listSort='';sortDir=1;render()}
  else if(a==='advanced-child'){advanced=!advanced;if(!advanced)filters.gender=filters.citizen='';render()}
  else if(a==='child-view'){filters=blankFilters();filters.status=id;advanced=false;render()}
  else if(a==='child-sort'){sortDir=listSort===id?-sortDir:1;listSort=id;render()}
}
$('#app').addEventListener('input',e=>{
  if(e.target.id!=='child-search')return;
  const pos=e.target.selectionStart;filters.search=e.target.value;render();
  $('#child-search').focus();$('#child-search').setSelectionRange(pos,pos);
});
$('#app').addEventListener('change',e=>{
  if(e.target.dataset.filter){filters[e.target.dataset.filter]=e.target.value;render()}
});
$('#app').addEventListener('click',e=>{
  const row=e.target.closest('[data-child]');
  if(row&&!e.target.closest('button,details'))viewChild(row.dataset.child);
});
