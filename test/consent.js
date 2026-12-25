'use strict';
// Donor consent: an opt-out must stick until an admin records fresh consent, and WhatsApp must respect it.
const os = require('os'), path = require('path'), fs = require('fs'), http = require('http'), assert = require('assert');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'consent-test-'));
process.env.DB_PATH = path.join(tmp, 'consent.db');
Object.assign(process.env, { WHATSAPP_TOKEN: 'tok', WHATSAPP_PHONE_ID: '555', WHATSAPP_TEMPLATE: 'donation_thanks' });
const sent = [];
const fake = http.createServer((req, res) => { let b = ''; req.on('data', c => b += c); req.on('end', () => {
  sent.push(JSON.parse(b).to);
  res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ messages: [{ id: 'wamid.' + sent.length }] })); }); });
let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✔', m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

// Minimal client with its own cookie jar, so admin and rep can be signed in at the same time.
function client(base) {
  let cookie = '';
  return async (method, url, body) => {
    const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'donation-app', ...(cookie ? { Cookie: cookie } : {}) }, body: body == null ? undefined : JSON.stringify(body) });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    return { status: r.status, body: await r.json().catch(() => null) };
  };
}

fake.listen(0, async () => {
  process.env.WHATSAPP_API_BASE = 'http://127.0.0.1:' + fake.address().port;
  const app = require('../server'); const server = app.listen(0); const base = 'http://127.0.0.1:' + server.address().port;
  const admin = client(base), rep = client(base);
  const PHONE = '9876543210';
  try {
    console.log('Opt-out is respected');
    await admin('POST', '/api/setup', { name: 'Admin', loginId: 'admin', password: 'longenough1' });
    const added = await admin('POST', '/api/users', { name: 'Ali', centre: 'Aligarh', email: 'ali@example.org' });
    await rep('POST', '/api/login', { loginId: 'ali@example.org', password: added.body.tempPassword });
    await rep('POST', '/api/password', { oldPassword: added.body.tempPassword, newPassword: 'ali-own-pass1' });
    const donor = () => admin('GET', '/api/donors').then(r => r.body.find(d => d.phone === '91' + PHONE));
    const give = optIn => rep('POST', '/api/donations', { name: 'Imran', phone: PHONE, city: 'Aligarh', amount: 500, type: 'Sadaqah', mode: 'Cash', optIn });

    let r = await give(false); ok(r.status === 200 && (await donor()).optIn === false, 'donor who asks not to be messaged is recorded as opted out');
    r = await give(true); ok((await donor()).optIn === false, 'a later donation with the box ticked does NOT silently re-opt the donor in');
    r = await rep('GET', '/api/donors/lookup?phone=' + PHONE); ok(r.body && r.body.optIn === false, 'returning-donor lookup tells the form the donor is opted out');
    r = await give(true); ok(r.body.donation.waStatus === 'none', 'no automatic WhatsApp message goes to an opted-out donor');
    await sleep(150); ok(!sent.includes('91' + PHONE), 'WhatsApp API was never called for the opted-out donor');

    console.log('Only an admin can record fresh consent');
    r = await rep('POST', '/api/donors/' + PHONE + '/opt-in'); ok(r.status === 403, 'representative cannot re-enable messages');
    r = await admin('POST', '/api/donors/' + PHONE + '/opt-in'); ok(r.status === 200, 'admin records fresh consent');
    ok((await donor()).optIn === true, 'donor is opted in after admin consent');
    r = await rep('POST', '/api/donations', { name: 'Imran', phone: PHONE, city: 'Aligarh', amount: 500, type: 'Sadaqah', mode: 'Cash', optIn: true });
    ok(r.body.donation.waStatus === 'sending', 'after consent, the thank-you is sent automatically again');
    await sleep(150); ok(sent.includes('91' + PHONE), 'WhatsApp API called once consent is recorded');
    r = await admin('POST', '/api/donors/0000000000/opt-in'); ok(r.status === 404, 'consent for an unknown donor is refused');

    console.log('Explicit opt-out still works');
    r = await rep('POST', '/api/donations', { name: 'Imran', phone: PHONE, city: 'Aligarh', amount: 500, type: 'Sadaqah', mode: 'Cash', optIn: false });
    ok((await donor()).optIn === false, 'ticking the box off records an opt-out');

    console.log(`\nAll ${passed} consent checks passed`); process.exitCode = 0;
  } catch (e) { console.error('\n✘ FAILED:', e.message); process.exitCode = 1; }
  server.close(); fake.close(); setTimeout(() => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* Windows keeps the SQLite file locked until exit */ } process.exit(process.exitCode); }, 100);
});
