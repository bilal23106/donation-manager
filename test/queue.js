'use strict';
// Offline queue (public/queue.js): per-user, never drops an entry silently, survives concurrent adds.
const assert = require('assert');
const { createQueue } = require('../public/queue.js');

let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✔', m); };

// In-memory stand-in for localStorage.
function memStore() {
  const m = new Map();
  return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), _m: m };
}
const netErr = () => Object.assign(new Error('No internet connection'), { network: true });
const httpErr = (status, msg) => Object.assign(new Error(msg), { status });
const don = n => ({ name: 'D' + n, amount: 100 + n, clientRef: 'ref-' + n });

(async () => {
  console.log('Queues are per representative');
  let st = memStore(), q = createQueue(st);
  q.add('1', don(1)); q.add('1', don(2)); q.add('2', don(3));
  ok(q.count('1') === 2 && q.count('2') === 1, 'each representative has their own queue');
  const sentTo = [];
  await q.flush('2', async p => { sentTo.push(p.name); });
  ok(sentTo.join() === 'D3' && q.count('1') === 2, 'flushing one representative does not upload or remove another representative\'s entries');

  console.log('Nothing is dropped on a failed upload');
  st = memStore(); q = createQueue(st); q.add('1', don(1)); q.add('1', don(2));
  let out = await q.flush('1', async () => { throw netErr(); });
  ok(q.count('1') === 2 && out.waiting === true, 'no internet: entries stay queued and nothing is removed');
  out = await q.flush('1', async () => { throw httpErr(401, 'Please sign in'); });
  ok(q.count('1') === 2 && out.waiting === true, 'session expired (401): entries stay queued for after sign-in');
  out = await q.flush('1', async () => { throw httpErr(500, 'Server error'); });
  ok(q.count('1') === 2 && out.waiting === true, 'server error (5xx): entries stay queued');
  out = await q.flush('1', async () => { throw httpErr(429, 'Too many requests'); });
  ok(q.count('1') === 2 && out.waiting === true, 'rate limited (429): entries stay queued');

  console.log('Successful uploads are removed in order');
  const order = [];
  out = await q.flush('1', async p => { order.push(p.name); });
  ok(order.join() === 'D1,D2' && q.count('1') === 0 && out.uploaded === 2, 'all entries uploaded in order and removed');

  console.log('Server refusals are kept for review, not lost');
  st = memStore(); q = createQueue(st); q.add('1', don(1)); q.add('1', don(2)); q.add('1', don(3));
  out = await q.flush('1', async p => { if (p.name === 'D1') throw httpErr(400, 'Enter a valid amount'); });
  ok(q.count('1') === 0, 'a refused entry does not stay in the upload queue and block the others');
  ok(q.rejected('1').length === 1 && q.rejected('1')[0].payload.name === 'D1' && q.rejected('1')[0].error === 'Enter a valid amount', 'the refused entry is kept with the server reason');
  ok(out.rejected.length === 1 && out.uploaded === 2, 'the result reports how many were refused and how many uploaded');
  ok(q.rejected('2').length === 0, 'refused entries are per representative too');
  q.discardRejected('1', 0); ok(q.rejected('1').length === 0, 'a refused entry can be discarded deliberately');

  console.log('Entries added during an upload are not lost');
  st = memStore(); q = createQueue(st); q.add('1', don(1));
  const seen = [];
  await q.flush('1', async p => { seen.push(p.name); if (p.name === 'D1') q.add('1', don(9)); });
  ok(seen.join() === 'D1,D9' && q.count('1') === 0, 'an entry added during the upload is sent in the same run, not overwritten');
  st = memStore(); q = createQueue(st); q.add('1', don(1));
  await q.flush('1', async p => { if (p.name === 'D1') { q.add('1', don(9)); throw netErr(); } });
  ok(q.count('1') === 2 && JSON.parse(st.getItem('pending:1')).map(p => p.name).join() === 'D1,D9', 'when the upload fails mid-way, the entry added meanwhile is still queued');

  console.log('Old shared queue is adopted, not stranded');
  st = memStore(); st.setItem('pending-donations', JSON.stringify([don(1), don(2)])); q = createQueue(st);
  ok(q.adoptLegacy('1') === 2 && q.count('1') === 2 && st.getItem('pending-donations') === null, 'entries from the old single queue move to the signed-in representative once');
  ok(q.adoptLegacy('1') === 0, 'adopting again moves nothing');

  console.log(`\nAll ${passed} queue checks passed`);
})().catch(e => { console.error('\n✘ FAILED:', e.message); process.exit(1); });
