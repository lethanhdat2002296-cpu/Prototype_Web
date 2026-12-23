// Filter lookups and the Apply To picker, shared by Communication settings and School schedules.
// A page redraws its filters on comm-pick and keeps the chosen items on scopepick.
'use strict';
function lookup(field,items,value,hint){
  const chip=value?'<span>'+esc(value)+btn('×','comm-pick',value,'',' aria-label="Clear '+esc(value)+'"')+'</span>':'';
  const options=items.filter(v=>v!==value).map(v=>btn(v,'comm-pick',v,'',' role="option"')).join('');
  return '<div class="comm-lookup" data-field="'+field+'">'+chip+
    '<div class="lookup-search"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>'+
    '<input role="combobox" autocomplete="off" aria-expanded="false" aria-controls="'+field+'-choices" aria-label="'+hint+'" placeholder="'+hint+'"></div>'+
    '<div role="listbox" id="'+field+'-choices" hidden>'+options+'<small>No results</small></div></div>';
}
function showChoices(box,open){
  const input=box.querySelector('input'),list=box.querySelector('[role=listbox]');
  input.setAttribute('aria-expanded',String(open));
  list.hidden=!open;
  if(!open){input.value='';return}
  for(const b of list.querySelectorAll('button'))b.hidden=![b.dataset.id,b.textContent].some(s=>s.toLowerCase().includes(input.value.trim().toLowerCase()));
  list.lastElementChild.hidden=!!list.querySelector('button:not([hidden])');
}
for(const type of ['focusin','click','input'])document.addEventListener(type,e=>{
  for(const box of $$('.comm-lookup')){
    if(e.target===box.querySelector('input'))showChoices(box,true);
    else if(!box.contains(e.target))showChoices(box,false);
  }
});
document.addEventListener('keydown',e=>{
  const box=e.target.closest('.comm-lookup');
  if(!box)return;
  const list=box.querySelector('[role=listbox]');
  if(e.key==='Escape'&&!list.hidden){e.stopImmediatePropagation();showChoices(box,false);return}
  if(!['ArrowDown','ArrowUp','Enter'].includes(e.key))return;
  e.preventDefault();
  showChoices(box,true);
  const opts=[...list.querySelectorAll('button:not([hidden])')],i=opts.indexOf(e.target);
  if(e.key==='Enter') (opts[i]||opts[0])?.click();
  else opts[(i+(e.key==='ArrowDown'?1:-1)+opts.length)%opts.length]?.focus();
},true);
// Existing items remain selectable. Saving again replaces that item at the same level.
function scopePicker(d,items){
  if(!d.level)return '<div class="scope-picker"><button type="button" class="scope-trigger" aria-label="Apply to" aria-expanded="false">Choose</button><div class="scope-panel" hidden><small>Choose where to apply first.</small></div></div>';
  const off=!items.length||d.all;
  return '<div class="scope-picker" data-level="'+esc(d.level)+'"><button type="button" id="comm-scope" class="scope-trigger" aria-haspopup="true" aria-expanded="false" aria-label="Apply to"'+(off?' disabled':'')+'>'+scopeText(d,items.length)+'</button>'+
    '<div class="scope-panel" hidden><div class="scope-search"><input type="checkbox" data-scope="all" aria-label="Select all"><input type="search" autocomplete="off" aria-label="Search" placeholder="Search">'+
    '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg></div>'+
    '<div class="scope-options">'+items.map(x=>'<label><input type="checkbox" data-scope="'+esc(x.name)+'"'+(d.names.includes(x.name)?' checked':'')+'><span>'+esc(x.name)+'</span></label>').join('')+'<small class="none" hidden>No results</small></div></div></div>';
}
function scopeText(d,total){
  if(d.all)return '<span>All</span>';
  if(d.names.length>1)return '<span>'+d.names.length+'/'+total+' <span>items selected</span></span>';
  return d.names.length?'<span>'+esc(d.names[0])+'</span>':'<span class="muted">'+({country:'Select countries',brand:'Select brands'}[d.level]||'Select centres')+'</span>';
}
const scopeRows=box=>[...box.querySelectorAll('label:not([hidden]) input')];
function syncScope(box){
  const rows=scopeRows(box),on=rows.filter(x=>x.checked).length,all=box.querySelector('[data-scope=all]');
  all.checked=!!rows.length&&on===rows.length;all.indeterminate=on>0&&on<rows.length;all.disabled=!rows.length;
}
// Fixed position lets the list open over the dialog footer.
function placeScope(){
  const panel=$('.scope-panel:not([hidden])');if(!panel)return;
  const r=panel.previousElementSibling.getBoundingClientRect(),below=innerHeight-r.bottom-12,above=r.top-12,up=below<200&&above>below;
  panel.style.left=r.left+'px';panel.style.width=r.width+'px';panel.style.maxHeight=Math.min(260,up?above:below)+'px';
  panel.style.top=up?'auto':r.bottom+3+'px';panel.style.bottom=up?innerHeight-r.top+3+'px':'auto';
}
function openScope(open){
  const box=$('.scope-picker');if(!box)return;
  const panel=box.querySelector('.scope-panel');
  if(panel.hidden!==open)return;
  panel.hidden=!open;box.firstElementChild.setAttribute('aria-expanded',String(open));
  if(open){const input=box.querySelector('[type=search]');if(input)syncScope(box);placeScope();input?.focus({preventScroll:true})}
}
document.addEventListener('click',e=>{const trigger=e.target.closest('.scope-trigger');if(trigger)openScope(trigger.getAttribute('aria-expanded')==='false');else if(!e.target.closest('.scope-panel'))openScope(false)});
document.addEventListener('focusin',e=>{if(!e.target.closest('.scope-picker'))openScope(false)});
document.addEventListener('scroll',e=>{if(!e.target.closest?.('.scope-panel'))placeScope()},true);
window.addEventListener('resize',placeScope);
document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||!$('.scope-panel:not([hidden])'))return;
  e.preventDefault();e.stopImmediatePropagation();openScope(false);$('.scope-trigger').focus();
},true);
document.addEventListener('input',e=>{
  const box=e.target.closest('.scope-picker');
  if(!box)return;
  if(e.target.type==='search'){
    const q=e.target.value.trim().toLowerCase(),rows=[...box.querySelectorAll('.scope-options label')];
    for(const x of rows)x.hidden=!x.querySelector('input').dataset.scope.toLowerCase().includes(q);
    box.querySelector('.none').hidden=rows.some(x=>!x.hidden);syncScope(box);return;
  }
  if(e.target.dataset.scope==='all')for(const x of scopeRows(box))x.checked=e.target.checked;
  const items=[...box.querySelectorAll('.scope-options input')],names=items.filter(x=>x.checked).map(x=>x.dataset.scope);
  // Only a deliberate, unfiltered select-all includes future items at this level.
  const pick=new CustomEvent('scopepick',{bubbles:true,detail:names});
  pick.selectedAll=e.target.dataset.scope==='all'&&e.target.checked&&scopeRows(box).length===items.length;
  box.dispatchEvent(pick);
  box.firstElementChild.innerHTML=scopeText({level:box.dataset.level,names},items.length);
  box.closest('.field').querySelector('[role=alert]')?.remove();syncScope(box);
});
