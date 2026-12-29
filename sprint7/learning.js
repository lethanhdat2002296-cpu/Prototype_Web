'use strict';
const page=window.s7Screen||new URLSearchParams(location.search).get('screen')||'enrichment',main=document.querySelector('main'),modal=document.querySelector('dialog'),askBox=document.querySelector('#ask'),roleBox=document.querySelector('#role');
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
// Names and text people typed: the VN switch must not translate them.
const RAW='data-no-i18n',own=x=>'<span '+RAW+'>'+esc(x||'—')+'</span>',OWN=/^(Reason for ending enrolment|Programme name|Default fee item|Classes|Fee item|Fee name|Teacher|Rating scale|Classroom|Level|Course name|Provider|Course|Class|Description|Caption|Album|Child|Private line|Summary|Domain comment|Remarks)( |$)/;
const uid=()=>crypto.randomUUID(),date=x=>x?x.split('-').reverse().join('/'):'—',now=()=>page==='enrichment'?testNow():new Date().toLocaleString('en-GB',{timeZone:'Asia/Singapore'}),read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
// The day the prototype works on. Only Enrichment courses can change it (test-tools.js).
let today=Enrichment7.today;
const storageKey=Enrichment7.key,noticeKey='bba-s7-notices-v1';
const ROLES={
 feeitems:[['hq','HQ Admin'],['finance','Finance'],['view','Read only']],
 enrichment:[['hq','HQ Admin'],['team','HQ Enrichment team'],...[...new Set(Enrichment7.classes.map(t=>t.trainer))].map((name,i)=>[i?'trainer-'+i:'trainer','Enrichment Trainer · '+name]),['view','Read only']],
 charges:[['hq','HQ Admin'],['team','HQ Enrichment team'],['finance','Finance'],['view','Read only']],
 moderation:[['cd','Centre Director · Tampines'],['delegate','Photo reviewer · Tampines'],['priya','Teacher · Priya Nair'],['mei','Teacher · Mei Chen'],['expired','Delegate · Expired'],['view','HQ · Read only']],
 reports7:[['lead','Homeroom Teacher · Priya'],['teacher','Co-teacher · Mei'],['cd','Centre Director · Tampines'],['hqadmin','HQ Admin'],['view','HQ Curriculum · Read only']]
};
// BBA-209 shows the same course screens, so it has the same trainers.
ROLES.charges.splice(3,0,...ROLES.enrichment.filter(r=>r[0].startsWith('trainer')));
let db,role,tab='',timed,act,filters={},pageNo=1,limit=20,sorted={i:-1,dir:1},folded=false;
const roleName=()=>ROLES[page]?.find(r=>r[0]===role)?.[1]||'';
const btn=(t,a,id='',cls='',attr='')=>'<button type="button" class="'+cls+'" data-act="'+a+'" data-id="'+esc(id)+'" '+attr+'>'+esc(t)+'</button>';
const primary=(t,a,id,attr)=>btn(t,a,id,'primary',attr);
const icon=path=>'<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
const title=(t,info='',actions='')=>'<header><div><h1>'+esc(t)+'</h1><p class="muted">'+esc(info)+'</p></div><div class="bar">'+actions+'</div></header>'+noticeBox();
const field=(t,html,wide=false)=>'<label class="field'+(wide?' wide':'')+'"><span>'+esc(t)+'</span>'+html+'</label>';
const inp=(name,val='',type='text',attr='')=>'<input name="'+name+'" type="'+type+'" value="'+esc(val)+'" '+attr+'>';
const area=(name,val='',attr='')=>'<textarea name="'+name+'" '+attr+'>'+esc(val)+'</textarea>';
const opts=(list,v)=>list.map(x=>{const [id,t,raw]=Array.isArray(x)?x:[x,x];return '<option '+(raw?RAW:'')+' value="'+esc(id)+'"'+(String(id)===String(v)?' selected':'')+'>'+esc(t)+'</option>'}).join('');
const sel=(name,list,val,attr='')=>'<select name="'+name+'" '+attr+'>'+opts(list,val)+'</select>';
const filter=(k,choices,placeholder='All')=>sel(k,[['',placeholder],...choices],filters[k],'aria-label="'+esc(placeholder)+'" data-filter');
const tabs=(list)=>'<nav>'+list.map(([k,n])=>btn(n,'tab',k,tab===k?'active':'',tab===k?'aria-current="page"':'')).join('')+'</nav>';
const pill=t=>'<span class="pill '+(/^(Posted|Published|Present|Active|Taken|Inprocess|In progress|Sent|Completed|Ready to send|Visible to parents)$/.test(t)?'ok':/^(Sent back|Absent|Needs attention|Withdrawn|Graduated|Failed|Hidden from parents)$/.test(t)?'back':/^(To review|Temporary withdrawal|Part-way|Waiting for review|Not taken|Not Marked|Tag removed for parents)$/.test(t)?'wait':/^(Scheduled|With the director|On leave)$/.test(t)?'blue':'')+'">'+esc(t)+'</span>';
const note=(t,warn=false)=>'<div class="note'+(warn?' warn':'')+'">'+esc(t)+'</div>';
const demo=html=>'<div class="demo"><small>Demo controls</small><div class="bar">'+html+'</div></div>';
const facts=rows=>rows.map(([k,v])=>'<div class="kv"><span>'+esc(k)+'</span><strong '+(OWN.test(k)?RAW:'')+'>'+esc(v||'—')+'</strong></div>').join('');
const dayCell=x=>'<span data-order="'+esc(x||'')+'">'+date(x)+'</span>';
// Who created a record, and on which day.
const createdCell=log=>{const x=(log||[]).filter(l=>l.action==='Created').at(-1);return x?'<span data-order="'+esc(stamp(x.at))+'">'+own(x.by)+'</span><small>'+esc(x.at.split(',')[0])+'</small>':'—'};
// The same in two columns.
const createdCells=log=>{const x=(log||[]).filter(l=>l.action==='Created').at(-1);return x?[own(x.by),'<span data-order="'+esc(stamp(x.at))+'">'+esc(x.at.split(',')[0])+'</span>']:['—','—']};
// '22/12/2026, 11:03' as a sortable value
const stamp=x=>{const m=String(x).match(/^(\d\d)\/(\d\d)\/(\d{4}),? ?(.*)$/);return m?m[3]+m[2]+m[1]+' '+(m[4]+':00').slice(0,8):String(x)};
const timeCell=x=>'<span data-order="'+esc(stamp(x||''))+'">'+esc(x||'—')+'</span>';
const NONE='No matching records';
const grid=(cols,rows,sort=false)=>'<div class="scroll"><table><thead><tr>'+cols.map((c,i)=>sort&&c&&!String(c).startsWith('<')&&c!=='Actions'?'<th aria-sort="'+(sorted.i===i?sorted.dir>0?'ascending':'descending':'none')+'">'+btn(c,'sort',i,'sort')+'</th>':'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.map(r=>typeof r==='string'?r:'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join(''):'<tr><td class="empty" colspan="'+cols.length+'">'+NONE+'</td></tr>')+'</tbody></table></div>';
const actionMenu=(name,id,actions)=>{const list=actions.filter(Boolean);return list.length?btn('⋯','menu',id,'dots','aria-label="Actions for '+esc(name)+'" aria-haspopup="menu" aria-expanded="false" data-items="'+esc(JSON.stringify(list))+'"'):''};
const match=(k,v)=>!filters[k]||filters[k]===v;
const search=t=>!filters.q||t.toLowerCase().includes(filters.q.toLowerCase().trim());
const orderOf=cell=>{const s=String(cell),m=s.match(/data-order="([^"]*)"/);return m?m[1]:s.replace(/<[^>]*>/g,' ').trim()};
function list(label,cols,rows,extra='',withSearch=true){
 if(sorted.i>=0)rows=rows.slice().sort((a,b)=>sorted.dir*orderOf(a[sorted.i]).localeCompare(orderOf(b[sorted.i]),'en',{numeric:true,sensitivity:'base'}));
 const pages=Math.max(1,Math.ceil(rows.length/limit));pageNo=Math.min(pageNo,pages);
 const from=rows.length?(pageNo-1)*limit+1:0,to=Math.min(pageNo*limit,rows.length);
 return '<div class="list-tab">'+icon('<path d="M3 5h18M3 10h18M3 15h18M3 20h18M8 5v15"/>')+'<span>'+esc(label)+'</span></div><section class="panel"><div class="tools">'+
 (withSearch?'<label>'+icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>')+inp('q',filters.q,'search','placeholder="Search" aria-label="Search" data-filter')+'</label>':'<span></span>')+
 '<span class="total"><span>Total</span> <b>'+rows.length+'</b></span><div>'+(extra?'<button type="button" data-act="fold" aria-expanded="'+!folded+'">'+icon('<path d="M3 4h18l-7 9v7l-4-2v-5z"/>')+'<span>Filter</span></button>':'')+
 btn('⋯','menu','list','','aria-label="List options" aria-haspopup="menu" aria-expanded="false" data-items="'+esc(JSON.stringify([['Clear filters','clear']]))+'"')+'</div></div>'+
 (extra?'<div class="filters"'+(folded?' hidden':'')+'>'+extra+'</div>':'')+grid(cols,rows.slice((pageNo-1)*limit,pageNo*limit),true)+
 '<div class="pager"><small role="status">Showing '+from+' to '+to+' of '+rows.length+'</small><div>'+[['«',1,'first',pageNo===1],['‹',pageNo-1,'prev',pageNo===1]].map(([t,n,l,off])=>btn(t,'page',n,'','aria-label="'+l+'"'+(off?' disabled':''))).join('')+'<b>'+pageNo+'</b>'+[['›',pageNo+1,'next',pageNo===pages],['»',pages,'last',pageNo===pages]].map(([t,n,l,off])=>btn(t,'page',n,'','aria-label="'+l+'"'+(off?' disabled':''))).join('')+sel('size',[20,50,100],limit,'aria-label="Rows per page" data-filter')+'</div></div></section>'
}
// ---- Dialogs -------------------------------------------------------------
const REQUIRED='This field is required.';
function fieldError(form,name,msg){
 const el=form.elements[name],node=el instanceof RadioNodeList?el[0]:el,host=node?.closest('.group,.field,.target')||node?.parentElement;if(!host)return;
 host.querySelector('.field-error')?.remove();host.insertAdjacentHTML('beforeend','<small class="field-error" role="alert">'+esc(msg)+'</small>');node.setAttribute('aria-invalid','true');return node
}
function clearErrors(form){form.querySelectorAll('.field-error[role=alert]').forEach(e=>e.remove());form.querySelectorAll('[aria-invalid]').forEach(e=>e.removeAttribute('aria-invalid'));form.querySelector('.error').textContent=''}
// Each message sits under its own field; the first one gets the focus.
function showErrors(form,errors){const nodes=errors.map(([name,msg])=>fieldError(form,name,msg));nodes.find(Boolean)?.focus();return !errors.length}
function build(box,t,body,save,fn,extra){
 box.innerHTML='<form novalidate><header><h2>'+esc(t)+'</h2>'+btn('×','close','','link','aria-label="Close"')+'</header><div class="content">'+body+'</div><footer><span role="alert" class="error"></span>'+btn(save?'Cancel':'Close','close')+extra+(save?'<button type="submit" class="primary">'+esc(save)+'</button>':'')+'</footer></form>';
 const form=box.querySelector('form');
 form.onsubmit=e=>{e.preventDefault();if(!fn)return;clearErrors(form);
  let errors=[...form.querySelectorAll('[required]:not(:disabled)')].filter(el=>!el.value.trim()&&!(el.validity.badInput)).map(el=>[el.name,el.dataset.required||REQUIRED]);
  for(const g of form.querySelectorAll('.group[data-required]'))if(!g.querySelector('input:checked'))errors.push([g.dataset.required,REQUIRED]);
  // A form can add its own checks, so every wrong field is shown at once, from top to bottom.
  if(form.checks){
   const own=form.checks(),place=([name])=>[...form.elements].indexOf(form.elements[name]);
   errors=[...own,...errors.filter(([name])=>!own.some(x=>x[0]===name))].sort((a,b)=>place(a)-place(b))
  }
  const data=new FormData(form),values=Object.fromEntries(data);
  if(!showErrors(form,errors))return;
  try{fn(values,data,form)}catch(err){fail(err.message)}};
 // Correcting a field removes its message straight away.
 form.addEventListener('input',e=>{const host=e.target.closest('.field,.group');host?.querySelector('.field-error[role=alert]')?.remove();e.target.removeAttribute('aria-invalid')},true);
 if(form.querySelector('.lookup'))bindLookups(form);
 if(!box.open)box.showModal();box.scrollTop=0;return form
}
function openForm(t,body,save='',fn=null,large=false,extra=''){modal.className=large?'large':'';return build(modal,t,body,save,fn,extra)}
// A question on top of an open form. Cancel returns to the form with everything still typed in it.
const ask=(t,body,save,fn)=>build(askBox,t,body,save,fn,'');
const closeAll=()=>{if(askBox.open)askBox.close();if(modal.open)modal.close()};
const fail=msg=>{const box=askBox.open?askBox:modal.open?modal:null;if(box)box.querySelector('.error').textContent=msg;else toast(msg)};
function toast(msg){const o=$('#toast');o.hidden=false;o.textContent=msg;clearTimeout(timed);timed=setTimeout(()=>o.hidden=true,4200)}
function audit(item,action,info=''){(item.log??=[]).unshift({at:now(),by:roleName(),action,info})}
// 'Caption · old → new': the label is translated, the values are not. A comment is a value on its own.
const logLine=t=>{const named=t.match(/^(Fee item|Fee name|Reason for ending enrolment) · (.*)$/s);if(named)return '<span>'+named[1]+'</span> · '+own(named[2]);const m=t.match(/^(.+?) · (.* → .*)$/s);return m&&(OWN.test(m[1])||/ · Remarks/.test(t))?esc(m[1])+' · '+own(m[2]):esc(t)};
const historyBox=item=>'<details><summary>Change log</summary>'+grid(['When','Action','Details','By'],(item.log||[]).map(l=>[esc(l.at),esc(l.action),String(l.info||'').split(' / ').map(logLine).join('<br>'),esc(l.by)]))+'</details>';
const change=(label,a,b)=>label+' · '+(a===''||a==null?'—':a)+' → '+(b===''||b==null?'—':b);
function save(msg='Changes saved.'){
 const prior=read(storageKey,null);
 if((prior?.rev||0)!==(db.rev||0)){db=prior||createData();closeAll();render();return toast('This was changed in another window. Check the latest values and try again.')}
 db.rev=(db.rev||0)+1;localStorage.setItem(storageKey,JSON.stringify(db));closeAll();render();toast(msg)
}
// ---- In-app notifications -----------------------------------------------
const notices=()=>read(noticeKey,[]);
function notify(where,to,heading,text,target){localStorage.setItem(noticeKey,JSON.stringify([{id:uid(),page:where,to,at:now(),title:heading,text,target},...notices()]))}
function noticeBox(){
 const mine=notices().filter(n=>n.page===page&&page!=='charges'&&n.to.includes(role)&&!n.read?.includes(role));
 return mine.length?'<section class="notices" aria-label="Notifications">'+mine.slice(0,3).map(n=>'<div><b>'+esc(n.title)+'</b><span>'+esc(n.text)+'</span><small>'+esc(n.at)+'</small>'+btn('View','notice',n.id,'link')+btn('×','dismiss',n.id,'link','aria-label="Dismiss notification"')+'</div>').join('')+'</section>':''
}
function readNotice(id){const all=notices(),n=all.find(x=>x.id===id);if(n)(n.read??=[]).push(role);localStorage.setItem(noticeKey,JSON.stringify(all));return n}
// ---- Events --------------------------------------------------------------
let opener=null,openerTop=0;
function closeMenu(focus=false){if(!$('#menu'))return;$('#menu').remove();opener?.setAttribute('aria-expanded','false');if(focus&&opener?.isConnected)opener.focus();opener=null}
function dispatch(a,id,el){
 if(a==='menu'){
  const pop=document.createElement('div');pop.id='menu';pop.setAttribute('role','menu');pop.innerHTML=JSON.parse(el.dataset.items).map(([t,k])=>btn(t,k,id,k==='delete'?'danger':'','role="menuitem"')).join('');
  (modal.open?modal:document.body).append(pop);opener=el;el.setAttribute('aria-expanded','true');
  const rect=el.getBoundingClientRect();openerTop=rect.top;pop.style.left=Math.max(5,rect.left-pop.offsetWidth-4)+'px';pop.style.top=(rect.bottom+pop.offsetHeight+8>innerHeight?Math.max(5,rect.top-pop.offsetHeight-4):rect.bottom+4)+'px';return
 }
 if(a==='close'){(el.closest('dialog')||modal).close();return}
 if(a==='tab'||a==='clear'){filters={};pageNo=1;sorted={i:-1,dir:1};if(a==='tab')tab=id;return render()}
 if(a==='fold'){folded=!folded;return render()}
 if(a==='sort'){sorted={i:+id,dir:sorted.i===+id?-sorted.dir:1};pageNo=1;render();$$('th .sort').find(b=>b.dataset.id===id)?.focus();return}
 if(a==='page'){pageNo=+id;return render()}
 if(a==='dismiss'){readNotice(id);return render()}
 if(a==='notice'){const n=readNotice(id);if(n&&n.page!==page&&!window.s7Screen){top.location.href=new URL('../index.html?sprint=7&tab='+n.page+'&target='+encodeURIComponent(n.target),location.href).href;return}render();return openTarget(n?.target)}
 act(a,id,el)
}
// Opens what a notification is about.
function openTarget(target){
 if(!target)return;
 act?.(page==='moderation'?'show':'view',target)
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]'),repeat=el&&el===opener;closeMenu();if(el&&!repeat)dispatch(el.dataset.act,el.dataset.id,el)});
document.addEventListener('keydown',e=>{
 const pop=$('#menu');if(!pop)return;
 if(e.key==='Escape'){e.preventDefault();closeMenu(true)}
 if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const items=[...pop.children],i=items.indexOf(document.activeElement);items[(i+(e.key==='ArrowDown'?1:-1)+items.length)%items.length].focus()}
});
// A scroll that was already running when the menu opened does not move its button, so it stays open.
document.addEventListener('scroll',()=>{if(opener&&Math.abs(opener.getBoundingClientRect().top-openerTop)>2)closeMenu()},true);
main.addEventListener('input',e=>{const t=e.target;if(!t.hasAttribute('data-filter'))return;
 if(page==='feeitems'&&t.name==='country'){delete filters.brand;delete filters.centre;delete filters.citizenship}
 if(t.name==='centre')delete filters.room;
 if(page==='reports7'&&['brand','centre'].includes(t.name)){delete filters.cls;delete filters.teacher}
 if(t.name==='brand'){delete filters.centre;delete filters.term}if(t.name==='centre')delete filters.term;
 if(t.name==='size')limit=+t.value;else filters[t.name]=t.value;pageNo=1;const cursor=t.selectionStart;render();const same=main.querySelector('[data-filter][name="'+t.name+'"]');same?.focus();if(t.type==='search')same.setSelectionRange(cursor,cursor)});
