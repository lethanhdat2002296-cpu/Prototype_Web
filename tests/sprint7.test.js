const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
function run(code){
 const ctx={window:{},crypto:require("node:crypto"),structuredClone,localStorage:{getItem:()=>null},URLSearchParams,location:{search:''},document:{querySelector:()=>({addEventListener(){}}),addEventListener(){}},assert};
 ctx.window=ctx;
 vm.runInNewContext(['sprint6/academic-data','sprint7/media','sprint7/setup','sprint7/enrichment-data','sprint7/learning','sprint7/class-list','sprint7/fee-items','sprint7/class-form','sprint7/roster-import','sprint7/class-students','sprint7/enrichment','sprint7/class-billing','sprint7/reports','sprint7/review'].map(f=>read(f+'.js')).join('\n')+'\ndb=createData();\n'+code,ctx)
}
test('Fees follow scheduled days and holidays, skip temporary withdrawal and ignore registers',()=>run(
"const nov=()=>charges(db,'2026-11'),emma=()=>nov().find(x=>x.ref==='en0');assert.equal(emma().amount,270);assert.ok(emma().days.includes('2026-11-09'));db.registers['M1:2026-11-02'].marks.en0='Absent';assert.equal(emma().amount,270);const noah=nov().find(x=>x.child==='Noah Lee');assert.equal(noah.dates.length,9);assert.equal(noah.days.join(),'2026-11-02,2026-11-04,2026-11-09,2026-11-11');assert.equal(noah.amount,120);assert.equal(roster('M1','2026-11-23').some(x=>x.child==='Noah Lee'),false);assert.equal(nov().find(x=>x.child==='Adam Rahman').currency,'MYR')"));
test('Sent snapshots are immutable, a part term is prorated and package or missing price need attention',()=>run(
"const nov=()=>charges(db,'2026-11'),row=nov().find(x=>x.ref==='en0');db.sent[row.key]={...row,status:'Sent'};ownRoom(room('M1')).fee='New tariff';assert.equal(nov().filter(x=>x.key===row.key).length,1);assert.equal(nov().find(x=>x.key===row.key).amount,270);assert.ok(nov().filter(x=>x.reason===PACKAGE).length===1&&nov().filter(x=>x.reason===NO_PRICE).length===5);const part=charges(db,'T4').find(x=>x.child==='Ethan Tan');assert.equal(part.days.length+'/'+part.scheduled,'6/14');assert.equal(part.amount,205.71);assert.equal(charges(db,'T4').find(x=>x.child==='Emma Tan').amount,480)"));
test('Only posted assets reach their audience, and expiry keeps originals',()=>run(
"const p=ClassPosts,d=p.seed(),x=d.posts[2];assert.equal(p.visible(d,d.posts[0],'Emma Tan').length,0);assert.equal(p.visible(d,x,'Emma Tan').length,2);d.removed.push('Mia Wong');assert.equal(p.visible(d,x,'Emma Tan').length,1);assert.equal(p.live(x).length,2);x.audience='Tagged children only';assert.equal(p.visible(d,x,'Noah Lee').length,0);assert.equal(p.removalDate('2026-01-31',1),'2026-03-01');assert.equal(p.removalDate('2026-12-31',0),'2027-01-01')"));
test('Release periods match the centre release calendar and published checklists',()=>run(
"data=setup();const c=classes[0],terms=reportingPeriods(c);assert.equal(terms.length,4);assert.equal(reportingPeriods(c,{type:'Semesterly'}).length,2);assert.equal(reportingPeriods(c,{type:'Monthly'}).length,12);assert.ok(templatesFor(c,terms.at(-1)).length);assert.ok(scaleFor(c).levels.length)"));
test('Course and enrolment menus respect read-only and trainer scope',()=>run(
"role='view';learningPage();assert.ok(!main.innerHTML.includes('Create course'));openedRoom='M1';tab='students';learningPage();assert.ok(!main.innerHTML.includes('Add child'));role='hq';learningPage();assert.ok(main.innerHTML.includes('End enrolment'));role='trainer';openedRoom='';tab='';learningPage();assert.ok(main.innerHTML.includes('Mandarin Explorers'));assert.ok(!main.innerHTML.includes('Robotics'))"));
test('All Web FRS include stories, rules, open items and source links',()=>{
 let sourceRequirements={};for(const name of ['enrichment','charges','reports7','moderation']){
 vm.runInNewContext(read('sprint7/'+name+'-frs.js'),{sourceRequirements});const doc=sourceRequirements[name];assert.match(doc.url,/docs.google.com/);assert.ok(doc.context.find(c=>c[0]==='open')[2].length);for(const story of doc.stories)assert.ok(story.FR.length&&story.BR.length)
 }
});
test('One enrichment record feeds both the child record and Enrichment',()=>{
 run("const e=Enrichment7,older=[{cls:'Mandarin Explorers',prog:'Mandarin Explorers',start:'2026-01-05',end:''},{cls:'Little Chefs',prog:'Cooking',start:'2026-01-14',end:'2026-06-30'}],rows=e.forChild('Ethan Tan',older);assert.equal(rows.filter(x=>/^Mandarin Explorers/.test(x.cls)).length,1);assert.ok(rows.some(x=>x.cls==='Little Chefs'))");
 assert.match(read('sprint6/child-record.html'),/sprint7\/enrichment-data\.js/);
});
test('Report edits keep other saved parts, log old and new values and reject only an invalid skip',()=>run(
"data=setup();const b=reportBook(classes.find(c=>c.id==='sunbeams')),r=reportRecord(b,'Mia Wong'),opened=structuredClone(r),[g,h]=r.goals;r.zh='Saved by the co-teacher';const top=r.scale.at(-1).id,v={['s'+g.key]:top,['r'+g.key]:'',['n'+g.key]:'',['s'+h.key]:'skip',['r'+h.key]:'',['n'+h.key]:'',en:'New summary',zh:opened.zh};const x=applyReport(r,v,opened);assert.equal(x.bad.length,1);assert.equal(x.bad[0],h.key);assert.equal(r.scores[h.key],opened.scores[h.key]);assert.equal(r.scores[g.key],top);assert.equal(r.zh,'Saved by the co-teacher');assert.ok(x.changes.every(t=>t.includes(' → ')));assert.equal(x.changes.length,2)"));
test('Children under three months and past terms are kept apart',()=>run(
"data=setup();const b=reportBook(classes.find(c=>c.id==='daisies'));assert.ok(reportRecord(b,'Ryan Lim').locked);const s=classes.find(c=>c.id==='sunbeams'),now4=reportBook(s),old=reportBook(s,now4.terms[0].id);assert.equal(reportState(reportRecord(old,'Mia Wong')),'Scheduled');assert.equal(reportState(reportRecord(now4,'Mia Wong')),'With the director')"));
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
 assert.equal(availableTerms(centreMY).length,2);
