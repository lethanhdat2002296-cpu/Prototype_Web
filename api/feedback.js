const crypto = require('node:crypto');

const OWNER = 'lethanhdat2002296-cpu';
const REPO = 'Prototype_Web';
const PATH = 'review-feedback.json';
// Feedback of this site lives on a branch of its own that Vercel never builds, so a comment does not use up a deployment.
const FEEDBACK_BRANCH = 'feedback';
const MOBILE_REPO = 'Prototype_Mobi';
const branchOf = repo => repo === MOBILE_REPO ? 'main' : FEEDBACK_BRANCH;
const MODULES = new Set(['enrichment','feeitems','charges','moderation','reports7','checklists', 'scales', 'calendar', 'academic', 'portfolio', 'pickup', 'child', 'visits', 'events', 'visitapi', 'comms', 'finance', 'holidays']);
const MOBILE_MODULES = new Set(['145', '146', '148', '149', '150', '151'].map(id => 'mobi-' + id));
const DOCUMENTS = new Set(['enrichment','charges','moderation','reports7','checklists', 'scales', 'calendar', 'academic', 'child', 'pickup', 'visits', 'comms']);
const PROTOTYPES = new Set([...DOCUMENTS, 'schedules', 'progress']);
const PANES = new Set([...PROTOTYPES, 'feeitems', 'events', 'holidays', 'contacts']);
const clean = (value, max) => {
  const text = typeof value === 'string' ? value.trim() : '';
  return text && text.length <= max ? text : '';
};
const refuse = (status, message) => { throw Object.assign(new Error(message), { reviewStatus: status }); };

// Comments pinned to a prototype screen, and the reviewer's confirmation of the whole prototype.
async function reviewPrototype(input, res) {
  const { operation } = input, moduleName = String(input.module || ''), by = clean(input.reviewer, 80), at = new Date().toISOString();
  if (!PROTOTYPES.has(moduleName) || !by) return res.status(400).json({ error: 'Invalid prototype review.' });
  let change, status = 200;
  if (operation === 'prototype') {
    if (typeof input.done !== 'boolean') return res.status(400).json({ error: 'Invalid prototype status.' });
    change = data => {
      const all = data.prototypes ??= {}, prior = all[moduleName];
      if ((prior?.at || '') !== String(input.since || '')) refuse(409, 'Status has changed. Reload before continuing.');
      const history = prior ? [...(prior.history || []), { done: prior.done, by: prior.by, at: prior.at }] : [];
      return all[moduleName] = { done: input.done, by, at, history };
    };
  } else if (operation === 'pinAdd') {
    const a = input.anchor || {}, text = clean(input.text, 2000), path = clean(a.path, 1500);
    const inside = n => typeof n === 'number' && n >= 0 && n <= 1;
    const state = JSON.stringify(a.state ?? {});
    if (!text || !path || !PANES.has(input.pane) || !inside(a.x) || !inside(a.y) || typeof (a.state ?? {}) !== 'object' || state.length > 3000) {
      return res.status(400).json({ error: 'Enter your name and a comment, and choose a point on the screen.' });
    }
    status = 201;
    change = data => {
      const pins = data.pins ??= [];
      const pin = {
        id: crypto.randomUUID(), module: moduleName, pane: input.pane,
        number: Math.max(0, ...pins.filter(p => p.module === moduleName).map(p => p.number)) + 1,
        anchor: { path, x: a.x, y: a.y, state: JSON.parse(state), role: String(a.role || '').slice(0, 40), label: String(a.label || '').slice(0, 120) },
        author: by, text, at, status: 'open', version: 0, replies: []
      };
      pins.push(pin);
      return pin;
    };
  } else {
    const text = clean(input.text, 2000);
    if (typeof input.id !== 'string' || (operation !== 'pinStatus' && !text) ||
        (operation === 'pinStatus' && !['open', 'resolved'].includes(input.status))) {
      return res.status(400).json({ error: 'Invalid comment update.' });
    }
    change = data => {
      const pin = (data.pins || []).find(p => p.id === input.id && p.module === moduleName);
      if (!pin) refuse(404, 'Comment is not available.');
      if (operation === 'pinReply') {
        if (pin.replies.length >= 200) refuse(400, 'This comment has too many replies.');
        pin.replies.push({ id: crypto.randomUUID(), author: by, text, at });
        return pin;
      }
      if (input.version !== pin.version) refuse(409, 'Comment has changed. Reload before continuing.');
      if (operation === 'pinStatus') {
        if (pin.status === input.status) refuse(409, 'Comment has changed. Reload before continuing.');
        Object.assign(pin, { status: input.status, statusBy: by, statusAt: at });
      } else {
        const target = input.reply ? pin.replies.find(r => r.id === input.reply) : pin;
        if (!target) refuse(404, 'Comment is not available.');
        (target.history ??= []).push({ text: target.text, by: target.editedBy || target.author, at: target.editedAt || target.at });
        Object.assign(target, { text, editedBy: by, editedAt: at });
      }
      pin.version++;
      return pin;
    };
  }
  const output = await commit(REPO, change, `Prototype review: ${moduleName} ${operation}`);
  return res.status(status).json(output.result);
}
const empty = () => ({ comments: [], overrides: {}, order: {} });

