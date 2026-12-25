'use strict';
// End-to-end smoke test: starts the real server on a temporary database and exercises every main flow.
const os = require('os'), path = require('path'), fs = require('fs'), assert = require('assert');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'donation-test-'));
process.env.DB_PATH = path.join(tmp, 'test.db');
const app = require('../server');

const H = { 'Content-Type': 'application/json', 'X-Requested-With': 'donation-app' };
let base, passed = 0;
const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✔', m); };
function client() {
  let cookie = '';
  const call = async (method, url, body, extra = {}) => {
    const r = await fetch(base + url, { method, headers: { ...H, ...(cookie ? { Cookie: cookie } : {}), ...extra }, body: body ? JSON.stringify(body) : undefined });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    const ct = r.headers.get('content-type') || '';
    return { status: r.status, body: ct.includes('json') ? await r.json() : ct.includes('sheet') ? Buffer.from(await r.arrayBuffer()) : await r.text() };
  };
  return call;
}

(async () => {
  const server = app.listen(0); base = 'http://127.0.0.1:' + server.address().port;
  const admin = client(), rep = client(), rep2 = client(), anon = client();
  let r;

  console.log('Setup & login');
  r = await anon('GET', '/api/state'); ok(r.body.needsSetup === true, 'fresh install asks for admin setup');
  r = await admin('POST', '/api/setup', { name: 'Bilal', loginId: 'Admin', password: 'short' }); ok(r.status === 400, 'weak admin password rejected');
  r = await admin('POST', '/api/setup', { name: 'Bilal', loginId: 'Admin', password: 'longenough1' }); ok(r.status === 200, 'admin created and signed in');
  r = await anon('POST', '/api/setup', { name: 'x', loginId: 'x', password: 'longenough1' }); ok(r.status === 403, 'setup cannot be run twice');
  r = await anon('POST', '/api/login', { loginId: 'x', password: 'y' }, { 'X-Requested-With': '' }); ok(r.status === 400, 'request without CSRF header is blocked');
  r = await anon('GET', '/api/donations'); ok(r.status === 401, 'API needs sign-in');

  console.log('Team');
  r = await admin('POST', '/api/users', { name: 'Ali Khan', centre: 'Aligarh', email: 'ali@example.org' }); ok(r.status === 200 && r.body.tempPassword, 'admin adds representative 1 (no mail server here, so the one-time password comes back)');
  const aliPw = r.body.tempPassword;
  r = await admin('POST', '/api/users', { name: 'Zaid', centre: 'Delhi', email: 'zaid@example.org' }); ok(r.status === 200, 'admin adds representative 2');
  const zaidPw = r.body.tempPassword;
  r = await admin('POST', '/api/users', { name: 'Dup', centre: 'X', email: 'ali@example.org' }); ok(r.status === 400, 'duplicate email rejected');
  r = await rep('POST', '/api/login', { loginId: 'ali@example.org', password: 'wrong' }); ok(r.status === 401, 'wrong password rejected');
  r = await rep('POST', '/api/login', { loginId: 'ali@example.org', password: aliPw }); ok(r.status === 200, 'representative signs in with the one-time password');
  r = await rep2('POST', '/api/login', { loginId: 'zaid@example.org', password: zaidPw }); ok(r.status === 200, 'representative 2 signs in');
  r = await rep('POST', '/api/password', { oldPassword: aliPw, newPassword: 'ali-own-pass1' }); ok(r.status === 200, 'representative 1 chooses own password');
  r = await rep2('POST', '/api/password', { oldPassword: zaidPw, newPassword: 'zaid-own-pass1' }); ok(r.status === 200, 'representative 2 chooses own password');
  r = await rep('GET', '/api/users'); ok(r.status === 403, 'representative cannot list team');
  r = await rep('GET', '/api/export/donations'); ok(r.status === 403, 'representative cannot export');

  console.log('Donations');
  const d1 = { name: 'Imran', phone: '98765 43210', city: 'Aligarh', amount: 5000, type: 'Zakat', mode: 'Cash', optIn: true };
  r = await rep('POST', '/api/donations', { ...d1, amount: 0 }); ok(r.status === 400, 'zero amount rejected');
  r = await rep('POST', '/api/donations', { ...d1, phone: '123' }); ok(r.status === 400, 'bad phone rejected');
  r = await rep('POST', '/api/donations', { ...d1, type: 'Hack' }); ok(r.status === 400, 'unknown type rejected');
  r = await rep('POST', '/api/donations', { ...d1, clientRef: 'abc-1' }); ok(r.status === 200 && /^AL\d\d-0001$/.test(r.body.donation.receiptNo), 'receipt number issued: ' + r.body.donation.receiptNo);
  ok(r.body.donation.phone === '919876543210', 'phone normalised with country code');
  ok(/\/r\/\d+\/[0-9a-f]{20}$/.test(r.body.donation.link), 'public receipt link created');
  ok(!('purpose' in r.body.donation) && r.body.donation.message.includes('₹5,000') && r.body.donation.message.includes('Zakat') && r.body.donation.message.includes('via Cash'), 'thank-you message names the amount, type and payment mode');
  const first = r.body.donation;
  r = await rep('POST', '/api/donations', { ...d1, clientRef: 'abc-1' }); ok(r.body.duplicate === true && r.body.donation.receiptNo === first.receiptNo, 'offline retry does not create a duplicate');
  const par = await Promise.all(Array.from({ length: 25 }, (_, i) => rep2('POST', '/api/donations', { ...d1, name: 'P' + i, phone: '90000000' + String(10 + i), amount: 100 + i, type: 'Sadaqah', mode: 'UPI' })));
  const nos = par.map(x => x.body.donation.receiptNo); ok(new Set(nos).size === 25, '25 simultaneous entries got 25 unique receipt numbers');
  await rep('POST', '/api/donations', { ...d1, name: 'Sara', phone: '9811122233', city: 'Delhi', amount: 2500, type: 'Nafl', mode: 'Cash' });

  console.log('Receipts & privacy');
  r = await anon('GET', first.link.replace(base, '')); ok(r.status === 200 && r.body.includes('Imran') && r.body.includes('Five Thousand'), 'public receipt page opens and shows amount in words');
  r = await anon('GET', first.link.replace(base, '').replace(/[0-9a-f]$/, c => (c === '0' ? '1' : '0'))); ok(r.status === 404, 'tampered receipt link rejected');
  r = await rep('GET', '/api/donations'); ok(r.body.length === 2 && r.body.every(x => x.repName === 'Ali Khan'), 'representative sees only own donations');
  r = await rep2('GET', '/api/donations'); ok(r.body.length === 25, 'representative 2 sees only own 25');
  r = await admin('GET', '/api/donations'); ok(r.body.length === 27, 'admin sees all donations');
  r = await admin('GET', '/api/donations?q=sara'); ok(r.body.length === 1 && r.body[0].name === 'Sara', 'search by name works');

  console.log('Dashboard');
  r = await admin('GET', '/api/stats?range=all'); ok(!('byPurpose' in r.body), 'no purpose breakdown any more'); const expected = 5000 + 2500 + Array.from({ length: 25 }, (_, i) => 100 + i).reduce((a, b) => a + b, 0);
  ok(r.body.total === expected, 'admin total correct: ' + r.body.total); ok(r.body.zakat === 5000, 'zakat total separate');
  ok(r.body.byRep.length === 2, 'per-representative totals present');
  r = await rep('GET', '/api/donors/lookup?phone=9876543210'); ok(r.body && r.body.name === 'Imran', 'returning donor auto-fill lookup works');
  r = await rep('GET', '/api/stats?range=today'); ok(r.body.total === 7500 && r.body.byRep.length === 0, 'representative sees only own total');

  console.log('Cancel & cash');
  r = await rep('POST', `/api/donations/${first.id}/cancel`, { reason: 'typo' }); ok(r.status === 403, 'representative cannot cancel');
  r = await admin('POST', `/api/donations/${first.id}/cancel`, { reason: 'Entered twice' }); ok(r.status === 200, 'admin cancels with a reason');
  r = await admin('GET', '/api/stats?range=all'); ok(r.body.total === expected - 5000, 'cancelled entry leaves totals');
  const ali = (await admin('GET', '/api/users')).body.find(u => u.loginId === 'ali@example.org');
  r = await admin('POST', '/api/handovers', { userId: ali.id, amount: 1000 }); ok(r.status === 200, 'cash handover recorded');
  r = await admin('GET', '/api/stats?range=all'); const row = r.body.cashTable.find(c => c.id === ali.id); ok(row.collected === 2500 && row.handed === 1000 && row.pending === 1500, 'cash pending calculated (2500 - 1000)');

  console.log('Donors, export, settings');
  r = await admin('GET', '/api/donors'); ok(r.body.length === 27 && r.body[0].total >= r.body[1].total, 'donor list sorted by total');
  r = await admin('GET', '/api/export/donations'); ok(r.status === 200 && r.body.slice(0, 2).toString() === 'PK', 'Excel export is a real .xlsx file');
  r = await admin('PUT', '/api/settings', { orgName: 'Test Trust', cc: '91' }); ok(r.status === 200, 'settings saved');
  r = await anon('GET', first.link.replace(base, '')); ok(r.body.includes('Test Trust') && r.body.includes('CANCELLED'), 'receipt shows new org name and cancelled stamp');
  r = await admin('POST', '/api/broadcast', { message: 'Hi' }); ok(r.status === 400, 'broadcast API refuses politely when WhatsApp is not configured');

  console.log('Account control');
  r = await admin('PATCH', `/api/users/${ali.id}`, { active: false }); ok(r.status === 200, 'admin disables representative');
  r = await rep('GET', '/api/donations'); ok(r.status === 401, 'disabled representative is signed out immediately');
  r = await admin('PATCH', `/api/users/${ali.id}`, { active: true }); ok(r.status === 200, 'admin re-enables representative');
  r = await admin('PATCH', `/api/users/${ali.id}`, { resetPassword: true }); const resetPw = r.body.tempPassword; ok(r.status === 200 && !!resetPw, 'admin resets the password');
  r = await rep('POST', '/api/login', { loginId: 'ali@example.org', password: resetPw }); ok(r.status === 200, 'representative signs in with the reset password');
  r = await rep('POST', '/api/password', { oldPassword: resetPw, newPassword: 'mine5678' }); ok(r.status === 200, 'user changes own password');

  server.close();
  try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* Windows keeps the SQLite file locked until exit */ }
  console.log(`\nAll ${passed} checks passed`); process.exit(0);
})().catch(e => { console.error('\n✘ FAILED:', e.message); process.exit(1); });
