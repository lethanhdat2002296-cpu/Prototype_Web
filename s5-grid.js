// Shared S5 grid. The module owns records, permissions, filters and row commands.
const s5Grid = (() => {
  const states = new Map();
  const icon = path => '<svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+path+'</svg>';
  const search = icon('<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/>');
  const funnel = icon('<path d="M3 4h18l-7 9v7l-4-2v-5z"/>');
  const grid = icon('<path d="M3 5h18M3 10h18M3 15h18M3 20h18M8 5v15"/>');
  function build({id,title,description='',actions='',view,placeholder,filters='',columns,rows,extra='',empty,searchAt=0,bulk="",selectable=true,label="",compactMenu=false,tools='',viewMenu='',collapsed=false}){
    const state=states.get(id)||{page:0,size:10,q:'',sort:-1,dir:1,fold:collapsed};
    states.set(id,state);
    return '<section class="s5-list" data-grid="'+id+'" data-label="'+esc(label)+'"><header><div><h1>'+title+'</h1>'+(description?'<p>'+description+'</p>':'')+'</div>'+actions+'</header>'+
      (viewMenu || (view?'<div class="s5-view">'+grid+'<span>'+view+'</span><span aria-hidden="true">⌄</span></div>':''))+
      '<div class="s5-card"><div class="s5-tools"><label>'+search+'<input type="search" aria-label="'+placeholder+'" placeholder="'+placeholder+'" value="'+esc(state.q)+'"></label>'+
      '<span class="s5-total"><span>Total</span> <b></b></span><div>'+tools+
      (filters?'<button type="button" data-grid-action="filter" aria-expanded="'+!state.fold+'">'+funnel+'<span>Filter</span></button>':'')+
      '<details class="s5-more"><summary aria-label="List options">⋯</summary><div>'+extra+'<button type="button" data-grid-action="reset">Clear filters</button>'+(compactMenu?'':'<button type="button" data-grid-action="copy">Copy list</button>')+'</div></details></div></div>'+
      (filters?'<div class="s5-filters" '+(state.fold?'hidden':'')+'>'+filters+'</div>':'')+
      (bulk?'<div class="grid-bulk" hidden><strong></strong>'+bulk+'</div>':'')+
      '<div class="s5-scroll"><table data-search-at="'+searchAt+'"><thead><tr><th><input type="checkbox" aria-label="Select page"></th>'+
      columns.map((c,i)=>'<th><button type="button" data-grid-sort="'+i+'">'+c+'</button></th>').join('')+'<th aria-label="Actions"></th></tr></thead><tbody>'+
      rows.map(({cells,actions,name,disabled,record,checked})=>'<tr><td><input type="checkbox" '+(record?'data-record="'+esc(record)+'" ':'')+(checked?'checked ':'')+(!selectable||disabled?'disabled ':'')+'aria-label="'+esc(name)+'"></td>'+cells.map(v=>'<td>'+v+'</td>').join('')+'<td>'+actions+'</td></tr>').join('')+
      '</tbody></table><div class="s5-empty" hidden>'+empty+'</div></div>'+
      '<footer><span role="status"></span><div>'+[['first','«'],['prev','‹'],['page','1'],['next','›'],['last','»']].map(([cmd,s])=>'<button type="button" data-grid-action="'+cmd+'" aria-label="'+cmd+'">'+s+'</button>').join('')+
      '<select aria-label="Rows per page">'+[10,20,50,100].map(v=>'<option '+(v===state.size?'selected':'')+'>'+v+'</option>').join('')+'</select></div></footer></div></section>';
  }
  function draw(root){
    const s=states.get(root.dataset.grid), table=root.querySelector('table'), body=table.tBodies[0], rows=[...body.rows];
    if(s.sort>=0){
      const value=r=>{const c=r.cells[s.sort+1];return c.querySelector('[data-order]')?.dataset.order||c.textContent.trim()};
      rows.sort((a,b)=>s.dir*value(a).localeCompare(value(b),'en',{numeric:true,sensitivity:'base'}));
      if(rows.some((row,i)=>body.rows[i]!==row))body.append(...rows);
    }
    const matches=rows.filter(r=>{
      const cells=table.dataset.searchAt==='all'?[...r.cells].slice(1,-1):[r.cells[Number(table.dataset.searchAt)+1]];
      return cells.some(c=>c.textContent.toLowerCase().includes(s.q.toLowerCase().trim()));
    });
    const pinned=table.tHead.querySelector('[data-grid-pinned]');
    if(pinned)pinned.hidden=!!s.q.trim();
    const offset=pinned&&!pinned.hidden?1:0;
    const count=matches.length+offset, last=Math.max(0,Math.ceil(count/s.size)-1);
    s.page=Math.max(0,Math.min(last,s.page));
    const start=s.page*s.size, shown=matches.slice(Math.max(0,start-offset),start+s.size-offset);
    if(pinned)pinned.hidden=!offset||s.page!==0;
    rows.forEach(r=>r.hidden=!shown.includes(r));
    root.querySelector('.s5-empty').hidden=!!count;
    root.querySelector('.s5-total b').textContent=count;
    const selected=matches.filter(r=>r.querySelector('input').checked);
    const eligible=shown.filter(r=>!r.querySelector('input').disabled);
    const all=table.tHead.querySelector('input'),n=eligible.filter(r=>r.querySelector('input').checked).length;
    all.disabled=!eligible.length;all.checked=!!n&&n===eligible.length;all.indeterminate=!!n&&!all.checked;
    const vn=document.documentElement.lang==='vi';
    const bar=root.querySelector('.grid-bulk');
    if(bar){
      bar.hidden=!selected.length;
      bar.querySelector('strong').textContent=vn?'Đã chọn '+selected.length:selected.length+' selected';
    }
    const label=root.dataset.label||{templates:'templates',scales:'rating scales',calendars:'release calendars',periods:'release periods',levels:'levels',assigned:'centres',changes:'changes'}[root.dataset.grid];
    const end=Math.min(start+s.size,count);
    root.querySelector('footer span').textContent=vn?'Hiển thị '+(count?start+1:0)+' đến '+end+' trong '+count+(selected.length?' · Đã chọn '+selected.length:''):
      'Showing '+(count?start+1:0)+' to '+end+' of '+count+' '+label+(selected.length?' · '+selected.length+' selected':'');
    root.querySelectorAll('[data-grid-sort]').forEach(b=>b.parentElement.setAttribute('aria-sort',+b.dataset.gridSort===s.sort?s.dir===1?'ascending':'descending':'none'));
    root.querySelectorAll('footer button').forEach(b=>{
      const k=b.dataset.gridAction;
      b.disabled=k==='page'||(['first','prev'].includes(k)?!s.page:s.page===last);
      if(k==='page')b.textContent=s.page+1;
    });
    root.querySelector('footer select').value=String(s.size);
    return selected.length?selected:matches;
  }
  document.addEventListener('input',e=>{
    if(!e.target.matches('.s5-tools input'))return;
    const root=e.target.closest('.s5-list'),s=states.get(root.dataset.grid);
    s.q=e.target.value;s.page=0;draw(root);
  });
  document.addEventListener('change',e=>{
    const root=e.target.closest('.s5-list');if(!root)return;
    const s=states.get(root.dataset.grid);
    if(e.target.matches('footer select')){s.size=+e.target.value;s.page=0}
    if(e.target.matches('thead input'))root.querySelectorAll('tbody tr:not([hidden]) input:not(:disabled)').forEach(c=>c.checked=e.target.checked);
    draw(root);
  });
  document.addEventListener('click',async e=>{
    document.querySelectorAll('.s5-more[open]').forEach(m=>{if(!m.contains(e.target)||e.target.closest('button'))m.open=false});
    const b=e.target.closest('[data-grid-action],[data-grid-sort]');if(!b)return;
    const root=b.closest('.s5-list'),s=states.get(root.dataset.grid),cmd=b.dataset.gridAction;
    if(b.hasAttribute('data-grid-sort')){const i=+b.dataset.gridSort;s.dir=s.sort===i?-s.dir:1;s.sort=i;s.page=0}
    if(cmd==='filter'){s.fold=!s.fold;root.querySelector('.s5-filters').hidden=s.fold;b.setAttribute('aria-expanded',String(!s.fold))}
    if(cmd==='reset'){states.delete(root.dataset.grid);if(typeof resetGrid==='function')resetGrid();else root.dispatchEvent(new Event('gridreset',{bubbles:true}));return}
    if(cmd==='copy'){
      const str=draw(root).map(r=>[...r.cells].slice(1,-1).map(c=>c.textContent.trim()).join('\t')).join('\n');
      try{await navigator.clipboard.writeText(str);root.querySelector('footer span').textContent='Copied'}catch{root.querySelector('footer span').textContent='Clipboard unavailable'}
      return;
    }
    if(cmd==='first')s.page=0;if(cmd==='last')s.page=Infinity;if(cmd==='prev')s.page--;if(cmd==='next')s.page++;
    draw(root);
  });
  document.addEventListener('keydown',e=>{if(e.key==='Escape')document.querySelectorAll('.s5-more[open],details.menu[open]').forEach(d=>d.open=false)});
  document.addEventListener('click',e=>document.querySelectorAll('details.menu[open]').forEach(m=>{if(!m.contains(e.target)||e.target.closest('button'))m.open=false}));
  document.addEventListener('toggle',e=>{
    const m=e.target;if(!m.matches('details.menu[open]'))return;
    document.querySelectorAll('details.menu[open]').forEach(other=>{if(other!==m)other.open=false});
    const rect=m.querySelector('summary').getBoundingClientRect(),box=m.querySelector('.options');
    if(!box)return;
    Object.assign(box.style,{position:'fixed',right:'auto',left:Math.max(4,rect.right-box.offsetWidth)+'px',top:(rect.bottom+box.offsetHeight+8>innerHeight?rect.top-box.offsetHeight-4:rect.bottom+4)+'px'});
  },true);
  function audit(events){
    return [events.at(-1)?.action?.match(/^(Create calendar|Add rating scale)$/i)?events.at(-1):null,events[0]].map(h=>h?'<span class="stamp" data-order="'+esc(h.time)+'">'+new Date(h.time).toLocaleString('en-GB',{dateStyle:'short',timeStyle:'short'}).replace(',','')+'<small>'+esc(h.actor)+'</small></span>':'—');
  }
  const init=()=>document.querySelectorAll('.s5-list').forEach(draw);
  new MutationObserver(init).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  return {build,draw,audit,init,reset:id=>states.delete(id)};
})();
