// Mirror the active setup module in the Learning navigation, keeping the sprint switch accessible.
(()=>{
  const side=document.querySelector('.side'),setup=side.querySelector('[data-s5sub]')||side.querySelector('button.sub:not([data-s6nav])');
  const nav=document.createElement('div');
  nav.className='school-links';
  if(!setup)return; setup.after(nav);
  const entries=[['academic','Academic year & terms'],['checklists','Checklist templates'],['scales','Rating scales'],['calendar','Release calendar'],['progress','Progress reports']];
  for(const [id,label] of entries){
    const a=document.createElement('a');
    a.textContent=label;
    a.href='index.html?school='+id;
    a.dataset.school=id;
    a.onclick=e=>{
      const target=document.querySelector('button[data-pane="'+id+'"]');
      if(!target||e.ctrlKey||e.metaKey||e.shiftKey)return;
      e.preventDefault();target.click();
      const url=new URL(location.href);url.searchParams.set('school',id);history.replaceState(null,'',url);
    };
    nav.append(a);
  }
  function sync(){
    const visible=entries.find(([id])=>document.getElementById(id)?.hidden===false);
    document.body.classList.toggle('school',!!visible);
    if(visible && innerWidth<=870)requestAnimationFrame(()=>{
      const tab=document.querySelector('.setup-tabs .current[data-pane="'+visible[0]+'"]');
      if(tab)tab.parentElement.scrollLeft=tab.offsetLeft-(tab.parentElement.clientWidth-tab.offsetWidth)/2;
    });
    for(const link of nav.children)link.setAttribute('aria-current',link.dataset.school===visible?.[0]?'page':'false');
  }
  const watcher=new MutationObserver(sync);
  for(const pane of document.querySelectorAll('.pane'))watcher.observe(pane,{attributes:true,attributeFilter:['hidden']});
  sync();
})();
