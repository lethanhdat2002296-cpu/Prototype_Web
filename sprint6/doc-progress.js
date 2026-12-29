'use strict';
// One screen per requirement document, grouped by sprint, with a shared status for progress reports.
(() => {
  // Tabs carry the ticket of their document; a document without its own ticket keeps the screen name.
  // also: a supporting screen in the sidebar of the document, without a requirement document of its own.
  // panes: every screen covered by the ticket. The sidebar shows only the screens of the open document.
  const DOCS={
    5:[
      {id:'academic',name:'Academic year & terms'},
      {id:'scales',code:'BBA-115',name:'Rating scales'},
      {id:'checklists',code:'BBA-114',name:'Checklist templates'},
      {id:'calendar',code:'BBA-117',name:'Release calendar'},
      {id:'progress',bare:true,name:'Progress reports'}
    ],
    6:[
      {id:'child',code:'BBA-67',name:'Children'},
      {id:'pickup',code:'BBA-169/181/182',name:'Pickup',also:['contacts']},
      {id:'visits',code:'BBA-156/157',name:'Calender',panes:{visits:'Calender',events:'Event catalogue',holidays:'Public Holidays'}},
      {id:'comms',code:'BBA-180',name:'Communication settings'},
      {id:'schedules',bare:true,name:'School schedules'}
    ],
    7:[{"id":"enrichment","code":"BBA-210/207/208","name":"Enrichment","panes":{"enrichment":"Enrichment","feeitems":"Fee items"}},{"id":"moderation","code":"BBA-211/212","name":"Class updates"},{"id":"reports7","code":"BBA-213/214/215/216","name":"Progress reports","also":["checklists","scales","calendar"]}],
    8:[{"id":"charges","code":"BBA-209","name":"Enrichment billing"}]
  };
  const reported=()=>Object.keys(DOCS).filter(n=>DOCS[n].length).map(Number);
  // Kept here so that common words such as Done do not change translations on other screens.
  const VI={'Fee items':'Khoản phí','Enrichment':'Ngoại khóa','Enrichment billing':'Tính phí ngoại khóa','Class updates':'Bài cập nhật lớp','Documents':'Tài liệu','Progress':'Tiến độ','Document progress':'Tiến độ tài liệu','Each document has one screen. Update its status here to report progress.':'Mỗi tài liệu có một màn hình. Cập nhật trạng thái tại đây để báo cáo tiến độ.',
    'Copy report':'Sao chép báo cáo','Report copied.':'Đã sao chép báo cáo.','Could not copy the report.':'Không sao chép được báo cáo.','Loading…':'Đang tải…',
    'Not done':'Chưa hoàn thành','In review':'Chờ duyệt','Done':'Hoàn thành','completed':'hoàn thành','Document':'Tài liệu','Screen':'Màn hình','Status':'Trạng thái','Updated at':'Ngày cập nhật','Actions':'Thao tác','Actions for':'Thao tác cho',
    'Open screen':'Mở màn hình','Open document':'Mở tài liệu','Update status':'Cập nhật trạng thái','Screens without a document:':'Màn hình chưa có tài liệu:','Your name':'Tên của bạn','Cancel':'Hủy','Save':'Lưu','Close':'Đóng',
    'Enter your name.':'Vui lòng nhập tên của bạn.','Status updated.':'Đã cập nhật trạng thái.','The status has changed. Check the latest status and try again.':'Trạng thái đã thay đổi. Vui lòng xem trạng thái mới nhất và thử lại.',
    'Could not save the status. Please try again.':'Không lưu được trạng thái. Vui lòng thử lại.','Could not load document statuses.':'Không tải được trạng thái tài liệu.',
    'Academic year & terms':'Năm học và học kỳ','Rating scales':'Thang đánh giá','Checklist templates':'Mẫu bảng kiểm','Release calendar':'Lịch phát hành','Children':'Hồ sơ trẻ','Pickup':'Đón trẻ','Calender':'Lịch','Event catalogue':'Danh mục sự kiện','Public Holidays':'Ngày nghỉ lễ','Communication settings':'Cài đặt liên lạc','School schedules':'Lịch học','Progress reports':'Báo cáo tiến bộ',
    'Document status':'Trạng thái tài liệu','Prototype':'Prototype','Confirmed':'Đã hoàn thành','Not confirmed':'Chưa xác nhận','Prototypes confirmed':'Prototype đã hoàn thành','open comments':'bình luận chưa xử lý','Relationship':'Quan hệ','Contacts':'Liên hệ','My approvals':'Chờ tôi duyệt'};
  const t=text=>document.documentElement.lang==='vi'&&VI[text]||text;
  const STATUS={todo:'Not done',review:'In review',done:'Done'};
  const tracked=Object.values(DOCS).flat().filter(d=>!d.bare);
  const workspace=document.querySelector('.workspace');
  const nav=document.createElement('nav'),page=document.createElement('section'),dialog=document.createElement('dialog');
  nav.className='doc-tabs';
  page.className='doc-progress';page.hidden=true;
  dialog.className='doc-dialog';dialog.setAttribute('aria-labelledby','doc-dialog-title');
  // A downloaded copy keeps the filtered sidebar only.
  const standalone=window.prototypeExport;
  const strip=document.createElement('div');strip.className='doc-strip';strip.append(nav);
  for(const part of [nav,page,dialog])part.dataset.noI18n='';
  if(!standalone)workspace.querySelector('.demo-role-strip').after(strip);workspace.append(page);document.body.append(dialog);
  document.body.classList.add('has-doc-tabs');
  let statuses={},prototypes={},pins=[],loaded=false,notice='',open=false;
  const h=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const statusOf=id=>statuses[id]?.status||'todo';
  const screens=d=>Object.entries(d.panes||{[d.id]:d.name});
  const nameOf=d=>screens(d).map(([,name])=>t(name)).join(', ');
  const titleOf=id=>sourceRequirements[id].title.replace(/\.docx$/,'');
  // Checklist templates and rating scales belong to Sprint 5, and to Progress reports when opened from there.
  const openDoc=()=>{const now=visible();return docOf(now==='child'&&pickupDocument?'pickup':reportDocument&&reportSetup.includes(now)?'reports7':now)};
  const docOf=pane=>Object.values(DOCS).flat().find(d=>d.also?.includes(pane)||screens(d).some(([id])=>id===pane));
  const doneIn=list=>list.filter(d=>statusOf(d.id)==='done').length;
  const day=at=>new Date(at).toLocaleDateString('en-GB');
  const visible=()=>[...document.querySelectorAll('.pane')].find(p=>!p.hidden)?.id;

  function drawSide(now){
    if(['pickup','contacts'].includes(now))pickupDocument=true;else if(now!=='child')pickupDocument=false;
    const url=new URL(location.href),reports=openDoc()?.id==='reports7',keep=now==='child'&&pickupDocument?'pickup':reports&&now!=='reports7'?'reports':'';
    if(keep!==(url.searchParams.get('doc')||'')){
      if(keep)url.searchParams.set('doc',keep);else url.searchParams.delete('doc');
      history.replaceState(null,'',url);
    }
    const pickup=openDoc()?.id==='pickup',link=document.querySelector('[data-relationship]');
    const side=document.querySelector('.side'),owns=id=>docOf(id)===openDoc();
    const kept=id=>!standalone||standalone.panes.includes(id);
    const off=(node,on)=>{if(node.classList.contains('doc-off')!==on)node.classList.toggle('doc-off',on)};
    for(const b of side.querySelectorAll('.utility'))off(b,!pickup||!kept('pickup'));
    off(link,!pickup||!kept('child'));link.classList.toggle('active',now==='child');
    for(const a of side.querySelectorAll('.school-links a'))off(a,!owns(a.dataset.school));
    for(const b of side.querySelectorAll('[data-s6nav]'))off(b,!owns(b.dataset.s6nav)||!kept(b.dataset.s6nav));
    for(const b of side.querySelectorAll('[data-s5sub]'))off(b,now==='progress'||reports);
    for(const b of side.querySelectorAll('[data-report-pane]')){off(b,!reports||!kept(b.dataset.reportPane));b.classList.toggle('active',b.dataset.reportPane===now)}
    for(const g of side.querySelectorAll('.group'))off(g,pickup&&!kept('child')&&!kept('contacts')||!(g.dataset.group||'').split(' ').includes(DOCS[5].some(d=>d.id===now)?'learning':pickup?'child':now));
  }
  function drawTabs(){
    const list=DOCS[sprint],now=visible(),docs=list.filter(d=>!d.bare);
    drawSide(now);
    if(standalone)return;
    nav.setAttribute('aria-label',t('Documents'));
    nav.innerHTML='<button type="button" class="doc-report" data-doc-report aria-pressed="'+open+'"><span>'+t('Progress')+'</span> <b>'+(loaded?doneIn(docs)+'/'+docs.length:'…')+'</b></button>'+
      list.map(d=>{
        const s=!d.bare&&loaded?statusOf(d.id):'';
        return '<button type="button" data-doc-open="'+d.id+'"'+(d.bare?'':' title="'+h(screens(d).map(([id,name])=>t(name)+' · '+titleOf(id)).join('\n'))+'"')+' aria-current="'+(!open&&d===openDoc()?'page':'false')+'"><i class="doc-dot '+s+'" aria-hidden="true"></i><span>'+h(d.code||t(d.name))+'</span>'+(d.code?'<small class="doc-sr">'+h(nameOf(d))+'</small>':'')+(s?'<small class="doc-sr">'+t(STATUS[s])+'</small>':'')+(prototypes[d.id]?.done?'<b class="doc-check" title="'+t('Prototype')+': '+t('Confirmed')+'">✓</b>':'')+'</button>';
      }).join('');
    document.dispatchEvent(new Event('prototype-screen'));
    if(innerWidth<900)nav.querySelector(open?'[aria-pressed=true]':'[aria-current=page]')?.scrollIntoView({block:'nearest',inline:'center'});
  }
  function menu(d){
    return '<details class="menu"><summary aria-label="'+t('Actions for')+' '+h(d.code||nameOf(d))+'">⋯</summary><div class="options">'+
      '<button type="button" data-doc-open="'+d.id+'">'+t('Open screen')+'</button>'+
      screens(d).map(([id,name],i,all)=>'<button type="button" data-doc-source="'+id+'">'+t('Open document')+(all.length>1?' · '+h(t(name)):'')+'</button>').join('')+
      (loaded?'<button type="button" data-doc-edit="'+d.id+'">'+t('Update status')+'</button>':'')+'</div></details>';
  }
  const openPins=d=>pins.filter(p=>p.module===d.id&&p.status==='open').length;
  function proto(d){
    const p=prototypes[d.id],n=openPins(d);
    return '<span class="doc-status '+(p?.done?'done':'')+'">'+t(p?.done?'Confirmed':'Not confirmed')+'</span>'+
      (p?.done?'<small>'+day(p.at)+' · '+h(p.by)+'</small>':'')+(n?'<small>'+n+' '+t('open comments')+'</small>':'');
  }
  function table(n){
    const docs=DOCS[n].filter(d=>!d.bare),bare=DOCS[n].filter(d=>d.bare);
    return '<section class="doc-card"><header><h2>Sprint '+n+'</h2><span><b>'+doneIn(docs)+'/'+docs.length+'</b> <span>'+t('completed')+'</span></span></header>'+
      '<div class="doc-bar" aria-hidden="true"><i style="width:'+(100*doneIn(docs)/docs.length)+'%"></i></div><div class="doc-scroll"><table><thead><tr>'+
      ['Document','Screen','Document status','Prototype'].map(x=>'<th>'+t(x)+'</th>').join('')+'<th aria-label="'+t('Actions')+'"></th></tr></thead><tbody>'+
      docs.map(d=>{
        const r=statuses[d.id],s=statusOf(d.id);
        return '<tr data-doc="'+d.id+'"><td>'+screens(d).map(([id])=>'<div>'+h(titleOf(id))+'</div>').join('')+'</td><td>'+screens(d).map(([id,name])=>'<div><button type="button" class="doc-link" data-doc-open="'+id+'">'+h(t(name))+'</button></div>').join('')+(d.code?'<small>'+d.code+'</small>':'')+'</td>'+
          '<td><span class="doc-status '+s+'">'+t(STATUS[s])+'</span>'+(r?'<small>'+day(r.at)+' · '+h(r.by)+'</small>':'')+'</td><td>'+proto(d)+'</td><td>'+menu(d)+'</td></tr>';
      }).join('')+'</tbody></table></div>'+
      (bare.length?'<p class="doc-bare"><span>'+t('Screens without a document:')+'</span> '+bare.map(d=>'<button type="button" class="doc-link" data-doc-open="'+d.id+'">'+h(t(d.name))+(prototypes[d.id]?.done?' ✓':'')+'</button>').join(' · ')+'</p>':'')+'</section>';
  }
  function drawPage(){
    if(!open)return;
    const count=k=>tracked.filter(d=>statusOf(d.id)===k).length;
    page.innerHTML='<header class="doc-head"><div><h1>'+t('Document progress')+'</h1><p>'+t('Each document has one screen. Update its status here to report progress.')+'</p></div>'+
      (loaded?'<button type="button" class="doc-primary" data-doc-copy>'+t('Copy report')+'</button>':'')+'</header><p role="status" class="doc-notice">'+h(t(notice))+'</p>'+
      (loaded?'<div class="doc-counts">'+['done','review','todo'].map(k=>'<div class="'+k+'"><b>'+count(k)+'</b><span>'+t(STATUS[k])+'</span></div>').join('')+'</div>'+reported().map(table).join(''):'<p>'+t('Loading…')+'</p>');
  }
  const draw=()=>{drawTabs();drawPage()};
  function show(on){
    if(open===on)return;
    open=on;notice='';
    page.hidden=!on;document.body.classList.toggle('doc-report-open',on);
    const url=new URL(location.href);
    if(on)url.searchParams.set('report','1');else url.searchParams.delete('report');
    history.replaceState(null,'',url);
    draw();
  }
  function go(id,document){
    show(false);
    if(document==='reports7'){setSprint(7,id);return}
    pickupDocument=['pickup','relationship','contacts'].includes(id);
    const n=Number(Object.keys(DOCS).find(k=>DOCS[k].includes(docOf(id)))||6);
    if(n!==6||['schedules','comms'].includes(id)){setSprint(n,id)}
    else if(id==='pickup'){setSprint(6,'pickup');pickupNavigate('approvals')}
    else if(id==='relationship')document.querySelector('[data-relationship]').click();
    else (document.querySelector('.side [data-s6nav="'+id+'"]')||document.querySelector('[data-pane="'+id+'"]')).click();
    if(sprint!==n&&id!=='relationship')setSprint(n,id);
  }
  // Prefer the live record; the published copy keeps the page readable if the service is down.
  async function load(){
    for(const url of ['/api/feedback','review-feedback.json']){
      try{
        const r=await fetch(url,{cache:'no-store'});
        if(!r.ok)continue;
        const data=await r.json();
        statuses=data.statuses||{};prototypes=data.prototypes||{};pins=data.pins||[];loaded=true;break;
      }catch{}
    }
    if(!loaded)notice='Could not load document statuses.';
    draw();
  }
  function edit(id){
    const d=tracked.find(x=>x.id===id),since=statuses[id]?.at||'';
    let name='';try{name=localStorage.getItem('bba-review-name')||''}catch{}
    dialog.innerHTML='<form novalidate><header><h2 id="doc-dialog-title">'+t('Update status')+'</h2><button type="button" data-doc-close aria-label="'+t('Close')+'">×</button></header>'+
      '<div class="doc-fields"><p><strong>'+h((d.code?d.code+' · ':'')+nameOf(d))+'</strong>'+screens(d).map(([id])=>'<small>'+h(titleOf(id))+'</small>').join('')+'</p>'+
      '<label><span>'+t('Status')+'</span><select name="status">'+Object.entries(STATUS).map(([k,v])=>'<option value="'+k+'"'+(k===statusOf(id)?' selected':'')+'>'+t(v)+'</option>').join('')+'</select></label>'+
      '<label><span>'+t('Your name')+'</span><input name="by" maxlength="80" autocomplete="name" value="'+h(name)+'"></label><p role="alert" hidden></p></div>'+
      '<footer><button type="button" data-doc-close>'+t('Cancel')+'</button><button type="submit" class="doc-primary">'+t('Save')+'</button></footer></form>';
    const form=dialog.querySelector('form'),alert=form.querySelector('[role=alert]'),save=form.querySelector('[type=submit]');
    const fail=text=>{alert.textContent=t(text);alert.hidden=false};
    form.oninput=()=>{alert.hidden=true};
    form.onsubmit=async e=>{
      e.preventDefault();
      const status=form.elements.status.value,by=form.elements.by.value.trim();
      if(status===statusOf(id)){dialog.close();return}
      if(!by){fail('Enter your name.');form.elements.by.focus();return}
      save.disabled=true;
      try{
        const r=await fetch('/api/feedback',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({operation:'docStatus',module:id,status,reviewer:by,since})});
        if(r.status===409){dialog.close();await load();notice='The status has changed. Check the latest status and try again.';draw();return}
        if(!r.ok)throw Error();
        statuses[id]=await r.json();
        try{localStorage.setItem('bba-review-name',by)}catch{}
        dialog.close();notice='Status updated.';draw();
      }catch{fail('Could not save the status. Please try again.')}
      finally{save.disabled=false}
    };
    dialog.showModal();form.elements.status.focus();
  }
  const label=d=>nameOf(d)+(d.code?' ('+d.code+')':'');
  async function copy(){
    const text=[t('Document progress')+' · '+new Date().toLocaleDateString('en-GB'),
      ...reported().flatMap(n=>{
        const docs=DOCS[n].filter(d=>!d.bare);
        return ['','Sprint '+n+': '+doneIn(docs)+'/'+docs.length+' '+t('completed'),
          ...['done','review','todo'].flatMap(k=>{const l=docs.filter(d=>statusOf(d.id)===k);return l.length?['- '+t(STATUS[k])+': '+l.map(label).join('; ')]:[]}),
          '- '+t('Prototypes confirmed')+' '+docs.filter(d=>prototypes[d.id]?.done).length+'/'+docs.length+(docs.some(d=>prototypes[d.id]?.done)?': '+docs.filter(d=>prototypes[d.id]?.done).map(label).join('; '):'')];
      })].join('\n');
    try{await navigator.clipboard.writeText(text);notice='Report copied.'}catch{notice='Could not copy the report.'}
    drawPage();
  }
  document.addEventListener('click',e=>{
    page.querySelectorAll('.menu[open]').forEach(m=>{if(!m.contains(e.target)||e.target.closest('button'))m.open=false});
    const b=e.target.closest('button,a');if(!b)return;
    const {docOpen,docEdit,docSource}=b.dataset;
    if('docReport' in b.dataset){show(!open);return}
    if(docOpen){go(docOpen);return}
    if(docEdit){edit(docEdit);return}
    if(docSource){window.open(sourceRequirements[docSource].url,'_blank','noopener');return}
    if('docCopy' in b.dataset){copy();return}
    if('docClose' in b.dataset){dialog.close();return}
    // Any other navigation leaves the report.
    if(e.isTrusted&&(b.matches('[data-pane],[data-s6nav],[data-report-pane],[data-relationship],[data-sprint]')||b.closest('.school-links')||b.matches('.side .utility')))show(false);
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')page.querySelectorAll('.menu[open]').forEach(m=>m.open=false)});
  page.addEventListener('toggle',e=>{
    const m=e.target;if(!m.matches?.('.menu[open]'))return;
    page.querySelectorAll('.menu[open]').forEach(x=>{if(x!==m)x.open=false});
    m.dataset.at=page.scrollTop;
    const r=m.querySelector('summary').getBoundingClientRect(),box=m.querySelector('.options');
    box.style.left=Math.max(4,r.right-box.offsetWidth)+'px';
    box.style.top=(r.bottom+box.offsetHeight+8>innerHeight?r.top-box.offsetHeight-4:r.bottom+4)+'px';
  },true);
  page.addEventListener('scroll',()=>page.querySelectorAll('.menu[open]').forEach(m=>{if(Math.abs(page.scrollTop-m.dataset.at)>4)m.open=false}));
  const watcher=new MutationObserver(drawTabs);
  for(const pane of document.querySelectorAll('.pane'))watcher.observe(pane,{attributes:true,attributeFilter:['hidden']});
  new MutationObserver(draw).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  drawTabs();
  if(standalone)return;
  // Shared with the prototype review and download tools.
  window.prototypeDocs={
    strip,t,h,day,go,load,draw,nameOf,screens,openPins,
    current:()=>open?null:openDoc(),pane:visible,reportOpen:()=>open,
    get pins(){return pins},get prototypes(){return prototypes},get loaded(){return loaded}
  };
  if(new URL(location.href).searchParams.has('report'))show(true);
  load();
})();
