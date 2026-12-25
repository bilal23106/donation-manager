'use strict';
// Tests the automatic WhatsApp receipt against a fake "Meta" server: sending, tracking ticks, signatures, test button.
const os = require('os'), path = require('path'), fs = require('fs'), http = require('http'), crypto = require('crypto'), assert = require('assert');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'wa-test-'));
process.env.DB_PATH = path.join(tmp, 'wa.db');
Object.assign(process.env, { WHATSAPP_TOKEN: 'tok', WHATSAPP_PHONE_ID: '555', WHATSAPP_TEMPLATE: 'donation_thanks', WHATSAPP_VERIFY_TOKEN: 'verify-me', WHATSAPP_APP_SECRET: 'appsecret' });
const sent = []; let failNext = false;
const fake = http.createServer((req, res) => { let b = ''; req.on('data', c => b += c); req.on('end', () => {
  sent.push({ url: req.url, auth: req.headers.authorization, body: JSON.parse(b) });
  if (failNext) { failNext = false; res.writeHead(400, { 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ error: { message: 'Template not approved' } })); }
  res.writeHead(200, { 'Content-Type': 'application/json' }); res.end(JSON.stringify({ messages: [{ id: 'wamid.' + sent.length }] })); }); });
let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✔', m); };
const sleep = ms => new Promise(r => setTimeout(r, ms));

fake.listen(0, async () => {
  process.env.WHATSAPP_API_BASE = 'http://127.0.0.1:' + fake.address().port;
  const app = require('../server'); const server = app.listen(0); const base = 'http://127.0.0.1:' + server.address().port;
  const H = { 'Content-Type': 'application/json', 'X-Requested-With': 'donation-app' }; let cookie = '';
  const call = async (m, u, b, h = {}) => { const r = await fetch(base + u, { method: m, headers: { ...H, ...(cookie ? { Cookie: cookie } : {}), ...h }, body: b == null ? undefined : (typeof b === 'string' ? b : JSON.stringify(b)) }); const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0]; const t = await r.text(); let j; try { j = JSON.parse(t); } catch (e) { j = t; } return { status: r.status, body: j }; };
  const hook = (payload, secret = 'appsecret') => { const raw = JSON.stringify(payload); return call('POST', '/webhook/whatsapp', raw, { 'X-Hub-Signature-256': 'sha256=' + crypto.createHmac('sha256', secret).update(raw).digest('hex') }); };
  try {
    console.log('Automatic receipt');
    await call('POST', '/api/setup', { name: 'Admin', loginId: 'admin', password: 'longenough1' });
    let r = await call('POST', '/api/donations', { name: 'Imran', phone: '9876543210', city: 'Aligarh', amount: 5000, type: 'Zakat', mode: 'UPI', optIn: true });
    const d = r.body.donation; ok(d.waStatus === 'sending', 'new donation starts sending WhatsApp automatically');
    await sleep(300);
    ok(sent.length === 1 && sent[0].url === '/555/messages' && sent[0].auth === 'Bearer tok', 'sent through the WhatsApp API with the access token');
    ok(sent[0].body.to === '919876543210' && sent[0].body.template.name === 'donation_thanks', 'addressed to the donor with the approved template');
    const params = sent[0].body.template.components[0].parameters.map(p => p.text);
    ok(params[0] === 'Imran' && params[1] === '₹5,000' && params[2] === 'Zakat' && params[3] === 'UPI' && params[4] === d.receiptNo && /\/r\/\d+\/[0-9a-f]{20}$/.test(params[5]), 'template carries name, amount, type, payment mode, receipt number and receipt link');
    r = await call('GET', '/api/donations'); ok(r.body[0].waStatus === 'sent', 'donation marked as sent');
    r = await call('POST', '/api/donations', { name: 'Optout', phone: '9811122233', city: 'Delhi', amount: 100, type: 'Nafl', mode: 'Cash', optIn: false }); await sleep(200);
    ok(sent.length === 1 && r.body.donation.waStatus === 'none', 'donor who did not agree gets no automatic message');
    failNext = true; r = await call('POST', '/api/donations', { name: 'Fail', phone: '9811122244', city: 'Delhi', amount: 100, type: 'Nafl', mode: 'Cash', optIn: true }); await sleep(300);
    r = await call('GET', '/api/donations?q=fail'); ok(r.body[0].waStatus === 'failed' && /not approved/.test(r.body[0].waError), 'failed send is recorded with the reason');
    r = await call('POST', `/api/donations/${r.body[0].id}/resend`); ok(r.status === 200, 'failed message can be resent');

    console.log('Delivery tracking webhook');
    const st = (id, status, extra) => ({ entry: [{ changes: [{ value: { statuses: [{ id, status, ...extra }] } }] }] });
    r = await call('GET', '/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=verify-me&hub.challenge=12345'); ok(r.status === 200 && r.body === 12345, 'Meta verification handshake works');
    r = await call('GET', '/webhook/whatsapp?hub.mode=subscribe&hub.verify_token=wrong&hub.challenge=1'); ok(r.status === 403, 'wrong verify token refused');
    r = await hook(st('wamid.1', 'delivered'), 'wrong-secret'); ok(r.status === 403, 'webhook with a bad signature is refused');
    r = await call('POST', '/webhook/whatsapp', JSON.stringify(st('wamid.1', 'delivered'))); ok(r.status === 403, 'unsigned webhook is refused');
    r = await hook(st('wamid.1', 'delivered')); ok(r.status === 200, 'signed webhook accepted');
    r = await call('GET', '/api/donations?q=imran'); ok(r.body[0].waStatus === 'delivered', 'status moves to delivered (double tick)');
    await hook(st('wamid.1', 'read')); r = await call('GET', '/api/donations?q=imran'); ok(r.body[0].waStatus === 'read', 'status moves to read');
    await hook(st('wamid.1', 'delivered')); r = await call('GET', '/api/donations?q=imran'); ok(r.body[0].waStatus === 'read', 'late "delivered" does not move status backwards');

    console.log('Test button & settings');
    r = await call('POST', '/api/whatsapp/test', { phone: '99999 88888' }); await sleep(100); ok(r.status === 200 && sent[sent.length - 1].body.to === '919999988888', 'admin test message goes to the chosen number');
    r = await call('GET', '/api/settings'); ok(r.body.whatsappApi === true && r.body.webhookReady === true && r.body.webhookUrl.endsWith('/webhook/whatsapp'), 'settings show connection and webhook details');
    console.log(`\nAll ${passed} WhatsApp checks passed`); process.exitCode = 0;
  } catch (e) { console.error('\n✘ FAILED:', e.message); process.exitCode = 1; }
  server.close(); fake.close(); setTimeout(() => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* Windows keeps the SQLite file locked until exit */ } process.exit(process.exitCode); }, 100);
});
