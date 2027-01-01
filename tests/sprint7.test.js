const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
const run=code=>vmRun(code,'enrichment');
function vmRun(code,screen){
 const ctx={window:{},crypto:require("node:crypto"),structuredClone,localStorage:{getItem:()=>null,setItem(){},removeItem(){}},URLSearchParams,location:{search:'?screen='+screen},document:{querySelector:()=>({addEventListener(){}}),addEventListener(){}},assert};
 ctx.window=ctx;
 vm.runInNewContext(['sprint6/academic-data','sprint7/media','sprint7/report-samples','sprint7/setup','sprint7/enrichment-samples','sprint7/enrichment-data','sprint7/learning','sprint7/test-tools','sprint7/class-list','sprint7/fee-items','sprint7/class-form','sprint7/roster-import','sprint7/class-students','sprint7/enrichment','sprint7/invoices','sprint7/reports','sprint7/review'].map(f=>read(f+'.js')).join('\n')+'\ndb=Enrichment7.baseData();\n'+code,ctx)
}
test('Fees follow scheduled days and holidays, skip temporary withdrawal and ignore registers',()=>run(`
 const nov=(centre=centreSG)=>feeLines(db,{centre,from:'2026-11-01',to:'2026-11-30',type:'Per session'},[]),emma=()=>nov().find(x=>x.ref==='en0');
 assert.equal(emma().amount,270);assert.ok(emma().days.includes('2026-11-09'));db.registers['M1:2026-11-02'].marks.en0='Absent';assert.equal(emma().amount,270);
 const noah=nov().find(x=>x.child==='Noah Lee');assert.equal(noah.dates.length,9);assert.equal(noah.leave,5);
 assert.equal(noah.days.join(),'2026-11-02,2026-11-04,2026-11-09,2026-11-11');assert.equal(noah.amount,120);
 assert.equal(roster('M1','2026-11-23').some(x=>x.child==='Noah Lee'),true);assert.equal(nov(centreMY).find(x=>x.child==='Adam Rahman').currency,'MYR');
 assert.ok(!nov().some(x=>x.centre!==centreSG||x.model!=='Per session'));
`));
test('Create enrichment fees makes one invoice per child and never charges a class day twice',()=>run(`
 role='hq';const make=(from,to,type='Per session')=>{const v={name:'Run',centre:centreSG,from,to,type},l=feeLines(db,v),m=buildInvoices(l,v,nextInvoice(),'','');db.invoices=[...invoicesOf(),...m];return {l,m}};
 assert.ok(new Set(invoicesOf().map(x=>x.type+x.centre)).size>=4);assert.equal(invoicesOf().find(x=>x.child==='Emma Tan').amount,270);
 const again=make('2026-11-01','2026-11-30');assert.equal(again.m.length,0);assert.ok(again.l.every(x=>x.reason));assert.equal(again.l.find(x=>x.child==='Emma Tan').reason,BILLED);
 const half=make('2026-11-25','2026-12-09');assert.equal(half.m.find(x=>x.child==='Emma Tan').lines.length,1);
 assert.equal(half.l.find(x=>x.child==='Emma Tan'&&x.month==='2026-12').days.join(),'2026-12-02,2026-12-07,2026-12-09');
 assert.equal(half.l.find(x=>x.child==='Noah Lee'&&x.month==='2026-12').reason,ON_LEAVE);
 const ids=invoicesOf().map(x=>x.id);assert.equal(new Set(ids).size,ids.length);
 const old=invoicesOf().find(x=>x.child==='Emma Tan').lines[0];ownRoom(room('M1')).fee='New tariff';
 assert.equal(old.unit,30);const priced=feeLines(db,{centre:centreSG,from:'2026-11-01',to:'2026-11-30',type:'Per session'},[]);
 assert.equal(priced.filter(x=>x.cls.startsWith('Mandarin')&&x.reason===NO_PRICE).length,priced.filter(x=>x.cls.startsWith('Mandarin')).length);
`));
test('Two classes of one child share one invoice, and a deleted invoice frees its days',()=>run(`
 const t={...room('M1'),id:'two',name:'Second class',course:'1'};db.rooms=[...rooms(),t];db.students.push({id:'z',room:'two',child:'Emma Tan',start:'2026-09-01'});
 const v={name:'Dec',centre:centreSG,from:'2026-12-01',to:'2026-12-23',type:'Per session'},emma=buildInvoices(feeLines(db,v),v,9,'','').filter(x=>x.child==='Emma Tan');
 assert.equal(emma.length,1);assert.equal(emma[0].lines.length,2);assert.equal(emma[0].amount,emma[0].lines[0].amount*2);assert.equal(emma[0].id,'#0009');
 db.invoices=structuredClone(invoicesOf());const [gone]=db.invoices.splice(db.invoices.findIndex(x=>x.child==='Emma Tan'),1);db.deletedInvoices=[gone];
 assert.equal(nextInvoice(),Math.max(...db.invoices.map(x=>x.no),gone.no)+1);
 assert.ok(!feeLines(db,{...v,from:'2026-11-01',to:'2026-11-30'}).find(x=>x.ref===gone.lines[0].ref).reason);
`));
test('Only posted assets reach their audience, and expiry keeps originals',()=>run(
"const p=ClassPosts,d=p.seed(),x=d.posts[2];assert.equal(p.visible(d,d.posts[0],'Emma Tan').length,0);assert.equal(p.visible(d,x,'Emma Tan').length,2);d.removed.push('Mia Wong');assert.equal(p.visible(d,x,'Emma Tan').length,1);assert.equal(p.live(x).length,2);x.audience='Tagged children only';assert.equal(p.visible(d,x,'Noah Lee').length,0);assert.equal(p.removalDate('2026-01-31',1),'2026-02-28');assert.equal(p.removalDate('2026-12-31',0),'2026-12-31')"));
test('Release periods match the centre release calendar and published checklists',()=>run(
"data=setup();const c=classes[0],terms=reportingPeriods(c);assert.equal(terms.length,4);assert.equal(reportingPeriods(c,{type:'Semesterly'}).length,2);assert.equal(reportingPeriods(c,{type:'Monthly'}).length,12);assert.ok(templatesFor(c,terms.at(-1)).length);assert.ok(scaleFor(c).levels.length)"));
test('Course and enrolment menus respect read-only and trainer scope',()=>run(
"role='view';learningPage();assert.ok(!main.innerHTML.includes('Create course'));openedRoom='M1';tab='students';learningPage();assert.ok(!main.innerHTML.includes('Add child'));role='hq';learningPage();assert.ok(main.innerHTML.includes('End enrolment'));role='trainer';openedRoom='';tab='';learningPage();assert.ok(main.innerHTML.includes('Mandarin Explorers'));assert.ok(!main.innerHTML.includes('Robotics'))"));
test('All Web FRS include stories, rules, open items and source links',()=>{
 let sourceRequirements={};for(const name of ['enrichment','charges','reports7','moderation']){
 vm.runInNewContext(read('sprint7/'+name+'-frs.js'),{sourceRequirements});const doc=sourceRequirements[name];assert.match(doc.url,/docs.google.com/);if(name!=='enrichment')assert.ok(doc.context.find(c=>c[0]==='open')[2].length);else{assert.match(doc.url,/1XnUmd_ZQimf1PJlZcVT_XkK3q_Tlglgn/);assert.equal(doc.stories.map(s=>s.AC.length/2).join(),'10,39,27,29');assert.ok(doc.stories.every(s=>s.previousHeading))}for(const story of doc.stories)assert.ok(story.FR.length&&story.BR.length)
 }
});
test('One enrichment record feeds both the child record and Enrichment',()=>{
 run("const e=Enrichment7,older=[{cls:'Mandarin Explorers',prog:'Mandarin Explorers',start:'2026-01-05',end:''},{cls:'Little Chefs',prog:'Cooking',start:'2026-01-14',end:'2026-06-30'}],rows=e.forChild('Ethan Tan',older);assert.equal(rows.filter(x=>/^Mandarin Explorers/.test(x.cls)).length,1);assert.ok(rows.some(x=>x.cls==='Little Chefs'))");
 assert.match(read('sprint6/child-record.html'),/sprint7\/enrichment-data\.js/);
});
test('Report edits keep other saved parts, log old and new values',()=>run(
"data=setup();const b=reportBook(classes.find(c=>c.id==='sunbeams')),r=reportRecord(b,'Mia Wen'),opened=structuredClone(r),[g,h]=r.goals;r.comments[g.domain]='Saved by the co-teacher';const top=r.scale.at(-1).id,v={['s'+g.key]:top,['n'+g.key]:'',['s'+h.key]:'',['n'+h.key]:'Not taught yet',summary:'New summary',comment0:opened.comments[g.domain]};const x=applyReport(r,v,opened);assert.equal(r.scores[h.key],undefined);assert.equal(r.notes[h.key],'Not taught yet');assert.equal(r.scores[g.key],top);assert.equal(r.comments[g.domain],'Saved by the co-teacher');assert.ok(x.changes.every(t=>t.includes(' → ')));assert.equal(x.changes.length,4)"));
test('Children under three months and past terms are kept apart',()=>run(
"data=setup();const b=reportBook(classes.find(c=>c.id==='daisies'));assert.ok(reportRecord(b,'Ryan Lim').locked);const s=classes.find(c=>c.id==='sunbeams'),now4=reportBook(s),old=reportBook(s,now4.terms[0].id);assert.equal(reportState(reportRecord(old,'Mia Wen')),'Published');assert.equal(reportState(reportRecord(now4,'Mia Wen')),'Submitted')"));
test('Sprint 7 loads the shared language switch and its wording stays off other screens',()=>{
 assert.match(read('sprint7/index.html'),/\.\.\/language\.js/);assert.match(read('language.js'),/if\(s7Page\)entries\.push/)
});
test('Term planner excludes creation day, includes term end and respects a later term start',()=>run(`
 const q=availableTerms('Agape Little Uni').find(q=>q.to==='2026-12-31');
 assert.equal(planFor(q,'2026-12-01',[1]).length,4);
 assert.equal(planFor(q,'2026-12-01',[3]).length,5);
 assert.equal(planFor(q,'2026-12-07',[1]).join(','),'2026-12-14,2026-12-21,2026-12-28');
 assert.equal(planFor(q,'2026-12-01',[1,3]).length,9);
 assert.equal(planFor(q,'2026-12-30',[4])[0],q.to);
 assert.equal(planFor(q,q.to,[4]).length,0);
 assert.equal(planFor(q,'2026-09-15',[4])[0],q.from);
 assert.ok(!facilities('Agape').includes(centreSG));
 assert.equal(availableTerms(centreMY).length,6);
`));
test('Roster import checks codes, existing places, centre, dates and capacity within the same batch',()=>run(`
 const t={...room('M1'),capacity:7};
 const result=validateRows(t,parseText('Child ID,Class name,Start date\\ns1,X,2026-12-23\\ns12,X,2026-12-23\\ns12,X,2026-12-23\\ns17,X,2026-12-23\\ns13,X,2026-12-32\\ns999,X,2026-12-23'.replaceAll(',X,',','+t.name.toUpperCase()+',')));
 assert.equal(result.length,6);
 assert.match(result[0].error,/already/);assert.equal(result[1].error,'');
 assert.match(result[2].error,/Duplicate/);assert.match(result[3].error,/centre/);
 assert.match(result[4].error,/YYYY/);assert.match(result[5].error,/not found/);
 assert.match(validateRows({...t,capacity:6},[['s12',t.name,today],['s13',t.name,today]])[1].error,/places/);
 assert.equal(parseText('s13,"Music, Art",2026-12-20')[0][1],'Music, Art');
`));
test('Class schedule constrains charges and attendance and is shared with child records',()=>run(`
 const t={...room('M1'),id:'new',name:'New class',first:'2026-12-14',created:'2026-12-07',days:[1],term:{from:'2026-10-01',to:'2026-12-31'},price:35};
 db.rooms=[...rooms(),t];db.students.push({id:'newEnrolment',room:t.id,child:'Emma Tan',start:'2026-12-15',fee:'Class fee'});
 assert.equal(roster('new','2026-12-14').length,0);assert.equal(roster('new','2026-12-21').length,1);
 assert.equal(feeLines(db,{centre:centreSG,from:'2026-12-01',to:'2026-12-31',type:'Per session'},[]).find(x=>x.ref==='newEnrolment').amount,70);
 assert.equal(sessions(t,'2027-01-01','2027-01-31').length,0);
 localStorage.getItem=()=>JSON.stringify(db);assert.ok(Enrichment7.forChild('Emma Tan').some(row=>row.cls==='New class'));
 role='trainer-1';assert.equal(visibleClass(t),false);assert.equal(canMarkAttendance(room('S1')),true);
`));
test('Pending decisions are class scoped and preserved',()=>run(`
 const t=room('M1');const q=waitingFor(t)[0];decide(q,'Declined');
 assert.ok(!waitingFor(t).some(x=>x.id===q.id));assert.equal(waitingFor(room('M2')).length,0);
 assert.equal(defaultQueue.length,2);
`));
test('Upcoming departure warns but allows enrolment until the child leaves',()=>run(`
 const t=ownRoom(room('M1')),k=kid('Sophia Chen');t.lastSession='2027-02-26';
 assert.match(departureWarning(k),/Sophia Chen is leaving the centre on 2027-01-31/);
 assert.equal(departureWarning(kid('Oliver Ong')),'');
 assert.equal(placeError(t,k,today),'');
 assert.match(placeError(t,k,'2027-02-01'),/last day/);
 assert.match(validateRows(t,[[k.code,t.name,'2027-02-01']])[0].error,/last day/);
 assert.match(placeError(t,k,'2027-01-31'),/no sessions/);
 assert.equal(stopInfo({child:k.name,room:t.id,start:today}).last,k.left);
 assert.doesNotMatch(studentsTab(t),/Pending registrations/);
`));
test('Class overview lists every session and leaves charges to the billing screen',()=>run(`
 const html=overviewTab(room('M1'));
 assert.equal(html.split('<table>').length-1,2);assert.doesNotMatch(html,/<details|Session times/);assert.equal((html.match(/<tr><td>\\d+<.td>/g)||[]).length,classSessions(room('M1')).length);assert.doesNotMatch(html,/Charges by child/);
 assert.doesNotMatch(html,/Fee item|Provider|Levels/);
 assert.match(html,/<th>From<.th><th>To<.th>/);
 assert.ok(html.includes('<th>Session</th><th>Date</th><th>Weekdays</th>'));
 assert.doesNotMatch(html,/Next session|Term dates/);
 assert.doesNotMatch(html,/<dl|<dt/);
`));
test('Attendance is session-specific, counts only Present and does not change fees',()=>run(`
 const t=room('M1'),fee=()=>feeLines(db,{centre:centreSG,from:'2026-12-01',to:'2026-12-31',type:'Per session'},[]).find(x=>x.ref==='en0').amount;
 const initial=fee(),count=name=>attendanceTotals(t).get(name)||0;
 const old=count('Emma Tan');
 db.registers['M1:'+today]={marks:{en0:'Present',en1:'Present',en3:'Absent',en10:'On leave',en11:'Present'}};
 assert.equal(count('Emma Tan'),old+1);assert.equal(count('Ethan Tan'),1);
 assert.equal(count('Grace Ho'),3);assert.equal(count('Ava Koh'),2);
 assert.equal(attendanceTotals(room('M2')).size,0);
 role='team';assert.match(sessionList(t),/select[^>]*data-mark/);assert.match(sessionList(t),/data-all/);assert.match(sessionList(t),/data-pick/);assert.match(sessionList(t),/type="submit"/);
 assert.doesNotMatch(sessionList(t),/Mei Ling Chua/);
 filters.session='2026-12-21';assert.doesNotMatch(sessionList(t).split("<tbody>")[1],/>On leave</);
 filters.session='2026-12-28';assert.doesNotMatch(sessionList(t),/data-mark|type="submit"/);
 filters.session=today;role='view';assert.doesNotMatch(sessionList(t),/data-mark/);
 db.registers['M1:'+today].marks.en0='Absent';assert.equal(count('Emma Tan'),old);
 assert.equal(fee(),initial);
`));
test('The student list shares the class attendance totals and updates after corrections',()=>run(`
 const t=room('M1');role='hq';filters.q='Ethan Tan';
 const html=studentsTab(t);
 assert.match(html,/Sessions attended in class/);
 assert.doesNotMatch(html,/Sessions per week|Fee item|Mandarin tuition/);
 assert.ok(html.includes('<td>0</td>'));
 db.registers['M1:'+today]={marks:{en1:'Present'}};
 assert.ok(studentsTab(t).includes('<td>1</td>'));
 db.registers['M1:'+today].marks.en1='Absent';
 assert.ok(studentsTab(t).includes('<td>0</td>'));
`));
test('Selectable terms include the last day and future terms without removing historical class terms',()=>run(`
 const last=classTerm(room('M1'));
 assert.equal(last.to,'2026-12-18');
 assert.equal(selectableTerms(centreSG,last.to)[0].id,last.id);
 assert.equal(selectableTerms(centreSG,'2026-12-19')[0].from,'2027-01-04');
 assert.equal(selectableTerms(centreSG,today).length,4);
 assert.equal(selectableTerms(centreMY,today).length,5);
 assert.equal(selectableTerms(centreMY,'2027-01-01').length,4);
 assert.equal(classTerm(room('M1')).id,last.id);
`));
test('Editing the number of sessions shows the exact dates beyond the term',()=>run(`
 const term={from:'2026-12-01',to:'2026-12-31'},days=[1,3],dates=planFor(term,'2026-12-01',days);
 const project=count=>sessionProjection(term,dates,days,count);
 assert.equal(project(1).last,'2026-12-02');
 assert.equal(project(9).overflow,0);
 assert.equal(project(9).last,'2026-12-30');
 assert.equal(project(11).examples.join(','),'2027-01-04,2027-01-06');
 assert.equal(project(11).overflow,2);assert.equal(project(11).within,9);
 assert.equal(project(17).last,'2027-01-27');
 for(const n of [0,-1,1.5,Infinity,1e10])assert.ok(project(n).error);
 assert.equal(sessionProjection(term,['2026-12-31'],[1],2,'2027-01-04').last,'2027-01-11');
`));
test('Manual limits work across month boundaries without changing the academic term or past attendance',()=>run(`
 const t=ownRoom(room('M1'));
 t.term={from:'2026-12-01',to:'2026-12-31'};t.first='2026-12-02';t.created='2026-12-01';t.lastSession='2026-12-23';
 const byMonth=m=>feeLines(db,{centre:t.centre,from:m+'-01',to:monthEnd(m),type:'Per session'},[]).find(x=>x.child==='Emma Tan'&&x.room===t.id);
 assert.equal(byMonth('2026-12').days.length,7);
 assert.equal(sessions(t,'2026-12-24','2027-01-31').length,0);
 assert.ok(placeError(t,kid('Oliver Ong'),'2026-12-24'));
 t.lastSession='2027-01-06';
 assert.equal(sessions(t,t.first,'2027-01-31').length,11);
 assert.equal(byMonth('2027-01').days.length,2);
 assert.equal(byMonth('2027-01').feeName,'Mandarin tuition');
 assert.equal(byMonth('2027-01').amount,60);
 assert.equal(roster(t.id,'2027-01-06').some(r=>r.child==='Emma Tan'),true);
 assert.equal(roster(t.id,'2027-01-11').length,0);
 filters.month='2027-01';assert.match(sessionList(t),/06.01.2027/);assert.doesNotMatch(sessionList(t),/11.01.2027/);
 assert.equal(t.term.to,'2026-12-31');assert.equal(db.registers['M1:2026-12-21'].marks.en0,'Present');
`));

