const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=f=>fs.readFileSync(__dirname+'/../'+f,'utf8');
function run(code){
 const ctx={window:{},structuredClone,localStorage:{getItem:()=>null},URLSearchParams,location:{search:''},document:{querySelector:()=>({addEventListener(){}}),addEventListener(){}},assert};
 ctx.window=ctx;
 vm.runInNewContext(['sprint6/academic-data','sprint7/media','sprint7/setup','sprint7/learning','sprint7/enrichment','sprint7/reports','sprint7/review'].map(f=>read(f+'.js')).join('\n')+'\ndb=createData();\n'+code,ctx)
}
test('Fees follow scheduled days, including pauses and holidays, independently of registers',()=>run(
"const nov=()=>charges(db,'2026-11'),emma=()=>nov().find(x=>x.ref==='en0');assert.equal(emma().amount,270);assert.ok(emma().days.includes('2026-11-09'));db.registers['M1:2026-11-02'].marks.en0='Absent';assert.equal(emma().amount,270);assert.equal(nov().find(x=>x.child==='Noah Lee').amount,270);assert.equal(roster('M1','2026-11-23').some(x=>x.child==='Noah Lee'),false);assert.equal(nov().find(x=>x.child==='Adam Rahman').currency,'MYR')"));
test('Sent snapshots are immutable and package, partial term and missing price need attention',()=>run(
"const nov=()=>charges(db,'2026-11'),row=nov().find(x=>x.ref==='en0');db.sent[row.key]={...row,status:'Sent'};db.students[0].fee='New tariff';assert.equal(nov().filter(x=>x.key===row.key).length,1);assert.equal(nov().find(x=>x.key===row.key).amount,270);assert.ok(nov().filter(x=>x.status==='Needs attention').length>=2);assert.equal(charges(db,'T4').find(x=>x.child==='Ethan Tan').amount,null);assert.equal(charges(db,'T4').find(x=>x.child==='Emma Tan').amount,480)"));
test('Only posted assets reach their audience, and expiry keeps originals',()=>run(
"const p=ClassPosts,d=p.seed(),x=d.posts[2];assert.equal(p.visible(d,d.posts[0],'Emma Tan').length,0);assert.equal(p.visible(d,x,'Emma Tan').length,2);d.removed.push('Mia Wong');assert.equal(p.visible(d,x,'Emma Tan').length,1);assert.equal(p.live(x).length,2);x.audience='Tagged children only';assert.equal(p.visible(d,x,'Noah Lee').length,0);assert.equal(p.removalDate('2026-01-31',1),'2026-03-01');assert.equal(p.removalDate('2026-12-31',0),'2027-01-01')"));
test('Release periods match the centre release calendar and published checklists',()=>run(
"data=setup();const c=classes[0],terms=reportingPeriods(c);assert.equal(terms.length,4);assert.equal(reportingPeriods(c,{type:'Semesterly'}).length,2);assert.equal(reportingPeriods(c,{type:'Monthly'}).length,12);assert.ok(templatesFor(c,terms.at(-1)).length);assert.ok(scaleFor(c).levels.length)"));
test('Course and enrolment menus respect read-only and trainer scope',()=>run(
"role='view';learningPage();assert.ok(!main.innerHTML.includes('Create course'));tab='students';learningPage();assert.ok(!main.innerHTML.includes('Add child'));role='hq';learningPage();assert.ok(main.innerHTML.includes('End enrolment'));role='trainer';tab='';learningPage();assert.ok(main.innerHTML.includes('Mandarin Explorers'));assert.ok(!main.innerHTML.includes('Robotics'))"));
test('All Web FRS include stories, rules, open items and source links',()=>{
 let sourceRequirements={};for(const name of ['enrichment','charges','reports7','moderation']){
 vm.runInNewContext(read('sprint7/'+name+'-frs.js'),{sourceRequirements});const doc=sourceRequirements[name];assert.match(doc.url,/docs.google.com/);assert.ok(doc.context.find(c=>c[0]==='open')[2].length);for(const story of doc.stories)assert.ok(story.FR.length&&story.BR.length)
 }
});