function sameSecret(actual, supplied) {
  if (!actual || typeof supplied !== 'string') return false;
  const a = Buffer.from(actual), b = Buffer.from(supplied);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function github(repo, method, body) {
  const response = await fetch(`https://api.github.com/repos/${OWNER}/${repo}/contents/${PATH}${method === 'GET' ? `?ref=${branchOf(repo)}` : ''}`, {
    method,
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${(repo === MOBILE_REPO && process.env.MOBILE_GITHUB_TOKEN) || process.env.GITHUB_TOKEN}`,
      'X-GitHub-Api-Version': '2022-11-28',
      'Content-Type': 'application/json'
    },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  if (!response.ok) throw Object.assign(new Error(`GitHub returned ${response.status}`), { status: response.status });
  return response.json();
}

async function read(repo) {
  const file = await github(repo, 'GET');
  const data = JSON.parse(Buffer.from(file.content.replace(/\s/g, ''), 'base64').toString('utf8'));
  return { data: { ...empty(), ...data }, sha: file.sha };
}

async function commit(repo, change, message) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, sha } = await read(repo);
    const result = change(data);
    try {
      await github(repo, 'PUT', {
        message,
        branch: branchOf(repo),
        content: Buffer.from(JSON.stringify(data, null, 2) + '\n').toString('base64'),
        sha
      });
      return { data, result };
    } catch (error) {
      if (error.status !== 409 || attempt === 2) throw error;
    }
  }
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const approvalKey = process.env.REVIEW_ADMIN_KEY;
  const mobileFeed = req.query?.site === 'mobi';
  try {
    if (req.method === 'GET') {
      const { data } = await read(mobileFeed ? MOBILE_REPO : REPO);
      return res.status(200).json({ ...data, approvalEnabled: !mobileFeed && Boolean(approvalKey) });
    }
    if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed.' });
    const input = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const moduleName = String(input.module || '');
    if (input.operation === 'docStatus') {
      const by = typeof input.reviewer === 'string' ? input.reviewer.trim() : '';
      if (mobileFeed || !DOCUMENTS.has(moduleName) || !['todo', 'review', 'done'].includes(input.status) || !by || by.length > 80) {
        return res.status(400).json({ error: 'Invalid document status.' });
      }
      const output = await commit(REPO, data => {
        const all = data.statuses ??= {}, prior = all[moduleName];
        if ((prior?.at || '') !== String(input.since || '')) {
          throw Object.assign(new Error('Status has changed. Reload before continuing.'), { reviewStatus: 409 });
        }
        const history = prior ? [...(prior.history || []), { status: prior.status, by: prior.by, at: prior.at }] : [];
        return all[moduleName] = { status: input.status, by, at: new Date().toISOString(), history };
      }, `Document status: ${moduleName} ${input.status}`);
      return res.status(200).json(output.result);
    }
    if (['prototype', 'pinAdd', 'pinReply', 'pinEdit', 'pinStatus'].includes(input.operation)) {
      if (mobileFeed) return res.status(400).json({ error: 'Invalid prototype review.' });
      return await reviewPrototype(input, res);
    }
    const story = String(input.story || '');
    const overview = (['enrichment','charges','moderation','reports7','checklists','scales','calendar'].includes(moduleName)&&['roles','related','terms','open'].includes(story)) || (moduleName === 'comms' && ['related','roles','terms','types'].includes(story)) ||
      ['purpose','scope'].includes(story) ||
      (['visits','events'].includes(moduleName) && ['related','roles','terms','types'].includes(story)) ||
      (moduleName === 'pickup' && ['related','roles','terms','notices','states'].includes(story)) ||
      (moduleName === 'holidays' && ['related','roles','terms','copy-errors'].includes(story));
    const mobile = MOBILE_MODULES.has(moduleName);
    const validStory = mobile
      ? story.match(/^\d+\.\d+ BBA-(\d{3}): US-\d{3}\b/)?.[1] === moduleName.slice(5)
      : /^\d+\.\d+ .*US-\d{3}/.test(story);
    if ((!MODULES.has(moduleName) && !mobile) || (mobileFeed && !mobile) || (!overview && !validStory) || story.length > 240) {
      return res.status(400).json({ error: 'Invalid requirement.' });
    }
    const storyKey = `${moduleName}:${story}`;
    // Public review is separate from privileged changes to the requirements.
    // Keep every version and attribute changes to the name provided by the reviewer.
    if (['editComment', 'confirmComment'].includes(input.operation)) {
      const editing = input.operation === 'editComment';
      const reviewer = typeof input.reviewer === 'string' ? input.reviewer.trim() : '';
      const text = typeof input.text === 'string' ? input.text.trim() : '';
      if (mobile || !reviewer || reviewer.length > 80 || typeof input.id !== 'string' ||
          !Number.isSafeInteger(input.version) || input.version < 0 ||
          (editing && (!text || text.length > 2000))) {
        return res.status(400).json({ error: 'Invalid comment update.' });
      }
      const output = await commit(REPO, data => {
        const c = data.comments.find(x => x.id === input.id && x.module === moduleName && x.story === story);
        if (!c || c.action !== 'comment' || !['pending','confirmed'].includes(c.status)) {
          throw Object.assign(new Error('Comment is not available.'), { reviewStatus: 404 });
        }
        const version = c.version ?? 0;
        if (input.version !== version || (!editing && c.status === 'confirmed')) {
          throw Object.assign(new Error('Comment has changed. Reload before continuing.'), { reviewStatus: 409 });
        }
        if (editing && c.text === text) {
          throw Object.assign(new Error('Comment is unchanged.'), { reviewStatus: 400 });
        }
        const at = new Date().toISOString();
        if (editing) {
          (c.history ??= []).push({
            text: c.text, by: c.editedBy || c.author, at: c.editedAt || c.at,
            confirmedBy: c.confirmedBy, confirmedAt: c.confirmedAt
          });
          Object.assign(c, { text, editedBy: reviewer, editedAt: at, status: 'pending' });
          delete c.confirmedBy;
          delete c.confirmedAt;
        } else {
          Object.assign(c, { status: 'confirmed', confirmedBy: reviewer, confirmedAt: at });
        }
        c.version = version + 1;
        return c;
      }, `${editing ? 'Edit' : 'Confirm'} feedback: ${moduleName} ${overview ? story : story.match(/US-\d{3}/)[0]}`);
      return res.status(200).json(output.result);
    }
    if (input.operation === 'comment') {
      const author = String(input.author || '').trim(), text = String(input.text || '').trim();
      const proposal = String(input.proposal || '').trim();
      const action = ['comment', 'replace', 'moveUp'].includes(input.action) ? input.action : 'comment';
      if ((!approvalKey || overview || mobile) && action !== 'comment') {
        return res.status(400).json({ error: 'Only comments are available on this deployment.' });
      }
      if (!author || author.length > 80 || !text || text.length > 2000 || proposal.length > 3000 || (action === 'replace' && !proposal)) {
        return res.status(400).json({ error: 'Enter your name, feedback, and replacement text when applicable.' });
      }
      const anchor = input.anchor;
      if (anchor !== undefined && (!Number.isSafeInteger(anchor?.start) || anchor.start < 0 ||
          typeof anchor.quote !== 'string' || !anchor.quote.trim() || anchor.quote.length > 12000)) {
        return res.status(400).json({ error: 'Select a valid passage of up to 12,000 characters.' });
      }
      const entry = { id: crypto.randomUUID(), module: moduleName, story, author, text, proposal, action, status: 'pending', at: new Date().toISOString() };
      if (anchor) entry.anchor = {start:anchor.start,quote:anchor.quote};
      const output = await commit(mobile ? MOBILE_REPO : REPO, data => { data.comments.push(entry); return entry; }, `Review feedback: ${moduleName} ${overview ? story : story.match(/US-\d{3}/)[0]}`);
      return res.status(201).json(output.result);
    }
    if (input.operation === 'approve') {
      if (mobile) return res.status(400).json({ error: 'Only comments are available for mobile requirements.' });
      if (!sameSecret(approvalKey, input.key)) return res.status(403).json({ error: 'Invalid approval key.' });
      const id = String(input.id || '');
      let notFound = false;
      const output = await commit(REPO, data => {
        const entry = data.comments.find(x => x.id === id && x.module === moduleName && x.story === story && x.status === 'pending');
        if (!entry) { notFound = true; return null; }
        if (entry.action === 'replace') data.overrides[storyKey] = entry.proposal;
        if (entry.action === 'moveUp') {
          const supplied = Array.isArray(input.storyOrder) ? input.storyOrder.filter(x => typeof x === 'string' && /^\d+\.\d+ .*US-\d{3}/.test(x)).slice(0, 30) : [];
          const existing = data.order[moduleName]?.length ? data.order[moduleName] : supplied;
          if (!existing.includes(story)) existing.push(story);
          const index = existing.indexOf(story);
          if (index > 0) [existing[index - 1], existing[index]] = [existing[index], existing[index - 1]];
          data.order[moduleName] = existing;
        }
        entry.status = 'applied'; entry.appliedAt = new Date().toISOString();
        return entry;
      }, `Apply feedback: ${moduleName} ${story.match(/US-\d{3}/)[0]}`);
      if (notFound) return res.status(404).json({ error: 'Feedback was already handled or cannot be found.' });
      return res.status(200).json(output.result);
    }
    return res.status(400).json({ error: 'Unknown operation.' });
  } catch (error) {
    if (error.reviewStatus) return res.status(error.reviewStatus).json({ error: error.message });
    console.error('Feedback API:', error.message);
    return res.status(error.status === 404 ? 503 : 502).json({ error: 'Cannot read or save feedback in GitHub right now.' });
  }
};
