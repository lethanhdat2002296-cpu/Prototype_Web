// BBA-180. Use the signed-in role's centres and the same policies as shared links.
const commLocalTime=at=>new Date(Date.parse(at)+8*3600000).toISOString().slice(0,19);
const commLocalLabel=at=>new Intl.DateTimeFormat('en-GB',{timeZone:'Asia/Singapore',dateStyle:'short',timeStyle:'medium',hourCycle:'h23'}).format(new Date(at));
let commPreviewTimer;
function commTestPost(d){
  const c=centre(d.name);
  return {...Communication.posts[0],centre:c.name,country:c.country,publishedAt:d.date+'+08:00'};
}
function renderTest(){
  const top=$('.comm-test .dialog-body')?.scrollTop||0;
  render();
  const body=$('.comm-test .dialog-body');
  if(body)body.scrollTop=top;
}
function commTestChange(d,t){
  const field=t.id.slice('comm-test-'.length),v=t.value;
  if(field==='country'){
    const next=commCentres().find(c=>c.country===v);
    if(next)d.name=next.name;
  }else if(field==='centre'&&me().centres.includes(v))d.name=v;
  else if(field==='date'){
    t.max=commLocalTime(now());
    if(!v||!t.validity.valid){t.reportValidity();return true}
    d.date=v;
  }else if(field==='type'&&['Post','Download','Other'].includes(v))d.type=v;
  else return false;
  d.copy=false;d.error='';renderTest();
  document.getElementById(t.id)?.focus({preventScroll:true});
  return true;
}
function commTestClick(a){
  if(a==='comm-test'){
    const choices=commCentres();
    const c=choices.find(x=>x.name===grid.centre)||choices.find(x=>(!grid.country||x.country===grid.country)&&(!grid.brand||x.brand===grid.brand))||choices[0];
    if(!c)return;
    db=loadCommPolicy();
    dialog={kind:'comm-test',name:c.name,date:commLocalTime(now()),type:'Post',copy:false};
    render();return;
  }
  const d=dialog;
  if(d?.kind!=='comm-test'||!me().centres.includes(d.name))return;
  const field=$('#comm-test-date');
  if(!field.reportValidity())return;
  db=loadCommPolicy();
  const post=commTestPost(d),access=Communication.postAccess(db,post);
  d.error='';
  try{
    if(a==='comm-test-copy')d.copy=access.downloads&&!d.copy;
    if(a==='comm-test-like'&&access.likes){
      const key=access.likeKey;
      if(localStorage.getItem(key)==='1')localStorage.removeItem(key);
      else localStorage.setItem(key,'1');
    }
    if(a==='comm-test-share'){
      const link=Communication.share(db,d.name,d.type,me().label,'Parent',now(),post.country,post);
      link.preview=true;
      localStorage.setItem('s6-school-links',JSON.stringify([link,...store('s6-school-links',[])]));
    }
  }catch{d.error='Unable to save changes.'}
  renderTest();
  if(a==='comm-test-share')$('.test-links')?.scrollIntoView({block:'nearest'});
}
function commTestDialog(d){
  const c=centre(d.name),post=commTestPost(d),access=Communication.postAccess(db,post);
  const choices=commCentres().filter(x=>x.country===c.country).map(x=>x.name);
  const filters='<div class="test-filters">'+
    '<label class="field">Country'+commSelect('test-country',commCountries(),c.country)+'</label>'+
    '<label class="field">Centre'+commSelect('test-centre',choices,c.name)+'</label>'+
    '<label class="field">Published at (UTC+8)<input type="datetime-local" step="1" required id="comm-test-date" value="'+esc(d.date)+'" max="'+commLocalTime(now())+'"></label></div>';
  clearTimeout(commPreviewTimer);
  if(access.downloads)commPreviewTimer=setTimeout(()=>{if(dialog===d)renderTest()},Math.max(1,Math.min(2147483647,Date.parse(access.downloadUntil)-Date.now())));
  const displayDay=v=>v.split('-').reverse().join('/');
  const policy=['download','watermark','reactions','expiry','approval','removal'].map(k=>{
    const r=commRecord(c.name,k),dated=k==='download'||k==='reactions';
    const brand=r.scope==='Brand'?' · '+esc(c.brand):'';
    const badge='<span class="comm-status '+(r.value?'on':'')+'">'+esc(commLabel(r,k))+'</span>';
    let details='';
    if(dated&&r.value&&r.enabledOn){
      const allowed=post.publishedAt.slice(0,10)>=r.enabledOn;
      details='<small><span>Enabled on</span> '+displayDay(r.enabledOn)+'</small>'+
        (allowed?'':'<small class="test-reason">Published before activation</small>');
    }
    if(k==='watermark'&&r.value)details=markContent(r)+'<small>'+(access.watermarked?'On the downloaded copy only':'No download for this post')+'</small>';
    if(k==='expiry')details='<small><span>At publication</span> · '+esc(commLabel(access.period,k))+'</small>'+
      '<small class="'+(access.elapsed?'test-reason':'')+'"><span>'+(access.elapsed?'Download expired':'Download deadline')+'</span> · '+commLocalLabel(access.downloadUntil)+'</small>';
    return '<div class="test-rule"><div><strong>'+commTitles[k]+'</strong>'+badge+'</div>'+
      '<span>'+commLevel(r.scope)+brand+'</span>'+details+'</div>';
  }).join('');
  const liked=localStorage.getItem(access.likeKey)==='1',copy=access.downloads&&d.copy;
  const file=access.downloads?Communication.downloadArtwork(db,c.name,c.country):'';
  const preview='<article class="test-post"><strong>'+esc(post.title)+'</strong><small>'+esc(c.name)+' · '+commLocalLabel(post.publishedAt)+'</small>'+
    '<p>'+esc(post.content)+'</p><img class="test-photo" src="'+(copy?file:Communication.artwork())+'" alt="">'+
    (access.downloads?'<div class="test-compare"><span>'+(copy?'Downloaded copy':'Original photo')+'</span>'+btn(copy?'Show original':'Preview download','comm-test-copy','','title-link')+'</div>':'')+
    '<div class="test-actions">'+
    (access.likes?btn(liked?'♥ Liked':'♡ Like','comm-test-like','',liked?'liked':'',' aria-pressed="'+liked+'"'):'')+
    (access.downloads?'<a class="btn primary" data-test-download href="'+file+'" download="school-garden.svg">Download photo</a>':'')+
    (!access.likes&&!access.downloads?'<small>View only</small>':'')+'</div></article>';
  const links=store('s6-school-links',[]).filter(l=>l.preview&&l.centre===c.name&&l.publishedAt===access.publishedAt).slice(0,3);
  const share='<section class="test-links"><div class="test-link-controls"><label class="field">Link type'+commSelect('test-type',['Download','Post','Other'],d.type)+'</label>'+
    btn('Create link','comm-test-share','','primary')+'</div>'+
    (d.error?'<small role="alert">'+esc(d.error)+'</small>':'')+
    '<div aria-live="polite">'+(links.length?'<div class="test-link test-labels"><span>Link type</span><span><span>Shared at</span></span><span>Status</span></div>':'')+links.map(link=>'<div class="test-link"><span>'+esc(link.type)+'</span><span>'+commTime(link.at)+'</span>'+
      '<a target="_blank" rel="noopener noreferrer" href="shared-link.html?id='+encodeURIComponent(link.id)+'">'+(Communication.expired(link)?'Expired':'Open link ↗')+'</a></div>').join('')+'</div>'+
    '<small>Test links open in this browser only. No message is sent.</small></section>';
  return shell('Test settings','Communication settings',filters+
    '<div class="test-layout"><section><h3>Effective settings</h3><div class="test-rules">'+policy+'</div></section>'+
    '<section><h3>Parent view</h3>'+preview+'</section></div>'+share,
    btn('Shared links','comm-share',d.name,'title-link spacer')+btn('Close','close'),'wide comm-test');
}
document.addEventListener('click',e=>{
  if(!e.target.closest('[data-test-download]')||dialog?.kind!=='comm-test')return;
  db=loadCommPolicy();
  const post=commTestPost(dialog);
  if(!Communication.postAccess(db,post).downloads){e.preventDefault();renderTest()}
  else e.target.href=Communication.downloadArtwork(db,post.centre,post.country);
});
window.addEventListener('storage',e=>{
  if(dialog?.kind==='comm-test'&&(e.key==='s6-school-links'||e.key?.startsWith('s6-preview-liked:')))renderTest();
});