test('A class can use every active Enrichment fee item, and prices follow dates and centre priority',()=>run(`
 const {feeChoices,resolvePrice}=Enrichment7,key='Mandarin tuition';
 assert.equal(findItem(feeChoices(centreSG),'ENR-001'),key);
 assert.equal(findItem(feeChoices(centreMY),'New tariff'),undefined);
 assert.equal(findItem(feeChoices(centreSG),'Drama term'),'Drama term');
 assert.equal(findItem(feeChoices(centreSG),'Robotics kit'),'Robotics kit');
 assert.equal(resolvePrice(key,centreSG,'2027-01-31').amount,30);
 assert.equal(resolvePrice(key,centreSG,'2027-02-01').amount,35);
 assert.equal(resolvePrice(key,bukit,'2027-01-01').amount,35);
 assert.equal(resolvePrice(key,centreMY,'2027-01-01').amount,65);
 assert.equal(resolvePrice(key,'Small Wonder Mountbatten','2027-01-01').amount,32);
 assert.equal(resolvePrice(key,'Agape Clementi','2027-01-01').amount,null);
 assert.equal(resolvePrice('Music & movement',centreSG,'2027-01-01').reason,'Varies by child');
 fees[key].active=false;assert.ok(!feeChoices(centreSG).includes(key));
 fees[key].active=true;fees[key].group='Tuition';assert.ok(!feeChoices(centreSG).includes(key));
`));
test('The fee item belongs to the class and is repriced by month',()=>run(`
 const t={...room('M1'),id:'demo',custom:true,course:'7',first:'2027-01-04',startDate:'2027-01-04',lastSession:'2027-03-10',term:{from:'2027-01-04',to:'2027-03-12'},fee:'Mandarin tuition'};
 db.rooms=[...rooms(),t];db.courses.push({id:'7',model:'Per session',levels:[]});
 const a=addPlace(t,kid('Emma Tan'),'2027-01-20','Enrolled'),b=addPlace(t,kid('Ethan Tan'),'2027-01-04','Imported');
 assert.ok(!('fee' in a));assert.doesNotMatch(a.log[0].info,/Fee item/);
 const get=(r,m='2027-01')=>feeLines(db,{centre:centreSG,from:m+'-01',to:monthEnd(m),type:'Per session'},[]).find(x=>x.ref===r.id);
 assert.equal(get(a).unit,30);assert.equal(get(a).amount,90);assert.equal(get(a,'2027-02').unit,35);
 applyCourseFee(t,'Music & movement');
 assert.equal(get(b).unit,22);assert.equal(get(a).unit,24);
 t.level='K1';assert.equal(get(b,'2027-02').unit,24);
 fees['Junior science'].prices[0].from='2027-01-10';applyCourseFee(t,'Junior science');
 assert.equal(get(a).reason,NO_PRICE);assert.equal(get(a).amount,null);assert.equal(get(a,'2027-02').unit,39);
`));
test('A legacy manual fee is replaced only after explicitly linking an item',()=>run(`
 const t=ownRoom(room('M1'));t.price=18;const unit=()=>feeLines(db,{centre:centreSG,from:'2026-11-01',to:'2026-11-30',type:'Per session'},[]).find(x=>x.child==='Emma Tan').unit;
 assert.equal(unit(),18);applyCourseFee(t,'Mandarin tuition');assert.equal(unit(),30);assert.ok(!('price' in t));
`));

test('BBA-84 backfills January without replacing February, rejects duplicates and restores the timeline on deletion',()=>run(`
 const item=FeeItems.normalise('Junior science',fees['Junior science']);
 const jan={...item.prices[0],id:'jan',from:'2027-01-01',amount:27.75};
 const rows=FeeItems.updatePrices(item.prices,jan);
 assert.equal(rows.find(p=>p.id==='jan').to,'2027-01-31');
 assert.equal(FeeItems.updatePrices(rows,{...jan,amount:100}),null);
 const other=FeeItems.updatePrices(rows,{...jan,id:'different',level:'K2'});
 assert.equal(other.length,3);
 db.feeBook=structuredClone(fees);db.feeBook['Junior science']={...item,prices:rows};
 assert.equal(quoteFor(room('M1'),'Junior science','2027-01-01','Per session').amount,27.75);
 assert.equal(quoteFor(room('M1'),'Junior science','2027-02-01','Per session').amount,39);
 const rollback=FeeItems.updatePrices(rows,null,item.prices[0].id);
 assert.equal(rollback[0].to,'');assert.equal(item.prices.length,1)
`));
test('BBA-84 item versions keep an immutable reference across rename and scheduled deactivation',()=>run(`
 const k='Mandarin tuition',old=FeeItems.normalise(k,fees[k]),v=old.versions[0];
 db.feeBook=structuredClone(fees);db.feeBook[k]=old;
 old.versions.push({...v,version:2,name:'Chinese club',from:today},{...v,from:'2027-02-01',active:false,version:3});
 assert.equal(feeName(k),'Chinese club');assert.equal(findItem([k],'Chinese club'),k);
 assert.equal(findItem([k],'ENR-001'),k);assert.equal(defaultFee(room('M1')),k);
 assert.equal(quoteFor(room('M1'),k,'2027-02-01','Per session').amount,null);
 assert.equal(invoicedLines().find(x=>x.ref==='en0').feeName,k);
 assert.ok(FeeItems.usage(k).linked);assert.ok(FeeItems.usedPrice(k,old.prices.find(p=>p.centre===centreSG&&p.amount===30)));
 assert.ok(!FeeItems.usedPrice(k,old.prices.find(p=>p.centre===centreSG&&p.amount===35)));
 old.versions[1].active=false;
 assert.ok(!Enrichment7.feeChoices(centreSG,db.feeBook).includes(k));
 assert.match(placeError(room('M1'),kid('Oliver Ong'),today),/no longer available/);
`));
test('BBA-84 read-only role can inspect and check prices without editing them',()=>run(`
 role='view';tab='items';FeeItems.render();assert.match(main.innerHTML,/Check price/);
 assert.doesNotMatch(main.innerHTML,/addItem|revise|addPrice/);
 tab='book';FeeItems.render();assert.match(main.innerHTML,/priceHistory/);
 assert.doesNotMatch(main.innerHTML,/addPrice|editPrice|copyPrice|delete/);
 role='hq';FeeItems.render();assert.match(main.innerHTML,/addPrice/);
`));

