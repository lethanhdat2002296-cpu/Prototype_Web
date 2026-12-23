const test = require('node:test');
const assert = require('node:assert/strict');
const handler = require('../api/feedback');

test('Confirm a prototype, reopen it, and keep pinned comments with replies', async t => {
  let data = { comments: [{ id: '1' }], statuses: { child: { status: 'review' } } }, writes = 0;
  t.mock.method(global, 'fetch', async (_, opts) => {
    if (opts.method === 'GET') return Response.json({ content: Buffer.from(JSON.stringify(data)).toString('base64'), sha: String(writes) });
    writes++;
    data = JSON.parse(Buffer.from(JSON.parse(opts.body).content, 'base64'));
    return Response.json({});
  });
  async function post(operation, extra = {}, query) {
    let code;
    return handler({ method: 'POST', query, body: { operation, module: 'pickup', reviewer: 'Jo', ...extra } }, {
      setHeader() {}, status(n) { code = n; return this; }, json(result) { return { code, result }; }
    });
  }
  const anchor = { path: 'body > main', x: .5, y: 0, state: { child: 'liam' }, role: 'cd', label: 'Relationship' };
  for (const [op, bad] of [
    ['prototype', {}], ['prototype', { done: true, reviewer: ' ' }], ['prototype', { done: true, module: 'events' }],
    ['pinAdd', { pane: 'child', anchor, text: ' ' }], ['pinAdd', { pane: 'nope', anchor, text: 'x' }],
    ['pinAdd', { pane: 'child', anchor: { ...anchor, x: 2 }, text: 'x' }], ['pinAdd', { pane: 'child', text: 'x' }],
    ['pinAdd', { pane: 'child', anchor, text: 'x'.repeat(2001) }], ['pinStatus', { id: 'a', status: 'gone' }], ['pinReply', { id: 'a' }]
  ]) assert.equal((await post(op, bad)).code, 400, op + JSON.stringify(bad));
  assert.equal((await post('prototype', { done: true }, { site: 'mobi' })).code, 400);
  assert.equal(writes, 0);

  const { result: done } = await post('prototype', { done: true });
  assert.equal(done.done, true);
  assert.equal((await post('prototype', { done: false })).code, 409);
  const { result: undone } = await post('prototype', { done: false, since: done.at, reviewer: 'Kim' });
  assert.equal(undone.done, false);
  assert.deepEqual(undone.history, [{ done: true, by: 'Jo', at: done.at }]);

  const added = await post('pinAdd', { pane: 'child', anchor, text: 'Move this' });
  assert.equal(added.code, 201);
  const { id } = added.result;
  assert.equal(added.result.number, 1);
  assert.deepEqual(added.result.anchor, anchor);
  assert.equal((await post('pinAdd', { pane: 'pickup', anchor, text: 'Second' })).result.number, 2);
  assert.equal((await post('pinAdd', { module: 'child', pane: 'child', anchor, text: 'Other' })).result.number, 1);
  assert.equal((await post('pinReply', { id, text: 'Done', reviewer: 'Kim' })).result.replies[0].author, 'Kim');
  assert.equal((await post('pinReply', { id: 'missing', text: 'x' })).code, 404);
  assert.equal((await post('pinReply', { id, module: 'child', text: 'x' })).code, 404);
  const { result: edited } = await post('pinEdit', { id, version: 0, text: 'Move this left' });
  assert.equal(edited.history[0].text, 'Move this');
  assert.equal((await post('pinEdit', { id, version: 0, text: 'Stale' })).code, 409);
  const { result: reply } = await post('pinEdit', { id, version: 1, reply: edited.replies[0].id, text: 'Finished' });
  assert.equal(reply.replies[0].text, 'Finished');
  const { result: resolved } = await post('pinStatus', { id, version: 2, status: 'resolved' });
  assert.equal(resolved.status, 'resolved');
  assert.equal((await post('pinStatus', { id, version: 3, status: 'resolved' })).code, 409);
  assert.equal((await post('pinStatus', { id, version: 3, status: 'open' })).result.status, 'open');
  assert.deepEqual(data.comments, [{ id: '1' }]);
  assert.equal(data.statuses.child.status, 'review');
});
