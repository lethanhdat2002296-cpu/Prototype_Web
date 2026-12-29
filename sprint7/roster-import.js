'use strict';
// Read the first worksheet locally. Only the three roster columns are used.
async function worksheet(file){
 const bytes=await file.arrayBuffer(),data=new DataView(bytes),u16=i=>data.getUint16(i,true),u32=i=>data.getUint32(i,true);
 let end=data.byteLength-22;
 while(end>=0&&u32(end)!==0x06054b50)end--;
 if(end<0)throw Error();
 const index=new Map(),decoder=new TextDecoder();
 let i=u32(end+16);
 for(let n=u16(end+10);n;n--){
  if(u32(i)!==0x02014b50)throw Error();
  const length=u16(i+28),path=decoder.decode(bytes.slice(i+46,i+46+length));
  index.set(path,{offset:u32(i+42),method:u16(i+10),size:u32(i+20)});
  i+=46+length+u16(i+30)+u16(i+32)
 }
 async function xml(path){
  const {offset,method,size}=index.get(path),start=offset+30+u16(offset+26)+u16(offset+28);
  const blob=new Blob([bytes.slice(start,start+size)]);
  if(method!==0&&method!==8)throw Error();
  const stream=method?blob.stream().pipeThrough(new DecompressionStream('deflate-raw')):blob.stream();
  const doc=new DOMParser().parseFromString(await new Response(stream).text(),'application/xml');
  if(doc.querySelector('parsererror'))throw Error();
  return doc
 }
 const book=await xml('xl/workbook.xml'),links=await xml('xl/_rels/workbook.xml.rels');
 const id=book.querySelector('sheet').getAttribute('r:id');
 const rel=[...links.querySelectorAll('Relationship')].find(x=>x.getAttribute('Id')===id);
 const path=new URL(rel.getAttribute('Target'),'https://local.invalid/xl/').pathname.slice(1);
 const sheet=await xml(path),strings=index.has('xl/sharedStrings.xml')?[...(await xml('xl/sharedStrings.xml')).querySelectorAll('si')].map(x=>x.textContent):[];
 return [...sheet.querySelectorAll('sheetData row')].map(row=>{
  const cols=['','',''];
  for(const cell of row.querySelectorAll('c')){
   const col=(cell.getAttribute('r')||'').replace(/\d/g,'');if(!/^[ABC]$/.test(col))continue;
   const v=cell.querySelector('v')?.textContent||'',type=cell.getAttribute('t');
   let value=type==='s'?strings[+v]:type==='inlineStr'?cell.querySelector('is')?.textContent:v;
   if(col==='C'&&/^\d{5}(\.0+)?$/.test(value))value=Academic.addDays('1899-12-30',+value);
   cols['ABC'.indexOf(col)]=String(value||'').trim()
  }
  return cols
 })
}
function parseText(text){
 return text.replace(/^\uFEFF/,'').split(/\r?\n/).filter(s=>s.trim()).map(line=>{
  const sep=line.includes('\t')?'\t':line.includes(';')?';':',';
  let q=false,value='',cols=[];
  for(let i=0;i<line.length;i++){
   const c=line[i];
   if(c==='"'){if(q&&line[i+1]==='"'){value+='"';i++}else q=!q}
   else if(c===sep&&!q){cols.push(value.trim());value=''}else value+=c
  }
  cols.push(value.trim());return cols
 })
}
function validateRows(t,rows){
 const seen=new Set(),planned=[];
 return rows.filter(r=>r.some(Boolean)).filter((r,i)=>i||!/^(child[ _-]?(id|code)|student[ _-]?id|mã trẻ|code)$/i.test(r[0])).map(([code='',cls='',start=''])=>{
  const key=code.toLowerCase(),k=children.find(x=>x.code===key);
  const error=!k?'Child ID not found.':seen.has(key)?'Duplicate child ID.':!cls?'Class name is missing.':cls.trim().toLowerCase()!==t.name.toLowerCase()?'The class name does not match the open class.':!Academic.validDate(start)?'Use YYYY-MM-DD.':placeError(t,k,start,'',null,planned);
  seen.add(key);
  if(!error)planned.push({child:k.name,start,end:'',room:t.id});
  return {code,k,start,error,warning:error?'':departureWarning(k)+clashWarning(t,k,start)}
 })
}
const NO_ROWS='No valid rows to import.';
// Valid rows are imported. A row with an error stays out and shows why.
function importForm(t){
 const csv='Child ID,Class name,Start date\n'+eligible(t).filter(k=>!placeError(t,k,startFor(t),'')).map(k=>[k.code,'"'+t.name.replaceAll('"','""')+'"',startFor(t)].join(',')).join('\n');
 const body=facts([['Class name',t.name],['Centre',t.centre]])+
 '<a download="enrichment.csv" href="data:text/csv;charset=utf-8,'+encodeURIComponent('\uFEFF'+csv)+'">Download CSV template</a>'+
 '<div class="two">'+field('CSV, TXT, XLSX',inp('upload','','file','accept=".csv,.txt,.xlsx"'),true)+
 field('Paste rows',area('rows','','placeholder="Child ID, Class name, YYYY-MM-DD"'),true)+'</div><div id="roster-preview"></div>';
 const f=openForm('Import students',body,'Import',()=>{
  if(!canManage()||isShut(t))return;
  const out=check();
  const ready=out.filter(x=>!x.error);
  if(!ready.length)return fail(NO_ROWS);
  for(const x of ready)addPlace(t,x.k,x.start,'Imported');
  filters={};pageNo=1;save('Students imported.')
 },true);
 const e=f.elements,submit=f.querySelector('[type=submit]');
 function check(){
  const rows=validateRows(t,parseText(e.rows.value));
  $('#roster-preview').innerHTML=grid(['Child ID','Child','Start date','Result'],rows.map(x=>[esc(x.code),own(x.k?.name),esc(x.start),x.error?'<span class="field-error">'+esc(x.error)+'</span>':pill('Ready')+x.warning]));
  submit.disabled=rows.every(x=>x.error);clearErrors(f);
  if(rows.length&&submit.disabled)fail(NO_ROWS);
  return rows
 }
 e.rows.oninput=check;check();
 e.upload.onchange=async()=>{
  const file=e.upload.files[0];if(!file)return;
  e.rows.value='';check();clearErrors(f);e.rows.disabled=true;
  try{
   if(!/\.(csv|txt|xlsx)$/i.test(file.name))throw Error();
   e.rows.value=/\.xlsx$/i.test(file.name)?(await worksheet(file)).map(row=>row.join('\t')).join('\n'):await file.text();
   if(f.isConnected)check()
  }catch{if(f.isConnected)fail('Cannot read file. Use a CSV, TXT or XLSX file.')}
  finally{e.rows.disabled=false}
 }
}