test('Class dates and public holiday exclusions apply to scheduling and overflow',()=>run(`
 const t={days:[1],first:'2027-02-01',lastSession:'2027-02-22',startDate:'2027-02-01',term:{to:'2027-03-12'},excludedDates:['2027-02-08']};
 assert.equal(sessions(t,t.first,t.term.to).join(','),'2027-02-01,2027-02-15,2027-02-22');
 assert.equal(Enrichment7.enrolmentEnd(t),'2027-02-22');
 assert.equal(sessionProjection({to:t.first},[t.first],t.days,2,'',t.excludedDates).last,'2027-02-15')
`));
test('A session on a public holiday moves to the next class day, even past the end date',()=>run(`
 const range={from:'2026-08-31',to:'2026-09-11'},days=[1,3,5],holidays=['2026-09-02'];
 const planned=planFor(range,'2026-08-01',days),dates=planned.filter(d=>!holidays.includes(d));
 assert.equal(planned.length,6);assert.equal(dates.length,5);
 const p=sessionProjection(range,dates,days,planned.length,'',holidays);
 assert.equal(p.last,'2026-09-14');assert.equal(p.overflow,1);assert.ok(!p.error);
 const hint=countHint(p,range.to,holidays);
 assert.match(hint,/Public holidays skipped<.span>: 02.09.2026/);assert.match(hint,/1 session after 11.09.2026<.span> \\(14.09.2026\\)\\./);
 assert.doesNotMatch(hint,/session-warning/);
 assert.match(countHint(sessionProjection(range,dates,days,7,'',holidays),range.to,holidays),/session-warning/);
`));
test('Monthly fees use Month items, charge a complete month once and prorate a part month',()=>run(`
 const t={id:'mo',name:'Chess',custom:true,course:'9',centre:centreSG,brand:'Small Wonder',trainer:'Mei Ling Chua',days:[1,3],time:'15:00–16:00',fee:'Monthly club',
  first:'2027-01-04',startDate:'2027-01-04',endDate:'2027-03-12',lastSession:'2027-03-10',term:{id:'x',name:'Term 1',year:2027,from:'2027-01-04',to:'2027-03-12'}};
 db.rooms=[...rooms(),t];db.courses.push({id:'9',name:'Chess',model:'Per month',levels:['K1','K2']});
 assert.equal(unitFor('Per month'),'Month');
 assert.ok(Enrichment7.feeChoices(centreSG).includes('Monthly club'));
 const a=addPlace(t,kid('Emma Tan'),'2027-01-04','Enrolled'),b=addPlace(t,kid('Oliver Ong'),'2027-02-10','Enrolled');
 const get=(r,m)=>feeLines(db,{centre:centreSG,from:m+'-01',to:monthEnd(m),type:'Per month'},[]).find(x=>x.ref===r.id);
 assert.equal(get(a,'2027-01').amount,120);assert.equal(get(a,'2027-02').amount,120);
 assert.equal(get(a,'2027-03').amount,120);
 const feb=get(b,'2027-02');assert.equal(feb.days.length+'/'+feb.scheduled,'5/8');assert.equal(feb.amount,75);
 const part=(from,to)=>feeLines(db,{centre:centreSG,from,to,type:'Per month'},[]).find(x=>x.ref===a.id).amount;assert.equal(part('2027-02-01','2027-02-14')+part('2027-02-15','2027-02-28'),120);
 t.lastSession='2027-04-05';assert.equal(get(a,'2027-04'),undefined);
`));
test('The class form has no price model: the unit of the fee item decides how a class is charged',()=>run(`
 const html=coursePricing();assert.doesNotMatch(html,/name="model"|Price model/);assert.match(html,/name="fee"/);
 assert.doesNotMatch(html+bindPricing,/month-quotes|First billing month|Price source/);
 assert.equal(['Mandarin tuition','Monthly club','Drama term','Robotics kit'].map(modelFor).join(),'Per session,Per month,Per term,Per package');
 const all=Enrichment7.feeChoices(centreSG);assert.ok(all.includes('Monthly club')&&all.includes('Mandarin tuition')&&all.includes('Drama term'));
 fees['Monthly club'].unit='Week';assert.ok(Enrichment7.feeChoices(centreSG).includes('Monthly club'));assert.equal(modelFor('Monthly club'),'Per week');assert.equal(unitFor('Per week'),'Week');assert.equal(feeTitle('Per week'),'Fee per week');
 assert.equal(levelQuote('Monthly club',centreSG,'Per week','K1').amount,120);assert.equal(modelOf(room('S1')),'Per term');assert.equal(modelOf({...room('S1'),model:'Per month'}),'Per month');
 const view=overviewTab(room('M1'));assert.doesNotMatch(view,/Price model/);assert.doesNotMatch(view,/Fee per session/);assert.match(view,/<th>Classroom<.th>/);assert.match(view,/Language room/);
`));
test('BBA-209 has an Invoices tab, BBA-210 has none, and only some roles can create fees',()=>{
 const src=code=>run(code);
 src(`role='hq';learningPage();assert.equal(invoiceScreen(),false);assert.doesNotMatch(main.innerHTML,/data-id="invoices"/);assert.match(main.innerHTML,/All courses/);
 openedRoom='M1';tab='overview';learningPage();assert.equal(tab,'overview');assert.match(main.innerHTML,/data-id="overview"/);assert.doesNotMatch(main.innerHTML,/Billing/);
 tab='history';learningPage();assert.doesNotMatch(main.innerHTML,/>Centre<|>Class name</);
 openedRoom='';learningPage();assert.match(main.innerHTML,/>Centre</);assert.match(main.innerHTML,/>Class name</);
 assert.equal(roundMoney(1000*8/22),363.64);assert.equal(roundMoney(1000*12/31),387.1);assert.equal(roundMoney(1.005),1.01);`);
 const at=code=>vmRun(code,'charges');
 at(`const html=()=>{openedRoom='';tab='';filters={q:'Emma Tan'};learningPage();return main.innerHTML};
 for(const r of ['hq','team','finance']){role=r;const h=html();assert.match(h,/data-id="invoices"/);assert.match(h,/data-act="fees"/);assert.match(h,/Emma Tan/);assert.match(h,/Unconfirmed/);assert.match(h,/&#34;delete&#34;/)}
 role='view';const v=html();assert.match(v,/Emma Tan/);assert.doesNotMatch(v,/data-act="fees"|&#34;delete&#34;/);
 role='trainer';assert.doesNotMatch(html(),/data-id="invoices"|Unconfirmed/);
 role='hq';tab='history';openedRoom='';filters={q:'#0001'};learningPage();assert.match(main.innerHTML,/#0001/);`);
});
test('Only HQ, the enrichment team and the assigned trainer may correct attendance',()=>run(`
 const t=room('M1'),past='2026-12-21';
 for(const r of ['hq','team']){role=r;assert.ok(canMarkAttendance(t)&&canEditAttendance(t,past))}
 role='view';assert.ok(!canMarkAttendance(t)&&!canEditAttendance(t,past));
 role='trainer';assert.ok(canMarkAttendance(t));assert.ok(canEditAttendance(t,past));assert.ok(!canMarkAttendance(room('S1')));
 assert.equal(canEditAttendance({...t,time:'00:00–23:59'},today),true);assert.equal(canEditAttendance({...t,time:'00:00–00:00'},today),true);
`));
test('FRS v0.5: a class takes one level or all levels, and an import keeps the valid rows only',()=>run(`
 const t=room('M1');assert.equal(classLevel(t),ALL);assert.ok(eligible(t).some(k=>k.name==='Leah Chan'));assert.ok(!eligible(t).some(k=>k.name==='Hana Koh'));
 const one={...t,level:'K1'};assert.ok(eligible(one).some(k=>k.name==='Oliver Ong'));assert.ok(!eligible(one).some(k=>k.name==='Leah Chan'));
 assert.match(validateRows(one,[['s14',t.name,today]])[0].error,/centre, brand and level/);
 const rows=validateRows(t,[['s12',t.name,today],['s13','Mandarin Explorers · B',today],['s14','',today],['s999',t.name,today]]);
 assert.equal(rows[0].error,'');assert.match(rows[1].error,/does not match the open class/);assert.match(rows[2].error,/missing/);assert.match(rows[3].error,/not found/);
 assert.equal(levelsOf(centreSG).join(),'Nursery,K1,K2');assert.equal(classLevel({levels:['K1']}),'K1');assert.equal(classLevel({levels:['K1','K2']}),ALL);
`));
test('The price follows the level of the class, or of each child in a class for all levels',()=>run(`
 const q=level=>{const x=levelQuote('Music & movement',centreSG,'Per session',level);return x.reason||x.amount};
 assert.equal(q('K1'),24);assert.equal(q('Nursery'),22);assert.equal(q(ALL),'Varies by child');assert.equal(q('Playgroup'),'No effective price');
 assert.equal(levelQuote('Junior science',centreSG,'Per session','K1').reason,'No effective price');
 const html=overviewTab({...room('M1'),fee:'Music & movement',level:'K1'});assert.doesNotMatch(html,/SGD 24.00/);assert.doesNotMatch(html,/01.12.2026/);
 assert.equal(pricedAs({level:'K1',course:'1'},{level:'K2'}).level,'K1');assert.equal(pricedAs({level:ALL},{level:'K2'}).level,'K2');
`));
test('A classroom cannot hold two classes at the same time',()=>run(`
 const a={...room('M1'),id:'a',name:'Class A',classroom:'Room A',days:[3,5],time:'09:00–10:00',first:'2027-01-06',lastSession:'2027-01-22',startDate:'2027-01-06',term:{from:'2027-01-04',to:'2027-03-12'}};
 db.rooms=[...rooms(),a];const dates=['2027-01-06','2027-01-08'],clash=(room,time,days=dates,centre=centreSG,t)=>roomClash(t,centre,room,days,time);
 assert.equal(clash('room a ','09:30–10:30').cls.name,'Class A');assert.equal(clash('Room A','09:30–10:30').date,'2027-01-06');
 assert.equal(clash('Room A','10:30–11:30'),null);assert.equal(clash('Room A','10:00–11:00'),null);assert.equal(clash('Room B','09:30–10:30'),null);
 assert.equal(clash('Room A','09:30–10:30',['2027-01-07']),null);assert.equal(clash('Room A','09:30–10:30',['2027-01-27']),null);
 assert.equal(clash('Room A','09:30–10:30',dates,bukit),null);assert.equal(clash('Room A','09:30–10:30',dates,centreSG,a),null);assert.equal(clash('','09:30–10:30'),null);
 a.excludedDates=['2027-01-06'];assert.equal(clash('Room A','09:30–10:30').date,'2027-01-08');
`));
test('A classroom is free again after the last session, a closure or a deletion',()=>run(`
 const a={...room('M1'),id:'a',name:'Class A',classroom:'Room A',days:[2,4],time:'09:00–10:00',startDate:'2027-01-04',endDate:'2027-01-25',first:'2027-01-05',lastSession:'2027-01-07',term:{from:'2027-01-04',to:'2027-03-12'}};
 db.rooms=[...rooms(),a];const clash=days=>roomClash(undefined,centreSG,'Room A',days,'09:30–10:30');
 assert.equal(clash(['2027-01-05','2027-01-07']).date,'2027-01-05');assert.equal(clash(['2027-01-12','2027-01-14']),null);
 a.lastSession='2027-01-14';assert.equal(clash(['2027-01-12']).date,'2027-01-12');a.closed='2027-01-07';assert.equal(clash(['2027-01-12']),null);
 db.rooms=db.rooms.filter(x=>x!==a);assert.equal(clash(['2027-01-05']),null);
`));
test('A class whose fee item was stopped keeps it, and takes no new child',()=>run(`
 const t=room('M1'),empty={...t,id:'none',fee:'Mandarin tuition'};db.rooms=[...rooms(),empty];
 assert.equal(placeError(t,kid('Oliver Ong'),'2026-12-23'),'');fees['Mandarin tuition'].active=false;
 assert.equal(placeError(t,kid('Oliver Ong'),'2026-12-23'),FEE_STOPPED);assert.equal(placeError(empty,kid('Oliver Ong'),'2026-12-23'),NO_FEE);
 assert.ok(inUse(t)&&!inUse(empty));
`));
test('A class cannot be deleted, and the history has no deleted classes',()=>run(`
 db=createData();db.deletedClasses=[{at:'22/12/2026, 09:00:00',by:'HQ',action:'Deleted',info:'',cls:'Gone',what:'Gone',centre:centreSG}];let opened_=0;openForm=()=>{opened_++};
 const n=rooms().length;
 for(const r of ['hq','team','trainer','view']){role=r;tab='courses';openedRoom='';learningPage();assert.doesNotMatch(main.innerHTML,/&#34;delete&#34;/);learningAction('delete','T7');tab='history';learningPage();assert.doesNotMatch(main.innerHTML,/>Gone<|>Deleted</)}
 assert.equal(opened_,0);assert.equal(rooms().length,n);
 role='hq';tab='courses';learningPage();assert.match(main.innerHTML,/&#34;shut&#34;/);
`));
test('In a closed class trainers and HQ can correct attendance',()=>run(`
 const t=room('A1');assert.ok(isShut(t));role='trainer-'+trainers.indexOf(t.trainer);assert.equal(trainerName(),'Rachel Lee');
 const d='2026-11-26';openedRoom='A1';tab='sessions';filters={month:'2026-11',session:d};assert.match(sessionList(t),/data-mark/);
 const r=roster('A1',d);db.registers['A1:'+d]={marks:Object.fromEntries(r.map(x=>[x.id,'Present'])),log:[]};
 assert.match(sessionList(t),/data-mark/);role='hq';assert.match(sessionList(t),/data-mark/);
`));
test('A session lists every child in the class with a status, and a withdrawn child only up to the last day',()=>run(`
 const names=d=>roster('M1',d).map(r=>r.child);assert.ok(names('2026-12-21').includes('Noah Lee')&&names('2026-12-21').includes('Ava Koh'));
 assert.ok(names('2026-12-14').includes('Sofia Ng'));assert.ok(!names('2026-12-16').includes('Sofia Ng'));
 role='hq';filters={month:'2026-12',session:'2026-12-21'};const html=sessionList(room('M1'));
 assert.equal((html.match(/Temporary withdrawal/g)||[]).length,0);assert.match(html,/<th>Status<.th>/);
 assert.equal(attendanceTotals(room('M1')).get('Noah Lee'),1);
`));
test('Centre leave never assigns enrichment marks',()=>run(`
 assert.equal(attendanceTypes.join(),'Present,Absent');assert.equal(NOT_MARKED,'Not Marked');
 assert.ok(attended('Present')&&!attended('Absent')&&!attended('On leave')&&!attended(''));
 const grace=db.students.find(r=>r.child==='Grace Ho'),emma=db.students.find(r=>r.child==='Emma Tan');
 assert.equal(markOf({},grace,today),'');assert.equal(markOf({[grace.id]:'Present'},grace,today),'Present');assert.equal(markOf({},emma,today),'');
 role='hq';filters={month:'2026-12',session:today};const html=sessionList(room('M1'));assert.doesNotMatch(html,/On leave/);assert.match(html,/Not Marked/);assert.doesNotMatch(html,/Trial|Make-up/);
`));
test('The sample data is varied and follows the class rules',()=>run(`
 db=createData();const all=rooms(),seen=x=>new Set(x).size;
 assert.ok(all.length===18&&children.length>=100&&seen(children.map(k=>k.name))===children.length);
 assert.ok(seen(all.map(t=>t.centre))===12&&seen(all.map(t=>modelOf(t)))>=4&&all.some(isShut)&&all.some(t=>t.first>today));
 assert.equal(seen(db.students.map(r=>status(r))),4);assert.ok(all.some(t=>countStudents(t)===t.capacity));
 for(const t of all){
  const days=classSessions(t);
  if(t.custom){assert.equal(days.length,t.closed?days.length:t.sessionCount,t.name);assert.ok(availableTerms(t.centre).some(q=>q.id===t.term.id&&q.from===t.term.from&&q.to===t.term.to),t.name);assert.ok(Enrichment7.feeChoices(t.centre).includes(t.fee),t.name);assert.equal(modelOf(t),modelFor(t.fee))}
  assert.equal(all.some(x=>x!==t&&roomClash(x,t.centre,t.classroom||'',days,t.time)&&roomClash(x,t.centre,t.classroom||'',days,t.time).cls!==t),false,t.name);
  for(const r of members(t)){const k=kid(r.child);assert.equal(k.centre,t.centre);assert.ok([ALL,k.level].includes(classLevel(t)),t.name+r.child);assert.ok(!r.end||r.end>=r.start)}
  assert.equal(seen(members(t).filter(r=>!ended(r)).map(r=>r.child)),countStudents(t));assert.ok(countStudents(t)<=(t.capacity||12));
 }
 const types=new Set();
 for(const [key,x] of Object.entries(db.registers)){const [id,d]=key.split(':');for(const r of roster(id,d)){assert.ok(attendanceTypes.includes(x.marks[r.id]),key);types.add(x.marks[r.id]);assert.notEqual(status(r,d),'Temporary withdrawal')}}
 assert.equal(types.size,2);
`));
test('Data kept in the browser before the new samples is upgraded, not lost',()=>{
 const store={};const ctx={window:{},Date,JSON,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}}};ctx.window=ctx;ctx.structuredClone=structuredClone;vm.runInNewContext(read('sprint6/academic-data.js'),ctx);
 const old={courses:[{id:'1',name:'Mandarin Explorers'}],students:[{id:'mine',room:'M1',child:'Leah Chan',start:'2026-12-01',end:''}],registers:{'M1:2026-12-21':{marks:{en0:'Trial',en1:'Make-up',mine:'Absent'},log:[]}},feeBook:{x:1},rev:7};
 store['bba-s7-learning-v2']=JSON.stringify(old);
 vm.runInNewContext(read('sprint7/report-samples.js')+read('sprint7/enrichment-samples.js')+read('sprint7/enrichment-data.js'),ctx);
 const now=JSON.parse(store['bba-s7-learning-v3']);
 assert.deepEqual(now.registers['M1:2026-12-21'].marks,{en0:'Present',en1:'Present',mine:'Absent'});assert.ok(now.students.some(r=>r.id==='mine')&&now.students.length>40);
 assert.deepEqual(now.feeBook,{x:1});assert.equal(now.rev,7);assert.equal(JSON.stringify(old),store['bba-s7-learning-v2']);
});
test('Every sample report class has a checklist, a scale and a teacher, and one report per period',()=>run(`
 data=setup();role='hqadmin';const all=openReports();assert.ok(all.length>=15);assert.equal(new Set(all.map(x=>x.entry.id)).size,all.length);
 for(const c of classes){const b=reportBook(c);assert.ok(b.languages.length&&b.scale.length&&c.leads.length,c.name)}
 assert.ok(new Set(all.map(x=>x.book.cls.brand)).size>=3);const seen_=progressOf(all.flatMap(x=>x.records));assert.ok(REPORT_STATES.every(s=>seen_.n[s]>0),JSON.stringify(seen_.n));assert.ok(all.every(x=>x.records.length&&x.records.every(r=>!r.locked)));assert.ok(!all.find(x=>x.entry.cls==='daisies').records.some(r=>r.name==='Ryan Lim'));assert.equal(Object.values(seen_.n).reduce((a,b)=>a+b),seen_.all);
 assert.ok(reportBook(classes.find(c=>c.id==='explorers')).term.label.startsWith('Month 12'));
 const names=classes.flatMap(c=>c.children);assert.equal(new Set(names).size,names.length);
`));
test('Each role sees its own classes, and only HQ creates while assigned teachers submit',()=>run(`
 data=setup();const seen=r=>{role=r;return [...new Set(openReports().map(x=>x.book.cls.name))].sort().join()};
 assert.equal(seen('lead'),'Daisies,Sunbeams');assert.equal(seen('teacher'),'Honeycombs,Sunbeams');assert.equal(seen('cd'),'Acorns,Blossoms,Daisies,Honeycombs,Sunbeams,Sunflowers');assert.ok(seen('view').includes('Explorers'));
 const can=r=>{role=r;return [canCreateReport(),canSubmit(),canBulk()].map(Number).join('')};
 assert.equal(['lead','teacher','cd','hqadmin','view'].map(can).join(),'011,011,000,101,000');
`));
test('Marking and submitting a class changes only the reports that may change',()=>run(`
 const store={};localStorage.setItem=(k,v)=>store[k]=v;localStorage.getItem=k=>store[k]??null;
 data=setup();role='lead';const x=()=>openReports().find(x=>x.book.cls.id==='daisies'&&x.book.term.id===x.book.terms.at(-1).id),b=x().book,g=b.languages[0].goals[0];
 const open=x().records.filter(r=>canEditReport(r)&&r.lang==='English');assert.equal(open.length,5);
 const n=commitReports(b,open.map(r=>structuredClone(r)),(r,o)=>applyReport(r,{['s'+g.key]:r.scale[2].id,['r'+g.key]:'',['n'+g.key]:r.notes[g.key]||''},o));
 assert.equal(n,open.length);assert.ok(x().records.filter(r=>!r.locked&&r.lang==='English').every(r=>r.scores[g.key]===b.scale[2].id));
 const ready=x().records.filter(r=>canEditReport(r)&&reportReady(r));assert.equal(ready.length,1);assert.equal(commitReports(b,ready.map(r=>structuredClone(r)),(r,o,b)=>markSubmitted(r,o,b,'Priya Raman')),1);
 const sent=x().records.find(r=>r.name===ready[0].name);assert.equal(reportState(sent),'Submitted');assert.equal(sent.sentBy,'Priya Raman');
 assert.equal(commitReports(b,[structuredClone(sent)],markSubmitted),0);
 assert.deepEqual(gapsOf({goals:[{key:'a'}],scores:{},reasons:{},notes:{},summary:''}).join(),'1 objective not marked yet.,The summary is missing.');
`));
test('The checklist and scale samples are added once and not brought back after a deletion',()=>run(`
 const db1=ReportSamples.addTemplates({templates:[]}),n=db1.templates.length;assert.ok(n>=8);db1.templates.pop();assert.equal(ReportSamples.addTemplates(db1).templates.length,n-1);
 const s=ReportSamples.addScales({scales:[{id:'sw-tampines',brand:'small-wonder',centre:'Tampines'},{id:'sw-all',brand:'small-wonder',centre:''}],reportSamples:1}).scales;
 for(const b of new Set(s.map(x=>x.brand))){const own=s.filter(x=>x.brand===b);assert.ok(own.length===1||own.every(x=>x.centre),b);assert.equal(new Set(own.map(x=>x.centre)).size,own.length)}
 for(const t of ReportSamples.templates)assert.ok(t.goals.every(g=>g[0]&&g[1]&&g[2]),t.name);
`));
test('A trainer needs a reason only for corrections',()=>run(`
 const t=room('M1'),d='2026-12-21',key='M1:'+d;let lastToast='',shownAt='';role='trainer';save=()=>{};toast=m=>{lastToast=m};
 delete db.registers[key];const kids=roster('M1',d),ids=kids.map(r=>r.id),now_=()=>Object.fromEntries(ids.map(i=>[i,db.registers[key]?.marks[i]||''])),put=(v,why)=>saveMarks(t,d,v,why,now_(),(n,m)=>{shownAt=n+':'+m});
 filters={month:'2026-12',session:d};assert.equal((sessionList(t).match(/data-mark/g)||[]).length,ids.length);assert.doesNotMatch(sessionList(t),/Not taken|Take attendance/);
 put(Object.fromEntries(ids.map(i=>[i,''])));assert.equal(lastToast,'Mark at least one child.');
 put({[ids[0]]:'Present'});assert.equal(shownAt,'');assert.deepEqual({...db.registers[key].marks},{[ids[0]]:'Present'});
 assert.equal((sessionList(t).match(/data-mark/g)||[]).length,ids.length);
 put({[ids[0]]:'Absent'});assert.equal(shownAt,'reason:Enter a reason for the change.');put(Object.fromEntries(ids.slice(1).map(i=>[i,'Absent'])),'Roll');
 assert.match(sessionList(t),/data-mark/);
 role='hq';assert.equal((sessionList(t).match(/data-mark/g)||[]).length,ids.length);put({[ids[0]]:'Absent'});assert.equal(shownAt,'reason:Enter a reason for the change.');assert.equal(db.registers[key].marks[ids[0]],'Present');
 put({[ids[0]]:''},'x');assert.equal(shownAt,ids[0]+':Choose a value from the list.');put({[ids[0]]:'Absent'},'Late note');
 assert.equal(db.registers[key].marks[ids[0]],'Absent');assert.equal(db.registers[key].log[0].action,'Edited');
`));
test('A report has one language, and changing it keeps what was marked in the other one',()=>run(`
 data=setup();const b=reportBook(classes.find(c=>c.id==='sunbeams')),r=structuredClone(reportRecord(b,'Ethan Lim'));
 assert.equal(b.languages.map(l=>l.lang).join(),'English,Chinese');assert.equal(r.lang,'English');assert.ok(r.goals.every(g=>g.lang==='English'));assert.match(r.template,/N2 Development Checklist v3/);
 const scores=JSON.stringify(r.scores),n=r.goals.length;setLanguage(b,r,'Chinese');
 assert.match(r.template,/Chinese/);assert.ok(r.goals.every(g=>g.lang==='Chinese'));assert.equal(markedCount(r),0);assert.equal(r.summary,'');
 r.summary='很好';setLanguage(b,r,'Malay');assert.equal(r.lang,'Chinese');setLanguage(b,r,'English');assert.equal(JSON.stringify(r.scores),scores);assert.equal(r.goals.length,n);setLanguage(b,r,'Chinese');assert.equal(r.summary,'很好');
 for(const x of openReports())for(const y of x.records)assert.ok(new Set(y.goals.map(g=>g.lang)).size<=1);
`));
test('Reports saved with both languages together are split, not lost',()=>run(`
 data=setup();const b=reportBook(classes.find(c=>c.id==='sunbeams')),[en,zh]=b.languages,old={name:'Noah Tan',goals:[...en.goals,...zh.goals],scale:b.scale,scores:{[en.goals[0].key]:'x',[zh.goals[0].key]:'y'},notes:{},reasons:{},comments:{},en:'Good',zh:'好',log:[],by:''};
 db.reports[reportKey(b,'Noah Tan')]=old;const r=reportRecord(b,'Noah Tan');
 assert.equal(r.lang,'English');assert.equal(r.summary,'Good');assert.equal(markedCount(r),1);assert.equal(r.kept.Chinese.summary,'好');assert.equal(r.kept.Chinese.goals.length,zh.goals.length);
`));
test('A monthly centre has one report for each month, and months saved together are split',()=>run(`
 data=setup();role='hqadmin';const list_=openReports().filter(x=>x.book.cls.id==='explorers');
 assert.equal(list_.map(x=>partName(x.book.term)).join(),'Month 12 report,Month 11 report,Month 10 report');assert.equal(new Set(list_.map(x=>x.entry.id)).size,3);
 for(const x of openReports())assert.equal(x.records.length,x.book.cls.children.filter(n=>!reportRecord(x.book,n).locked).length);
 const term=termsFor(classes.find(c=>c.id==='explorers')).find(t=>t.year===2026&&t.from<='2026-12-01'&&t.to>='2026-12-01'),months=['month-2026-10','month-2026-11'];
 const log=[{action:'Created',info:list_[1].book.term.label,at:'01/11/2026, 09:00:00',by:'x'},{action:'Created',info:list_[2].book.term.label,at:'01/10/2026, 09:00:00',by:'x'}];
 db.classReports=[{id:'explorers|2026|'+term.id,cls:'explorers',year:2026,period:term.id,months,teacher:'Jason Goh',log}];
 const split=classReports();assert.equal(split.map(e=>e.period).sort().join(),months.join());assert.ok(split.every(e=>e.teachers.length&&!e.months&&e.log.length===1),JSON.stringify(split));
 db.classReports=split;assert.equal(JSON.stringify(classReports()),JSON.stringify(split));
`));
test('One child of ten reports in Chinese and defaults to English in the next report',()=>run(`
 data=setup();const x=openReports.toString()&&(role='lead',openReports().find(x=>x.book.cls.id==='sunbeams'&&x.book.term.id===x.book.terms.at(-1).id));
 assert.equal(x.records.length,10);assert.equal(x.records.filter(r=>r.lang==='Chinese').length,1);assert.equal(x.records.filter(r=>r.lang==='English').length,9);
 const b=x.book,g=b.languages[1].goals[0];assert.ok(mayMark(b,g));db.reportDuties={sunbeams:{'Chinese|Chinese Language':'Priya Raman'}};assert.ok(mayMark(b,g));role='teacher';assert.ok(mayMark(b,g));delete db.reportDuties;assert.ok(mayMark(b,g));assert.ok(mayMark(b,b.languages[0].goals[0]));
 const cls=classes.find(c=>c.id==='acorns'),k1=classes.find(c=>c.id==='orchids'),now_=reportBook(k1),old=reportBook(k1,now_.terms.at(-2).id);
 db.reports[reportKey(old,'Peter Yeo')]={...structuredClone(reportRecord(old,'Peter Yeo')),lang:'Chinese'};assert.equal(reportRecord(now_,'Peter Yeo').lang,'English');assert.equal(reportRecord(now_,'Olivia Heng').lang,'English');
`));
test('Lists show who created a class or a report',()=>run(`
 assert.match(createdCells([{action:'Edited',at:'02/01/2027, 09:00',by:'B'},{action:'Enrolled',at:'01/01/2027, 09:00:00',by:'Ann'}]).join(),/Ann.*01.01.2027/);
 db=createData();role='hq';tab='courses';learningPage();assert.match(main.innerHTML,/>Created by<[^]*>Created on</);assert.doesNotMatch(main.innerHTML,/Created by · date/);assert.equal(createdCells([]).length,2);for(const t of rooms())assert.ok(createdLog(t)?.some(l=>l.action==='Created'),t.name);
`));
test('The test date moves only Enrichment courses, and opens or closes attendance',()=>{
 const code=`
 const store={};localStorage.getItem=k=>store[k]??null;localStorage.setItem=(k,v)=>{store[k]=v};localStorage.removeItem=k=>delete store[k];
 store['bba-s7-test-clock-v1']=JSON.stringify({date:'2027-01-05',time:'14:10'});if(page==='enrichment'){assert.ok(demoTools);demoTools=false;applyClock();assert.equal(today,'2026-12-23');assert.equal(testBar(),'')}demoTools=true;if(page==='enrichment')applyClock();db=createData();role='hq';
 const t=room('T7'),marks=s=>{filters={month:s.slice(0,7),session:s};return (sessionList(t).match(/data-mark/g)||[]).length};`;
 run(code+`
 assert.equal(today,'2027-01-05');assert.equal(Enrichment7.today,today);assert.equal(clock(),'14:10');assert.equal(now(),'05/01/2027, 14:10:00');assert.equal(now(),'05/01/2027, 14:10:01');
 assert.ok(marks('2027-01-05')>0);assert.equal(marks('2027-01-12'),0);assert.ok(isShut(room('R1')));
 role='trainer-'+trainers.indexOf(t.trainer);assert.ok(canEditAttendance(t,today));setClock(today,'15:05');assert.ok(canEditAttendance(t,today));
 setClock('2026-12-23','09:30');assert.equal(marks('2027-01-05'),0);assert.ok(!isShut(room('R1')));resetClock();assert.equal(today,'2026-12-23');
 assert.deepEqual(JSON.stringify(createData()),JSON.stringify((setClock('2027-03-01','08:00'),createData())));
 store['bba-s7-test-clock-v1']='{"date":"0027-01-05","time":"9"}';assert.equal(testClock().date,'2026-12-23');`);
 vmRun(code+`assert.equal(today,'2026-12-23');assert.equal(testBar(),'')`,'charges')
});
test('A sample class follows the class rules on any test date, and shows every status',()=>run(`
 role='hq';db=createData();let made=0;
 for(const day of ['2026-02-10','2026-06-10','2026-09-14','2026-12-23','2026-12-25','2027-01-05','2027-03-01']){
  today=day;Enrichment7.setToday(day);
  for(const {name:centre} of Enrichment7.centres)for(const state of SAMPLE_STATES){
   if(!sampleKids(centre).length)continue;
   const x=makeSampleClass({centre,trainer:trainers[0],state,count:Math.min(6,sampleKids(centre).filter(k=>!k.left).length)});if(!x)continue;made++;
   const {t,kids,registers}=x,label=[day,centre,state].join();
   assert.equal(isShut(t),state==='Ended',label);assert.equal(t.first>today,state==='Not started',label);assert.ok(t.created<t.startDate&&t.startDate<=t.first&&t.first<=t.lastSession,label);
   assert.equal(classSessions(t).length,t.sessionCount,label);assert.ok(t.startDate>=t.term.from&&t.endDate<=t.term.to,label);
   if(state==='In progress'&&!t.excludedDates.includes(day))assert.ok(classSessions(t).includes(day),label);
   for(const r of kids){assert.equal(kid(r.child).centre,centre);assert.ok(!r.end||r.end>=r.start,label)}
   for(const k of Object.keys(registers))assert.ok(classSessions(t).includes(k.split(':')[1])&&k.split(':')[1]<today,label)
  }
 }
 assert.ok(made>70,made);
 today='2026-12-23';Enrichment7.setToday(today);
 const {t,kids,registers}=makeSampleClass({centre:centreSG,trainer:trainers[0],state:'In progress',count:6});db.rooms=[...rooms(),t];db.students.push(...kids);Object.assign(db.registers,registers);
 assert.equal([...new Set(kids.map(r=>status(r)))].sort().join(),'Inprocess,Not start,Withdrawn');filters={month:'2026-12',session:today};const html=sessionList(t);assert.doesNotMatch(html.split("<tbody>")[1],/>On leave</);assert.match(html,/type="submit"/);
 const last=classSessions(t).filter(d=>d<today).at(-1);assert.equal(db.registers[t.id+':'+last],undefined);
`));
test('Reset removes what was added on this screen and keeps fee items, invoices and reports',()=>run(`
 role='hq';db=createData();const before_=JSON.stringify([db.students,db.registers,db.courses]);let confirm,shown_='';openForm=(t,body,save,fn)=>{shown_=body;confirm=fn;return {elements:{}}};save=()=>{};
 db.rooms=[...structuredClone(classes7),{...room('M1'),id:'mine'}];db.students.pop();db.registers={};db.requests=[];Object.assign(db,{feeBook:{a:1},invoices:[1],reports:{r:1},rev:9});filters={q:'x'};
 resetForm();assert.match(shown_,/Classes you created<.span><strong[^>]*>1</);confirm();
 assert.equal(JSON.stringify([db.students,db.registers,db.courses]),before_);assert.equal(rooms(),classes7);assert.equal(db.requests,undefined);assert.equal(JSON.stringify([db.feeBook,db.invoices,db.reports,db.rev]),'[{"a":1},[1],{"r":1},9]');
`));
test('The earlier, larger samples leave the browser and the classes of the user stay',()=>{
 const store={},ctx={window:{},Date,JSON,localStorage:{getItem:k=>store[k]??null,setItem:(k,v)=>{store[k]=v}}};ctx.window=ctx;ctx.structuredClone=structuredClone;vm.runInNewContext(read('sprint6/academic-data.js'),ctx);
 const old={rooms:[{id:'M1',name:'Renamed',course:1,centre:'Small Wonder Tampines',days:[1,3],time:'09:00–10:00'},{id:'T1',name:'Swimming'},{id:'mine',name:'My class'}],courses:[{id:'1'},{id:'c-T1'},{id:'u1'}],
  students:[{id:'en0',room:'M1',child:'Emma Tan'},{id:'M1-4',room:'M1',child:'Farah Nabila'},{id:'T1-0',room:'T1',child:'Irfan Hakim'},{id:'x1',room:'M1',child:'Leah Chan'},{id:'x2',room:'mine',child:'Liam Ng'}],
  registers:{'M1:2026-12-21':{marks:{en0:'Present','M1-4':'Absent',x1:'Present'},log:[]},'T1:2026-12-17':{marks:{'T1-0':'Present'},log:[]},'mine:2026-12-21':{marks:{x2:'Absent'},log:[]}},invoices:[{no:1}],rev:4};
 store['bba-s7-learning-v3']=JSON.stringify(old);const load=()=>vm.runInNewContext(read('sprint7/report-samples.js')+read('sprint7/enrichment-samples.js')+read('sprint7/enrichment-data.js'),ctx);load();
 const now=JSON.parse(store['bba-s7-learning-v3']);
 assert.equal(now.rooms.map(t=>t.id).join(),'M1,mine');assert.equal(now.rooms[0].name,'Renamed');assert.equal(now.rooms[0].term.id,'t19');assert.equal(now.students.map(r=>r.id).join(),'en0,x1,x2');
 assert.deepEqual(Object.keys(now.registers),['M1:2026-12-21','mine:2026-12-21']);assert.deepEqual(now.registers['M1:2026-12-21'].marks,{en0:'Present',x1:'Present'});assert.equal(now.rev,4);assert.equal(now.invoices.length,1);
 now.rooms.push({id:'B1'});store['bba-s7-learning-v3']=JSON.stringify(now);load();assert.equal(JSON.parse(store['bba-s7-learning-v3']).rooms.length,3);
});
test('Enrichment catalogue is scoped by centre and a class can admit multiple levels',()=>run(`
 role='hq';db.programmes=[{centre:centreSG,name:'Lab'},{centre:bukit,name:'Lab'}];
 assert.equal(catalogue().filter(x=>x.name==='Lab').length,2);
 const t={...room('M1'),level:'Nursery, K1'};
 assert.ok(eligible(t).some(k=>k.level==='K1'));assert.ok(eligible(t).some(k=>k.level==='Nursery'));
 assert.ok(!eligible(t).some(k=>k.level==='K2'));assert.equal(pricedAs(t,{level:'K1'}).level,'K1');
`));
test('Closing a class requires a reason and stops active enrolments while preserving attendance',()=>run(`
 role='hq';let confirmClose,err='';
 openForm=(title,body,submit,fn)=>{confirmClose=fn};save=()=>{};fieldError=(form,name,msg)=>{err=msg};
 const marks=JSON.stringify(db.registers),active=members(room('M1')).filter(r=>!ended(r));
 assert.ok(active.length);learningAction('shut','M1');confirmClose({why:' '});assert.ok(err);assert.ok(!room('M1').closed);
 confirmClose({why:'Room unavailable'});assert.equal(room('M1').closeReason,'Room unavailable');
 for(const r of active){assert.equal(stopInfo(r).last,today);assert.equal(status(r),'Finished')}
 assert.equal(JSON.stringify(db.registers),marks);
`));
test('Per-date times drive attendance labels and both sides of room conflicts',()=>run(`
 const d='2027-01-11',a={...room('M1'),id:'timed',classroom:'Lab Z',days:[1],time:'10:00–11:00',first:'2027-01-04',lastSession:'2027-01-25',sessionTimes:{[d]:'14:00–15:30'}};
 db.rooms=[...rooms(),a];
 assert.equal(sessionTime(a,'2027-01-04'),'10:00–11:00');
 assert.match(sessionLabel(a,d),/14:00–15:30/);
 const conflict=slot=>roomClash(null,a.centre,a.classroom,[d],'10:00–11:00',{[d]:slot});
 assert.equal(conflict('10:00–11:00'),null);
 assert.equal(conflict('15:30–16:30'),null);
 assert.equal(conflict('15:00–16:00').date,d);
`));
test('A released period is view only for every role, and holding it again opens it',()=>run(`
 const store={};localStorage.setItem=(k,v)=>store[k]=v;localStorage.getItem=k=>store[k]??null;render=()=>{};toast=()=>{};
 data=setup();const c=classes.find(c=>c.id==='daisies'),b=reportBook(c),ready=()=>({...structuredClone(reportRecord(b,'Aiden Koh'))});
 assert.equal(b.released,false);role='lead';assert.ok(editableIn(b)(ready()));assert.ok(childActions(b,ready()).some(x=>x&&x[1]==='mark'));
 const cal=ReportSamples.addCalendars({calendars:[]});cal.calendars.find(x=>x.centre==='Tampines').periods[b.term.id]={released:true,label:'Term 4',date:'2026-12-23'};store['bba117-release-calendar-v1']=JSON.stringify(cal);
 const live=reportBook(c);assert.ok(live.released);
 for(const r of ['lead','teacher','hqadmin','cd','view']){role=r;assert.equal(childActions(live,ready()).filter(Boolean).map(x=>x[0]).join(),['view','cd'].includes(r)?'View':'View,Past reports')}
 role='lead';assert.equal(commitReport(b,ready(),canEditReport,()=>({})),null);assert.equal(commitReports(b,[ready()],()=>{}),0);assert.equal(Object.keys(db.reports).length,0);
 cal.calendars.find(x=>x.centre==='Tampines').periods[b.term.id]={released:false,label:'Term 4'};store['bba117-release-calendar-v1']=JSON.stringify(cal);assert.ok(commitReport(b,ready(),canEditReport,()=>({})));
`));
test('Periods belong to an academic year, and a new report starts empty',()=>run(`
 data=setup();const c=classes.find(c=>c.id==='sunbeams');
 assert.equal(periodsOf(c,2027).map(g=>g.label).join(),'Term 1 · 2027,Term 2 · 2027,Term 3 · 2027,Term 4 · 2027');
 const b=reportBook(c,periodsOf(c,2027)[0].id,2027);assert.equal(b.released,false);assert.match(b.languages[0].name,/N2 Development Checklist v1/);assert.ok(c.children.every(n=>['','Not started'].includes(reportState(reportRecord(b,n)))));
 const g=periodsOf(c)[0],id=entryKey(c,g);db.classReports=[...classReports(),{id,cls:c.id,year:2026,period:g.id,made:['2026|'+g.id],teachers:['Priya Raman'],log:[{action:'Created',at:'23/12/2026, 09:00:00',by:'x'}]}];
 assert.equal(reportState(reportRecord(reportBook(c,g.id),'Mia Wen')),'Not started');assert.equal(reportState(reportRecord(reportBook(c,periodsOf(c)[1].id),'Mia Wen')),'Published');
`));
test('Release calendars of the samples are added once and keep what the user set',()=>run(`
 const mine={nextId:9,calendars:[{id:1,brand:'small-wonder',centre:'Tampines',year:'2026',type:'Termly',periods:{t16:{released:false,label:'Term 1'}}},{id:2,brand:'odyssey',centre:'Orchard',year:'2026',type:'Termly',periods:{}}]};
 const d=ReportSamples.addCalendars(mine);assert.equal(JSON.stringify(d.calendars[0].periods),'{"t16":{"released":false,"label":"Term 1"}}');assert.equal(JSON.stringify(d.calendars[1].periods),'{}');
 assert.equal(d.calendars.length,24);assert.equal(new Set(d.calendars.map(c=>c.id)).size,24);assert.ok(d.nextId>Math.max(...d.calendars.map(c=>c.id)));d.calendars.pop();assert.equal(ReportSamples.addCalendars(d).calendars.length,23);
`));
test('A stopped programme leaves new classes out and stays readable, renamed or not, on its old classes',()=>run(`
 role='hq';save=()=>{};db=createData();const p=()=>programmesOf().find(x=>x.centre===centreSG&&x.name.startsWith('Mandarin'));
 const id=p().id;assert.equal(p().status,'Active');assert.ok(createdCells(p().log)[0]!=='—');for(const k of ['provider','fee','level'])assert.ok(!(k in p()));assert.equal(classesOf(p()).length,1);
 const list_=ownProgrammes();db.rooms.push({...structuredClone(room('M1')),id:'two',name:'Second'});
 const item=list_.find(x=>x.id===id);item.name='Mandarin Plus';item.status='Inactive';
 assert.equal(classesOf(p()).map(t=>t.id).join(),'M1,two');for(const x of ['M1','two']){assert.equal(programme(room(x)),'Mandarin Plus');assert.match(overviewTab(room(x)),/Language, songs and stories/)}
 assert.equal(programmesOf().filter(x=>x.centre===centreSG&&/^Mandarin/.test(x.name)).length,1);
 const n=programmesOf().length;let title_='',confirm;openForm=(t,b,save_,fn)=>{title_=t+'|'+save_+'|'+b;confirm=fn;return {elements:{}}};
 programmeAction('dropProgramme',id);assert.match(title_,/^Delete programme..[^]*cannot be deleted/);assert.doesNotMatch(title_,/^Delete programme.Delete./);
 db.programmes.push({id:'new',centre:centreSG,name:'Yoga',status:'Active',description:'',log:[]});programmeAction('dropProgramme','new');assert.match(title_,/^Delete programme.Delete./);confirm();assert.equal(programmesOf().length,n);
 title_='';role='view';programmeAction('dropProgramme',id);programmeAction('editProgramme',id);programmeAction('stopProgramme',id);programmeAction('startProgramme',id);assert.equal(title_,'');render=()=>learningPage();programmeAction('programme',id);assert.match(main.innerHTML,/Mandarin Plus/);assert.doesNotMatch(main.innerHTML,/editProgramme|startProgramme|Provider|Fee/);assert.equal((main.innerHTML.match(/data-act="course"/g)||[]).length,2);
 openedProgramme='';tab='programmeHistory';filters={};learningPage();assert.match(main.innerHTML,/>Yoga</);assert.match(main.innerHTML,/>Deleted</);
`));
test('A class has one of four statuses, the same everywhere',()=>run(`
 role='hq';db=createData();const t=room('M1'),at=d=>{today=d;Enrichment7.setToday(d);return classState(room('M1'))};
 assert.equal(at('2026-09-13'),'Not started');assert.equal(at('2026-09-14'),'In progress');assert.equal(at('2026-12-21'),'In progress');assert.equal(at('2026-12-30'),'In progress');assert.equal(at('2026-12-31'),'Ended');
 const x=ownRoom(t);x.closed='2026-11-02';assert.equal(at('2026-11-01'),'In progress');assert.equal(at('2026-11-02'),'Closed');assert.equal(at('2027-03-01'),'Closed');
 for(const s of CLASS_STATES){today='2026-12-23';Enrichment7.setToday(today);openedRoom='';tab='courses';filters={state:s};learningPage();const n=rooms().filter(t=>classState(t)===s).length;assert.equal((main.innerHTML.match(/data-act="course"/g)||[]).length,n,s)}
 openedRoom='M1';tab='students';filters={};learningPage();assert.match(main.innerHTML,/pill[^>]*>Closed</);assert.match(placeError(x,kid('Oliver Ong'),today),/closed or has ended/);
`));
test('A trainer cannot teach two classes at once, a changed session time counts, back-to-back is fine',()=>run(`
 db=createData();const base={term:{from:'2027-01-04',to:'2027-03-12'},startDate:'2027-01-04',first:'2027-01-04',lastSession:'2027-01-18',days:[1]};
 const a={...base,id:'a',name:'Robotics A',centre:centreSG,classroom:'Lab',trainer:'Daniel Wong',time:'14:00–15:30'};db.rooms=[...rooms(),a];const dates=['2027-01-04','2027-01-11','2027-01-18'];
 const hit=trainerClash(null,'Daniel Wong',dates,'15:00–16:00');assert.equal(hit.cls.name,'Robotics A');assert.equal(clashWhen(hit),'Robotics A on 04/01/2027 from 14:00 to 15:30');
 assert.equal(trainerClash(null,'Daniel Wong',dates,'15:30–16:30'),null);assert.equal(trainerClash(a,'Daniel Wong',dates,'14:00–15:30'),null);assert.equal(trainerClash(null,'Amy Lim',dates,'14:00–15:30'),null);
 assert.equal(trainerClash(null,'Daniel Wong',dates,'16:00–17:00',{'2027-01-11':'15:00–16:00'}).date,'2027-01-11');assert.equal(trainerClash(null,'Daniel Wong',dates,'16:00–17:00',{'2027-01-11':'15:30–16:30'}),null);
 a.excludedDates=['2027-01-11'];assert.equal(trainerClash(null,'Daniel Wong',['2027-01-11'],'14:00–15:00'),null);a.closed='2027-01-04';assert.equal(trainerClash(null,'Daniel Wong',['2027-01-18'],'14:00–15:00'),null);
 for(const t of createData()&&classes7)assert.equal(trainerClash(t,t.trainer,classSessions(t),t.time),null,t.name);
`));
test('Import tells a double enrolment and a full class from a time clash, all block enrolment',()=>run(`
 role='hq';db=Enrichment7.baseData();const base={level:ALL,brand:'Small Wonder',centre:centreSG,term:{from:'2027-01-04',to:'2027-03-12'},created:'2026-12-01',startDate:'2027-01-04',first:'2027-01-04',lastSession:'2027-02-22',days:[1],fee:'Mandarin tuition',trainer:'x',classroom:'',log:[]};
 const a={...base,id:'a',name:'A',time:'09:00–10:00',capacity:2},b={...base,id:'b',name:'B',time:'09:30–10:30'};db.rooms=[...rooms(),a,b];
 db.students.push({id:'1',room:'a',child:'Emma Tan',start:'2027-01-04',end:''},{id:'2',room:'b',child:'Liam Ng',start:'2027-01-11',end:'2027-01-18'});
 const row=(n,d='2027-01-05')=>[kid(n).code,'A',d],out=validateRows(a,[row('Emma Tan'),row('Liam Ng'),row('Grace Ho'),row('Ella Lim'),row('Grace Ho')]);
 assert.equal(out.map(x=>x.error?'blocked':'ok').join(),'blocked,blocked,ok,blocked,blocked');assert.match(out[0].error,/already in/);assert.match(out[3].error,/No places/);assert.match(out[4].error,/Duplicate/);
 assert.match(out[1].error,/Liam Ng .*B on 11.01.2027 from 09:30 to 10:30/);assert.equal(out[2].warning,'');
 assert.equal(childClash(a,kid('Liam Ng'),'2027-01-19'),null);b.time='10:00–11:00';assert.equal(childClash(a,kid('Liam Ng'),'2027-01-05'),null);
 const rec=addPlace(a,kid('Liam Ng'),'2027-01-05','Imported');assert.equal(rec.start,'2027-01-05');assert.ok(!roster('a','2027-01-04').includes(rec));assert.ok(roster('a','2027-01-11').some(r=>r.id===rec.id));
`));
test('Attendance of a closed or ended class opens on its last session held',()=>run(`
 role='hq';db=createData();const at=(d,id)=>{today=d;Enrichment7.setToday(d);filters={};return openSession(room(id))};
 assert.equal(at('2026-12-23','A1').d,'2026-11-26');assert.ok(at('2026-12-23','A1').dates.length>1);assert.match(sessionList(room('A1')),/register-table/);
 assert.equal(at('2027-03-01','M1').d,'2026-12-30');assert.equal(at('2026-12-23','M1').d,'2026-12-23');assert.equal(at('2026-12-23','T7').d,'2027-01-05');
 filters={month:'2026-10'};assert.ok(openSession(room('A1')).d.startsWith('2026-10'));filters={month:'2027-05'};assert.equal(openSession(room('A1')).d,undefined);
`));
test('The release calendar of the centre decides the periods, whatever the year is called',()=>run(`
 const store={};localStorage.getItem=k=>store[k]??null;const c=classes.find(c=>c.id==='daisies'),y={id:'yx',name:'School year A',country:'Singapore',brand:'Small Wonder',centre:'Small Wonder Tampines',from:'2027-01-01',to:'2027-04-30',terms:[{id:'tx1',name:'Term 1',from:'2027-01-01',to:'2027-01-22',hours:[]},{id:'tx2',name:'Term 2',from:'2027-01-23',to:'2027-04-30',hours:[]}]};
 const s=Academic.seed();s.years=[...s.years.filter(x=>x.name==='2026'),y];store['academic-years-v1']=JSON.stringify(s);
 store['bba117-release-calendar-v1']=JSON.stringify({reportSamples:2,calendars:[]});data=setup();assert.equal(releaseCalendar(c,2027),undefined);
 const put=type=>{store['bba117-release-calendar-v1']=JSON.stringify({nextId:9,reportSamples:1,calendars:[{id:8,brand:'small-wonder',centre:'Tampines',yearId:'yx',year:'School year A',type,periods:{}}]});return periodsOf(c,2027).map(partName).join()};
 assert.equal(put('Monthly'),'Month 1 report,Month 2 report,Month 3 report,Month 4 report');assert.equal(put('Termly'),'Term 1,Term 2');assert.equal(put('Semesterly'),'Half-year 1');
`));

