'use strict';
// Reviewer tools for the open prototype: confirm it, pin comments to it, download it.
(() => {
  const docs=window.prototypeDocs;if(!docs)return;
  const {t:label,h,day}=docs,exporter=window.prototypeExports;
  const VI={'Mark complete':'Xác nhận hoàn thành','Completed':'Đã hoàn thành','Comments':'Bình luận','Download HTML':'Tải HTML','Download all':'Tải tất cả','Preparing…':'Đang tạo file…',
    'Could not create the file. Please try again.':'Không tạo được file. Vui lòng thử lại.','Prototype review':'Duyệt prototype',
    'Mark this prototype as complete?':'Xác nhận prototype này đã hoàn thành?','Undo completion?':'Hủy hoàn thành?','Undo completion':'Hủy hoàn thành',
    'The prototype will go back to not confirmed so it can be changed.':'Prototype sẽ trở về trạng thái chưa xác nhận để điều chỉnh thêm.',
    'open comments remain.':'bình luận chưa xử lý.','Completed by':'Người xác nhận:','Your name':'Tên của bạn','Cancel':'Hủy','Close':'Đóng','Enter your name.':'Vui lòng nhập tên của bạn.',
    'Names and comments are public on GitHub.':'Tên và bình luận được lưu công khai trên GitHub.',
    'Could not save. Please try again.':'Không lưu được. Vui lòng thử lại.','Someone changed this first. Check the latest version and try again.':'Có người vừa thay đổi. Vui lòng xem bản mới nhất và thử lại.',
    'Add comment':'Thêm bình luận','Click the screen to place a comment':'Bấm vào vị trí muốn bình luận trên màn hình','Open':'Chưa xử lý','Resolved':'Đã xử lý',
    'No open comments.':'Không có bình luận chưa xử lý.','No resolved comments.':'Chưa có bình luận nào được xử lý.','Could not load comments.':'Không tải được bình luận.',
    'Write a comment':'Nhập bình luận','Reply':'Trả lời','Post':'Gửi','Save':'Lưu','Edit':'Chỉnh sửa','Resolve':'Đánh dấu đã xử lý','Reopen':'Mở lại','edited':'đã sửa',
    'reply':'trả lời','replies':'trả lời','Enter a comment.':'Vui lòng nhập bình luận.','Saving…':'Đang lưu…','Actions for comment':'Thao tác cho bình luận',
    'This spot is not on the screen right now. It may be inside a dialog, or the screen has changed.':'Vị trí này hiện không có trên màn hình. Có thể nó nằm trong hộp thoại hoặc giao diện đã thay đổi.'};
  const t=text=>document.documentElement.lang==='vi'&&VI[text]||label(text);
  const make=(tag,cls)=>{const n=document.createElement(tag);n.className=cls;n.dataset.noI18n='';return n};
  const tools=make('div','proto-tools'),panel=make('aside','pin-panel'),layer=make('div','pin-layer'),card=make('div','pin-card'),dialog=make('dialog','doc-dialog');
  panel.hidden=layer.hidden=card.hidden=true;
  docs.strip.append(tools);document.body.append(panel,layer,card,dialog);
  dialog.setAttribute('aria-labelledby','proto-title');
  let open=false,placing=false,filter='open',selected=null,draft=null,shown='',busy=false,notice='';
  const reviewer=()=>{try{return localStorage.getItem('bba-review-name')||''}catch{return ''}};
  const remember=name=>{try{localStorage.setItem('bba-review-name',name)}catch{}};
  const doc=()=>docs.current();
  const frame=()=>document.getElementById(docs.pane());
  const pinsOf=d=>docs.pins.filter(p=>p.module===d.id);
  const when=at=>day(at)+' '+new Date(at).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
  async function send(payload){
    const r=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)});
    if(!r.ok)throw Object.assign(Error(),{status:r.status});
    return r.json();
  }
  const problem=e=>e.status===409?'Someone changed this first. Check the latest version and try again.':'Could not save. Please try again.';

  // ---- Toolbar -----------------------------------------------------------
  function drawTools(){
    const d=doc();tools.hidden=!d;if(!d)return;
    const state=docs.prototypes[d.id],n=docs.openPins(d),files=exporter.screens(d);
    const download=files.length===1?'<button type="button" data-proto="download" data-file="0"'+(busy?' disabled':'')+'><span aria-hidden="true">⭳</span><em>'+t(busy?'Preparing…':'Download HTML')+'</em></button>':
      '<details class="menu"><summary'+(busy?' aria-disabled="true"':'')+' aria-label="'+t('Download HTML')+'"><span aria-hidden="true">⭳</span><em>'+t(busy?'Preparing…':'Download HTML')+'</em></summary><div class="options">'+
        files.map((f,i)=>'<button type="button" data-proto="download" data-file="'+i+'">'+h(t(f.name))+'</button>').join('')+
        '<button type="button" data-proto="download" data-file="all">'+t('Download all')+' ('+files.length+')</button></div></details>';
    tools.innerHTML=(docs.loaded?'<button type="button" data-proto="confirm" class="'+(state?.done?'is-done':'')+'"'+(state?.done?' title="'+h(state.by+' · '+when(state.at))+'"':'')+'><span aria-hidden="true">✓</span><em>'+t(state?.done?'Completed':'Mark complete')+'</em></button>':'')+
      '<button type="button" data-proto="comments" aria-expanded="'+open+'"><span aria-hidden="true">🗨</span><em>'+t('Comments')+'</em>'+(n?'<b>'+n+'</b>':'')+'</button>'+download;
    tools.querySelectorAll('button,summary').forEach(b=>b.title||=b.innerText.trim());
  }
  async function download(choice){
    if(busy)return;
    const all=exporter.screens(doc());
    busy=true;drawTools();
    try{await exporter.download(choice==='all'?all:[all[Number(choice)]])}
    catch{busy=false;message('Could not create the file. Please try again.')}
    busy=false;drawTools();
  }
  function message(text){
    dialog.innerHTML='<form method="dialog"><header><h2 id="proto-title">'+t('Download HTML')+'</h2></header><div class="doc-fields"><p>'+t(text)+'</p></div><footer><button class="doc-primary">'+t('Close')+'</button></footer></form>';
    dialog.showModal();
  }
  function confirmPrototype(){
    const d=doc(),state=docs.prototypes[d.id],done=!state?.done,n=docs.openPins(d);
    dialog.innerHTML='<form novalidate><header><h2 id="proto-title">'+t(done?'Mark this prototype as complete?':'Undo completion?')+'</h2><button type="button" data-close aria-label="'+t('Close')+'">×</button></header>'+
      '<div class="doc-fields"><p><strong>'+h((d.code?d.code+' · ':'')+docs.nameOf(d))+'</strong>'+
      (done?n?'<small>'+n+' '+t('open comments remain.')+'</small>':'':'<small>'+t('Completed by')+' '+h(state.by)+' · '+when(state.at)+'</small><small>'+t('The prototype will go back to not confirmed so it can be changed.')+'</small>')+'</p>'+
      '<label><span>'+t('Your name')+'</span><input name="by" maxlength="80" autocomplete="name" value="'+h(reviewer())+'"></label><p role="alert" hidden></p></div>'+
      '<footer><button type="button" data-close>'+t('Cancel')+'</button><button type="submit" class="doc-primary">'+t(done?'Mark complete':'Undo completion')+'</button></footer></form>';
    const form=dialog.querySelector('form'),alert=form.querySelector('[role=alert]'),save=form.querySelector('[type=submit]');
    const fail=text=>{alert.textContent=t(text);alert.hidden=false};
    form.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>dialog.close());
    form.onsubmit=async e=>{
      e.preventDefault();
      const by=form.elements.by.value.trim();
      if(!by){fail('Enter your name.');form.elements.by.focus();return}
      save.disabled=true;
      try{
        docs.prototypes[d.id]=await send({operation:'prototype',module:d.id,done,reviewer:by,since:state?.at||''});
        remember(by);dialog.close();docs.draw();
      }catch(err){
        save.disabled=false;fail(problem(err));
        if(err.status===409){await docs.load();save.disabled=true}
      }
    };
    dialog.showModal();(reviewer()?save:form.elements.by).focus();
  }

  // ---- Where a comment is pinned -----------------------------------------
  const ATTRS=['data-action','data-id','data-date','data-child','name'];
  function pathOf(node){
    const parts=[];
    for(let el=node;el&&el!==el.ownerDocument.documentElement;el=el.parentElement){
      if(el.tagName==='BODY'){parts.unshift('body');break}
      if(el.id&&el.ownerDocument.querySelectorAll('#'+CSS.escape(el.id)).length===1){parts.unshift('#'+CSS.escape(el.id));break}
      const tag=CSS.escape(el.localName),named=tag+ATTRS.filter(a=>el.getAttribute(a)).map(a=>'['+a+'="'+CSS.escape(el.getAttribute(a))+'"]').join('');
      const peers=[...el.parentElement.children];
      if(named!==tag&&peers.filter(p=>p.matches(named)).length===1)parts.unshift(named);
      else parts.unshift(tag+':nth-of-type('+(peers.filter(p=>p.localName===el.localName).indexOf(el)+1)+')');
    }
    return parts.join(' > ');
  }
  const NAV='nav button,.segmented button,.rating-tabs button';
  const isCurrent=b=>b.matches('.active,.current,[aria-current=page],[aria-pressed=true],[aria-selected=true]');
  // The tabs and record that were open, so the same view can be recognised and reopened.
  function stateOf(f){
    const w=f.contentWindow,steps=[...f.contentDocument.querySelectorAll(NAV)].filter(b=>b.offsetHeight&&isCurrent(b)).map(pathOf).slice(0,6);
    return {steps,...(w.reviewState?{screen:w.reviewState()}:{})};
  }
  function spot(pin,f,state){
    if(pin.pane!==f.id||state!==JSON.stringify(pin.anchor.state))return null;
    let el;try{el=f.contentDocument.querySelector(pin.anchor.path)}catch{}
    if(!el)return null;
    const r=el.getBoundingClientRect();if(!r.width||!r.height)return null;
    const x=r.left+r.width*pin.anchor.x,y=r.top+r.height*pin.anchor.y;
    // Hidden behind a dialog or scrolled out of view.
    const top=f.contentDocument.elementFromPoint(Math.min(x,r.right-1),Math.min(y,r.bottom-1));
    return top&&(el.contains(top)||top.contains(el))?{x,y}:null;
  }

  // ---- Pins on the screen --------------------------------------------------
  function drawPins(){
    const f=frame(),d=doc();
    layer.hidden=!open||!d||!f?.contentDocument?.body;
    if(layer.hidden){if(!card.hidden)card.hidden=true;return}
    const box=f.getBoundingClientRect();
    Object.assign(layer.style,{left:box.left+'px',top:box.top+'px',width:box.width+'px',height:box.height+'px'});
    panel.style.top=Math.max(0,box.top)+'px';
    layer.classList.toggle('placing',placing);
    let state='';try{state=JSON.stringify(stateOf(f))}catch{}
    const list=pinsOf(d).filter(p=>p.status===filter||p.id===selected);
    const keep=new Set();
    let anchor=null;
    for(const pin of [...list,...(draft?[draft]:[])]){
      const at=spot(pin,f,state);if(!at)continue;
      const id=pin.id||'draft';keep.add(id);
      let b=layer.querySelector('[data-pin="'+id+'"]');
      if(!b){b=document.createElement('button');b.type='button';b.dataset.pin=id;layer.append(b)}
      const text=pin.id?String(pin.number):'+',cls='pin '+(pin.status||'')+(id===(selected||(draft&&'draft'))?' on':'');
      if(b.textContent!==text)b.textContent=text;if(b.className!==cls)b.className=cls;
      if(pin.id)b.setAttribute('aria-label',t('Comments')+' '+pin.number+' · '+pin.author);
      b.style.transform='translate('+Math.round(at.x)+'px,'+Math.round(at.y)+'px)';
      if(b.classList.contains('on'))anchor={x:box.left+at.x,y:box.top+at.y};
    }
    layer.querySelectorAll('[data-pin]').forEach(b=>{if(!keep.has(b.dataset.pin))b.remove()});
    placeCard(anchor,box);
  }
  function placeCard(anchor,box){
    const missing=card.querySelector('.pin-missing');
    if(card.hidden)return;
    if(missing)missing.hidden=!!anchor;
    const w=card.offsetWidth,height=card.offsetHeight,right=box.right;
    let x=anchor?anchor.x+34:right-w-14,y=anchor?anchor.y-34:box.top+14;
    if(x+w>right-8)x=anchor?anchor.x-w-14:right-w-8;
    x=Math.max(8,Math.min(innerWidth-w-8,x));y=Math.max(8,Math.min(innerHeight-height-8,y));
    card.style.left=Math.round(x)+'px';card.style.top=Math.round(y)+'px';
  }

  // ---- Thread card ---------------------------------------------------------
  const composer=(name,button,value='')=>'<form data-form="'+name+'" novalidate><textarea name="text" rows="2" maxlength="2000" placeholder="'+t(name==='reply'?'Reply':'Write a comment')+'" aria-label="'+t(name==='reply'?'Reply':'Write a comment')+'">'+h(value)+'</textarea>'+
    '<input name="by" maxlength="80" autocomplete="name" placeholder="'+t('Your name')+'" aria-label="'+t('Your name')+'" value="'+h(reviewer())+'"><p role="alert" hidden></p>'+
    (name==='new'?'<small>'+t('Names and comments are public on GitHub.')+'</small>':'')+
    '<div class="pin-actions"><button type="button" data-pin-cancel>'+t('Cancel')+'</button><button type="submit" class="doc-primary">'+t(button)+'</button></div></form>';
  function entry(pin,item){
    const reply=item===pin?'':item.id;
    return '<article data-entry="'+h(reply)+'"><header><i aria-hidden="true">'+h([...item.author][0].toUpperCase())+'</i><div><strong>'+h(item.author)+'</strong><small>'+when(item.at)+(item.editedAt?' · '+t('edited'):'')+'</small></div>'+
      '<details class="menu"><summary aria-label="'+t('Actions for comment')+' '+pin.number+' · '+h(item.author)+'">⋯</summary><div class="options"><button type="button" data-pin-edit="'+h(reply)+'">'+t('Edit')+'</button></div></details></header><p>'+h(item.text)+'</p></article>';
  }
  function drawCard(edit){
    const pin=docs.pins.find(p=>p.id===selected);
    card.hidden=!pin&&!draft;if(card.hidden)return;
    card.setAttribute('role','dialog');card.setAttribute('aria-label',pin?t('Comments')+' '+pin.number:t('Add comment'));
    if(!pin){
      card.innerHTML='<div class="pin-top"><strong>'+t('Add comment')+'</strong><button type="button" data-pin-cancel aria-label="'+t('Close')+'">×</button></div>'+composer('new','Post');
      card.querySelector('textarea').focus();
    }else{
      card.innerHTML='<div class="pin-top"><strong>#'+pin.number+'</strong><button type="button" class="pin-resolve" data-pin-status>'+(pin.status==='open'?'✓ '+t('Resolve'):t('Reopen'))+'</button><button type="button" data-pin-close aria-label="'+t('Close')+'">×</button></div>'+
        '<p class="pin-missing" hidden>'+t('This spot is not on the screen right now. It may be inside a dialog, or the screen has changed.')+'</p>'+
        '<div class="pin-thread">'+[pin,...pin.replies].map(x=>entry(pin,x)).join('')+'</div>'+composer('reply','Reply');
      if(edit!==undefined){
        const item=edit?pin.replies.find(r=>r.id===edit):pin,slot=card.querySelector('[data-entry="'+edit+'"] p');
        card.querySelector('[data-form=reply]').remove();
        slot.outerHTML=composer('edit','Save',item.text);
        card.querySelector('textarea').focus();
      }
      const thread=card.querySelector('.pin-thread');if(edit===undefined)thread.scrollTop=thread.scrollHeight;
    }
    card.dataset.edit=edit??'';
    drawPins();
  }
  const unsaved=()=>{const f=card.hidden?null:card.querySelector('textarea');return !!f&&f.value.trim()!==f.defaultValue.trim()};
  function closeCard(force){
    if(!force&&unsaved())return false;
    selected=null;draft=null;card.hidden=true;card.innerHTML='';drawPins();drawPanel();return true;
  }
  function replace(pin){const i=docs.pins.findIndex(p=>p.id===pin.id);if(i<0)docs.pins.push(pin);else docs.pins[i]=pin}
  async function stale(alert,err){
    alert.textContent=t(problem(err));alert.hidden=false;
    if(err.status===409)await docs.load();
  }
  card.addEventListener('submit',async e=>{
    e.preventDefault();
    const form=e.target,kind=form.dataset.form,text=form.elements.text.value.trim(),by=form.elements.by.value.trim();
    const alert=form.querySelector('[role=alert]'),save=form.querySelector('[type=submit]');
    const miss=(field,note)=>{alert.textContent=t(note);alert.hidden=false;form.elements[field].focus()};
    if(!text)return miss('text','Enter a comment.');
    if(!by)return miss('by','Enter your name.');
    const pin=docs.pins.find(p=>p.id===selected),edit=card.dataset.edit;
    if(kind==='edit'&&text===form.elements.text.defaultValue.trim()){drawCard();return}
    save.disabled=true;alert.textContent=t('Saving…');alert.hidden=false;
    try{
      const saved=await send(kind==='new'?{operation:'pinAdd',module:draft.module,pane:draft.pane,anchor:draft.anchor,text,reviewer:by}:
        kind==='reply'?{operation:'pinReply',module:pin.module,id:pin.id,text,reviewer:by}:
        {operation:'pinEdit',module:pin.module,id:pin.id,reply:edit||undefined,version:pin.version,text,reviewer:by});
      remember(by);replace(saved);
      if(kind==='new'){draft=null;filter='open'}
      selected=saved.id;docs.draw();drawCard();
    }catch(err){save.disabled=false;stale(alert,err)}
  });
  async function setStatus(){
    const pin=docs.pins.find(p=>p.id===selected),by=card.querySelector('[name=by]').value.trim(),alert=card.querySelector('[role=alert]');
    if(!by){alert.textContent=t('Enter your name.');alert.hidden=false;card.querySelector('[name=by]').focus();return}
    const b=card.querySelector('[data-pin-status]');b.disabled=true;
    try{
      const saved=await send({operation:'pinStatus',module:pin.module,id:pin.id,version:pin.version,status:pin.status==='open'?'resolved':'open',reviewer:by});
      remember(by);replace(saved);closeCard(true);docs.draw();
    }catch(err){b.disabled=false;stale(alert,err)}
  }

  // ---- Side panel ----------------------------------------------------------
  function drawPanel(){
    const d=doc();panel.hidden=!open||!d;
    document.body.classList.toggle('comments-open',!panel.hidden);
    if(panel.hidden)return;
    const all=pinsOf(d),list=all.filter(p=>p.status===filter).reverse(),many=exporter.screens(d).length>1;
    const names=Object.fromEntries(exporter.screens(d).map(s=>[s.pane,s.name]));
    panel.innerHTML='<header><h2>'+t('Comments')+'</h2><button type="button" data-panel="close" aria-label="'+t('Close')+'">×</button></header>'+
      '<button type="button" class="doc-primary" data-panel="add" aria-pressed="'+placing+'">'+(placing?t('Click the screen to place a comment'):'＋ '+t('Add comment'))+'</button>'+
      '<div class="pin-filter" role="group">'+['open','resolved'].map(k=>'<button type="button" data-panel="'+k+'" aria-pressed="'+(filter===k)+'">'+t(k==='open'?'Open':'Resolved')+' ('+all.filter(p=>p.status===k).length+')</button>').join('')+'</div>'+
      (docs.loaded?'':'<p class="pin-empty">'+t('Could not load comments.')+'</p>')+
      '<div class="pin-list">'+(list.map(p=>'<button type="button" data-open-pin="'+p.id+'" aria-current="'+(p.id===selected)+'"><i>'+p.number+'</i><span><strong>'+h(p.author)+'</strong><small>'+when(p.at)+(many?' · '+h(t(names[p.pane]||'')):'')+'</small><span class="pin-text">'+h(p.text)+'</span>'+(p.replies.length?'<small>'+p.replies.length+' '+t(p.replies.length===1?'reply':'replies')+'</small>':'')+'</span></button>').join('')||
        (docs.loaded?'<p class="pin-empty">'+t(filter==='open'?'No open comments.':'No resolved comments.')+'</p>':''))+'</div>';
  }
  function setPlacing(on){
    if(on&&!closeCard())return;
    placing=on;drawPanel();drawPins();
  }
  function setOpen(on){
    if(!on&&!closeCard())return;
    open=on;if(!on)placing=false;
    drawTools();drawPanel();drawPins();
    if(on)docs.load();
  }
  const pause=ms=>new Promise(r=>setTimeout(r,ms));
  // Reopen the screen, role, record and tab the comment was left on.
  async function openPin(id){
    if(!closeCard())return;
    const pin=docs.pins.find(p=>p.id===id);if(!pin)return;
    selected=id;drawCard();drawPanel();
    const {anchor}=pin,steps=anchor.state.steps||[];
    if(docs.pane()!==pin.pane)docs.go(pin.module==='pickup'&&pin.pane==='child'?'relationship':pin.pane,pin.module);
    let f=frame();
    for(let i=0;i<60&&!(f.contentDocument?.readyState==='complete'&&f.contentDocument.body?.childElementCount&&f.contentWindow.location.href!=='about:blank');i++)await pause(100);
    await pause(150);
    if(selected!==id)return;
    const role=document.querySelector('#role');
    if(anchor.role&&role.value!==anchor.role&&[...role.options].some(o=>o.value===anchor.role)){role.value=anchor.role;role.dispatchEvent(new Event('change',{bubbles:true}));await pause(80)}
    const w=f.contentWindow,find=p=>{try{return f.contentDocument.querySelector(p)}catch{return null}};
    if(anchor.state.screen&&w.openReviewState&&JSON.stringify(w.reviewState())!==JSON.stringify(anchor.state.screen)){w.openReviewState(anchor.state.screen);await pause(80)}
    for(const step of steps){const b=find(step);if(b&&!isCurrent(b)){b.click();await pause(80)}}
    find(anchor.path)?.scrollIntoView({block:'center',inline:'nearest'});
    drawPins();
  }

  // ---- Events ----------------------------------------------------------------
  layer.addEventListener('click',e=>{
    const pin=e.target.closest('[data-pin]');
    if(pin&&!placing){if(pin.dataset.pin!=='draft'&&pin.dataset.pin!==selected&&closeCard()){selected=pin.dataset.pin;drawCard();drawPanel()}return}
    if(!placing)return;
    const f=frame(),box=f.getBoundingClientRect(),x=e.clientX-box.left,y=e.clientY-box.top;
    let el=f.contentDocument.elementFromPoint(x,y)||f.contentDocument.body;
    while(el.ownerSVGElement)el=el.ownerSVGElement;
    if(el===f.contentDocument.documentElement)el=f.contentDocument.body;
    const r=el.getBoundingClientRect(),part=(v,from,size)=>Math.min(1,Math.max(0,size?(v-from)/size:0));
    placing=false;
    draft={module:doc().id,pane:f.id,anchor:{path:pathOf(el),x:part(x,r.left,r.width),y:part(y,r.top,r.height),state:stateOf(f),
      role:document.querySelector('#role').value,label:(el.innerText||'').trim().replace(/\s+/g,' ').slice(0,80)}};
    drawPanel();drawCard();
  });
  // The placement layer covers the screen, so pass scrolling through to it.
  layer.addEventListener('wheel',e=>{
    const f=frame(),box=f.getBoundingClientRect(),d=f.contentDocument;
    let el=d.elementFromPoint(e.clientX-box.left,e.clientY-box.top);
    const can=n=>{const s=f.contentWindow.getComputedStyle(n);return e.deltaY&&/auto|scroll/.test(s.overflowY)&&n.scrollHeight>n.clientHeight||e.deltaX&&/auto|scroll/.test(s.overflowX)&&n.scrollWidth>n.clientWidth};
    while(el&&el!==d.body&&!can(el))el=el.parentElement;
    (el&&el!==d.body?el:d.scrollingElement).scrollBy(e.deltaX,e.deltaY);
  },{passive:true});
  tools.addEventListener('click',e=>{
    const b=e.target.closest('[data-proto]');if(!b)return;
    const kind=b.dataset.proto;
    if(kind==='confirm')confirmPrototype();
    else if(kind==='comments')setOpen(!open);
    else{b.closest('details')?.removeAttribute('open');download(b.dataset.file)}
  });
  tools.addEventListener('toggle',e=>{
    const m=e.target;if(!m.open)return;
    if(busy){m.open=false;return}
    const r=m.getBoundingClientRect(),box=m.querySelector('.options');
    box.style.right=Math.max(6,innerWidth-r.right)+'px';box.style.top=r.bottom+4+'px';
  },true);
  panel.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if(b.dataset.openPin){openPin(b.dataset.openPin);return}
    const kind=b.dataset.panel;
    if(kind==='close')setOpen(false);
    else if(kind==='add')setPlacing(!placing);
    else if(closeCard()){filter=kind;drawPanel();drawPins()}
  });
  card.addEventListener('click',e=>{
    const b=e.target.closest('button');if(!b)return;
    if('pinClose' in b.dataset)closeCard(true);
    else if('pinCancel' in b.dataset){if(card.querySelector('[data-form=edit]'))drawCard();else closeCard(true)}
    else if('pinStatus' in b.dataset)setStatus();
    else if('pinEdit' in b.dataset)drawCard(b.dataset.pinEdit);
  });
  const closeMenus=target=>{for(const m of document.querySelectorAll('.proto-tools .menu[open],.pin-card .menu[open]'))if(!m.contains(target))m.open=false};
  const outside=e=>{closeMenus(e.target);if(!card.hidden&&!e.target.closest?.('.pin-card,.pin-layer,.pin-panel,dialog'))closeCard()};
  function escape(e){
    if(e.key!=='Escape'||dialog.open)return;
    const menu=document.querySelector('.proto-tools .menu[open],.pin-card .menu[open]');
    if(menu){menu.open=false;return}
    if(placing)setPlacing(false);else if(!card.hidden)closeCard();
  }
  document.addEventListener('pointerdown',outside);document.addEventListener('keydown',escape);
  function watch(f){
    const d=f.contentDocument;if(!d||d.prototypeWatched)return;
    d.prototypeWatched=true;
    d.addEventListener('pointerdown',outside);d.addEventListener('keydown',escape);
    d.addEventListener('scroll',()=>{if(open)drawPins()},true);
  }
  for(const f of document.querySelectorAll('.pane')){f.addEventListener('load',()=>watch(f));watch(f)}
  addEventListener('resize',()=>{if(open)drawPins()});
  // Screens redraw themselves, so keep the pins on their elements while the panel is open.
  setInterval(()=>{if(open&&!document.hidden)drawPins()},150);
  addEventListener('focus',()=>{if(open&&card.hidden)docs.load()});
  document.addEventListener('prototype-screen',()=>{
    const id=doc()?.id||'';
    if(id!==shown){shown=id;placing=false;if(docs.pins.find(p=>p.id===selected)?.module!==id)closeCard(true)}
    if(placing&&!frame())placing=false;
    drawTools();drawPanel();drawPins();
  });
  drawTools();
})();
