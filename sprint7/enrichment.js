'use strict';
const centreSG='Small Wonder Tampines',centreMY='Small Wonder Kuala Lumpur',bukit='Small Wonder Bukit Timah';
const levels=['Infant Care','Playgroup','Pre-Nursery','Nursery','K1','K2'],models=['Per session','Per term','Per package'];
const children=[
 ['Emma Tan','K1',centreSG],['Ethan Tan','K1',centreSG],['Mia Wong','K1',centreSG,'2026-12-14'],['Noah Lee','K1',centreSG],['Ava Koh','K2',bukit],
 ['Adam Rahman','K1',centreMY],['Chloe Lim','Nursery',centreSG],['Liam Ng','K1',centreSG],['Ryan Ong','K2',bukit],['Grace Ho','K1',centreSG]
].map(([name,level,centre,left])=>({name,level,centre,left}));
const classes7=[
 ['M1','Mandarin Explorers · K1',1,centreSG,'Mei Ling Chua',[1,3],'09:00–10:00'],
 ['M2','Mandarin Explorers · K2',1,bukit,'Mei Ling Chua',[2,5],'15:00–16:00'],
 ['S1','Speech & Drama · Stars',2,centreSG,'Rachel Lee',[5],'14:00–15:00'],
 ['R1','Robotics · Junior',3,centreSG,'Daniel Wong',[2],'15:30–16:30'],
 ['M3','Mandarin Explorers · KL',1,centreMY,'Amy Lim',[1,4],'10:30–11:30'],
 ['A1','Little Artists',4,centreSG,'Rachel Lee',[4],'11:00–12:00','2026-11-30']
].map(([id,name,course,centre,trainer,days,time,closed])=>({id,name,course,centre,trainer,days,time,closed,schedule:days.map(n=>['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][n]).join(' / ')+' · '+time}));
const fees={'Mandarin tuition':{[centreSG]:30,[bukit]:35,[centreMY]:65},'Drama term':{[centreSG]:480},'Creative arts':{[centreSG]:36},'Robotics kit':{[centreSG]:220},'New tariff':{[centreSG]:42,from:'2026-12-01'}};
const room=id=>classes7.find(x=>x.id===id),courseFor=id=>db.courses.find(x=>x.id==id),kid=name=>children.find(x=>x.name===name),canManage=()=>['team','hq'].includes(role);
function createData(){
 const courses=['Mandarin Explorers','Speech & Drama','Robotics Lab','Art Studio','Creative Movement','Music & Me'].map((name,i)=>({name,id:String(i+1),provider:['Little Scholars','Stage Kids','Tech Lab','Art House','In-house','Music Lab'][i],description:['Language, songs and stories.','Expression and drama.','Build and explore.','Watercolour and collage.','',''][i],levels:i===3?['Nursery','K1']:['K1','K2'],model:models[i<3?i:0],status:i===3?'Inactive':'Active'}));
 const students=[[0,'M1',0],[1,'M1',0],[2,'M1',0],[3,'M1',0],[4,'M2',0],[5,'M3',0],[0,'S1',1],[1,'S1',1,'2026-11-12'],[7,'R1',3],[6,'A1',2],[9,'M1',4]].map(([i,r,f,start='2026-09-01'],j)=>({id:'en'+j,child:children[i].name,room:r,fee:Object.keys(fees)[f],start,end:'',weekly:room(r).days.length}));
 const registers={};
 for(const day of ['2026-11-02','2026-12-07','2026-12-21'])registers['M1:'+day]={marks:{en0:'Present',en1:'Absent',en2:'Present',en3:'Present',en10:'Present'},log:[{action:'Taken',at:date(day)+' 10:00',by:'Mei Ling Chua',info:'Morning register'}]};
 return {courses,students,registers,sent:{},reports:{},rev:0}
}
function stopInfo(r){
 const end=[[r.end,'Removed from the class'],[kid(r.child).left,'Left the school'],[room(r.room).closed,'Class closed']].filter(x=>x[0]).sort((a,b)=>a[0].localeCompare(b[0]))[0]||[];
 return {last:end[0]||'',reason:end[1]||''}
}
const pause=(r,d)=>r.child==='Noah Lee'&&d>='2026-11-15'&&d<='2026-12-27';
function status(r,d=today){const {last,reason}=stopInfo(r);return d<r.start?'Not start':last&&d>last?reason==='Class closed'?'Finished':'Withdrawn':pause(r,d)?'Temporary withdrawal':'Inprocess'}
const hasCourse=c=>classes7.some(t=>t.course==c.id)||db.students.some(x=>room(x.room).course==c.id);
function learningPage(){
 if(!tab)tab=role==='trainer'?'sessions':'courses';
 const nav=role==='trainer'?[]:[['courses','Courses'],['students','Students']];
 const top=tabs([...nav,['sessions','Attendance']]);act=learningAction;
 if(tab==='sessions'){main.innerHTML=top+sessionList();return}
 const courses=db.courses.slice().sort((a,b)=>a.name.localeCompare(b.name));
 if(tab==='courses'){
 const rows=courses.filter(c=>search(c.name+' '+c.provider)&&(!filters.level||c.levels.includes(filters.level))&&match('model',c.model)&&match('status',c.status)).map(c=>[btn(c.name,'course',c.id,'link'),esc(c.provider||'—'),esc(c.levels.join(', ')),pill(c.model),pill(c.status),actionMenu(c.name,c.id,[['View','course'],canManage()&&['Edit','edit'],canManage()&&['Delete','delete']])]);
 main.innerHTML=top+title('Enrichment courses','Learning · Enrichment',canManage()?primary('＋ Create course','edit'):'')+list('All courses',['Course name','Provider','Levels','Price model','Status','Actions'],rows,filter('level',levels,'All levels')+filter('model',models,'All price models')+filter('status',['Active','Inactive'],'All statuses'));return
 }
 const rows=db.students.slice().sort((a,b)=>a.child.localeCompare(b.child)).flatMap(r=>{
 const k=kid(r.child),t=room(r.room),c=courseFor(t.course),s=status(r),end=stopInfo(r),edit=canManage()&&!['Finished','Withdrawn'].includes(s);
 if(!search(r.child)||!match('centre',k.centre)||!match('course',c.id)||!match('room',t.id)||!match('status',s))return [];
 return [[btn(r.child,'student',r.id,'link'),esc(k.centre),esc(c.name),esc(t.name),r.weekly,esc(r.fee),date(r.start),date(end.last),pill(s)+(end.last&&today>end.last?'<small>'+end.reason+'</small>':''),actionMenu(r.child+' · '+t.name,r.id,[['View','student'],edit&&['Edit','enrol'],edit&&!end.last&&['End enrolment','end']])]]
 });
 main.innerHTML=top+title('Enrichment students','Learning · Enrichment',canManage()?primary('＋ Add child','enrol'):'')+list('All enrolments',['Child name','Home centre','Course','Class','Sessions per week','Fee item','Start date','End date','Status','Actions'],rows,filter('centre',[centreSG,bukit,centreMY],'All centres')+filter('course',courses.map(c=>[c.id,c.name]),'All courses')+filter('room',classes7.map(c=>[c.id,c.name]),'All classes')+filter('status',['Not start','Inprocess','Temporary withdrawal','Withdrawn','Finished'],'All statuses'))
}
function learningAction(a,id){
 const c=courseFor(id),r=db.students.find(x=>x.id===id);
 if(a==='course'&&c)return openForm(c.name,facts([['Provider',c.provider],['Levels',c.levels.join(', ')],['Price model',c.model],['Description',c.description],['Status',c.status]])+historyBox(c),'',null,false,canManage()?primary('Edit','edit',id):'');
 if(a==='student'&&r)return openForm(r.child,facts([['Home centre',kid(r.child).centre],['Course',courseFor(room(r.room).course).name],['Class',room(r.room).name],['Schedule',room(r.room).schedule],['Start date',date(r.start)],['End date',date(stopInfo(r).last)],['Status',status(r)],['Fee item',r.fee],['Sessions per week',String(r.weekly)]])+historyBox(r));
 if(a==='register'||a==='editRegister')return register(id,a==='editRegister');
 if(!canManage())return;
 if(a==='delete'&&c){
 if(hasCourse(c))return openForm('Delete course',note('This course has classes or enrolments. Set it to Inactive instead.',true));
 return openForm('Delete course',note(c.name+' · Delete this unused course?',true),'Delete',()=>{db.courses=db.courses.filter(x=>x!==c);audit(db,'Deleted',c.name);save()})}
 if(a==='edit'){
 const prev=c||{levels:[],status:'Active'};
 return openForm(c?'Edit course':'Create course','<div class="two">'+field('Course name *',inp('name',prev.name,'text','required maxlength="150"'))+field('Provider',inp('provider',prev.provider))+
 '<div class="wide"><strong>Levels *</strong><div class="checks">'+levels.map(l=>'<label>'+inp('levels',l,'checkbox',prev.levels.includes(l)?'checked':'')+esc(l)+'</label>').join('')+'</div></div>'+
 field('Price model *',sel('model',[['','Choose'],...models],prev.model,'required'))+field('Status *',sel('status',['Active','Inactive'],prev.status))+field('Description',area('description',prev.description),true)+'</div>','Save',(v,fd)=>{
 v.name=v.name.trim();v.provider=v.provider.trim();v.levels=fd.getAll('levels');
 if(!v.name||!v.levels.length)return fail('Enter a course name and choose at least one level.');
 if(db.courses.some(x=>x!==c&&x.name.toLowerCase()===v.name.toLowerCase()&&x.provider.toLowerCase()===v.provider.toLowerCase()))return fail('This course name and provider already exist.');
 const next=c||{id:uid()};const changes=Object.keys(v).filter(k=>String(v[k])!==String(next[k])).map(k=>k+' · '+(next[k]||'—')+' → '+v[k]).join(' / ');
 Object.assign(next,v);if(!c)db.courses.push(next);audit(next,c?'Edited':'Created',changes);save()})}
 if(a==='end'&&r)return openForm('End enrolment',facts([['Child',r.child],['Course',courseFor(room(r.room).course).name],['Class',room(r.room).name]])+field('End date *',inp('end',today,'date','required min="'+r.start+'"')),'Confirm',v=>{r.end=v.end;audit(r,'End enrolment',v.end);save()});
 if(a==='enrol')enrolForm(r)
}
function enrolForm(r){
 const x=r||{},blank=[['','Choose']],f=openForm(r?'Edit enrolment':'Add child','<div class="two">'+
 (r?'<div class="wide">'+facts([['Child',r.child],['Course',courseFor(room(r.room).course).name],['Class',room(r.room).name]])+'</div>':
 field('Child *',inp('child','','search','required list="childlist" autocomplete="off"')+'<datalist id="childlist">'+opts(children.filter(c=>!c.left).map(k=>[k.name,k.level+' · '+k.centre]))+'</datalist>',true)+field('Course *',sel('course',blank,'','required'))+field('Class *',sel('room',blank,'','required')))+
 field('Start date *',inp('start',x.start,'date','required'))+field('End date',inp('end',x.end,'date'))+field('Fee item *',sel('fee',[...blank,...Object.keys(fees)],x.fee,'required'))+field('Sessions per week *',inp('weekly',x.weekly,'number','min="1" step="1" required'))+'</div>','Save',v=>{
 const rec=r||{id:uid(),room:v.room,child:v.child};
 if(!kid(rec.child)||!room(rec.room))return fail('Choose a child and a class.');
 if(v.end&&v.end<v.start)return fail('End date must be on or after start date.');
 if(db.students.some(t=>t!==r&&t.child===rec.child&&t.room===rec.room&&(!stopInfo(t).last||stopInfo(t).last>=v.start)&&(!v.end||t.start<=v.end)))return fail('This child is already enrolled in this class.');
 const diff=['start','end','weekly','fee'].filter(k=>rec[k]!==v[k]).map(k=>k+' · '+(rec[k]||'—')+' → '+(v[k]||'—')).join(' / ');
 Object.assign(rec,v);if(!r)db.students.push(rec);audit(rec,r?'Edited':'Enrolled',diff);save()
 });
 if(r)return;
 const fields=f.elements;
 fields.child.oninput=()=>{let k=kid(fields.child.value);fields.course.innerHTML=opts([...blank,...db.courses.filter(c=>k&&!k.left&&c.status==='Active'&&c.levels.includes(k.level)).map(c=>[c.id,c.name])]);fields.course.onchange()};
 fields.course.onchange=()=>{const list=classes7.filter(t=>!t.closed&&t.course==fields.course.value);fields.room.innerHTML=opts([...blank,...list.map(t=>[t.id,t.name+' · '+t.centre+' · '+t.schedule])]);if(!list.length&&fields.course.value)fail('No active class for this course.');else fail('')};
}
const sessions=(t,start,end)=>{
 const out=[];for(let dt=new Date(start+'T00:00Z');dt.toISOString().slice(0,10)<=end;dt.setUTCDate(dt.getUTCDate()+1)){
 const d=dt.toISOString().slice(0,10);if(t.days.includes(dt.getUTCDay())&&(!t.closed||d<=t.closed))out.push(d)
 }return out
};
const monthEnd=m=>new Date(Date.UTC(+m.slice(0,4),+m.slice(5),0)).toISOString().slice(0,10);
const roster=(id,d)=>db.students.filter(r=>r.room===id&&status(r,d)==='Inprocess');
function sessionList(){
 const allRooms=classes7.filter(t=>role!=='trainer'||t.trainer==='Mei Ling Chua'),rooms=allRooms.filter(t=>match('centre',t.centre)),t=rooms.find(x=>x.id===filters.room)||rooms[0],m=filters.month||today.slice(0,7);
 const next=sessions(t,today,'2027-03-31').find(d=>d>today||t.time.slice(0,5)>'14:00');
 const rows=sessions(t,m+'-01',monthEnd(m)).map(d=>{
 const id=t.id+':'+d,r=db.registers[id],count=k=>r?roster(t.id,d).filter(x=>r.marks[x.id]===k).length:'—';
 return [btn(date(d),'register',id,'link'),t.time,esc(t.name),t.trainer,count('Present'),count('Absent'),pill(r?'Taken':'Not taken'),actionMenu(t.name+' '+d,id,[['View','register']])]
 });
 return title('Enrichment sessions','Learning · Enrichment')+'<div class="panel"><div class="bar">'+filter('centre',[...new Set(allRooms.map(t=>t.centre))],'All centres')+sel('room',rooms.map(c=>[c.id,c.name]),t.id,'aria-label="Class" data-filter')+inp('month',m,'month','aria-label="Month" data-filter')+'<span class="grow"></span><strong>Next session</strong>'+pill(next?date(next)+' · '+t.time:'—')+'</div>'+grid(['Date','Time','Class','Trainer','Present','Absent','Status','Actions'],rows)+'</div>'
}
function register(id,editing=false){
 const [rid,d]=id.split(':'),t=room(rid),r=db.registers[id],kids=roster(rid,d),permitted=kids.length&&['trainer','hq'].includes(role),edit=permitted&&(!r||editing);
 if(d>today)return openForm('Session register',note('Attendance opens on the day of the session.',true));
 if(role==='trainer'&&t.trainer!=='Mei Ling Chua')return;
 const form=openForm('Session register',facts([['Class',t.name],['Date',date(d)+' · '+t.time],['Trainer',t.trainer]])+(d>today?note('Attendance opens on the day of the session.'):edit?'<div class="bar">'+btn('Mark all present','markAll')+'</div>':'')+grid(['Child name','Present','Absent'],kids.map(c=>[esc(c.child),...['Present','Absent'].map(v=>inp(c.id,v,'radio','aria-label="'+c.child+' '+v+'" '+(r?.marks[c.id]===v?'checked ':'')+(edit?'':'disabled')))]))+(edit&&r?field('Reason for change *',area('reason','','required')):'')+historyBox(r||{}),edit?'Save':'',v=>{
 if(!edit)return;
 const missing=kids.filter(k=>!v[k.id]).length;if(missing)return fail('Attendance missing for '+missing+' children.');
 if(r&&!v.reason?.trim())return fail('Enter a reason for the change.');
 const item=db.registers[id]??={marks:{}},changes=[];
 for(const k of kids){if(item.marks[k.id]!==v[k.id])changes.push(k.child+' · '+(item.marks[k.id]||'—')+' → '+v[k.id]);item.marks[k.id]=v[k.id]}
 audit(item,r?'Edited':'Taken',changes.join(' / ')+' '+(v.reason||''));save()
 },false,!edit&&permitted?primary('Edit','editRegister',id):'');
 form.querySelector('[data-act=markAll]')?.addEventListener('click',()=>form.querySelectorAll('[value=Present]').forEach(n=>n.checked=true))
}
const periods=[['2026-11','November 2026'],['T4','Term 4 · 2026'],['2026-12','December 2026'],['2026-10','October 2026'],['2026-09','September 2026']];
const currency=(n,c)=>n==null?'—':c+' '+n.toFixed(2);
function charges(data,p){
 const term=p==='T4',first=term?'2026-10-01':p+'-01',last=term?'2026-12-31':monthEnd(p);
 const sent=Object.values(data.sent).filter(x=>x.period===p);
 const rows=data.students.flatMap(r=>{
 const t=room(r.room),c=data.courses.find(x=>x.id==t.course),key=p+':'+r.id,{last:end}=stopInfo(r);
 if(data.sent[key]||term!==(c.model==='Per term')||r.start>last||end&&end<first)return [];
 const fee=fees[r.fee],unit=fee?.from>first?null:fee?.[t.centre],days=sessions(t,r.start>first?r.start:first,end&&end<last?end:last);
 const reason=c.model==='Per package'?'Package pricing needs review':unit==null?'No effective price at the start of the period':term&&(r.start>first||end&&end<last)?'Partial term needs review':'';
 const marks=days.map(d=>pause(r,d)?'Temporary withdrawal':data.registers[t.id+':'+d]?.marks[r.id]||'Not taken');
 return [{key,child:r.child,ref:r.id,period:p,centre:t.centre,course:c.name,cls:t.name,model:c.model,fee:r.fee,days,marks,unit,reason,currency:t.centre===centreMY?'MYR':'SGD',amount:reason?null:unit*(term?1:days.length),status:reason?'Needs attention':'To review'}]
 });
 for(const x of rows){
 const old=data.chargeAudit?.[x.key];x.log=old?.log||[{at:date(last),by:'System',action:'Created',info:currency(x.amount,x.currency)+' '+x.reason}];
 }
 return [...sent,...rows].sort((a,b)=>a.child.localeCompare(b.child))
}
function totals(rows){const sums={};for(const r of rows)if(r.amount!=null)sums[r.currency]=(sums[r.currency]||0)+r.amount;return Object.entries(sums).map(([k,n])=>currency(n,k)).join(' · ')||'—'}
function recordCharges(before){
 db.chargeAudit??={};
 for(const [p] of periods){
 if(['T4','2026-12'].includes(p)&&!db.closedPeriods?.includes(p))continue;
 const old=new Map(charges(before,p).map(x=>[x.key,x]));
 for(const x of charges(db,p)){
 if(x.status==='Sent')continue;
 const prev=old.get(x.key);
 const desc=x=>currency(x.amount,x.currency)+' · '+x.fee+' · '+x.days.length+' '+x.reason;
 if(prev&&desc(prev)!==desc(x))x.log=[{at:now(),by:'System',action:'Recalculated',info:desc(prev)+' → '+desc(x)},...prev.log];
 db.chargeAudit[x.key]={log:x.log}
 }
 }
}
function billingPage(){
 const p=filters.period||periods[0][0],editable=canManage(),pending=['T4','2026-12'].includes(p)&&!db.closedPeriods?.includes(p);
 const rows=charges(db,p).filter(x=>(role!=='finance'||x.status==='Sent')&&search(x.child)&&match('centre',x.centre)&&match('status',x.status));
 const body=[];
 rows.forEach((r,i)=>{
 body.push([editable&&r.status==='To review'&&!pending?inp('pick',r.key,'checkbox','aria-label="'+esc(r.child+' '+r.course)+'"'):'',btn(r.child,'charge',r.key,'link'),r.centre,esc(r.course),r.cls,r.model,r.days.length,r.marks.filter(x=>x==='Present').length,currency(r.unit,r.currency),currency(r.amount,r.currency),pill(r.status)+'<small>'+esc(r.reason)+'</small>',actionMenu(r.child+' '+r.cls,r.key,[['View','charge']])]);
 if(rows[i+1]?.child!==r.child)body.push('<tr class="total"><td></td><td colspan="8">'+esc(r.child)+' · Total</td><td colspan="3">'+totals(rows.filter(x=>x.child===r.child))+'</td></tr>')
 });
 main.innerHTML=title('Enrichment billing','Learning · Enrichment',editable?primary('Send to invoicing','send','','hidden'):'')+
 '<div class="panel"><div class="bar">'+inp('q',filters.q,'search','placeholder="Search" data-filter')+filter('brand',['Small Wonder'],'All brands')+filter('centre',[centreSG,bukit,centreMY],'All centres')+sel('period',periods,p,'aria-label="Period" data-filter')+filter('status',['To review','Needs attention','Sent'],'All statuses')+btn('Clear filters','clear','','link')+'</div>'+
 (pending?note('Charges are generated on the last day of the period.')+(editable?btn('Simulate period end','periodEnd'):''):'')+
 (db.closedPeriods?.includes(p)?note('Demo · Period end'):'')+grid([editable&&!pending?inp('pickAll','1','checkbox','aria-label="Select all"'):'','Child','Centre','Course','Class','Price model','Sessions charged','Sessions attended','Unit price','Amount','Status','Actions'],pending?[]:body)+'</div>';
 const picks=()=>$$('[name=pick]:checked').map(el=>rows.find(r=>r.key===el.value));
 const sync=()=>{const checked=picks().length,count=$$('[name=pick]').length,all=$('[name=pickAll]');if(!all)return;all.checked=!!count&&checked===count;all.indeterminate=checked>0&&checked<count;all.disabled=!count;$('[data-act=send]').hidden=!checked};
 main.onchange=e=>{if(e.target.name==='pickAll')$$('[name=pick]').forEach(el=>el.checked=e.target.checked);sync()};sync();
 act=(a,id)=>{
 if(a==='periodEnd'&&editable){(db.closedPeriods??=[]).push(p);save('Period closed.');return}
 if(a==='charge'){
 const r=rows.find(x=>x.key===id);
 return openForm('Charge details',facts([['Child',r.child],['Course',r.course],['Class',r.cls],['Fee item',r.fee],['Period',periods.find(x=>x[0]===p)[1]],['Amount',currency(r.amount,r.currency)]])+(r.reason?note(r.reason,true)+'<a href="../index.html?sprint=7&tab=enrichment&student='+r.ref+'" target="_top">View enrolment ↗</a>':'')+note('Attendance is for reference only. Charges use scheduled sessions.')+grid(['Date','Attendance','Unit price','Amount'],r.days.map((d,j)=>[date(d)+(['2026-12-25','2026-11-09'].includes(d)?pill('Public holiday'):''),pill(r.marks[j]),currency(r.unit,r.currency),r.model==='Per session'?currency(r.unit,r.currency):'—']))+historyBox(r))
 }
 if(a==='send'&&editable&&!pending){
 const chosen=picks();if(!chosen.length)return;
 openForm('Send to invoicing',facts([['Children',String(new Set(chosen.map(r=>r.child)).size)],['Charges',String(chosen.length)],['Total',totals(chosen)]])+grid(['Child','Course','Amount'],chosen.map(r=>[esc(r.child),esc(r.course),currency(r.amount,r.currency)])),'Confirm',()=>{
 const fresh=read(storageKey,null)||createData(),current=charges(fresh,p);
 if(chosen.some(r=>fresh.sent[r.key])){db=fresh;modal.close();render();return toast('This charge has already been sent.')}
 if(chosen.some(r=>!current.some(x=>x.key===r.key&&x.amount===r.amount&&x.status==='To review'))){db=fresh;modal.close();render();return toast('Charges changed or were already sent. Review them again.')}
 db=fresh;for(const r of chosen){r.status='Sent';r.group=p+':'+r.child;audit(r,'Sent',r.group+' · '+currency(r.amount,r.currency));db.sent[r.key]=r}save('Sent to invoicing.')
 })
 }
 }
}