test('Agape checklist assignment uses the S5 alias, with date and centre boundaries',()=>run(`
 data=setup();
 const cls=classes.find(c=>c.id==='rainbows'),term={year:2027,to:'2027-03-31'};
 const t={...data.templates[0],brand:'Agape',level:'K1',year:2027,publication:{effective:'2027-01-04'},centreScope:{all:false,selected:['Agape Little Uni · Centre A']}};
 data.templates=[t];data.checklistDay='2027-01-04';
 assert.equal(templatesFor(cls,term).length,1);
 assert.equal(templatesFor({...cls,centre:'Agape Clementi'},term).length,0);
 assert.equal(templatesFor(cls,{...term,to:'2027-01-03'}).length,0);
 data.checklistDay='2027-01-03';assert.equal(templatesFor(cls,term).length,0);
 data.checklistDay='2027-01-04';t.status='Draft';assert.equal(templatesFor(cls,term).length,0);
 assert.equal(reportSetupError({languages:[],scale:[1]}),'No matching published checklist.');
 assert.equal(reportSetupError({languages:[1],scale:[]}),'No rating scale for this centre or brand.');
`));

test('Every demo site has a matching class, enrolment, scale, calendar and effective checklist',()=>run(`
 data=setup();db=createData();role='hqadmin';
 for(const site of Enrichment7.centres){
  const group=classes.filter(c=>centreOf(c)===site.name);
  assert.ok(group.length,site.name);
  assert.ok(rooms().some(t=>t.centre===site.name&&members(t).length),site.name);
  assert.ok(openReports().some(x=>centreOf(x.book.cls)===site.name),site.name);
  for(const cls of group){
   assert.equal(cls.brand,site.brand);
   assert.ok(ReportSamples.checklistSites[site.brand].includes(site.name));
   for(const year of [2026,2027]){
    assert.ok(releaseCalendar(cls,year),site.name+year);
    const b=reportBook(cls,null,year);
    assert.ok(b?.languages.length&&b?.scale.length,cls.id+' '+year)
   }
   for(const n of cls.children){
    assert.equal(kid(n).centre,site.name,n);
    assert.equal(kid(n).home.split(' · ')[1],cls.name,n);
   }
  }
 }
`));

