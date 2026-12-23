'use strict';
// School schedules follow Communication settings (BBA-180): one row per centre, a pinned
// default, and Country, Brand and Centre schedules added from the same Apply To form.
(() => {
  const store=CentreSchedule,GRID='comm-schedules',DEFAULT='@default';
  const org={...CENTRE_INFO,...ACADEMIC_CENTRES,'Agape Petaling Jaya':{country:'Malaysia',brand:'Agape'}};
  const roles=$('#role'),root=$('#school-schedules');
  const canEdit=()=>['curriculum','admin'].includes(roles.value);
  const allowed=()=>Object.keys(org).filter(name=>canEdit()||name==='Small Wonder Tampines');
  const actor=()=>roles.value==='admin'?'HQ Admin':'HQ Curriculum';
  const now=()=>new Date().toISOString();
  const days=['','Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const errors={days:'Select at least one school day.',time:'End time must be later than start time.',overlap:'These hours overlap other hours on the same day.',
    unchanged:'Change the school days or hours before saving.',level:'Choose where to apply.',scope:'Choose at least one item.',
    stale:'Schedules have changed. Close this window and try again.'};
  const noFilter=()=>({country:'',brand:'',centre:'',day:'',level:''});
  let filter=noFilter(),dialog=null,activeRole=roles.value,db;
  const read=()=>localStorage.getItem(store.key);
  const reload=()=>{db=store.load(read(),org)};
  const current=(name,data=db)=>store.resolve(data,org,name);
  const unique=(field,names=allowed())=>[...new Set(names.map(c=>org[c][field]))];

  function dayText(values){
    const item=d=>'<span>'+days[d]+'</span>',parts=[];
    for(let i=0;i<values.length;i++){
      const first=values[i];
      while(values[i+1]===values[i]+1)i++;
      parts.push(item(first)+(values[i]>first?' – '+item(values[i]):''));
    }
    return parts.join(', ');
  }
  const line=v=>'<span class="school-line">'+v+'</span>';
  const hoursText=hours=>hours.length?hours.map(h=>line(dayText(h.days)+' · '+esc(h.start)+' – '+esc(h.end))).join(''):'—';
  const levelChip=level=>level?'<span class="comm-level '+level.toLowerCase()+'">'+level+'</span>':'';
  const stamp=at=>at?'<span data-order="'+esc(at)+'">'+new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date(at)).replace(',','')+'</span>':'—';
  const affectedText=n=>n?'<strong>'+n+'</strong> <span>'+(n===1?'centre affected':'centres affected')+'</span>':'<span>No centres affected</span>';
  const select=(id,items,value,hint)=>'<select id="'+id+'" aria-label="'+hint+'"><option value="">'+hint+'</option>'+
    items.map(([v,label])=>'<option value="'+v+'"'+(String(v)===value?' selected':'')+'>'+label+'</option>').join('')+'</select>';
  const table=(heads,rows)=>'<div class="comm-impact"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
    rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';

  // ---- List ---------------------------------------------------------------
  const cells=r=>['<span data-order="'+r.hours.map(h=>h.days.join('')).join(' ')+'">'+r.hours.map(h=>line('<span class="school-days">'+dayText(h.days)+'</span>')).join('')+'</span>',
    ...['start','end'].map(k=>r.hours.map(h=>line(esc(h[k]))).join('')),levelChip(r.level),esc(r.by)];
  function defaultRow(){
    const actions=canEdit()?btn('Update','sch-default')+btn('Change log','sch-history',DEFAULT):'';
    return '<tr class="comm-default" data-grid-pinned>'+['','All other centres','','',...cells({...store.base(db),level:'Default'}),actions].map(v=>'<td>'+v+'</td>').join('')+'</tr>';
  }
  function list(){
    const {country,brand,centre,day,level}=filter,edit=canEdit();
    const within=allowed().filter(c=>(!country||org[c].country===country)&&(!brand||org[c].brand===brand));
    const rows=within.filter(c=>!centre||c===centre).map(name=>({name,r:current(name)}))
      .filter(({r})=>(!level||r.level===level)&&(!day||r.hours.some(h=>h.days.includes(+day))));
    const filters=lookup('country-filter',unique('country'),country,'All countries')+lookup('brand-filter',unique('brand'),brand,'All brands')+
      lookup('centre-filter',within,centre,'All centres')+select('sch-day',days.map((d,i)=>[i,d]).slice(1),day,'All days')+
      select('sch-level',['Default','Country','Brand','Centre'].map(v=>[v,v]),level,'All levels');
    const html=s5Grid.build({id:GRID,label:'centres',title:'Centre schedules',description:'Weekly school days and hours in each centre’s local time.',
      actions:edit?btn('＋ Add schedule','sch-new','','primary'):'',
      view:'All schedules',placeholder:'Search centre, value, level or set by...',searchAt:'all',filters,
      columns:['Centre','Country','Brand','School days','Start time','End time','Set at','Set by'],empty:'No schedules match the filters.',
      compactMenu:true,extra:btn('Export','sch-export'),bulk:edit?btn('Restore to default','sch-restore','','danger'):'',
      rows:rows.map(({name,r})=>({name,disabled:!edit||r.level==='Default',
        cells:[btn(name,'sch-view',name,'title-link'),esc(org[name].country),esc(org[name].brand),...cells(r)],
        actions:rowMenu(name,[['View','sch-view',name],edit&&r.level==='Centre'&&['Edit','sch-edit',name],
          edit&&r.level==='Centre'&&['Remove','sch-remove',name,true],
          edit&&r.level!=='Default'&&['Restore to default','sch-restore',name,true],['Change log','sch-history',name]])}))});
    return Object.values(filter).some(Boolean)?html:html.replace('</thead>',defaultRow()+'</thead>');
  }

  // ---- Dialogs ------------------------------------------------------------
  const shell=(title,sub,body,foot,cls='comm-dialog')=>'<div class="overlay"><section class="dialog '+cls+'" role="dialog" aria-modal="true" aria-labelledby="dlg-title"><div class="dialog-head"><div><h2 id="dlg-title">'+
    title+'</h2>'+(sub?'<div class="muted">'+sub+'</div>':'')+'</div>'+btn('×','close','','dialog-close',' aria-label="Close"')+'</div><div class="dialog-body">'+body+'</div><div class="dialog-foot">'+foot+'</div></section></div>';
  const alertText=key=>key?'<small role="alert">'+errors[key]+'</small>':'';
  const choices=d=>!d.level?[]:d.level==='centre'?allowed():unique(d.level);
  const chosen=d=>d.all?choices(d):choices(d).filter(x=>d.names.includes(x));
  function hoursFields(d){
    return d.hours.map((h,i)=>'<div class="school-hours" data-hours="'+i+'"><fieldset><legend>School days *</legend><div class="school-week">'+days.slice(1).map((name,n)=>
        '<label><input type="checkbox" value="'+(n+1)+'"'+(h.days.includes(n+1)?' checked':'')+'><span>'+name+'</span></label>').join('')+'</div></fieldset>'+
      ['start','end'].map(k=>'<label class="field"><span>'+(k==='start'?'Start time *':'End time *')+'</span><input type="time" required data-time="'+k+'" value="'+esc(h[k])+'"></label>').join('')+
      (d.hours.length>1?btn('Remove hours','hours-drop',i,'quiet'):'')+(d.error.hours?.at===i?alertText(d.error.hours.error):'')+'</div>').join('')+
      btn('＋ Add hours','hours-add','','title-link');
  }
  function proposal(d){
    const copy=clone(db),at=now();
    if(d.mode==='default')store.setDefault(copy,org,d.hours,actor(),at);
    else store.change(copy,org,{level:d.level,items:chosen(d),all:d.all,hours:d.hours,by:actor(),at});
    return copy;
  }
  // Every centre whose hours change; the confirm step also lists a change of level.
  function changes(copy,levels){
    return allowed().map(name=>({name,from:current(name),to:current(name,copy)}))
      .filter(({from,to})=>!store.same(from.hours,to.hours)||levels&&from.level!==to.level);
  }
  function formDialog(d){
    const cancel=btn('Cancel','close'),save=btn('Save','sch-review','','primary');
    if(d.mode!=='new'){
      const own=d.mode==='edit';
      return shell(own?'Edit schedule':'Update default schedule','','<div class="comm-fields"><div><strong>'+(own?esc(d.names[0]):'All other centres')+'</strong><p>'+
        (own?esc(org[d.names[0]].country)+' · '+esc(org[d.names[0]].brand):'Only centres without a country, brand or centre schedule use these days and hours.')+'</p></div>'+hoursFields(d)+alertText(d.error.form)+'</div>',cancel+save);
    }
    const items=choices(d).map(name=>({name})),rows=d.expanded?changes(proposal(d)):[];
    return shell('Add schedule','','<div class="comm-fields"><label class="field"><span>Apply To – level *</span>'+
        select('sch-apply',store.LEVELS.map(l=>[l,store.title[l]]).reverse(),d.level,'Choose where to apply')+alertText(d.error.level)+'</label>'+
      '<label class="scope-all"><span class="switch"><input type="checkbox" id="sch-all"'+(d.all?' checked':'')+(items.length?'':' disabled')+'><span class="track"></span></span><span>All</span></label>'+
      '<div class="field"><span>Apply To – items *</span>'+scopePicker(d,items)+alertText(d.error.scope)+'</div>'+hoursFields(d)+
      '<div class="note neutral">A centre uses its own schedule first, then its brand, its country and the default.</div>'+
      (['country','brand'].includes(d.level)?btn(d.expanded?'Hide impact':'See impact','comm-impact','','title-link'):'')+
      (rows.length?table(['Centre','From','To'],rows.map(({name,from,to})=>[esc(name),hoursText(from.hours),hoursText(to.hours)])):'')+'</div>',
      cancel+(d.expanded?'<span class="comm-impact-count">'+affectedText(rows.length)+'</span>':'')+save);
  }
  function reviewDialog(d){
    const rows=changes(proposal(d),true),items=d.mode==='default'?'All other centres':d.all?'All':chosen(d).join(', ');
    return shell('Confirm changes','School schedules','<div class="comm-default-review"><strong><span>'+(d.mode==='default'?'Default':store.title[d.level])+'</span> · <span>'+esc(items)+'</span></strong><div>'+hoursText(store.normal(d.hours))+'</div></div>'+
      '<p class="comm-review-count">'+affectedText(rows.length)+'</p>'+
      (rows.length?table(['Centre','Country','From','To'],rows.map(({name,from,to})=>[esc(name),esc(org[name].country),hoursText(from.hours)+levelChip(from.level),hoursText(to.hours)+levelChip(to.level)])):''),
      btn('Back','sch-back')+btn('Confirm','sch-commit','','primary'),'comm-dialog comm-confirm');
  }
  function withdrawDialog(d){
    const copy=clone(db),label=d.restore?'Restore to default':'Remove';
    store.withdraw(copy,org,d.names,d.restore,actor(),now());
    return shell(label,'School schedules','<p>'+(d.restore?'Use the current default for the selected centres only?':'Remove this centre setting and use the next applicable level?')+'</p><p class="comm-review-count">'+affectedText(d.names.length)+'</p>'+
      d.names.map(name=>{const r=current(name,copy);return '<div class="comm-default-review"><strong>'+esc(name)+'</strong><div>'+hoursText(r.hours)+levelChip(r.level)+'</div></div>'}).join(''),
      btn('Cancel','close')+btn(label,'sch-withdraw','','comm-red'));
  }
  function historyDialog(d){
    const isDefault=d.name===DEFAULT,seen=allowed();
    const logs=db.history.filter(h=>h.level==='default'?isDefault||h.affected.includes(d.name):h.centre===d.name);
    const note=h=>{
      if(h.level!=='default')return '<span>'+(h.note||'—')+'</span>';
      const names=h.affected.filter(c=>seen.includes(c));
      return affectedText(names.length)+(names.length?'<small class="comm-affected">'+names.map(esc).join(', ')+'</small>':'');
    };
    return shell('Change log',isDefault?'All other centres':esc(d.name),logs.length?table(['When','Activity','From','To','Note','By'],
      logs.map(h=>[stamp(h.at),h.action,hoursText(h.before)+levelChip(h.beforeLevel),hoursText(h.after)+levelChip(h.afterLevel),note(h),esc(h.by)])):'<p>No changes found.</p>',btn('Close','close'),'wide sch-log');
  }
  function viewDialog(d){
    const r=current(d.name);
    return shell('Schedule details',esc(d.name),'<dl class="comm-info">'+[['Country',esc(org[d.name].country)],['Brand',esc(org[d.name].brand)],['Centre',esc(d.name)],
      ['School days',hoursText(r.hours)],['Set at',levelChip(r.level)],['Set by',esc(r.by)],['Updated at',stamp(r.at)]].map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl>',
      btn('Close','close')+btn('View history','sch-history',d.name,'title-link')+(canEdit()&&r.level==='Centre'?btn('Edit','sch-edit',d.name,'primary'):''),'comm-dialog comm-drawer');
  }
  const overlay=d=>d.kind==='discard'?shell('Unsaved changes','','<p>Leave without saving your changes?</p>',btn('Keep editing','close')+btn('Leave without saving','discard','','primary'),'narrow'):
    d.kind==='form'?(d.review?reviewDialog(d):formDialog(d)):({withdraw:withdrawDialog,history:historyDialog,view:viewDialog})[d.kind](d);

  // ---- Commands -----------------------------------------------------------
  function render(focus){
    const page='<nav class="tabs">'+btn('School schedules','sch-tab','','current')+'</nav>'+list(),scroll=$('.dialog-body')?.scrollTop||0;
    root.innerHTML=dialog?'<div inert>'+page+'</div>'+overlay(dialog):page;
    s5Grid.init();
    const body=$('.dialog-body');
    if(body&&focus!=='open')body.scrollTop=scroll;
    if(focus==='open')$('.dialog :is(.dialog-body select,.dialog-body input,.dialog-foot button)')?.focus();
    else if(focus)$(focus)?.focus();
  }
  const open=d=>{reload();dialog={...d,version:read()};render('open')};
  const openForm=(mode,hours,over={})=>open({kind:'form',mode,level:'',names:[],all:false,hours:clone(hours),error:{},dirty:false,...over});
  function close(){
    const d=dialog;
    dialog=d.kind==='discard'?d.previous:d.dirty?{kind:'discard',previous:d}:null;
    render(dialog?'open':'');
  }
  function stale(){reload();dialog=null;render();toast('Settings changed elsewhere. Review the latest values and try again.')}
  function commit(change){
    if(!canEdit())return;
    if(dialog.version!==read())return stale();
    const copy=change();
    try{localStorage.setItem(store.key,JSON.stringify(copy))}catch{toast('Unable to save changes.');return}
    db=copy;dialog=null;render();toast('Changes saved.');
  }
  function check(d){
    const e=d.error={},problem=store.validate(d.hours);
    if(d.mode==='new'){
      if(!d.level)e.level='level';
      if(!chosen(d).length)e.scope='scope';
    }
    if(problem)e.hours=problem;
    else if(d.mode!=='new'&&store.same(store.normal(d.hours),d.mode==='default'?store.base(db).hours:current(d.names[0]).hours))e.form='unchanged';
    return !Object.keys(e).length;
  }
  const edited=d=>{
    d.dirty=true;d.error={};
    document.querySelectorAll('.dialog [role=alert]').forEach(x=>x.remove());
    if(d.expanded){
      d.expanded=false;
      $('.dialog .comm-impact')?.remove();$('.comm-impact-count')?.remove();
      $('[data-action=comm-impact]').textContent='See impact';
    }
  };
  function withdraw(names,restore){
    names=names.filter(n=>allowed().includes(n)&&(restore?current(n).level!=='Default':current(n).level==='Centre'));
    if(names.length)open({kind:'withdraw',names,restore});
  }
  window.resetGrid=()=>{filter=noFilter();render()};

  root.addEventListener('click',e=>{
    const el=e.target.closest('[data-action]');
    if(!el)return;
    const {action,id}=el.dataset,d=dialog;
    if(action==='close')return close();
    if(action==='discard'){dialog=null;return render()}
    if(action==='sch-tab')return render();
    if(action==='comm-pick'){
      const field=el.closest('.comm-lookup').dataset.field.split('-')[0];
      filter[field]=filter[field]===id?'':id;
      if(field!=='centre')filter.centre='';
      return render();
    }
    if(action==='sch-export'){
      const grid=$('.s5-list'),value=td=>{const lines=[...td.querySelectorAll('.school-line')];return (lines.length?lines.map(x=>x.textContent.trim()).join('; '):td.textContent.trim())};
      return download('school-schedules.csv',csv([...grid.querySelectorAll('thead tr:not([hidden])'),...s5Grid.draw(grid)].map(r=>[...r.cells].slice(1,-1).map(value))));
    }
    if(action==='sch-view'||action==='sch-history'){
      if(id===DEFAULT?action==='sch-history'&&canEdit():allowed().includes(id))open({kind:action.slice(4),name:id});
      return;
    }
    if(!canEdit())return;
    if(action==='sch-new'){reload();return openForm('new',store.base(db).hours)}
    if(action==='sch-default'){reload();return openForm('default',store.base(db).hours)}
    if(action==='sch-edit'){reload();if(current(id).level==='Centre')openForm('edit',current(id).hours,{level:'centre',names:[id]});return}
    if(action==='sch-remove')return withdraw([id],false);
    if(action==='sch-restore')return withdraw(id?[id]:s5Grid.draw($('.s5-list')).filter(r=>r.querySelector('input').checked).map(r=>r.querySelector('[data-action=sch-view]').dataset.id),true);
    if(action==='sch-withdraw'&&d?.kind==='withdraw')return commit(()=>{const copy=clone(db);store.withdraw(copy,org,d.names,d.restore,actor(),now());return copy});
    if(d?.kind!=='form')return;
    if(action==='hours-add'){d.hours.push({days:[],start:'08:00',end:'12:00'});edited(d);return render('[data-hours="'+(d.hours.length-1)+'"] input')}
    if(action==='hours-drop'){d.hours.splice(+id,1);edited(d);return render('[data-action=hours-add]')}
    if(action==='comm-impact'){d.expanded=!d.expanded&&check(d);render('[data-action=comm-impact]');$('.dialog :is(.comm-impact,[role=alert])')?.scrollIntoView({block:'nearest'});return}
    if(action==='sch-back'){d.review=false;return render('open')}
    if(action==='sch-review'){
      if(!check(d)){d.expanded=false;render();$('.dialog [role=alert]')?.scrollIntoView({block:'nearest'});return}
      if(d.version!==read())return stale();
      d.expanded=false;d.review=true;return render('open');
    }
    if(action==='sch-commit'&&d.review)commit(()=>{const copy=proposal(d);if(d.mode==='new'){s5Grid.reset(GRID);filter=noFilter()}return copy});
  });
  root.addEventListener('change',e=>{
    const t=e.target,d=dialog;
    if(t.id==='sch-day'||t.id==='sch-level'){filter[t.id.slice(4)]=t.value;return render('#'+t.id)}
    if(d?.kind!=='form')return;
    if(t.id==='sch-apply')Object.assign(d,{level:t.value,all:false,names:[]});
    else if(t.id==='sch-all')Object.assign(d,{all:t.checked,names:[]});
    else return;
    Object.assign(d,{dirty:true,expanded:false,error:{}});render('#'+t.id);
  });
  // School hours keep the focused control, so they update the draft without a redraw.
  root.addEventListener('input',e=>{
    const box=e.target.closest('.school-hours'),d=dialog;
    if(!box||d?.kind!=='form')return;
    const h=d.hours[+box.dataset.hours];
    if(e.target.dataset.time)h[e.target.dataset.time]=e.target.value;
    else h.days=[...box.querySelectorAll('.school-week input:checked')].map(x=>+x.value);
    edited(d);
  });
  root.addEventListener('scopepick',e=>{if(dialog?.kind==='form'){dialog.names=e.detail;edited(dialog)}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&dialog){e.preventDefault();close()}});
  roles.addEventListener('change',()=>{
    if(activeRole===roles.value)return;
    activeRole=roles.value;dialog=null;filter=noFilter();s5Grid.reset(GRID);render();
  });
  window.addEventListener('storage',e=>{if(e.key===store.key&&!dialog){reload();render()}});
  reload();render();
})();