`));
test('Roster import checks codes, existing places, centre, dates and capacity within the same batch',()=>run(`
 const t={...room('M1'),capacity:7};
 const result=validateRows(t,parseText('Child ID,Class name,Start date\\ns1,X,2026-12-23\\ns12,X,2026-12-23\\ns12,X,2026-12-23\\ns17,X,2026-12-23\\ns13,X,2026-12-32\\ns99,X,2026-12-23'.replaceAll(',X,',','+t.name.toUpperCase()+',')));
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
 assert.equal(charges(db,'2026-12').find(x=>x.ref==='newEnrolment').amount,70);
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
 const t=room('M1'),k=kid('Sophia Chen');
 assert.match(departureWarning(k),/Sophia Chen is leaving the centre on 2027-01-31/);
 assert.equal(departureWarning(kid('Oliver Ong')),'');
 assert.equal(placeError(t,k,today),'');
 assert.match(placeError(t,k,'2027-02-01'),/last day/);
 assert.match(validateRows(t,[[k.code,t.name,'2027-02-01']])[0].error,/last day/);
 assert.match(placeError(t,k,'2027-01-31'),/no sessions/);
 assert.equal(stopInfo({child:k.name,room:t.id,start:today}).last,k.left);
 assert.doesNotMatch(studentsTab(t),/Pending registrations/);