test('Global reset requires confirmation and retains review identity, language and other data',async()=>{
 const localStorage=Object.fromEntries(['academic-years-v1','s5-centre-school-schedules-v1','s6-calendar-v7','bba-progress-grid-v1','bba-s7-posts-v1','bba114-checklists-v03-demo','bba115-rating-scales-frs-v0.1','bba117-release-calendar-v1','bba-review-name','s6-lang','other'].map(k=>[k,'demo']));
 localStorage.getItem=k=>localStorage[k];localStorage.removeItem=k=>delete localStorage[k];localStorage.setItem=(k,v)=>localStorage[k]=v;
 let accepted=false,reloads=0;const button={};
 vm.runInNewContext(read('reset-demo.js'),{localStorage,confirm:()=>accepted,document:{querySelector:()=>button},location:{reload:()=>reloads++},window:{addEventListener(){}}});
 await button.onclick();assert.equal(reloads,0);assert.equal(localStorage['s6-calendar-v7'],'demo');
 accepted=true;await button.onclick();assert.equal(reloads,1);
 assert.deepEqual(Object.keys(localStorage).filter(k=>localStorage[k]==='demo'),['bba-review-name','s6-lang','other']);
});
test('Only the levels of the rating scale exist, and an old skip becomes unrated with its remark',()=>run(`
 data=setup();const b=reportBook(classes.find(c=>c.id==='sunbeams')),ids=new Set(b.scale.map(l=>l.id));
 for(const x of openReports())for(const y of x.records)for(const v of Object.values(y.scores))assert.ok(y.scale.some(l=>l.id===v));
 const r=structuredClone(reportRecord(b,'Ethan Lim')),k=r.goals[0].key;r.scores[k]='skip';r.reasons={[k]:'Not taught yet'};r.notes[k]='Next term';delete r.state;db.reports[reportKey(b,'Ethan Lim')]=r;
 const now_=reportRecord(b,'Ethan Lim');assert.equal(now_.scores[k],undefined);assert.equal(now_.notes[k],'Next term');assert.ok(!now_.reasons);assert.ok(!reportReady(now_));
 let html='';openForm=(t,body)=>{html=body;throw Error('stop')};role='lead';try{openReport(b,now_,true)}catch{}
 assert.doesNotMatch(html,/skip/i);assert.equal((html.match(/<option/g)||[]).length>0,true);assert.equal((html.match(/name="s\\d/g)||[]).length,now_.goals.length);assert.match(html,/<th>Objective<.th><th>Rating<.th><th>Remarks<.th>/);
`));
test('A child is approved or sent back from the menu in the report, only by the director of the centre, and finish in a released period',()=>run(`
 const store={};localStorage.setItem=(k,v)=>store[k]=v;localStorage.getItem=k=>store[k]??null;toast=()=>{};render=()=>{};notify=()=>{};bindTicks=()=>{};
 data=setup();const c=classes.find(c=>c.id==='sunbeams'),b=reportBook(c),name=c.children.find(n=>reportState(reportRecord(b,n))==='Submitted'),rec=()=>structuredClone(reportRecord(b,name));
 const acts=()=>childActions(b,rec()).filter(Boolean).map(x=>x[1]).join();
 for(const r of ['lead','teacher','hqadmin','view']){role=r;assert.equal(acts(),r==='view'?'view':'view,past');assert.ok(!editableIn(b)(rec()));filters={};reportPage();assert.doesNotMatch(main.innerHTML,/Report approvals|data-id="waiting"/)}
 role='cd';assert.equal(acts(),'mark,approve,return');filters={};reportPage();assert.match(main.innerHTML,/Sunbeams/);
 filters={director:'Agape Little Uni'};reportPage();assert.equal(directorCentre,'Agape Little Uni');assert.doesNotMatch(main.innerHTML,/Sunbeams/);assert.ok(myClasses().every(c=>centreOf(c)==='Agape Little Uni'));
 const cal=ReportSamples.addCalendars({calendars:[]});cal.calendars.find(x=>x.centre==='Tampines'&&x.year==='2026').periods[b.term.id]={released:true,label:'Term 4',date:'2026-12-23'};store['bba117-release-calendar-v1']=JSON.stringify(cal);
 const live=reportBook(c);assert.ok(live.released);assert.ok(editableIn(live)(rec()));role='lead';assert.ok(!editableIn(live)(rec()));
 const back=c.children.find(n=>reportState(reportRecord(live,n))==='Returned');assert.ok(editableIn(live)(structuredClone(reportRecord(live,back))));
`));
test('Approved to Published: the period must be released and the release date must have come',()=>run(`
 const store={},K='bba117-release-calendar-v1';localStorage.setItem=(k,v)=>store[k]=v;localStorage.getItem=k=>store[k]??null;data=setup();role='cd';const was=today;
 const c=classes.find(c=>c.id==='sunbeams'),b=()=>reportBook(c),names=c.children.filter(n=>reportState(reportRecord(b(),n))==='Submitted'),is=n=>reportState(reportRecord(b(),n)),fresh=()=>{db=createData();db.releasePlans=[];store[storageKey]=JSON.stringify(db);delete store[noticeKey]};
 const calendar=released=>{const cal=ReportSamples.addCalendars({calendars:[]});cal.calendars.find(x=>x.centre==='Tampines'&&x.year==='2026').periods.t19={released,label:'Term 4',date:'2026-12-01'};store[K]=JSON.stringify(cal)};
 const plan=date=>{db.releasePlans=[{id:'x',centres:['*'],classes:['sunbeams'],periods:['Term 4 · 2026'],date,time:'00:00',log:[]}];store[storageKey]=JSON.stringify(db)};
 const approve=n=>assert.equal(commitReports(b(),[structuredClone(reportRecord(b(),n))],(r,o,live)=>approveReport(live,r)),1),told=n=>notices().filter(x=>x.title==='Progress report published'&&x.target===reportKey(b(),n)).length,[one,two]=names;
 assert.equal(b().term.to,'2026-12-18');
 // Case 1: released, date of the calendar. Approved before it waits, approved on it goes out at once.
 fresh();calendar(true);today='2026-12-15';approve(one);assert.equal(is(one),'Approved');assert.equal(releaseText(b()),'Parents see it on 18/12/2026');assert.ok(!b().closed);
 today='2026-12-18';assert.equal(is(one),'Published');approve(two);assert.equal(is(two),'Published');assert.equal(told(one),1);assert.equal(told(two),1);
 // Case 2: held. The date changes nothing until the period is released again.
 fresh();calendar(false);today='2026-12-18';approve(one);assert.equal(is(one),'Approved');assert.equal(releaseText(b()),'Held · Waiting for calendar release');today='2026-12-20';assert.equal(is(one),'Approved');assert.equal(told(one),0);calendar(true);assert.equal(is(one),'Published');assert.equal(told(one),1);
 // Case 3: released, earlier date for the class. No second message on the date of the calendar.
 fresh();calendar(true);plan('2026-12-14');today='2026-12-13';approve(one);assert.equal(is(one),'Approved');today='2026-12-14';assert.equal(is(one),'Published');approve(two);assert.equal(is(two),'Published');today='2026-12-18';assert.equal(is(one),'Published');assert.equal(told(one),1);assert.equal(told(two),1);
 // Case 4: held, earlier date for the class.
 fresh();calendar(false);plan('2026-12-14');today='2026-12-14';approve(one);assert.equal(is(one),'Approved');today='2026-12-18';assert.equal(is(one),'Approved');assert.equal(told(one),0);assert.equal(planState(db.releasePlans[0]),'Held');
 // A period can be released ahead of its date without stopping the teachers.
 fresh();calendar(true);role='lead';today='2026-12-15';const left=c.children.find(n=>is(n)==='Not started');assert.ok(editableIn(b())(reportRecord(b(),left)));today='2026-12-23';assert.ok(b().closed);assert.ok(!editableIn(b())(reportRecord(b(),left)));today=was;
`));test('The class is marked in one language with one rating per objective, within the assigned domains',()=>run(`
 const store={};localStorage.setItem=(k,v)=>store[k]=v;localStorage.getItem=k=>store[k]??null;render=()=>{};toast=()=>{};
 data=setup();role='lead';const c=classes.find(c=>c.id==='sunbeams'),b=reportBook(c),all=()=>c.children.map(n=>reportRecord(b,n)),pick=all().filter(r=>editableIn(b)(r)&&r.lang==='English');
 let html='',run_;openForm=(t,body,s,fn)=>{html=t+body;run_=fn;return {}};bulkMark(b,'English',pick.map(r=>structuredClone(r)));
 assert.match(html,/Mark the class · English/);assert.match(html,/To write for one child separately, save first/);assert.match(html,/Summary for the class \\(English\\)/);assert.equal((html.match(/name="c/g)||[]).length,b.languages[0].goals.length);assert.doesNotMatch(html,/disabled aria-label="Rating/);
 const mine=b.languages[0].goals.find(g=>mayMark(b,g)),other=b.languages[0].goals.find(g=>g.key!==mine.key),top=b.scale[2].id,rated=pick.filter(r=>r.scores[mine.key]).map(r=>[r.name,r.scores[mine.key]]),otherWas=pick.map(r=>r.scores[other.key]);
 const sums=pick.map(r=>r.summary);run_({blank:'1',summary:'A good term.',['c'+mine.key]:top});const now_=pick.map(r=>reportRecord(b,r.name));
 assert.ok(now_.every(r=>r.scores[mine.key]));for(const [n,v] of rated)assert.equal(reportRecord(b,n).scores[mine.key],v);assert.equal(JSON.stringify(now_.map(r=>r.scores[other.key])),JSON.stringify(otherWas));
 assert.equal(JSON.stringify(now_.map(r=>r.summary)),JSON.stringify(sums.map(s=>s||'A good term.')));assert.ok(all().filter(r=>r.lang==='Chinese').every(r=>!r.scores[mine.key]&&r.summary!=='A good term.'));
 bulkMark(b,'English',now_.map(r=>structuredClone(r)));run_({summary:'Marked again.',['c'+mine.key]:b.scale[0].id});assert.ok(pick.every(r=>{const x=reportRecord(b,r.name);return x.scores[mine.key]===b.scale[0].id&&x.summary==='Marked again.'}));
`));
test('Reports saved with the earlier statuses keep their place',()=>run(`
 data=setup();today='2026-12-17';const b=reportBook(classes.find(c=>c.id==='sunbeams'));
 for(const [old,now_] of [['With the director','Submitted'],['Sent back','Returned'],['Scheduled','Approved'],['Published','Published']]){const r=structuredClone(reportRecord(b,'Ethan Lim'));r.state=old;db.reports[reportKey(b,'Ethan Lim')]=r;assert.equal(reportState(reportRecord(b,'Ethan Lim')),now_)}
`));
test('A report can have several teachers, and each one opens it and rates the assigned part',()=>run(`
 const store={};localStorage.setItem=(k,v)=>store[k]=v;localStorage.getItem=k=>store[k]??null;
 data=setup();const c=classes.find(c=>c.id==='daisies'),list_=classReports(),e=list_.find(e=>e.cls==='daisies');e.teachers=[LEAD,ASSISTANT,'Marissa Tay'];db.classReports=list_;
 role='teacher';const x=openReports().find(x=>x.entry.id===e.id);assert.ok(x);assert.ok(x.book.group);const g=x.book.languages[0].goals;assert.ok(g.every(g=>mayMark(x.book,g)));
 db.reportDuties={daisies:{['English|'+g[0].domain]:ASSISTANT}};assert.ok(mayMark(x.book,g[0]));role='lead';assert.equal(mayMark(x.book,g[0]),x.book.teachers.includes(LEAD));
 e.teachers=[LEAD];db.classReports=list_;const alone=reportBook(c,e.period);assert.equal(ownerOf(alone,g[0]),LEAD);role='teacher';assert.ok(!openReports().some(x=>x.entry.id===e.id));
`));
test('The report list has no status or period filter and no totals above it',()=>run(`
 data=setup();role='hqadmin';tab='all';filters={};reportPage();const html=main.innerHTML;
 assert.ok(!/state-tiles|name="status"|name="period"/.test(html));assert.match(html,/name="year"/);assert.match(html,/Not started/);assert.ok(!/under 3 months/.test(html));
`));
test('A class update shows its type, the day it was created and every tagged child once',()=>run(`
 const P=ClassPosts,d=P.seed(),walk=d.posts.find(p=>p.id==='s3');assert.equal(walk.type,'Event update');assert.equal(d.posts.find(p=>p.id==='s4').type,'Class update');
 assert.equal(P.tagged(walk).join(),'Emma Tan,Liam Ng');walk.children=['Noah Lee','Liam Ng'];walk.assets.forEach(x=>x.children=['Liam Ng']);assert.equal(P.all(walk).join(),'Liam Ng');assert.equal(P.tagged(walk).join(),'Liam Ng,Noah Lee');
 const back=d.posts.find(p=>p.id==='s2');assert.equal(createdAt(back),'21/12/2026, 16:20:00');assert.equal(back.at,'22/12/2026, 11:02');
 const old=P.seed();for(const p of old.posts)delete p.type;old.posts.push({...structuredClone(old.posts[0]),id:'mine'});localStorage.getItem=()=>JSON.stringify(old);assert.equal(P.read().posts.find(p=>p.id==='s3').type,'Event update');assert.equal(P.read().posts.at(-1).type,'Class update');
`));
test('A level can ask for a remark, and the report cannot be sent without it',()=>run(`
 data=setup();const b=reportBook(classes.find(c=>c.id==='sunbeams')),low=b.scale[0],r=structuredClone(reportRecord(b,'Ethan Lim')),g=r.goals[0];assert.ok(low.remark);assert.ok(!b.scale[1].remark);
 for(const c of classes){const x=reportBook(c);for(const n of c.children)assert.equal(remarksLeft(reportRecord(x,n)).length,0)}
 for(const x of r.goals)r.scores[x.key]=b.scale[1].id;r.summary='Good.';r.notes={};assert.ok(reportReady(r));r.scores[g.key]=low.id;assert.ok(!reportReady(r));assert.equal(gapsOf(r).join(),'1 required remark is missing.');r.notes[g.key]='Needs more practice.';assert.ok(reportReady(r));
 delete r.scale;assert.equal(remarksLeft(r).length,0);
`));
test('Every child in a report shows where the child is in the class',()=>run(`
 data=setup();role='hqadmin';assert.equal(childStatus('Ethan Lim'),'Inprocess');assert.equal(childStatus('Isla Ng'),'Temporary withdrawal');const names=classes.flatMap(c=>c.children);assert.ok(Object.keys(CHILD_STATUS).every(n=>names.includes(n)));
`));
test('Posted updates cannot be edited, sent-back updates are corrected by their author',()=>run(`
 const P=ClassPosts,d=P.seed(),by=id=>d.posts.find(p=>p.id===id),can=id=>[canEditPost(by(id)),canDeletePost(by(id))].join();
 role='priya';assert.equal(can('s2'),'true,true');assert.equal(can('s1'),'false,true');assert.equal(can('s3'),'false,false');role='mei';assert.equal(can('s3'),'true,true');
 role='cd';assert.equal(can('s1'),'false,true');assert.equal(can('s2'),'false,true');for(const r of ['delegate','view','expired']){role=r;assert.equal(can('s1'),'false,false');assert.equal(canWrite(),r==='delegate')}
 const both={...structuredClone(by('s1')),classes:P.fans.slice(0,2),children:[],assets:[{src:'x'}]};assert.equal(roomsText(both),P.fans.slice(0,2).join(', '));assert.equal(P.visible(d,both,'Ava Ong').length,1);assert.equal(P.visible(d,both,'Ethan Tan').length,0);assert.equal(roomsText(by('s1')),P.fans[0]);
`));
test('A release setup decides the date for its classes, the others follow the release calendar',()=>run(`
 const store={};localStorage.setItem=(k,v)=>store[k]=v;localStorage.getItem=k=>store[k]??null;data=setup();role='hqadmin';
 const c=id=>classes.find(c=>c.id===id),ex=c('explorers'),sun=c('sunbeams'),label=reportBook(ex).term.label,plan=(o={})=>({id:'x',centres:['*'],classes:['explorers'],periods:[label],date:'2026-12-30',time:'18:00',log:[],...o}),n=()=>progressOf(openReports().find(x=>x.entry.cls==='explorers'&&x.book.term.label===label).records).n;
 db.releasePlans=[];assert.equal(reportBook(ex).releaseDate,'2026-12-31');assert.equal(reportBook(ex).due,false);const was=n();assert.ok(was.Approved>0);
 db.releasePlans=[plan()];assert.equal(reportBook(ex).releaseDate,'2026-12-30');assert.equal(releaseText(reportBook(ex)),'Parents see it on 30/12/2026, 18:00');assert.equal(reportBook(sun).plan,undefined);assert.equal(reportBook(sun).releaseDate,'2026-12-18');assert.equal(JSON.stringify(n()),JSON.stringify(was));
 db.releasePlans=[plan({date:'2026-12-20'})];assert.equal(n().Approved,0);assert.equal(n().Published,was.Approved);assert.equal(n().Submitted,was.Submitted);
 assert.ok(planCovers(plan({classes:['*']}),sun,label));assert.ok(!planCovers(plan({centres:['Agape Little Uni'],classes:['*']}),sun,label));assert.ok(!planCovers(plan({classes:['*']}),sun,'Term 1 · 2027'));
 // A later date keeps what parents already have, and holds back what is approved from now on.
 const term=reportBook(sun).term.label;db.releasePlans=[];const old=structuredClone(reportRecord(reportBook(c('blossoms')),c('blossoms').children[1]));
 db.releasePlans=[plan({classes:['blossoms','sunbeams'],periods:[term],date:'2027-01-08'})];assert.equal(reportRecord(reportBook(c('blossoms')),old.name).state,old.state);
 role='cd';const name=sun.children.find(n=>reportRecord(reportBook(sun),n).state==='Submitted');store[storageKey]=JSON.stringify(db);commitReports(reportBook(sun),[structuredClone(reportRecord(reportBook(sun),name))],(r,o,live)=>approveReport(live,r));assert.equal(reportRecord(reportBook(sun),name).state,'Approved');
 db.releasePlans=[];assert.equal(reportRecord(reportBook(sun),name).state,'Approved');
`));
test('Every sample release setup points at existing centres and periods, and no class has two dates',()=>run(`
 data=setup();role='hqadmin';const plans=releasePlans();for(const p of plans){assert.ok(p.centres.every(x=>centreNames().includes(x)));assert.ok(classes.some(c=>periodsOf(c).some(t=>planCovers(p,c,t.label))))}
 for(const c of classes)for(const t of periodsOf(c))assert.ok(plans.filter(p=>planCovers(p,c,t.label)).length<2);assert.equal(plans.map(planState).join(),'Scheduled,Held');
 filters={};tab='releases';reportPage();assert.match(main.innerHTML,/Release setups/);assert.match(main.innerHTML,/plan-new/);role='lead';tab='releases';reportPage();assert.doesNotMatch(main.innerHTML,/Release setups/);role='view';tab='releases';reportPage();assert.doesNotMatch(main.innerHTML,/plan-new|plan-edit/);
`));
test('Learning domains come from the checklist templates of the centre, activities from the list of HQ',()=>run(`
 const domains=centreDomains();assert.ok(domains.includes('Literacy')&&domains.includes('Numeracy'),domains.join());assert.ok(!domains.includes('Discovery'));
 const P=ClassPosts,d=P.seed(),names=d.activities.map(t=>t.name);assert.ok(names.includes('Nature'));for(const p of d.posts)for(const x of p.tags)assert.ok(domains.includes(x)||names.includes(x),x);
 assert.equal(tagUse(d,'Cooking'),0);assert.ok(tagUse(d,'Nature')>0);for(const [r,manage,see] of [['hqadmin',1,1],['curriculum',1,1],['view',0,1],['cd',0,0],['priya',0,0]]){role=r;assert.equal(managesTags(),!!manage);assert.equal(seesTags(),!!see)}
 const old=P.seed();delete old.activities;old.posts[0].tags=['Nature','Discovery'];localStorage.getItem=()=>JSON.stringify(old);assert.equal(P.read().posts[0].tags.join(),'Nature,Social-Emotional');assert.equal(P.read().activities.length,6);
`));

