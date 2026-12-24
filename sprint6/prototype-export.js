'use strict';
// Builds a self-contained HTML copy of one prototype screen from the files this site is serving.
(() => {
  // Sample data lives in memory: every reload starts again, and nothing is shared between downloads.
  function memoryStorage(language){
    const root=(()=>{try{return parent!==window&&parent.prototypeMemory||null}catch{return null}})()||{data:new Map([['s6-lang',language]]),windows:new Set()};
    window.prototypeMemory=root;root.windows.add(window);
    const tell=(key,oldValue,newValue)=>{
      for(const w of root.windows)if(w!==window)setTimeout(()=>{try{w.dispatchEvent(new w.StorageEvent('storage',{key,oldValue,newValue}))}catch{}});
    };
    const store={
      getItem:k=>root.data.has(String(k))?root.data.get(String(k)):null,
      setItem(k,v){k=String(k);v=String(v);const old=store.getItem(k);root.data.set(k,v);if(old!==v)tell(k,old,v)},
      removeItem(k){const old=store.getItem(k);root.data.delete(String(k));if(old!==null)tell(k,old,null)},
      clear(){root.data.clear();tell(null,null,null)},
      key:i=>[...root.data.keys()][i]??null,
      get length(){return root.data.size}
    };
    Object.defineProperty(window,'localStorage',{configurable:true,value:store});
    // A file on disk cannot change its address.
    const replace=history.replaceState.bind(history);
    history.replaceState=(...args)=>{try{replace(...args)}catch{}};
  }
  // Shared links open a separate page on the site; the copy carries that page with it.
  function openSharedLinks(page){
    document.addEventListener('click',e=>{
      const link=e.target.closest('a[href^="shared-link.html"]');if(!link)return;
      e.preventDefault();
      const data={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);data[k]=localStorage.getItem(k)}
      const literal=v=>JSON.stringify(v).replace(/</g,'\\u003c');
      const boot='<script>window.sharedLinkId='+literal(new URLSearchParams(link.getAttribute('href').split('?')[1]).get('id'))+
        ';Object.defineProperty(window,"localStorage",{value:{data:'+literal(data)+',getItem(k){return this.data[k]??null}}})<\/script>';
      window.open(URL.createObjectURL(new Blob([page.replace('<head>',()=>'<head>'+boot)],{type:'text/html'})));
    });
  }
  const files=new Map();
  function text(url){
    if(!files.has(url))files.set(url,fetch(url,{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(url);return r.text()}).catch(e=>{files.delete(url);throw e}));
    return files.get(url);
  }
  async function dataUrl(url){
    const r=await fetch(url);if(!r.ok)throw Error(url);
    const blob=await r.blob();
    return new Promise((ok,fail)=>{const f=new FileReader();f.onload=()=>ok(f.result.replace(/^data:[^;,]*/,'data:font/woff2'));f.onerror=fail;f.readAsDataURL(blob)});
  }
  const safeScript=code=>code.replace(/<\/script/gi,'<\\/script').replace(/<!--/g,'<\\!--');
  const literal=v=>safeScript(JSON.stringify(v));
  async function inlineCss(css,base){
    const found=[...new Set([...css.matchAll(/url\((['"]?)(?!data:|#)([^'")]+)\1\)/g)].map(m=>m[0]))];
    for(const part of found){
      const path=part.slice(4,-1).replace(/['"]/g,'');
      const data=await dataUrl(new URL(path,base));
      css=css.split(part).join('url('+data+')');
    }
    return css;
  }
  // Replace every linked stylesheet and script with its content.
  const inlinePage=async(url,skip)=>inline(await text(url),url,skip);
  async function inline(source,url,skip=()=>false){
    const doc=new DOMParser().parseFromString(source,'text/html');
    await Promise.all([...doc.querySelectorAll('link[rel=stylesheet],script[src]')].map(async node=>{
      const file=new URL(node.getAttribute(node.tagName==='LINK'?'href':'src'),url).href;
      if(skip(file)){node.remove();return}
      const copy=doc.createElement(node.tagName==='LINK'?'style':'script');
      for(const {name,value} of node.attributes)if(!['href','src','rel'].includes(name))copy.setAttribute(name,value);
      copy.textContent=node.tagName==='LINK'?await inlineCss(await text(file),file):safeScript(await text(file));
      node.replaceWith(copy);
    }));
    return doc;
  }
  // Keep the charset first: a browser only looks for it in the opening bytes of a file.
  const prepend=(doc,code)=>{const s=doc.createElement('script'),charset=doc.head.querySelector('meta[charset]');s.textContent=code;doc.head.prepend(...charset?[charset,s]:[s])};
  const html=doc=>'<!DOCTYPE html>\n'+doc.documentElement.outerHTML;

  async function build({pane,query,title}){
    const language=document.documentElement.lang==='vi'?'vi':'en',memory='('+memoryStorage+')('+JSON.stringify(language)+');';
    const site=new URL('index.html',location.href).href;
    const doc=await inlinePage(site,src=>/\/sprint6\/(review|prototype-export|prototype-review)\.(js|css)$/.test(src));
    for(const frame of doc.querySelectorAll('.pane')){
      if(frame.id===pane)continue;
      frame.removeAttribute('srcdoc');delete frame.dataset.src;
    }
    const frame=doc.getElementById(pane);
    if(frame.dataset.src){
      const url=new URL(frame.dataset.src,site).href,page=await inlinePage(url);
      prepend(page,memory+(frame.dataset.src.startsWith('sprint7/')?'window.s7Screen='+literal(pane)+';':''));
      if(pane==='comms'){
        const shared=await inlinePage(new URL('shared-link.html',url).href),script=page.createElement('script');
        script.textContent=safeScript('('+openSharedLinks+')')+'('+literal(html(shared))+')';
        page.body.append(script);
      }
      delete frame.dataset.src;frame.dataset.standalone='';
      frame.dataset.page=html(page);
    }else{
      const page=await inline(frame.getAttribute('srcdoc'),site);
      prepend(page,memory);
      frame.setAttribute('srcdoc',html(page));
    }
    // The documents and their review comments stay on the site.
    const shell=[...doc.scripts].find(s=>s.textContent.includes('const sourceRequirements='));
    shell.textContent=shell.textContent.replace(/^const sourceRequirements=.*$/m,'const sourceRequirements={};').replace(/^\/\*s6\*\/Object\.assign\(sourceRequirements,.*$/m,'');
    for(const s of doc.scripts)if(/^sourceRequirements\.(enrichment|feeitems|charges|reports7|moderation)=/.test(s.textContent)||s.textContent.includes("const API = '/api/feedback'"))s.remove();
    doc.querySelector('#requirements-dialog').hidden=true;
    const css=doc.createElement('style');
    css.textContent='.sprint-switch,#requirements-button{display:none!important}';
    doc.head.append(css);
    doc.title='BeeHive · '+title;
    prepend(doc,'window.prototypeExport='+literal({panes:[pane],query})+';'+memory);
    return html(doc);
  }
  const queries={
    enrichment:'sprint=7&tab=enrichment',feeitems:'sprint=7&tab=feeitems',charges:'sprint=7&tab=charges',reports7:'sprint=7&tab=reports7',moderation:'sprint=7&tab=moderation',
    pickup:'sprint=6&tab=approvals',relationship:'sprint=6&tab=child&doc=pickup&view=relationship',
    academic:'school=academic',scales:'school=scales',checklists:'school=checklists',calendar:'school=calendar',progress:'school=progress'
  };
  const wait=ms=>new Promise(r=>setTimeout(r,ms));
  // One document can cover several screens: each becomes its own file.
  window.prototypeExports={
    screens(d){
      const code=d.code?d.code.replace(/\//g,'-')+'_':'';
      const list=d.id==='pickup'?[['pickup','My approvals','pickup'],['child','Relationship','relationship'],['contacts','Contacts','contacts']]:
        Object.entries(d.panes||{[d.id]:d.name}).map(([id,name])=>[id,name,id]);
      return list.map(([pane,name,key])=>({pane,name,query:queries[key]||'sprint=6&tab='+key,title:(d.code?d.code+' · ':'')+name,
        file:code+name.replace(/&/g,'and').replace(/[^\w]+/g,'-')+'.html'}));
    },
    async download(list){
      const built=[];
      for(const item of list)built.push([item.file,await build(item)]);
      for(const [name,content] of built){
        const link=document.createElement('a'),url=URL.createObjectURL(new Blob([content],{type:'text/html'}));
        link.href=url;link.download=name;document.body.append(link);link.click();link.remove();
        setTimeout(()=>URL.revokeObjectURL(url),60000);
        if(built.length>1)await wait(500);
      }
    }
  };
})();
