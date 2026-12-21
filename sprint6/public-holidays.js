'use strict';
// FRS_Public_Holiday (17/12/2026). Only HQ can mutate the catalog.
const tr=(en,vi)=>lang==='vi'?vi:en;
const admin=()=>$('#role').value==='hq';
const scope=()=>admin()?COUNTRIES:[$('#role').value==='cdmy'?'Malaysia':'Singapore'];
const by='HQ Admin · Ang Wei';
const currentYear=TODAY.getFullYear();
const filters=()=>({year:currentYear,countries:[],q:''});
let db=loadCal(), f=filters(), selected=new Set(), dialog=null, message='', tab='list';
const app=$('#app');
const snapshot=()=>localStorage.getItem(CAL_KEY);
let revision=snapshot();
const reload=()=>{db=loadCal();revision=snapshot();selected.clear()};
const get=id=>db.holidays.find(h=>h.id===id&&h.countries.some(c=>scope().includes(c)));
const dateRange=h=>dmy(h.from)+(h.to!==h.from?' – '+dmy(h.to):'');
const dayCount=h=>1+(Date.parse(h.to)-Date.parse(h.from))/86400000;
const countryList=h=>h.countries.join(', ');
const chips=h=>`<div class="chips">${h.countries.map(c=>'<span class="chip">'+esc(c)+'</span>').join('')}</div>`;
const checked=b=>b?' checked':'';
const disabled=b=>b?' disabled':'';
const cellHeaders=list=>'<thead><tr>'+list.map(label=>'<th>'+label+'</th>').join('')+'</tr></thead>';
const table=(header,rows,empty='')=>`<div class="scroll"><table>${cellHeaders(header)}<tbody>${rows.join('')||'<tr><td class="empty" colspan="'+header.length+'">'+empty+'</td></tr>'}</tbody></table></div>`;
const match=(a,b)=>a.toLocaleLowerCase().replaceAll('’',"'").includes(b.toLocaleLowerCase().trim().replaceAll('’',"'"));
const list=()=>db.holidays.filter(h=>h.from<=f.year+'-12-31'&&h.to>=f.year+'-01-01'&&
  h.countries.some(c=>scope().includes(c)&&(!f.countries.length||f.countries.includes(c)))&&match(h.name,f.q))
  .sort((a,b)=>a.from.localeCompare(b.from)||a.name.localeCompare(b.name));