test('Pin 13 groups approved media without duplicating files',()=>run(`const P=ClassPosts;
const d0=P.seed(),room0=P.fans[0],names=P.classes[room0].filter(n=>!d0.denied.includes(n)).slice(0,10),domains=P.domainsFor([room0]).slice(0,5);
 assert.equal(names.length,10);assert.equal(domains.length,5);
 const post={...d0.posts[0],cls:room0,classes:[room0],type:'Class update',children:names,tags:[...domains,'Activity only'],album:'Art',assets:Array.from({length:5},(_,i)=>({...P.sample(i),children:null,tags:null})),status:'Waiting for review'};
 P.snapshotDomains(post);assert.equal(P.collections([post]).length,0);
 post.status='Posted';const groups=P.collections([post]);assert.equal(groups.length,17);
 assert.ok(groups.every(g=>g.items.length===5&&g.items[0].x===post.assets[0]));
 post.assets[0].children=[names[0]];post.assets[0].tags=[domains[0]];
 post.assets[1].removed=true;
 assert.equal(P.collections([post]).find(g=>g.kind==='Child'&&g.name===names[1]).items.length,3);
 assert.equal(P.collections([post]).find(g=>g.kind==='Domain'&&g.name===domains[1]).items.length,3);
 assert.equal(P.destinations(post,post.assets[2],names[0]).filter(g=>g.kind==='Child').length,1);
`));

