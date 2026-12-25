'use strict';
// Signing out ends the session on the server, and the donation list can be paged past 300 entries.
const os = require('os'), path = require('path'), fs = require('fs'), assert = require('assert');
const jwt = require('jsonwebtoken');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'session-test-'));
process.env.DB_PATH = path.join(tmp, 'session.db'); process.env.APP_SECRET = 'session-test-secret-123';
let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✔', m); };

(async () => {
  const app = require('../server'); const { db } = require('../lib/db');
  const server = app.listen(0); const base = 'http://127.0.0.1:' + server.address().port;
  const call = async (cookie, method, url, body) => {
    const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'donation-app', Cookie: cookie || '' }, body: body && JSON.stringify(body) });
    return { status: r.status, cookie: (r.headers.get('set-cookie') || '').split(';')[0], body: await r.json().catch(() => null) };
  };
  const cred = { loginId: 'admin', password: 'longenough1' };
  try {
    console.log('Sign-out');
    const pc = (await call('', 'POST', '/api/setup', { name: 'Admin', ...cred })).cookie;
    const phone = (await call('', 'POST', '/api/login', cred)).cookie;
    let r = await call(phone, 'GET', '/api/donations'); ok(r.status === 200, 'phone is signed in');
    await call(phone, 'POST', '/api/logout');
    r = await call(phone, 'GET', '/api/donations'); ok(r.status === 401, 'a copied cookie stops working after sign-out');
    r = await call(phone, 'GET', '/api/state'); ok(r.body.me === null, 'the app start-up check also refuses it');
    r = await call(pc, 'GET', '/api/donations'); ok(r.status === 200, 'the other device stays signed in');
    r = await call('', 'POST', '/api/login', cred); r = await call(r.cookie, 'GET', '/api/donations'); ok(r.status === 200, 'signing in again straight away works');
    r = await call('', 'POST', '/api/logout'); ok(r.status === 200, 'sign-out without a session is harmless');
    const old = 'sid=' + jwt.sign({ uid: 1, tv: 0 }, process.env.APP_SECRET, { expiresIn: '30d' });
    r = await call(old, 'GET', '/api/donations'); ok(r.status === 200, 'sessions from before this update still work');
    await call(old, 'POST', '/api/logout'); r = await call(old, 'GET', '/api/donations'); ok(r.status === 401, 'and can be signed out');

    console.log('Paging');
    db.prepare("INSERT INTO donors(phone,name,city,created_at,updated_at) VALUES('919876543210','A','X',1,1)").run();
    const ins = db.prepare("INSERT INTO donations(receipt_no,phone,name,city,amount,type,mode,user_id,created_at) VALUES(?,'919876543210',?,'X',1,?,'Cash',1,?)");
    const add = (i, at) => ins.run('T-' + i, 'Donor ' + i, i % 2 ? 'Zakat' : 'Nafl', at);
    db.transaction(() => { for (let i = 0; i < 750; i++) add(i, 1000 + Math.floor(i / 7)); })();   // many share a timestamp
    const all = async (extra, during) => {
      const got = []; let last, pages = 0;
      do { r = await call(pc, 'GET', '/api/donations?limit=100' + extra + (last ? `&before=${last.createdAt}_${last.id}` : '')); got.push(...r.body); last = r.body[r.body.length - 1]; if (++pages === 1 && during) during(); } while (r.body.length === 100);
      return got;
    };
    let got = await all('', () => add(9998, 5000));
    ok(got.length === 750 && new Set(got.map(d => d.id)).size === 750, 'all 750 donations are reachable, none repeated, even when one is added meanwhile');
    ok(got.every((d, i) => !i || d.createdAt <= got[i - 1].createdAt), 'newest first across pages');
    got = await all('&type=Zakat'); ok(got.length === 375 && got.every(d => d.type === 'Zakat'), 'paging works with a filter');
    r = await call(pc, 'GET', '/api/donations?limit=99999'); ok(r.body.length === 300, 'one request never returns more than 300');
    r = await call(pc, 'GET', '/api/donations?before=junk'); ok(r.status === 400, 'a malformed page is refused');
    console.log(`\nAll ${passed} session and paging checks passed`); process.exitCode = 0;
  } catch (e) { console.error('\n✘ FAILED:', e.message); process.exitCode = 1; }
  server.close();
  setTimeout(() => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* Windows keeps SQLite locked until exit */ } process.exit(process.exitCode); }, 100);
})();