const checkbox=(attr,label,on)=>`<input type="checkbox" ${attr} aria-label="${esc(label)}"${checked(on)}>`;
const selectLabel=()=>tr('Select','Chọn');
const copyLabel=()=>tr('Copy to next year','Sao chép sang năm sau');
const title=()=>tr('Public Holidays','Ngày nghỉ lễ');
const historyTitle=()=>tr('History','Lịch sử');
const closeLabel=()=>tr('Close','Đóng');
const deleteLabel=()=>tr('Delete','Xóa');
const formTitle=edit=>edit?tr('Edit public holiday','Sửa ngày nghỉ lễ'):tr('Create public holiday','Tạo ngày nghỉ lễ');
const countriesLabel=()=>tr('Countries','Quốc gia áp dụng');
const dateFrom=()=>tr('From','Từ ngày'), dateTo=()=>tr('To','Đến ngày');
const nameLabel=()=>tr('Name','Tên');
const noteLabel=()=>tr('Note','Ghi chú');
function filterBar(){
  const years=new Set(Array.from({length:6},(_,i)=>currentYear-2+i));
  for(const h of db.holidays) if(get(h.id))for(let y=+h.from.slice(0,4);y<= +h.to.slice(0,4);y++)years.add(y);
  return `<div class="filters">
    <label>${tr('Year','Năm')}<select id="f-year">${[...years].sort((a,b)=>b-a).map(y=>'<option'+(y===f.year?' selected':'')+'>'+y+'</option>').join('')}</select></label>
    <div><div class="caption">${tr('Country','Quốc gia')}</div><details class="ddl" id="f-countries">
      <summary>${f.countries.join(', ')||tr('All countries','Tất cả quốc gia')}<span>⌄</span></summary>
      <div class="options">${scope().map(c=>'<label>'+checkbox('data-filter="'+c+'"',c,f.countries.includes(c))+c+'</label>').join('')}</div>
    </details></div>
    <label>${nameLabel()}<input type="search" id="f-q" value="${esc(f.q)}" placeholder="${tr('Search by name','Tìm theo tên')}"></label>
    ${btn(tr('Clear filters','Xóa bộ lọc'),'clear')}</div>`;
}
function catalog(){
  const items=list(), all=items.length>0&&items.every(h=>selected.has(h.id));
  const cols=[nameLabel(),dateFrom(),dateTo(),tr('Days','Số ngày'),countriesLabel(),tr('Last updated','Cập nhật cuối'),tr('Actions','Thao tác')];
  if(admin())cols.unshift(checkbox('id="pick-all"',tr('Select all','Chọn tất cả'),all));
  const rows=items.map(h=>`<tr>
    ${admin()?'<td>'+checkbox('data-pick="'+esc(h.id)+'"',selectLabel()+' '+h.name,selected.has(h.id))+'</td>':''}
    <td class="name">${esc(h.name)}</td><td class="date">${dmy(h.from)}</td><td class="date">${dmy(h.to)}</td>
    <td>${dayCount(h)}</td><td>${chips(h)}</td>
    <td>${esc(h.updatedBy)}<div class="muted">${fmtTime(h.updatedAt)}</div></td>
    <td>${rowMenu(h.name+' '+dateRange(h),[[tr('View','Xem'),'view',h.id],
      admin()&&[tr('Edit','Sửa'),'edit',h.id],admin()&&h.from>TODAY_ISO&&[deleteLabel(),'delete',h.id,true]])}</td>
  </tr>`);
  return filterBar()+table(cols,rows,tr('No public holidays match the filters.','Không có Public holiday phù hợp với bộ lọc.'));
}
// Resolve saved IDs, including decisions made before the audit UI was added.
function decisionDetails(entry){
  const kept=!!entry.keptIds?.length;
  const ids=kept?entry.keptIds:entry.slotIds;
  if(!ids?.length)return '';
  const allowed=item=>item&&scope().includes(CENTRE_INFO[item.centre]?.country);
  const slots=ids.map(id=>db.slots[id]).filter(allowed);
  if(!slots.length)return '';
  const cancelled=new Set(entry.visitIds||[]);
  const visits=db.visits.filter(v=>cancelled.has(v.id)&&allowed(v));
  const title=kept?tr('Kept slots','Đã giữ slot')+' · '+slots.length:
    tr('Canceled slots / visits','Đã hủy slot / lượt tham quan')+' · '+slots.length+' / '+visits.length;
  const lines=slots.map(slot=>{
    const bookings=visits.filter(v=>v.slot===slot.id).map(v=>v.id).join(', ');
    return '<li>'+esc(slot.centre+' · '+slotLabel(slot))+
      (bookings?'<div>'+tr('Canceled visits','Lượt tham quan đã hủy')+' · '+esc(bookings)+'</div>':'')+'</li>';
  });
  return '<details class="slot-decision"><summary>'+esc(title)+'</summary><ul>'+lines.join('')+'</ul></details>';
}
function audit(id){
  const entries=db.holidayHistory.filter(r=>id?r.holiday===id:((admin()&&(r.action==='Deleted'||r.action==='Copy batch'||r.countries))||get(r.holiday)))
    .sort((a,b)=>b.at.localeCompare(a.at));
  const labels={Created:'Tạo',Edited:'Sửa',Deleted:'Xóa',Copied:'Sao chép','Copy batch':'Sao chép sang năm sau',Name:'Tên',Countries:'Quốc gia',From:'Từ ngày',To:'Đến ngày',Note:'Ghi chú'};
  const label=s=>tr(s,labels[s]||s);
  const rows=entries.map(r=>{
    const batch=r.action==='Copy batch';
    const after=batch?tr(r.created+' created · '+r.skipped+' skipped','Đã tạo '+r.created+' · Bỏ qua '+r.skipped):r.after;
    const info=r.source?tr('Copied from ','Sao chép từ ')+r.source:'';
    return `<tr>${!id?'<td>'+esc(r.name)+'</td>':''}<td>${esc(label(r.action))}<div class="muted">${esc(label(r.field))}</div></td>
      <td>${esc(r.before||'—')}</td><td>${esc(after||'—')}<div class="muted">${esc(info)}</div>${decisionDetails(r)}</td>
      <td>${esc(r.by)}<div class="muted">${fmtTime(r.at)}</div></td></tr>`;
  });
  return '<div class="audit">'+table([...(id?[]:[nameLabel()]),tr('Action','Thao tác'),tr('Old value','Giá trị cũ'),tr('New value','Giá trị mới'),tr('By / When','Người thực hiện / Thời gian')],rows,tr('No changes yet.','Chưa có thay đổi.'))+'</div>';
}
function render(){
  app.innerHTML=`<header class="head"><h1>${title()}</h1>
    ${admin()&&tab==='list'?'<div class="row">'+btn(copyLabel()+(selected.size?' ('+selected.size+')':''),'copy','','',disabled(!selected.size))+btn('＋ '+tr('Create public holiday','Tạo mới'),'create','','primary')+'</div>':''}
    </header><nav class="tabs">${[['list',tr('List','Danh sách')],['history',historyTitle()]].map(([id,label])=>btn(label,'tab',id,id===tab?'active':'')).join('')}</nav>
    <div class="state" role="status">${esc(message)}</div><section class="panel">${tab==='list'?catalog():audit()}</section>`;
  if(lang==='vi')for(const el of $$('.menu summary'))el.setAttribute('aria-label',el.getAttribute('aria-label').replace(/^Actions for /,'Thao tác cho '));
  if($('#pick-all'))$('#pick-all').indeterminate=selected.size>0&&!$('#pick-all').checked;
  if(dialog)showDialog();
}
function showDialog(){
  const {kind,h}=dialog;
  let heading,body,buttons='',size='wide';
  const cancel=btn(tr('Cancel','Hủy'),'close');
  if(kind==='choice'){
    heading=tr('Do you want to keep these visit slots?','Bạn có muốn giữ các slot visit này lại không?');
    const ids=new Set(dialog.impact.slots.map(s=>s.id));
    const bookings=db.visits.filter(v=>ids.has(v.slot)&&!['Cancelled','Attended'].includes(v.status)).length;
    const count=dialog.impact.slots.length;
    body='<div class="note warn">'+tr(
      'Yes keeps all slots and bookings. No cancels '+count+' slot'+(count===1?'':'s')+' and '+bookings+' booked visit'+(bookings===1?'':'s')+'. Overlapping events stay unchanged.',
      'Chọn Có để giữ nguyên các slot và lượt đã đặt. Chọn Không sẽ hủy '+count+' slot và '+bookings+' lượt tham quan đã đặt. Các sự kiện trùng ngày vẫn giữ nguyên.'
    )+'</div>'+holidaySlots(dialog.impact.slots);
    buttons=btn(tr('Back','Quay lại'),'close')+btn(tr('No, cancel slots','Không, hủy slot'),'drop-slots','','danger')+btn(tr('Yes, keep slots','Có, giữ slot'),'keep-slots','','primary');
  }else if(kind==='view'){
    heading=h.name;
    const data=[[countriesLabel(),countryList(h)],[tr('Dates','Thời gian'),dateRange(h)],[noteLabel(),h.note||'—'],
      [tr('Created by','Người tạo'),h.createdBy+' · '+fmtTime(h.createdAt)],[tr('Last updated','Cập nhật cuối'),h.updatedBy+' · '+fmtTime(h.updatedAt)]];
    const canceled=Object.values(db.slots).filter(s=>s.cause?.id===h.id&&s.status==='Canceled'&&scope().includes(CENTRE_INFO[s.centre]?.country));
    const visits=db.visits.filter(v=>v.cause?.id===h.id&&v.status==='Cancelled'&&scope().includes(CENTRE_INFO[v.centre]?.country));
    body='<dl class="kv">'+data.map(([key,val])=>'<dt>'+key+'</dt><dd>'+esc(val)+'</dd>').join('')+'</dl>'+
      (canceled.length?'<details><summary>'+tr('Canceled slots / visits','Khung giờ / lượt tham quan đã hủy')+' · '+canceled.length+' / '+visits.length+'</summary>'+holidaySlots(canceled)+'</details>':'')+
      '<h3>'+historyTitle()+'</h3>'+audit(h.id);
    buttons=btn(closeLabel(),'close');
  }else if(kind==='delete'){
    heading=tr('Delete public holiday','Xóa ngày nghỉ lễ');size='narrow';
    body=tr('Are you sure you want to delete public holiday ','Bạn có chắc muốn xóa Public holiday ')+esc(h.name)+'?';
    buttons=cancel+btn(deleteLabel(),'confirm-delete','','primary');
  }else{
    const copy=kind==='copy';
    heading=copy?copyLabel():formTitle(!!h);
    if(copy)size='preview';
    body=(copy?copyForm():editor())+'<div id="impact" aria-live="polite"></div>';
    buttons=cancel+btn(tr('Save','Lưu'),'save','','primary');
  }
  app.insertAdjacentHTML('beforeend',`<div class="overlay"><section class="dialog ${size}" role="dialog" aria-modal="true" aria-labelledby="dialog-title">
    <div class="dialog-head"><h2 id="dialog-title">${esc(heading)}</h2><button class="dialog-close" data-action="close" aria-label="${closeLabel()}">×</button></div>
    <div class="dialog-body">${body}</div><div class="dialog-foot">${buttons}</div></section></div>`);
  if($('#impact'))preview();
  ($('#h-name')||$('.dialog-close')).focus({preventScroll:true});
}