test('Submission requires a fresh signature and hidden ratings stay private',()=>run(`
 role='lead';const r={state:'Returned',name:'A',goals:[{key:'a'}],scores:{a:'x'},scale:[{id:'x',name:'Secret',show:false}],notes:{},summary:'Ready',log:[]};
 const b={cls:classes[0],teachers:[LEAD]};assert.equal(markSubmitted(r,{},b,' '),false);assert.equal(r.state,'Returned');
 markSubmitted(r,{},b,'Priya Raman');assert.equal(r.signature,'Priya Raman');assert.equal(parentReport(r),null);
 r.state='Published';assert.equal(parentReport(r).objectives[0].rating,'');
`));

test('Assigned teacher can change a blank template, clear a returned report and sign again',()=>run(`
 data=setup();role='teacher';
 const b=reportBook(classes.find(c=>c.id==='sunbeams'));b.teachers=[ASSISTANT];b.released=false;
 const r={name:'Demo',scale:b.scale,lang:'English',...emptyPart(b.languages[0]),log:[]};
 assert.ok(canSubmit(b));assert.ok(extraActions(b,r).some(x=>x[1]==='template'));
 r.summary='Draft';assert.equal(extraActions(b,r)[0][1],'clearAssessment');
 r.state='Returned';b.released=true;assert.equal(extraActions(b,r)[0][1],'clearAssessment');
 r.summary='';assert.equal(extraActions(b,r)[0][1],'template');
 role='hqadmin';assert.equal(canSubmit(b),false);role='lead';assert.equal(canSubmit(b),false);
`));
test('Recall removes family access and requires a reason, retains work and reopens the same record',()=>run(`
 data=setup();role='hqadmin';const b=reportBook(classes[0]),key=reportKey(b,'A');
 const r={name:'A',state:'Published',log:[],summary:'Keep',signature:'Old'};db.familyReports={[key]:{}};
 assert.ok(extraActions(b,r).some(a=>a[1]==='recall'));
 assert.equal(recallReport(r,key,'  '),false);assert.ok(db.familyReports[key]);
 assert.ok(recallReport(r,key,'Fix'));assert.equal(r.state,'Returned');assert.equal(r.signature,'');assert.equal(r.summary,'Keep');assert.ok(!db.familyReports[key]);assert.equal(r.log[0].action,'Recalled');
 assert.equal(recallReport(r,key,'Again'),false)
`));
test('Refresh adds a separate record and excludes withdrawn children. Limit each field separately',()=>run(`
 data=setup();role='hqadmin';const b=reportBook(classes[0]),c=transferCandidates(b).find(x=>x.external);
 assert.ok(c);assert.ok(belowMinimum(b,c));db.extraStudents={[reportKey(b,c.name)]:{source:c.source.id}};
 assert.ok(reportNames(b).includes(c.name));assert.equal(reportState(reportRecord(b,c.name)),'Not started');
 assert.ok(!transferCandidates(b).some(x=>x.name===c.name));db.withdrawnStudents=[c.name];assert.ok(!reportNames(b).includes(c.name));
 const text='中'.repeat(500);assert.ok(withinLimit({summary:text,comments:{a:text},notes:{b:text}}));
 for(const over of [{summary:text+'x'},{comments:{a:text+'x'}},{notes:{a:text+'x'}}])assert.equal(withinLimit(over),false)
`));