`));
test('Class overview has two summary tables and leaves charges to the billing screen',()=>run(`
 const html=overviewTab(room('M1'));
 assert.equal(html.split('<table>').length-1,2);assert.doesNotMatch(html,/Charges by child/);
 assert.doesNotMatch(html,/Programme|Provider|Levels/);
 assert.match(html,/<th>From<.th><th>To<.th>/);
 assert.ok(html.includes('<th>Term</th><th>Start date</th><th>End date</th><th>Weekdays</th>'));
 assert.doesNotMatch(html,/Next session|Term dates/);
 const extended=overviewTab({...room('M1'),lastSession:'2026-12-28'});
 assert.ok(extended.includes('<td>14/09/2026</td><td>18/12/2026</td>'));
`));
test('Attendance is session-specific and counts trials and make-ups without changing fees',()=>run(`
 const t=room('M1'),fee=()=>charges(db,'2026-12').find(x=>x.ref==='en0').amount;
 const initial=fee(),count=name=>attendanceTotals(t).get(name)||0;
 const old=count('Emma Tan');
 db.registers['M1:'+today]={marks:{en0:'Trial',en1:'Make-up',en10:'Absent',en11:'Present'}};
 assert.equal(count('Emma Tan'),old+1);assert.equal(count('Ethan Tan'),1);
 assert.equal(count('Grace Ho'),3);assert.equal(count('Ava Koh'),1);
 assert.equal(attendanceTotals(room('M2')).size,0);
 role='team';assert.match(sessionList(t),/Edit attendance/);
 assert.doesNotMatch(sessionList(t),/Mei Ling Chua/);
 filters.session='2026-12-21';assert.doesNotMatch(sessionList(t),/Make-up/);
 filters.session='2026-12-28';assert.doesNotMatch(sessionList(t),/data-act="register"/);
 filters.session=today;role='view';assert.doesNotMatch(sessionList(t),/data-act="register"/);
 db.registers['M1:'+today].marks.en0='Absent';assert.equal(count('Emma Tan'),old);
 assert.equal(fee(),initial);
`));
test('The student list shares the class attendance totals and updates after corrections',()=>run(`
 const t=room('M1');role='hq';filters.q='Ethan Tan';
 const html=studentsTab(t);
 assert.match(html,/Sessions attended in class/);
 assert.doesNotMatch(html,/Sessions per week|Fee item|Mandarin tuition/);
 assert.ok(html.includes('<td>0</td>'));
 db.registers['M1:'+today]={marks:{en1:'Make-up'}};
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
 assert.equal(selectableTerms(centreMY,today).length,1);
 assert.equal(selectableTerms(centreMY,'2027-01-01').length,0);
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
 syncBillingPeriods();const byMonth=m=>classCharges(t,m).find(x=>x.child==='Emma Tan');
 assert.equal(byMonth('2026-12').days.length,7);
 assert.equal(sessions(t,'2026-12-24','2027-01-31').length,0);
 assert.ok(placeError(t,kid('Oliver Ong'),'2026-12-24'));
 t.lastSession='2027-01-06';syncBillingPeriods();
 assert.equal(sessions(t,t.first,'2027-01-31').length,11);
 assert.equal(byMonth('2027-01').days.length,2);
 assert.equal(byMonth('2027-01').feeName,'Mandarin tuition');
 assert.equal(byMonth('2027-01').amount,60);
 assert.equal(roster(t.id,'2027-01-06').some(r=>r.child==='Emma Tan'),true);
 assert.equal(roster(t.id,'2027-01-11').length,0);
 filters.month='2027-01';assert.match(sessionList(t),/06.01.2027/);assert.doesNotMatch(sessionList(t),/11.01.2027/);
 assert.equal(t.term.to,'2026-12-31');assert.equal(db.registers['M1:2026-12-21'].marks.en0,'Present');
