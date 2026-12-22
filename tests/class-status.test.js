// Child status in a class (BR-CLS-13) and the one-row-per-class enrolment history.
const test=require('node:test'),assert=require('node:assert'),fs=require('node:fs'),vm=require('node:vm');
const code=fs.readFileSync(require.resolve('../sprint6/class-status.js'),'utf8');
const {CLASS_STATUS,classStatus,enrolmentRows,isCurrentStatus}=vm.runInNewContext(code+';({CLASS_STATUS,classStatus,enrolmentRows,isCurrentStatus})');
const day='2026-12-22',plain=x=>JSON.parse(JSON.stringify(x));
const child=extra=>({centre:'Tampines',klass:'K1 · Sunflowers',level:'K1',enrol:{programme:'Full day',enrolled:'2025-11-24',start:'2026-01-05'},...extra});
test('uses exactly the five statuses of BR-CLS-13',()=>assert.deepEqual(Object.keys(CLASS_STATUS).sort(),
  ['Finished','In Process','Not Start','Temporary withdrawal','Withdrawn']));
test('status follows the dates and how the child left',()=>{
  const s=(row,pauses)=>classStatus({start:'2026-01-05',...row},pauses,day);
  assert.equal(s({start:'2027-01-04'}),'Not Start');
  assert.equal(s({start:day}),'In Process');
  assert.equal(s({},[{from:'2026-12-01',to:day}]),'Temporary withdrawal');
  assert.equal(s({},[{from:'2026-12-01',to:'2026-12-21'}]),'In Process');
  assert.equal(s({},[{from:'2026-12-23',to:'2026-12-31'}]),'In Process');
  assert.equal(s({last:'2026-06-30',left:'withdrawn'}),'Withdrawn');
  assert.equal(s({last:'2026-06-30',left:'finished'}),'Finished');
  assert.equal(s({last:day,left:'withdrawn'}),'In Process','last day still counts');
});
test('a withdrawal changes the row instead of adding one',()=>{
  const c=child({pauses:[{from:'2026-03-02',to:'2026-03-31'}]});
  c.enrol.last='2026-06-30';c.enrol.left='withdrawn';
  const rows=enrolmentRows(c,day);
  assert.equal(rows.length,1);assert.equal(rows[0].status,'Withdrawn');assert.equal(rows[0].pauses.length,1);
  assert.equal(enrolmentRows(c,'2026-03-10')[0].status,'Temporary withdrawal');
});
test('each class joined is its own row, newest first, and earlier rows stay',()=>{
  const rows=enrolmentRows(child({classes:[
    {klass:'K1 · Daisies',last:'2026-02-01',left:'finished'},
    {type:'Class transfer',enrolled:'2026-01-28',start:'2026-02-02'}],
    pauses:[{from:'2026-12-20',to:'2026-12-31'}]}),day);
  assert.deepEqual(plain(rows.map(r=>[r.type,r.klass,r.status])),
    [['Class transfer','K1 · Sunflowers','Temporary withdrawal'],['Enrolment','K1 · Daisies','Finished']]);
});
test('Current keeps upcoming and paused classes',()=>assert.deepEqual(
  ['Not Start','In Process','Temporary withdrawal','Withdrawn','Finished'].map(isCurrentStatus),[true,true,true,false,false]));
