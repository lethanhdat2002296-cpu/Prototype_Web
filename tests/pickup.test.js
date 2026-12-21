const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {randomUUID} = require('node:crypto');
const code = fs.readFileSync(require.resolve('../sprint6/pickup-form.js'),'utf8');
const {requestRemoval,respondRemoval}=vm.runInNewContext(code+'\n({requestRemoval,respondRemoval})',{
  crypto:{randomUUID},document:{addEventListener(){}}
});

for(const status of ['Approved','Pending']){
  test('Centre removal keeps '+status+' until the parent confirms and rejects stale replies',()=>{
    const db={history:[],alerts:[]}, r={id:'r5',status};
    assert.ok(requestRemoval(db,r,'Director'));
    const old=r.removal.id;
    assert.equal(r.status,status);
    assert.equal(requestRemoval(db,r,'Admin'),false);
    assert.equal(db.alerts[0].recipient,'parent');
    assert.ok(respondRemoval(db,r,old,'Parent',false));
    assert.equal(r.status,status);
    assert.equal(r.removal,undefined);
    assert.ok(requestRemoval(db,r,'Director'));
    const current=r.removal.id;
    assert.equal(respondRemoval(db,r,old,'Parent',true),false);
    assert.equal(r.status,status);
    assert.ok(respondRemoval(db,r,current,'Parent',true));
    assert.equal(r.status,'Removed');
    assert.equal(respondRemoval(db,r,current,'Parent',false),false);
    assert.equal(db.alerts[0].recipient,'centre');
    assert.deepEqual(db.history.map(h=>h.action),['Removal confirmed','Removal requested','Removal declined','Removal requested']);
    assert.deepEqual(db.history.map(h=>h.source),['Parents App','SMS web','Parents App','SMS web']);
  });
}
