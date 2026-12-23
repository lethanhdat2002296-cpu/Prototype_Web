const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/feedback');

test('Record a document status with its history and reject stale or invalid updates', async t => {
  let data = { comments: [{ id: '1' }] }, writes = 0;
  t.mock.method(global, 'fetch', async (_, opts) => {
    if (opts.method === 'GET') return Response.json({ content: Buffer.from(JSON.stringify(data)).toString('base64'), sha: String(writes) });
    writes++;
    data = JSON.parse(Buffer.from(JSON.parse(opts.body).content, 'base64'));
    return Response.json({});
  });
  async function post(extra) {
    let code;
    return handler({ method: 'POST', body: { operation: 'docStatus', module: 'child', status: 'done', reviewer: 'Jo', ...extra } }, {
      setHeader() {}, status(n) { code = n; return this; }, json(result) { return { code, result }; }
    });
  }
  for (const bad of [{ module: 'crm' }, { module: '__proto__' }, { status: 'maybe' }, { reviewer: ' ' }, { reviewer: 'x'.repeat(81) }]) {
    assert.equal((await post(bad)).code, 400);
  }
  assert.equal(writes, 0);
  const { result: first } = await post({ status: 'review' });
  assert.equal(first.by, 'Jo');
  assert.deepEqual(first.history, []);
  assert.equal((await post({})).code, 409);
  const { result: second } = await post({ since: first.at, reviewer: 'Kim' });
  assert.equal(second.status, 'done');
  assert.deepEqual(second.history, [{ status: 'review', by: 'Jo', at: first.at }]);
  assert.equal(writes, 2);
  assert.deepEqual(data.comments, [{ id: '1' }]);
});
