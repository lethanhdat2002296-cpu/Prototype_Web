'use strict';
const page=window.s7Screen||new URLSearchParams(location.search).get('screen')||'enrichment',main=document.querySelector('main'),modal=document.querySelector('dialog'),roleBox=document.querySelector('#role');
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>'&#'+c.charCodeAt(0)+';');
const uid=()=>crypto.randomUUID(),today='2026-12-23',date=x=>x?x.split('-').reverse().join('/'):'—',now=()=>new Date().toLocaleString('en-GB',{timeZone:'Asia/Singapore'}),read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const storageKey='bba-s7-learning-v1';
let db,role,tab='',timed,act,filters={},pageNo=1,limit=20;
const btn=(t,a,id='',cls='',attr='')=>'<button type="button" class="'+cls+'" data-act="'+a+'" data-id="'+esc(id)+'" '+attr+'>'+esc(t)+'</button>';
const primary=(t,a,id,attr)=>btn(t,a,id,'primary',attr);
const title=(t,info='',actions='')=>'<header><div><h1>'+esc(t)+'</h1><p class="muted">'+esc(info)+'</p></div><div class="bar">'+actions+'</div></header>';
const field=(t,html,wide=false)=>'<label class="field'+(wide?' wide':'')+'"><span>'+esc(t)+'</span>'+html+'</label>';
const inp=(name,val='',type='text',attr='')=>'<input name="'+name+'" type="'+type+'" value="'+esc(val)+'" '+attr+'>';
const area=(name,val='',attr='')=>'<textarea name="'+name+'" '+attr+'>'+esc(val)+'</textarea>';
const opts=(list,v)=>list.map(x=>{const [id,t]=Array.isArray(x)?x:[x,x];return '<option value="'+esc(id)+'"'+(String(id)===String(v)?' selected':'')+'>'+esc(t)+'</option>'}).join('');
const sel=(name,list,val,attr='')=>'<select name="'+name+'" '+attr+'>'+opts(list,val)+'</select>';
const filter=(k,choices,placeholder='All')=>sel(k,[['',placeholder],...choices],filters[k],'aria-label="'+esc(placeholder)+'" data-filter');
const tabs=(list)=>'<nav>'+list.map(([k,n])=>btn(n,'tab',k,tab===k?'active':'')).join('')+'</nav>';
const pill=t=>'<span class="pill '+(/^(Posted|Published|Present|Active|Taken|Inprocess|Sent|Completed|Ready to send)$/.test(t)?'ok':/^(Sent back|Absent|Needs attention|Withdrawn|Failed)$/.test(t)?'back':/^(To review|Temporary withdrawal|Part-way|Waiting for review|Not taken)$/.test(t)?'wait':/^(Scheduled|With the director)$/.test(t)?'blue':'')+'">'+esc(t)+'</span>';
const note=(t,warn=false)=>'<div class="note'+(warn?' warn':'')+'">'+esc(t)+'</div>';
const facts=rows=>rows.map(([k,v])=>'<div class="kv"><span>'+esc(k)+'</span><strong>'+esc(v||'—')+'</strong></div>').join('');
const grid=(cols,rows)=>'<div class="scroll"><table><thead><tr>'+cols.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+(rows.length?rows.map(r=>typeof r==='string'?r:'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join(''):'<tr><td class="empty" colspan="'+cols.length+'">No matching records</td></tr>')+'</tbody></table></div>';
const actionMenu=(name,id,actions)=>{const list=actions.filter(Boolean);return list.length?btn('⋯','menu',id,'dots','aria-label="Actions for '+esc(name)+'" aria-haspopup="true" data-items="'+esc(JSON.stringify(list))+'"'):''};
const match=(k,v)=>!filters[k]||filters[k]===v;
const search=t=>!filters.q||t.toLowerCase().includes(filters.q.toLowerCase().trim());
function list(label,cols,rows,extra='',withSearch=true){
 const pages=Math.max(1,Math.ceil(rows.length/limit));pageNo=Math.min(pageNo,pages);
 return '<div class="list-tab">☷　'+esc(label)+'</div><section class="panel"><div class="bar">'+(withSearch?inp('q',filters.q,'search','placeholder="Search" aria-label="Search" data-filter'):'')+extra+
 btn('Clear filters','clear','','link')+'<span class="grow"></span><span>Total</span><b class="pill">'+rows.length+'</b></div>'+grid(cols,rows.slice((pageNo-1)*limit,pageNo*limit))+
 '<div class="bar"><small class="grow">'+(rows.length?(pageNo-1)*limit+1:0)+' – '+Math.min(pageNo*limit,rows.length)+' / '+rows.length+'</small>'+btn('‹','page',pageNo-1,'',pageNo===1?'disabled':'')+pageNo+btn('›','page',pageNo+1,'',pageNo===pages?'disabled':'')+sel('size',[20,50,100],limit,'aria-label="Rows per page" data-filter')+'</div></section>'
}
function openForm(t,body,save='',fn=null,large=false,extra=''){
 modal.className=large?'large':'';
 modal.innerHTML='<form><header><h2>'+esc(t)+'</h2>'+btn('×','close','','link','aria-label="Close"')+'</header><div class="content">'+body+'</div><footer><span role="alert" class="error"></span>'+btn(save?'Cancel':'Close','close')+extra+(save?'<button type="submit" class="primary">'+esc(save)+'</button>':'')+'</footer></form>';
 const form=modal.querySelector('form');
 form.onsubmit=e=>{e.preventDefault();if(!fn)return;let data=new FormData(form);try{fn(Object.fromEntries(data),data,form)}catch(err){fail(err.message)}};
 if(!modal.open)modal.showModal();modal.scrollTop=0;return form;
}
const fail=msg=>{if(modal.open)modal.querySelector('.error').textContent=msg;else toast(msg)};
function toast(msg){const o=$('#toast');o.hidden=false;o.textContent=msg;clearTimeout(timed);timed=setTimeout(()=>o.hidden=true,3600)}
function audit(item,action,info=''){(item.log??=[]).unshift({at:now(),by:roleBox.selectedOptions[0].textContent,action,info})}
const historyBox=item=>'<details><summary>Change log</summary>'+grid(['When','Action','Details','By'],(item.log||[]).map(l=>[esc(l.at),esc(l.action),esc(l.info),esc(l.by)]))+'</details>';
function save(msg='Changes saved.'){
 const prior=read(storageKey,null);
 if((prior?.rev||0)!==(db.rev||0)){db=prior||createData();modal.close();render();return toast('Settings changed elsewhere. Review the latest values and try again.')}
 recordCharges(prior||createData());
 db.childEnrichment={};for(const r of db.students){const t=room(r.room);(db.childEnrichment[r.child]??=[]).push({cls:t.name,prog:courseFor(t.course).name,sched:t.schedule,trainer:t.trainer,start:r.start,end:stopInfo(r).last,how:'Enrichment'})}
 db.rev=(db.rev||0)+1;localStorage.setItem(storageKey,JSON.stringify(db));modal.close();render();toast(msg)
}
function closeMenu(){$('#menu')?.remove()}
function dispatch(a,id,el){
 if(a==='menu'){
  const pop=document.createElement('div');pop.id='menu';pop.innerHTML=JSON.parse(el.dataset.items).map(([t,k])=>btn(t,k,id,k==='delete'?'danger':'')).join('');
  (modal.open?modal:document.body).append(pop);const rect=el.getBoundingClientRect();pop.style.left=Math.max(5,rect.left-pop.offsetWidth-5)+'px';pop.style.top=(Math.max(5,Math.min(rect.top,innerHeight-pop.offsetHeight-8)))+'px';return
 }
 if(a==='close'){modal.close();return}
 if(a==='tab'||a==='clear'){filters={};pageNo=1;if(a==='tab')tab=id;return render()}
 if(a==='page'){pageNo=+id;return render()}
 act(a,id,el)
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-act]'),repeat=el&&el.dataset.act==='menu'&&$('#menu')?.dataset.id===el.dataset.id;closeMenu();if(el&&!repeat){dispatch(el.dataset.act,el.dataset.id,el);if($('#menu'))$('#menu').dataset.id=el.dataset.id}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&$('#menu')){e.preventDefault();closeMenu()}});
document.addEventListener('scroll',closeMenu,true);
main.addEventListener('input',e=>{const t=e.target;if(!t.hasAttribute('data-filter'))return;
 if(t.name==='centre')delete filters.room;
 if(t.name==='size')limit=+t.value;else filters[t.name]=t.value;pageNo=1;const cursor=t.selectionStart;render();if(t.type==='search'){let q=main.querySelector('[name=q]');q.focus();q.setSelectionRange(cursor,cursor)}});
function render(){closeMenu();if(page==='moderation')reviewPage();else if(page==='reports7')reportPage();else if(page==='charges')billingPage();else learningPage()}
function start(){
 db=read(storageKey,null)||createData();
 const roles=page==='moderation'?[['cd','Centre Director · Tampines'],['delegate','Photo reviewer · Tampines'],['expired','Delegate · Expired'],['view','HQ · Read only']]:
 page==='reports7'?[['lead','Homeroom Teacher · Priya'],['teacher','Co-teacher · Mei'],['cd','Centre Director · Tampines'],['view','HQ · Read only']]:
 [['hq','HQ Admin'],['team','HQ Enrichment team'],...(page==='charges'?[['finance','Finance · Sent charges']]:[['trainer','Enrichment Trainer · Mei Ling Chua']]),['view','Read only']];
 roleBox.innerHTML=opts(roles,roles[0][0]);roleBox.hidden=window!==parent;
 roleBox.onchange=()=>{if(role===roleBox.value)return;role=roleBox.value;tab='';filters={};pageNo=1;modal.close();render()};roleBox.onchange();
 if(page==='enrichment'&&!window.s7Screen){const student=new URLSearchParams(parent.location.search).get('student');if(student&&db.students.some(x=>x.id===student)){tab='students';render();learningAction('student',student)}}
 window.addEventListener('storage',e=>{if(!modal.open){if(e.key===storageKey)db=read(storageKey,null)||createData();render()}});
 if(window.frameElement)new MutationObserver(()=>{if(!window.frameElement.hidden&&!modal.open){db=read(storageKey,null)||createData();render()}}).observe(window.frameElement,{attributes:true,attributeFilter:['hidden']});
}