test('Multi-centre programmes retain the class link, provider and legacy scope',()=>run(`
 const t=room('M1'),p=programmeOf(t);assert.equal(siteLabel(p),t.centre);
 const item=ownProgrammes().find(q=>q.id===p.id);
 item.centres=[t.centre,centreMY];item.provider='Arts';
 assert.ok(programmeSites(programmeOf(t)).includes(centreMY));assert.equal(programmeOf(t).provider,'Arts');
 assert.equal(missingClassPrice('Mandarin tuition',centreSG,ALL),false);
 db.feeBook={'Mandarin tuition':{...fees['Mandarin tuition'],prices:[],versions:[]}};
 assert.equal(missingClassPrice('Mandarin tuition',centreSG,ALL),true);
`));
test('Only unused classes can be deleted. Empty future classes may also close',()=>run(`
 role='hq';ownProgrammes();const t={...room('M1'),id:'future',first:'2027-02-01',closed:'',log:[]};
 db.rooms.push(t);const key=t.id+':2027-02-01';db.registers[key]={marks:{}};
 assert.ok(canDeleteClass(t));db.registers[key].marks.x='Absent';assert.ok(!canDeleteClass(t));
 delete db.registers[key];db.students.push({room:t.id,end:'2026-01-01'});assert.ok(!canDeleteClass(t));db.students.pop();
 let submit;openForm=(title,body,button,fn)=>{submit=fn};save=()=>{};
 learningAction('shut',t.id);submit({why:'Cancelled'});assert.equal(t.closed,today);
 assert.ok(!canDeleteClass(t));assert.equal(classSessions(t).length,0);submit=null;
 learningAction('shut',t.id);assert.equal(submit,null);
`));
test('Transfer validation checks both dates, level and seats before changing either class',()=>run(`
 role='hq';ownProgrammes();const t=room('M1'),r=members(t).find(x=>x.child==='Emma Tan');
 const target={...t,id:'new',level:ALL,capacity:1,days:[1,3],first:'2026-12-23',lastSession:'2026-12-30'};
 db.rooms.push(target);
 const check=()=>transferError(t,r,target,'2026-12-23','2026-12-24');
 assert.ok(transferError(t,r,target,today,today));
 target.level='K2';assert.ok(check());target.level=ALL;
 db.students.push({room:target.id,child:'Ethan Tan',start:'2026-12-24'});assert.match(check(),/No places/);
 assert.ok(!r.end);db.students.pop();assert.equal(check(),'');
`));
test('Suggested Present is unsaved, a saved absence survives reopening and centre leave is independent',()=>run(`
 role='hq';const t=room('M1'),d='2026-12-21',key=t.id+':'+d;filters={session:d,month:'2026-12'};
 delete db.registers[key];const r=roster(t.id,d)[0];r.pauses=[[d,d]];r.leaves=[[d,d]];
 assert.equal(status(r,d),'Inprocess');assert.match(sessionList(t),/Present is suggested/);
 assert.equal(db.registers[key],undefined);save=()=>{};
 saveMarks(t,d,{[r.id]:'Absent'},'',{[r.id]:''},()=>assert.fail());
 assert.equal(savedMark(t,d,r),'Absent');assert.match(sessionList(t),/Absent/);
`));
test('A programme for several centres belongs to the classes of each of them',()=>run(`
 db=createData();const owned=ownProgrammes(),p={id:'robots',name:'Robotics',centre:centreSG,centres:[centreSG,bukit],status:'Active',description:'',log:[]};db.programmes=[...owned,p];
 const t={...structuredClone(rooms()[0]),id:'rob-2',centre:bukit,programme:'Robotics',programmeId:undefined};db.rooms.push(t);
 assert.equal(programmeOf(t).id,'robots');assert.ok(classesOf(p).some(x=>x.id==='rob-2'));assert.equal(programmesOf().filter(x=>x.name==='Robotics').length,1);
`));
test('An earlier On leave counts as not marked and needs no reason',()=>run(`
 db=createData();const t=rooms()[0],k={id:'kid-1'};db.registers[t.id+':2026-12-01']={marks:{'kid-1':'On leave','kid-2':'Absent'}};
 assert.equal(savedMark(t,'2026-12-01',k),'');assert.equal(savedMark(t,'2026-12-01',{id:'kid-2'}),'Absent');
`));

test('Approval follows centre, brand, country and fallback defaults',()=>run(`
 const P=ClassPosts,site={centre:'A',brand:'B',country:'Malaysia'};
 assert.equal(P.policy('approval',site,{}),true);assert.equal(P.policy('approval'),false);
 db={postPolicySeeded:true,countryCommunication:{Malaysia:{approval:{value:false}}},brandCommunication:{B:{approval:{value:true}}},communication:{A:{approval:{value:false}}}};
 assert.equal(P.policy('approval',site,db),false);delete db.communication.A;assert.equal(P.policy('approval',site,db),true);
 delete db.brandCommunication.B;assert.equal(P.policy('approval',site,db),false);
`));
test('Removal uses status date, snapshots the delay, retries safely and preserves original files',()=>run(`
 const P=ClassPosts,d=P.seed(),day='2027-01-31',child='Mia Wong',post=d.posts.find(p=>p.id==='s1');
 assert.equal(P.schedule(d,child,'Transferred',day,day),undefined);
 assert.equal(P.schedule(d,child,'Temporary withdrawal',day,day),undefined);
 let months=1;localStorage.getItem=()=>JSON.stringify({communicationDefaults:{removal:{value:months}}});
 const r=P.schedule(d,child,'Graduated',day,day);months=0;
 assert.equal(r.cut,'2027-02-28');assert.equal(r.result,'Scheduled');
 P.execute(d,r,r.cut,true);assert.equal(r.result,'Failed');assert.ok(!d.removed.includes(child));
 P.execute(d,r,r.cut);P.execute(d,r,r.cut);assert.equal(d.history.filter(x=>x.child===child).length,2);
 assert.equal(P.visible(d,post,'Emma Tan').length,1);assert.equal(P.live(post).length,2);
 assert.equal(P.schedule(d,'Emma Tan','Withdrawn',day,day).result,'Completed');
`));
test('Group photos remain for other families until the last tag is removed. Untagged photos stay visible',()=>run(`
 const P=ClassPosts,d=P.seed(),p=d.posts.find(x=>x.id==='s1');
 p.assets=[{children:['Emma Tan','Liam Ng']},{children:[]}];d.removed.push('Emma Tan');
 assert.equal(P.visible(d,p,'Emma Tan').length,1);assert.equal(P.visible(d,p,'Liam Ng').length,2);
 d.removed.push('Liam Ng');assert.equal(P.visible(d,p,'Grace Ho').length,1);
 assert.equal(P.kids(p,p.assets[0]).length,2);
`));
test('The author corrects an update that was sent back, also when the Centre Director wrote it',()=>vmRun(`
 const names={cd:'Centre Director',delegate:'Senior Teacher',priya:ClassPosts.teacher},post=(author,status)=>({author,status});
 for(const r in names){role=r;for(const author of Object.values(names))assert.equal(canEditPost(post(author,'Sent back')),author===names[r],r+' '+author);assert.ok(!canEditPost(post(names[r],'Posted')))}
 role='cd';assert.ok(canEditPost(post(ClassPosts.teacher,'Waiting for review')));role='view';assert.ok(!canEditPost(post('','Sent back')));
`,'moderation'));
