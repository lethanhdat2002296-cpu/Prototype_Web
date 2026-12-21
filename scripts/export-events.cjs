// Build the two offline UX handoffs from the same screens used by Sprint 6.
const fs=require('node:fs'), path=require('node:path');
const src=path.resolve(__dirname,'../sprint6');
const dest=path.resolve(process.argv[2]||path.resolve(__dirname,'../../outputs'));
const read=name=>fs.readFileSync(path.join(src,name),'utf8');
const font=fs.readFileSync(path.join(src,'inter.woff2')).toString('base64');
const controls=`<style>
.top{display:flex;align-items:center;gap:10px;padding:10px 20px;border-bottom:1px solid #e5e7eb;margin-bottom:20px;background:white;flex-wrap:wrap}
.top select{border:1px solid #dedfe3;background:#fff;border-radius:6px;padding:6px 9px;max-width:100%}
.lang-switch{margin-left:auto;border-radius:7px;display:flex;padding:2px;border:1px solid #dedfe3;background:#f6f7f8}
.lang-switch button{border:none;background:transparent;border-radius:5px;font-weight:600;font-size:12px;padding:5px 9px}
.lang-switch button[aria-pressed=true]{color:white;background:#ad2034}
</style>`;
const switcher=`<div class="lang-switch" role="group" aria-label="Language"><button value="en">EN</button><button value="vi">VN</button></div>`;
const language=`<script>
function syncLanguage(){
  for(const o of document.querySelectorAll('#role option'))o.textContent=L(ROLES[o.value].label);
  document.querySelector('.top label').textContent=lang==='vi'?'Vai trò':'Role';
  for(const el of document.querySelectorAll('.lang-switch button'))el.setAttribute('aria-pressed',String(el.value===lang));
}
document.querySelector('.lang-switch').onclick=e=>{
  if(e.target.value){setLang(e.target.value);render();syncLanguage()}
};
syncLanguage();
</script>`;
function inlineScript(name){
  if(name==='../language.js')return language;
  let js=read(name);
  if(name==='s6.js')js=js.split('// The demo toolbar')[0];
  if(name==='calendar-data.js'){
    js=js.split('function cleanCalendar(')[0].replace(/function publicImpact\([\s\S]*?(?=const slotLabel = )/,'');
  }
  return '<script>\n'+js+'\n</script>';
}
fs.mkdirSync(dest,{recursive:true});
for(const [name,out] of [['visit-calendar.html','Calender-UX-UI.html'],['events.html','Event-Catalogue-UX-UI.html']]){
  const html=read(name)
    .replace(/<link rel="stylesheet" href="([^"]+)">/g,(_,css)=>'<style>'+read(css).replace('url(inter.woff2)','url(data:font/woff2;base64,'+font+')')+'</style>')
    .replace('</head>',controls+'</head>')
    .replace('<select id="role">','<label for="role">Role</label><select id="role">')
    .replace('</select></div>','</select>'+switcher+'</div>')
    .replace(/<script src="([^"]+)"><\/script>/g,(_,js)=>inlineScript(js));
  if(/<script src=|<link rel="stylesheet"|requirements-dialog|public-holidays\.js|previewFreshData/.test(html))throw Error(out);
  fs.writeFileSync(path.join(dest,out),html);
  console.log(path.join(dest,out));
}
