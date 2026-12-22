'use strict';
// Runs inside the Release calendar frame. Keep the BBA-117 report tools available.
(() => {
  const store=CentreSchedule;
  const org={...CENTRE_INFO,...ACADEMIC_CENTRES,'Agape Petaling Jaya':{country:'Malaysia',brand:'Agape'}};
  const reports=$('#app'),roles=$('#role');
  const root=document.createElement('div');
  root.id='school-schedules';
  root.className='main';
  reports.before(root);
  const dialog=document.createElement('dialog');
  dialog.id='schedule-dialog';
  dialog.setAttribute('aria-labelledby','schedule-title');
  document.body.append(dialog);
  const canEdit=()=>['curriculum','admin'].includes(roles.value);
  const allowed=()=>Object.keys(org).filter(name=>canEdit()||name==='Small Wonder Tampines');
  const days=['','Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
  const headings={baseline:'Update default schedule',add:'Add schedule',edit:'Edit schedule',view:'Schedule details',delete:'Delete schedule?'};
  const messages={baseline:'Default schedule updated.',add:'Schedule added.',edit:'Schedule updated.',delete:'Schedule deleted.'};
  const errors={unchanged:'Change the school days or hours before saving.',country:'Select a country.',centre:'Select a centre in this country.',days:'Select at least one school day.',
    time:'End time must be later than start time.',overlap:'This centre already has a schedule that overlaps the selected days and times.',
    stale:'Schedules have changed. Close this window and try again.',save:'Could not save this schedule. Please try again.'};
  let mode='list',country='',centre='',filterDay='',activeRole=roles.value;
  const read=()=>localStorage.getItem(store.key);
  const data=raw=>raw?JSON.parse(raw):store.seed();
  const opts=(items,value,all)=>'<option value="">'+esc(all)+'</option>'+items.map(item=>'<option value="'+esc(item)+'"'+(item===value?' selected':'')+'>'+esc(item)+'</option>').join('');
  const countries=()=>[...new Set(allowed().map(c=>org[c].country))];
  const centresFor=c=>allowed().filter(n=>!c||org[n].country===c);
  function dayText(values){
    const item=d=>'<span>'+days[d]+'</span>';
    const parts=[];
    for(let i=0;i<values.length;i++){
      const first=values[i];
      while(values[i+1]===values[i]+1)i++;
      parts.push(item(first)+(values[i]>first?' – '+item(values[i]):''));
    }
    return parts.join(', ');
  }
  const summary=r=>r?'<strong>'+esc(r.centre||'Default schedule')+'</strong><br>'+dayText(r.days)+' · '+esc(r.start)+' – '+esc(r.end):'—';
  const action=(label,cmd,id='',cls='')=>'<button type="button" class="btn '+cls+'" data-schedule="'+cmd+'" data-id="'+id+'">'+label+'</button>';
  const menu=r=>'<details class="menu"><summary aria-label="Actions for '+esc(r.centre+' '+r.start+'–'+r.end)+'">⋯</summary><div class="options">'+
    action('View','view',r.id)+(canEdit()&&r.inherited?action('Add schedule','add',r.id):canEdit()?action('Edit','edit',r.id)+action('Delete','delete',r.id,'danger'):'')+'</div></details>';
  function clear(){
    country=centre=filterDay='';
    s5Grid.reset('schoolHours');
  }
  function list(db){
    const visible=store.effectiveRows(db,org).filter(r=>centresFor(country).includes(r.centre)&&(!centre||centre===r.centre)&&(!filterDay||r.days.includes(+filterDay)));
    const filters='<select data-by="country" aria-label="Country">'+opts(countries(),country,'All countries')+'</select>'+
      '<select data-by="centre" aria-label="Centre">'+opts(centresFor(country),centre,'All centres')+'</select>'+
      '<select data-by="day" aria-label="School days"><option value="">All days</option>'+days.slice(1).map((d,i)=>'<option value="'+(i+1)+'" '+(+filterDay===i+1?'selected':'')+'>'+d+'</option>').join('')+'</select>'+
      action('Clear filters','clear');
    const base=store.baseline(db);
    const level=own=>'<span class="schedule-level '+(own?'own':'')+'">'+(own?'Centre':'Default')+'</span>';
    const hours=r=>['<span class="school-days" data-order="'+r.days.join('')+'">'+dayText(r.days)+'</span>',esc(r.start),esc(r.end)];
    const commands=canEdit()?action('Update','baseline')+action('Change log','baseline-log'):'';
    const pinned='<tr class="schedule-default">'+['','', 'All other centres',...hours(base),level(false),commands].map(v=>'<td>'+v+'</td>').join('')+'</tr>';
    const table=s5Grid.build({id:'schoolHours',title:'Centre schedules',description:'Weekly school days and hours in each centre’s local time.',
      actions:canEdit()?action('＋ <span>Add schedule</span>','add','','primary'):'',
      view:'All schedules',label:'schedules',placeholder:'Search by centre',searchAt:1,filters,
      columns:['Country','Centre','School days','Start time','End time','Set at'],empty:'No schedules match the filters.',
      rows:visible.map(r=>({name:r.centre,actions:menu(r),cells:[esc(org[r.centre].country),action(esc(r.centre),'view',r.id,'title-link'),
        ...hours(r),level(!r.inherited)]}))});
    return table.replace('</thead>',pinned+'</thead>');
  }
  function historyList(db){
    const labels={baseline:'Update default schedule',add:'Added',edit:'Edited',delete:'Deleted'};
    return '<div class="schedule-history"><table><thead><tr>'+
      ['Action','Before','After','Changed by','Changed at'].map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+
      (db.history.map(h=>'<tr><td>'+labels[h.action]+'</td><td>'+summary(h.before)+'</td><td>'+summary(h.after)+'</td><td>'+esc(h.actor)+'</td><td>'+
        new Date(h.at).toLocaleString('en-GB',{dateStyle:'short',timeStyle:'short'})+'</td></tr>').join('')||'<tr><td colspan="5">No changes yet.</td></tr>')+
      '</tbody></table></div>';
  }
  function draw(notice=''){
    if(mode==='audit'&&!canEdit())mode='list';
    const tabs=[['list','School schedules'],...(canEdit()?[['audit','Schedule history']]:[]),['reports','Report releases']];
    reports.hidden=mode!=='reports';
    root.innerHTML='<nav class="tabs">'+tabs.map(([key,label])=>action(label,key,'',mode===key?'current':'')).join('')+'</nav>'+
      '<div role="status">'+esc(notice)+'</div>'+(mode==='reports'?'':mode==='audit'?'<h1>Schedule history</h1>'+historyList(data(read())):list(data(read())));
    const grid=root.querySelector('.s5-list');
    if(grid)s5Grid.draw(grid);
  }
  function show(cmd,id){
    const revision=read(),db=data(revision),base=store.baseline(db),isBase=cmd==='baseline';
    const effective=store.effectiveRows(db,org);
    const r=isBase?base:effective.find(item=>item.id===id);
    if(cmd!=='view'&&!canEdit())return;
    if(cmd==='baseline-log'){
      dialog.innerHTML='<header><h2 id="schedule-title">Default schedule history</h2>'+action('×','close','','close')+'</header>'+
        historyList({history:db.history.filter(h=>h.action==='baseline')})+'<footer>'+action('Close','close')+'</footer>';
      dialog.querySelectorAll('button').forEach(b=>b.onclick=()=>dialog.close());
      dialog.showModal();
      return;
    }
    if(!isBase&&cmd!=='add'&&(!r||!allowed().includes(r.centre)||(r.inherited&&cmd!=='view')))return draw(errors.stale);
    const editing=isBase||cmd==='edit'||cmd==='add';
    const selected=r?.centre||centre,area=org[selected]?.country||country;
    const label=(text,field)=>'<label><span>'+text+' <b>*</b></span>'+field+'</label>';
    const affected=effective.filter(x=>x.inherited);
    const defaultsNote='<div class="schedule-impact"><strong>All other centres</strong><p>Only centres without a separate schedule use these days and hours.</p>'+
      '<span>'+affected.length+'</span> <span>centres affected</span>'+(affected.length?'<ul>'+affected.map(x=>'<li>'+esc(x.centre)+'</li>').join('')+'</ul>':'')+'</div>';
    const fields=(isBase?defaultsNote:label('Country','<select name="country" required>'+opts(countries(),area,'Select country')+'</select>')+
      label('Centre','<select name="centre" required '+(area?'':'disabled')+'>'+opts(area?centresFor(area):[],selected,'Select centre')+'</select>'))+
      '<fieldset><legend>School days <b>*</b></legend><div class="school-week">'+days.slice(1).map((d,i)=>
        '<label><input type="checkbox" name="day" value="'+(i+1)+'" '+((r?.days||base.days).includes(i+1)?'checked':'')+'><span>'+d+'</span></label>').join('')+'</div></fieldset>'+
      label('Start time','<input type="time" name="start" required value="'+esc(r?.start||base.start)+'">')+
      label('End time','<input type="time" name="end" required value="'+esc(r?.end||base.end)+'">');
    const info=r&&!isBase?'<dl>'+[['Country',esc(area)],['Centre',esc(selected)],['School days',dayText(r.days)],['Start time',esc(r.start)],['End time',esc(r.end)],['Set at',r.inherited?'Default':'Centre']].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>':'';
    const fallback=cmd==='delete'&&db.rows.filter(x=>x.centre===r.centre).length===1?
      '<div class="schedule-impact"><p>Deleting this schedule will restore the default for this centre.</p>'+summary(base)+'</div>':'';
    dialog.innerHTML='<form novalidate><header><h2 id="schedule-title">'+headings[cmd]+'</h2>'+action('×','close','','close')+'</header>'+
      (editing?'<div class="schedule-fields">'+fields+'</div>':info+fallback)+'<p role="alert" hidden></p><footer>'+
      action(cmd==='view'?'Close':'Cancel','close')+(cmd==='view'?(canEdit()?(r.inherited?action('Add schedule','add',id,'primary'):action('Edit','edit',id,'primary')):''):'<button class="btn primary" type="submit">'+(editing?'Save':'Delete')+'</button>')+'</footer></form>';
    const form=dialog.querySelector('form'),error=form.querySelector('[role=alert]');
    form.querySelector('.close').setAttribute('aria-label','Close');
    form.onclick=e=>{
      const b=e.target.closest('[data-schedule]');
      if(!b)return;
      dialog.close();
      if(['edit','add'].includes(b.dataset.schedule))show(b.dataset.schedule,id);
    };
    form.oninput=()=>{error.hidden=true};
    form.onchange=e=>{
      if(e.target.name!=='country')return;
      const value=e.target.value;
      form.elements.centre.disabled=!value;
      form.elements.centre.innerHTML=opts(value?centresFor(value):[],'','Select centre');
    };
    form.onsubmit=e=>{
      e.preventDefault();
      if(!canEdit()||cmd==='view')return;
      const showError=reason=>{
        error.hidden=false;error.textContent=errors[reason];
        const field={days:'day',time:'end',overlap:'start'}[reason]||reason;
        form.querySelector('[name="'+field+'"]')?.focus();
      };
      if(revision!==read())return showError('stale');
      const values=new FormData(form);
      const result=store.change(db,org,{action:cmd,id,country:values.get('country'),actor:roles.value==='admin'?'HQ Admin':'HQ Curriculum',
        fields:{centre:values.get('centre'),days:values.getAll('day').map(Number),start:values.get('start'),end:values.get('end')}});
      if(result.error)return showError(result.error);
      try{localStorage.setItem(store.key,JSON.stringify(result.db))}catch{return showError('save')}
      dialog.close();
      if(editing)clear();
      draw(messages[cmd]);
    };
    dialog.showModal();
    (form.querySelector('select, input[name=day]')||form.querySelector('footer button')).focus();
  }
  root.addEventListener('click',e=>{
    const b=e.target.closest('[data-schedule],[data-grid-action="reset"]');
    if(!b)return;
    if(b.dataset.gridAction==='reset')e.stopPropagation();
    const cmd=b.dataset.schedule;
    if(cmd==='clear'||!cmd){clear();draw();return}
    if(['list','audit','reports'].includes(cmd)){mode=cmd;draw();return}
    show(cmd,Number(b.dataset.id));
  });
  root.addEventListener('change',e=>{
    const {by}=e.target.dataset,value=e.target.value;
    if(!by)return;
    if(by==='country'){country=value;centre=''}
    if(by==='centre')centre=value;
    if(by==='day')filterDay=value;
    draw();
    root.querySelector('[data-by="'+by+'"]').focus();
  });
  roles.addEventListener('change',()=>{
    if(activeRole===roles.value)return;
    activeRole=roles.value;dialog.close();clear();draw();
  });
  window.addEventListener('storage',e=>{if(e.key===store.key)draw()});
  draw();
})();
