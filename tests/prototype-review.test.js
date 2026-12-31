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

test('Feedback is read from and saved to a branch that Vercel does not build, mobile feedback stays where it was', async t => {
  const seen = [], file = JSON.stringify({ comments: [], overrides: {}, order: {}, pins: [] });
  t.mock.method(global, 'fetch', async (url, opts) => {
    seen.push([opts.method, String(url), opts.body && JSON.parse(opts.body).branch]);
    return { ok: true, json: async () => ({ sha: 'x', content: Buffer.from(file).toString('base64') }) };
  });
  const res = { setHeader() {}, status() { return this; }, json(x) { this.body = x; return this; } }, handler = require('../api/feedback.js');
  await handler({ method: 'GET', query: {} }, res);
  await handler({ method: 'GET', query: { site: 'mobi' } }, res);
  await handler({ method: 'POST', query: {}, body: { operation: 'pinAdd', module: 'reports7', pane: 'reports7', reviewer: 'Test', text: 'Hello', anchor: { path: 'main', x: .5, y: .5 } } }, res);
  assert.match(seen[0][1], /Prototype_Web\/contents\/review-feedback\.json\?ref=feedback$/);
  assert.match(seen[1][1], /Prototype_Mobi\/contents\/review-feedback\.json\?ref=main$/);
  assert.deepEqual(seen.filter(x => x[0] === 'PUT').map(x => x[2]), ['feedback']);
  const { git, ignoreCommand } = require('../vercel.json');
  assert.equal(git.deploymentEnabled.feedback, false);
  assert.equal(git.deploymentEnabled.main, undefined);
  assert.ok(ignoreCommand.length <= 256);
});

test('No screen has the US · FR · BR · VAL panel, and the Progress page still links to every document', () => {
  const fs = require('node:fs'), read = f => fs.readFileSync(__dirname + '/../' + f, 'utf8');
  for (const f of ['index.html', 'checklist-templates.html', 'release-calendar.html']) {
    assert.doesNotMatch(read(f), /requirements-button|requirements-dialog|US · FR · BR · VAL|-frs\.js/);
  }
  const docs = new Function(read('sprint6/documents.js') + ';return sourceRequirements')();
  for (const id of ['checklists', 'scales', 'calendar', 'academic', 'pickup', 'child', 'visits', 'comms', 'finance', 'holidays', 'events', 'enrichment', 'charges', 'moderation', 'reports7']) assert.ok(docs[id].title && docs[id].url, id);
});