// US-002 and US-003 share date validation, warnings and the impact preview.
// Keep the visible day/month order independent of browser locale. The icon opens the native picker.
function dateField(value,label,attributes,locked=false){
  const isoDate=validDate(value)?value:'';
  return `<span class="date-field">
    <input type="text" ${attributes} class="date-text" maxlength="10" autocomplete="off" placeholder="DD/MM/YYYY"
      aria-label="${esc(label)}" value="${esc(isoDate?dmy(value):value)}"${disabled(locked)}>
    <input type="date" class="picker" value="${isoDate}" aria-label="${esc(tr('Choose date','Chọn ngày')+' · '+label)}"${disabled(locked)}>
  </span>`;
}
function readDate(input){
  const raw=input.value.trim();
  const isoDate=/^\d\d\/\d\d\/\d{4}$/.test(raw)?raw.split('/').reverse().join('-'):raw ? 'invalid' : '';
  input.nextElementSibling.value=validDate(isoDate)?isoDate:'';
  return isoDate;
}
function holidaySlots(slots){
  const labels={Available:'Còn trống',Booked:'Đã đặt',Canceled:'Đã hủy'};
  return table([tr('Centre','Cơ sở'),tr('Date and time','Ngày giờ'),tr('Visit type','Loại tham quan'),tr('Host','Người phụ trách'),tr('Status','Trạng thái')],
    slots.map(s=>'<tr>'+[s.centre,slotLabel(s),VISIT_TYPES[s.type],s.host].map(x=>'<td>'+esc(x)+'</td>').join('')+
      '<td><span class="badge '+({Booked:'info',Canceled:'bad',Available:'ok'})[s.status]+'">'+esc(tr(s.status,labels[s.status]))+'</span></td></tr>'));
}
function editor(){
  const {draft:d,locked}=dialog;
  return `<div class="fields two">
    <label class="field span">${tr('Public holiday name','Tên ngày nghỉ lễ')} *
      <input id="h-name" required maxlength="100" value="${esc(d.name)}"><span id="err-name" class="error"></span></label>
    <div class="field span">${countriesLabel()} *
      <div class="check-list" id="h-countries">${COUNTRIES.map(c=>'<label>'+checkbox('data-country="'+c+'"'+disabled(locked),c,d.countries.includes(c))+c+'</label>').join('')}</div>
      <span id="err-countries" class="error"></span></div>
    <label class="field">${dateFrom()} *${dateField(d.from,dateFrom(),'required id="h-from"',locked)}<span class="error" id="err-from"></span></label>
    <label class="field">${dateTo()}${dateField(d.to,dateTo(),'id="h-to"',locked||!validDate(d.from))}<span class="error" id="err-to"></span></label>
    <label class="field span">${noteLabel()}<textarea maxlength="500" id="h-note">${esc(d.note)}</textarea></label>
    </div>${locked?'<div class="note neutral">'+tr('This holiday has started. Only the name and note can change.','Ngày lễ đã bắt đầu. Chỉ được sửa tên và ghi chú.')+'</div>':''}`;
}
const nextYear=date=>date.endsWith('-02-29')?'':(+date.slice(0,4)+1)+date.slice(4);
function copyForm(){
  const cols=[selectLabel(),nameLabel(),countriesLabel(),tr('Source dates','Ngày nguồn'),tr('New start','Từ ngày mới'),tr('New end','Đến ngày mới'),tr('Status','Trạng thái'),tr('Error','Lý do lỗi'),tr('Warning','Cảnh báo')];
  return table(cols,dialog.rows.map((d,i)=>`<tr>
    <td>${checkbox('data-row="'+i+'"',selectLabel()+' '+d.name,d.on)}</td>
    <td class="name">${esc(d.name)}</td><td>${chips(d)}</td><td>${dateRange(d.source)}</td>
    ${['from','to'].map((key,j)=>'<td>'+dateField(d[key],cols[j+4]+' '+d.name,'data-row="'+i+'" data-key="'+key+'"')+'</td>').join('')}
    <td id="valid-${i}"></td><td class="error" id="reason-${i}"></td><td class="warning" id="warn-${i}"></td>
    </tr>`));
}
const validDate=s=>/^\d{4}-\d\d-\d\d$/.test(s)&&iso(parse(s))===s;
function errors(d,copy=false){
  const err={};
  if(!d.name.trim())err.name=tr('Please enter a public holiday name.','Vui lòng nhập Tên Public holiday.');
  if(!d.countries.length)err.countries=tr('Please enter Country.','Vui lòng nhập Country.');
  if(!d.from)err.from=copy?tr('Missing start date','Thiếu Từ ngày'):tr('Please enter From.','Vui lòng nhập Từ ngày.');
  else if(!validDate(d.from))err.from=tr('Invalid date','Sai định dạng ngày');
  else if(!dialog.locked&&d.from<TODAY_ISO)err.from=copy?tr('Past date','Ngày đã qua'):tr('You cannot create or move a public holiday into the past.','Không tạo hoặc dời Public holiday về ngày đã qua.');
  if(!d.to&&copy&&d.source.to.endsWith('-02-29')&&d.source.from!==d.source.to)err.to=tr('Missing end date','Thiếu Đến ngày');
  else if(d.to&&!validDate(d.to))err.to=tr('Invalid date','Sai định dạng ngày');
  else if(d.to&&d.to<d.from)err.to=copy?tr('End before start','Đến ngày trước Từ ngày'):tr('To must be on or after From.','Đến ngày phải bằng hoặc sau Từ ngày.');
  return err;
}
const normalized=d=>({...d,name:d.name.trim(),note:d.note.trim(),to:d.to||d.from});
const different=(a,b)=>!a||a.from!==b.from||a.to!==b.to||a.countries.length!==b.countries.length||a.countries.some(c=>!b.countries.includes(c));
function warnings(d,others){
  const clashes=others.filter(h=>d.id!==h.id&&overlap(d,h));
  return clashes.length?tr('Overlaps ','Trùng với ')+clashes.map(h=>h.name+' ('+dateRange(h)+')').join(', '):'';
}
function impactHTML({slots,events}){
  const section=(name,count,hint,body,style)=>`<section class="impact"><h3>${name} · ${count}</h3><div class="note ${style}">${hint}</div>${body}</section>`;
  return (slots.length?section(tr('Affected visit slots','Khung giờ tham quan bị ảnh hưởng'),slots.length,
    tr('When you save, choose whether to keep or cancel these slots.','Khi lưu, chọn giữ hoặc hủy các khung giờ này.'),
    holidaySlots(slots),'warn'):'')+
    (events.length?section(tr('Overlapping events','Sự kiện trùng ngày'),events.length,
    tr('These events overlap the public holiday and will remain unchanged.','Các sự kiện dưới đây trùng Public holiday và được giữ nguyên.'),
    table([tr('Centre','Cơ sở'),tr('Event','Sự kiện'),tr('Type','Loại'),tr('Date and time','Ngày giờ'),tr('Created by','Người tạo')],events.map(e=>{
      const time=dmy(e.date)+(e.allDay?'':' '+e.start)+(e.endDate!==e.date?' – '+dmy(e.endDate):'')+(e.allDay?'':' – '+e.end);
      return '<tr>'+[e.centre,e.title,e.kind,time,e.by].map(x=>'<td>'+esc(x)+'</td>').join('')+'</tr>';
    })),'neutral'):'');
}
function preview(){
  let rows=[],warning='';
  if(dialog.kind==='copy'){
    const drafts=dialog.rows.map(d=>({...normalized(d),error:Object.values(errors(d,true))[0]}));
    rows=drafts.filter(d=>d.on&&!d.error);
    const others=db.holidays.concat(rows);
    drafts.forEach((d,i)=>{
      $('#valid-'+i).innerHTML=d.error?'<span class="badge bad">'+tr('Error','Lỗi')+'</span>':'<span class="badge ok">'+tr('Valid','Hợp lệ')+'</span>';
      $('#reason-'+i).textContent=d.error||'';
      $('#warn-'+i).textContent=d.error?'':warnings(d,others);
    });
    $('[data-action="save"]').disabled=!rows.length;
  }else{
    const d=normalized(dialog.draft),err=errors(d);
    for(const key of ['name','countries','from','to']){
      const msg=dialog.submitted||key==='to'||(key==='from'&&d.from)?err[key]:'';
      $('#err-'+key).textContent=msg||'';
      $('#h-'+key).classList.toggle('invalid',!!msg);
    }
    if(!err.countries&&!err.from&&!err.to)warning=warnings(d,db.holidays);
    if(!Object.keys(err).length)rows=[d];
  }
  const affected=rows.filter(d=>different(dialog.h,d));
  const signature=JSON.stringify(affected.map(d=>[d.id,d.from,d.to,d.countries]));
  if(dialog.signature!==signature){
    dialog.signature=signature;
    dialog.impact=publicImpact(db,affected);
  }
  const impact=dialog.impact;
  $('#impact').innerHTML=(warning?'<div class="note warn">'+esc(warning)+'</div>':'')+impactHTML(impact);
  return {rows,impact};
}
function addAudit(h,action,at,details={}){
  db.holidayHistory.unshift({holiday:h.id,name:h.name,countries:h.countries,action,by,at,...details});
}
function saveRows(){
  dialog.submitted=true;
  const {rows,impact}=preview();
  if(!rows.length){$('.invalid')?.scrollIntoView({block:'center'});return}
  if(impact.slots.length){dialog={kind:'choice',form:dialog,rows,impact};render();return}
  commitRows(rows,impact,true);
}
function commitRows(rows,impact,keep){
  const at=new Date().toISOString(),old=dialog.h,copy=dialog.kind==='copy';
  const skipped=copy?dialog.rows.length-rows.length:0;
  for(const row of rows){
    const {name,from,to,countries,note}=row;
    const h={...old,id:old?.id||'h'+db.next++,name,from,to,countries,note,level:'Country',
      createdAt:old?.createdAt||at,createdBy:old?.createdBy||by,updatedBy:by,updatedAt:at};
    const slots=impact.slots.filter(s=>s.holidayId===row.id);
    const changes=slots.length?applyPublicHoliday(db,h,slots,by,at,keep):{};
    if(slots.length)changes.slotDecision=keep?'keep':'cancel';
    if(old){
      const fields=['name','countries','from','to','note'];
      const value=(obj,key)=>key==='countries'?countryList(obj):['from','to'].includes(key)?dmy(obj[key]):obj[key]||'';
      const changed=fields.filter(k=>value(old,k)!==value(h,k));
      if(!changed.length){dialog=null;render();return}
      db.holidays[db.holidays.indexOf(old)]=h;
      changed.forEach((key,i)=>addAudit(h,'Edited',at,{field:key[0].toUpperCase()+key.slice(1),before:value(old,key),after:value(h,key),...(i===0?changes:{})}));
    }else{
      if(copy)h.sourceId=row.source.id;
      db.holidays.push(h);
      addAudit(h,copy?'Copied':'Created',at,{after:holidaySummary(h),sourceId:h.sourceId,
        source:copy?row.source.name+' · '+dateRange(row.source):'',...changes});
    }
  }
  if(copy)db.holidayHistory.unshift({action:'Copy batch',name:by,created:rows.length,skipped,by,at});
  f={...filters(),year:+rows[0].from.slice(0,4)};
  finish(copy?tr(rows.length+' created · '+skipped+' skipped','Đã tạo '+rows.length+' · Bỏ qua '+skipped):tr('Public holiday saved.','Đã lưu ngày nghỉ lễ.'));
}
function finish(msg){
  try{localStorage.setItem(CAL_KEY,JSON.stringify(db));revision=snapshot();message=msg}
  catch{reload();message='';toast(tr('Unable to save. Check browser storage.','Không lưu được. Kiểm tra dung lượng trình duyệt.'))}
  selected.clear();dialog=null;render();
}
app.addEventListener('click',e=>{
  if(e.target.matches('.picker')&&e.target.showPicker)e.target.showPicker();
});
function resetSelection(){selected.clear();message='';render()}
app.addEventListener('click',e=>{
  const button=e.target.closest('[data-action]');
  if(!button||button.disabled)return;
  const {action,id}=button.dataset;
  if(dialog&&!button.closest('.dialog'))return;
  if(revision!==snapshot()){
    reload();dialog=null;render();toast(tr('The calendar changed. Review the updated list and try again.','Lịch vừa thay đổi. Vui lòng kiểm tra lại trước khi lưu.'));return;
  }
  if(!dialog)message='';
  const h=get(id);
  if(action==='close'){dialog=dialog.form||null;render();return}
  if(action==='tab'){tab=id;resetSelection();return}
  if(action==='clear'){f=filters();resetSelection();return}
  if(action==='view'&&h){dialog={kind:'view',h};render();return}
  if(admin()&&dialog?.kind==='choice'&&['keep-slots','drop-slots'].includes(action)){
    const {rows,impact,form}=dialog;dialog=form;commitRows(rows,impact,action==='keep-slots');return
  }
  if(!admin())return;
  if(action==='create'||(action==='edit'&&h)){
    const draft=h?clone(h):{id:'new',name:'',countries:[scope()[0]],from:'',to:'',note:''};
    dialog={kind:'editor',h,draft,locked:h&&h.from<=TODAY_ISO};
  }else if(action==='copy'&&selected.size){
    const rows=list().filter(h=>selected.has(h.id)).map(source=>({...source,id:'copy-'+source.id,source,on:true,from:nextYear(source.from),to:nextYear(source.to)}));
    dialog={kind:'copy',rows};
  }else if(action==='delete'&&h?.from>TODAY_ISO)dialog={kind:'delete',h};
  else if(action==='confirm-delete'&&dialog?.kind==='delete'&&dialog.h.from>TODAY_ISO){
    const h=dialog.h;
    db.holidays=db.holidays.filter(item=>item.id!==h.id);
    addAudit(h,'Deleted',new Date().toISOString(),{before:holidaySummary(h)});
    finish(tr('Public holiday deleted.','Đã xóa ngày nghỉ lễ.'));return;
  }else if(action==='save'&&['copy','editor'].includes(dialog?.kind)){saveRows();return}
  render();
});
app.addEventListener('change',e=>{
  const t=e.target;
  if(dialog)return;
  if(t.id==='f-year'){f.year=+t.value;resetSelection()}
  if(t.dataset.filter){
    f.countries=$$('[data-filter]:checked').map(el=>el.dataset.filter);resetSelection();
    $('#f-countries').open=true;
    $('[data-filter="'+t.dataset.filter+'"]').focus({preventScroll:true});
  }
  if(admin()&&t.id==='pick-all'){selected=new Set(t.checked?list().map(h=>h.id):[]);render()}
  if(admin()&&t.dataset.pick){
    if(t.checked)selected.add(t.dataset.pick);else selected.delete(t.dataset.pick);
    render();
  }
});
app.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='f-q'){f.q=t.value;keepFocus(t.id,resetSelection);return}
  if(!dialog||!admin())return;
  if(t.classList.contains('picker')){
    const input=t.previousElementSibling;
    input.value=dmy(t.value);
    input.dispatchEvent(new Event('input',{bubbles:true}));
    return;
  }
  if(dialog.kind==='copy'&&t.dataset.row!==undefined){
    const d=dialog.rows[+t.dataset.row];
    if(t.dataset.key){
      d[t.dataset.key]=readDate(t);
      if(t.dataset.key==='from'&&d.source.from===d.source.to&&d.source.from.endsWith('-02-29')&&!d.to&&validDate(d.from)){
        const end=t.closest('tr').querySelector('[data-key="to"]');
        d.to=d.from;end.value=dmy(d.to);end.nextElementSibling.value=d.to;
      }
    }else d.on=t.checked;
    preview();
  }else if(dialog.kind==='editor'){
    const d=dialog.draft;
    if(t.id==='h-name')d.name=t.value;
    if(t.id==='h-note')d.note=t.value;
    if(!dialog.locked){
      if(t.dataset.country)d.countries=$$('[data-country]:checked').map(el=>el.dataset.country);
      if(t.id==='h-from'){
        const next=readDate(t),end=$('#h-to');
        if(!d.to||d.to===d.from||!next){
          d.to=validDate(next)?next:'';
          end.value=dmy(d.to);end.nextElementSibling.value=d.to;
        }
        d.from=next;end.disabled=end.nextElementSibling.disabled=!validDate(next);
      }
      if(t.id==='h-to')d.to=readDate(t);
    }
    preview();
  }
});
// Keep the row menu inside the viewport even when the table scrolls horizontally.
app.addEventListener('toggle',e=>{
  const menu=e.target;
  if(!menu.open||!menu.matches('details.menu'))return;
  const box=menu.querySelector('.options'),r=menu.querySelector('summary').getBoundingClientRect();
  box.style.left=Math.max(6,r.right-box.offsetWidth)+'px';
  box.style.top=(r.bottom+box.offsetHeight+6>innerHeight?Math.max(4,r.top-box.offsetHeight-4):r.bottom+4)+'px';
},true);
document.addEventListener('scroll',()=>closeMenus(),true);
window.addEventListener('resize',()=>closeMenus());
$('#role').addEventListener('change',()=>{dialog=null;tab='list';f=filters();reload();resetSelection()});
onLangChange(render);
document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&dialog){e.preventDefault();$('.dialog-close').click()}
  if(e.key==='Tab'&&dialog){
    const fields=$$('.dialog :is(input,button,textarea,summary):not(:disabled)');
    if(e.shiftKey&&document.activeElement===fields[0]){e.preventDefault();fields.at(-1).focus()}
    else if(!e.shiftKey&&document.activeElement===fields.at(-1)){e.preventDefault();fields[0].focus()}
  }
});
window.addEventListener('storage',e=>{if(e.key===CAL_KEY&&!dialog){reload();render()}});
render();