`));

test('BBA-84 lookup uses item scope, category, unit, price dates and centre priority',()=>run(`
 const {feeChoices,resolvePrice}=Enrichment7,key='Mandarin tuition';
 assert.equal(findItem(feeChoices(centreSG),'ENR-001'),key);
 assert.equal(findItem(feeChoices(centreMY),'New tariff'),undefined);
 assert.equal(findItem(feeChoices(centreSG),'Drama term'),undefined);
 assert.equal(findItem(feeChoices(centreSG),'Robotics kit'),undefined);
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
test('The fee item belongs to the class. BBA-209 freezes sent rows and reprices by month',()=>run(`
 const t={...room('M1'),id:'demo',custom:true,course:'7',first:'2027-01-04',term:{from:'2027-01-04',to:'2027-03-12'},fee:'Mandarin tuition'};
 db.rooms=[...rooms(),t];db.courses.push({id:'7',model:'Per session',levels:[]});
 const a=addPlace(t,kid('Emma Tan'),'2027-01-20','Enrolled'),b=addPlace(t,kid('Ethan Tan'),'2027-01-04','Imported');
 assert.ok(!('fee' in a));assert.doesNotMatch(a.log[0].info,/Fee item/);
 const get=(r,m='2027-01')=>(syncBillingPeriods(),charges(db,m)).find(x=>x.ref===r.id);
 assert.equal(get(a).unit,30);assert.equal(get(a).amount,90);assert.equal(get(a,'2027-02').unit,35);
 const original=get(b);db.sent[original.key]={...original,status:'Sent'};
 applyCourseFee(t,'Music & movement');
 assert.equal(get(b).unit,30);assert.equal(get(b,'2027-02').unit,22);assert.equal(get(a).unit,24);
 t.level='K1';assert.equal(get(b,'2027-02').unit,24);
 fees['Junior science'].prices[0].from='2027-01-10';applyCourseFee(t,'Junior science');
 assert.equal(get(a).status,'Needs attention');assert.equal(get(a).amount,null);assert.equal(get(a,'2027-02').unit,39);
`));
test('A legacy manual fee is replaced only after explicitly linking an item',()=>run(`
 const t=ownRoom(room('M1'));t.price=18;const unit=()=>charges(db,'2026-11').find(x=>x.child==='Emma Tan').unit;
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
 assert.equal(charges(db,'2026-11').find(x=>x.ref==='en0').feeName,k);
 assert.ok(FeeItems.usage(k).linked);assert.ok(FeeItems.usedPrice(k,old.prices.find(p=>p.centre===centreSG&&p.amount===30)));
 assert.ok(!FeeItems.usedPrice(k,old.prices.find(p=>p.centre===centreSG&&p.amount===35)));
 old.versions[1].active=false;
 assert.ok(!Enrichment7.feeChoices(centreSG,'Session',db.feeBook).includes(k));
 assert.match(placeError(room('M1'),kid('Oliver Ong'),today),/active fee item/);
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
 assert.equal(Enrichment7.feeChoices(centreSG,'Month').join(),'Monthly club');assert.ok(!Enrichment7.feeChoices(centreSG).includes('Monthly club'));
 const a=addPlace(t,kid('Emma Tan'),'2027-01-04','Enrolled'),b=addPlace(t,kid('Oliver Ong'),'2027-02-10','Enrolled');
 const get=(r,m)=>(syncBillingPeriods(),charges(db,m)).find(x=>x.ref===r.id);
 assert.equal(get(a,'2027-01').amount,120);assert.equal(get(a,'2027-02').amount,120);
 assert.equal(get(a,'2027-03').amount,120);
 const feb=get(b,'2027-02');assert.equal(feb.days.length+'/'+feb.scheduled,'5/8');assert.equal(feb.amount,75);
 t.lastSession='2027-04-05';syncBillingPeriods();assert.equal(get(a,'2027-04'),undefined);
`));
test('The class form offers every price model and hides the price details',()=>run(`
 const html=coursePricing('Per month');for(const m of ['Per session','Per month','Per term','Per package'])assert.ok(html.includes('>'+m+'<'));
 assert.doesNotMatch(html+bindPricing,/month-quotes|First billing month|Price source/);
 assert.match(coursePricing('Per session',true),/<select name="model" disabled/);
 assert.match(overviewTab(room('M1')),/<th>Classroom<.th>/);assert.match(overviewTab(room('M1')),/Language room/);
`));
test('BBA-209 has the course screens plus a billing tab, BBA-210 has none',()=>run(`
 const texts=()=>{learningPage();return main.innerHTML};
 role='hq';openedRoom='M1';tab='overview';
 assert.equal(billingScreen(),false);assert.doesNotMatch(texts(),/data-id="billing"/);
 const t=room('M1'),html=billingTab(t);
 assert.match(html,/November 2026/);assert.match(html,/Emma Tan/);assert.match(html,/5 on leave, not charged/);assert.match(html,/data-act="send"/);
 assert.doesNotMatch(html,/Hana Koh|Adam Rahman/);
 filters={period:'2026-12'};assert.match(billingTab(t),/This is an estimate/);assert.doesNotMatch(billingTab(t),/data-act="send"/);
 filters={};role='view';assert.doesNotMatch(billingTab(t),/data-act="send"|name="pick"/);
 role='finance';assert.doesNotMatch(billingTab(t),/Emma Tan/);
 assert.match(calculation({model:'Per term',days:[1,2],scheduled:4,quantity:.5,unit:10,currency:'SGD'}),/2 ÷ 4 × SGD 10.00/);
 assert.equal(roundMoney(1000*8/22),363.64);assert.equal(roundMoney(1000*12/31),387.1);assert.equal(roundMoney(1.005),1.01);
`));
test('FRS v0.4: HQ marks and corrects attendance, a trainer corrects it only until the session ends',()=>run(`
 const t=room('M1'),past='2026-12-21';
 for(const r of ['hq','team']){role=r;assert.ok(canMarkAttendance(t)&&canEditAttendance(t,past))}
 role='view';assert.ok(!canMarkAttendance(t)&&!canEditAttendance(t,past));
 role='trainer';assert.ok(canMarkAttendance(t));assert.ok(!canEditAttendance(t,past));assert.ok(!canMarkAttendance(room('S1')));
 assert.equal(canEditAttendance({...t,time:'00:00–23:59'},today),true);assert.equal(canEditAttendance({...t,time:'00:00–00:00'},today),clock()<='00:00');
`));
test('FRS v0.5: a class takes one level or all levels, and an import keeps the valid rows only',()=>run(`
 const t=room('M1');assert.equal(classLevel(t),ALL);assert.ok(eligible(t).some(k=>k.name==='Leah Chan'));assert.ok(!eligible(t).some(k=>k.name==='Hana Koh'));
 const one={...t,level:'K1'};assert.ok(eligible(one).some(k=>k.name==='Oliver Ong'));assert.ok(!eligible(one).some(k=>k.name==='Leah Chan'));
 assert.match(validateRows(one,[['s14',t.name,today]])[0].error,/centre, brand and level/);
 const rows=validateRows(t,[['s12',t.name,today],['s13','Mandarin Explorers · B',today],['s14','',today],['s99',t.name,today]]);
 assert.equal(rows[0].error,'');assert.match(rows[1].error,/does not match the open class/);assert.match(rows[2].error,/missing/);assert.match(rows[3].error,/not found/);
 assert.equal(levelsOf(centreSG).join(),'Nursery,K1,K2');assert.equal(classLevel({levels:['K1']}),'K1');assert.equal(classLevel({levels:['K1','K2']}),ALL);
`));
test('The price follows the level of the class, or of each child in a class for all levels',()=>run(`
 const q=level=>{const x=levelQuote('Music & movement',centreSG,'Per session',level);return x.reason||x.amount};
 assert.equal(q('K1'),24);assert.equal(q('Nursery'),22);assert.equal(q(ALL),'Varies by child');assert.equal(q('Playgroup'),'No effective price');
 assert.equal(levelQuote('Junior science',centreSG,'Per session','K1').reason,'No effective price');
 const html=overviewTab({...room('M1'),fee:'Music & movement',level:'K1'});assert.match(html,/SGD 24.00/);assert.doesNotMatch(html,/01.12.2026/);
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