function render(){closeMenu();if(page==='moderation')reviewPage();else if(page==='reports7')reportPage();else if(page==='feeitems')FeeItems.render();else learningPage()}
function start(){
 if(page==='feeitems'){document.body.classList.add('ems-fees');limit=10}
 if(page==='enrichment')applyClock();
 db=read(storageKey,null)||createData();
 const roles=ROLES[page];
 roleBox.innerHTML=opts(roles,roles[0][0]);roleBox.hidden=window!==parent;
 roleBox.onchange=()=>{if(role===roleBox.value)return;role=roleBox.value;if(['enrichment','charges'].includes(page)){openedRoom='';previousList=null;markDraft={}}if(page==='reports7'){openedBook='';openedPart='';listBefore=null}tab='';filters={};pageNo=1;sorted={i:-1,dir:1};closeAll();render()};roleBox.onchange();
 const reload=()=>{
  if(modal.open||askBox.open){
   // A course draft can stay open while the user updates its price book.
   const form=modal.querySelector('form');
   if(form?.refreshCatalogue&&!askBox.open){
    const latest=read(storageKey,null)||createData();
    if(latest.rev!==db.rev&&latest.revision84!==db.revision84&&latest.revision84===latest.rev){
     const sameClasses=JSON.stringify(latest.rooms)===JSON.stringify(db.rooms)&&JSON.stringify(latest.students)===JSON.stringify(db.students);
     if(sameClasses&&JSON.stringify(db.courses)===JSON.stringify(latest.courses)&&JSON.stringify(db.registers)===JSON.stringify(latest.registers)){
      // Keep the form's class references, but merge the new book and billing audit.
      db={...latest,courses:db.courses,rooms:db.rooms,students:db.students};form.refreshCatalogue()
     }
    }
   }
   return
  }
  if(page==='enrichment')applyClock();
  db=read(storageKey,null)||createData();render()
 };
 window.addEventListener('storage',reload);
 if(window.frameElement)new MutationObserver(()=>{if(!window.frameElement.hidden)reload()}).observe(window.frameElement,{attributes:true,attributeFilter:['hidden']});
}
