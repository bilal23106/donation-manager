'use strict';
// Representatives are added by email. The app generates a unique password, emails it, and the
// representative must change it at first sign-in. Admin reset works the same way.
const os = require('os'), path = require('path'), fs = require('fs'), assert = require('assert');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'team-test-'));
process.env.DB_PATH = path.join(tmp, 'team.db');
const mailer = require('../lib/mailer');

const mails = []; let failNext = false;
mailer._setTransport({ sendMail: async m => { if (failNext) { failNext = false; throw new Error('SMTP unreachable'); } mails.push(m); return { messageId: 'x' }; } });
const passwordIn = text => { const m = /Password: (\S+)/.exec(text); return m && m[1]; };

let passed = 0; const ok = (c, m) => { assert.ok(c, m); passed++; console.log('  ✔', m); };

function client(base) {
  let cookie = '';
  return async (method, url, body) => {
    const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', 'X-Requested-With': 'donation-app', ...(cookie ? { Cookie: cookie } : {}) }, body: body == null ? undefined : JSON.stringify(body) });
    const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
    return { status: r.status, body: await r.json().catch(() => null) };
  };
}

(async () => {
  const app = require('../server'); const server = app.listen(0); const base = 'http://127.0.0.1:' + server.address().port;
  const admin = client(base), rep = client(base);
  try {
    console.log('Adding a representative by email');
    // An email-style admin login ID must keep its "@" (the setup used to strip it).
    await admin('POST', '/api/setup', { name: 'Admin', loginId: 'Admin.Office@Example.org', password: 'longenough1' });
    const adminId = 'admin.office@example.org';
    let r = await admin('POST', '/api/users', { name: 'Ali Khan', centre: 'Aligarh', email: 'Ali@Example.org' });
    ok(r.status === 200 && r.body.emailed === true && r.body.tempPassword === undefined, 'admin adds a representative by email; the password is emailed, not shown');
    ok(mails.length === 1 && mails[0].to === 'ali@example.org', 'the password email goes to the representative\'s address');
    const pw1 = passwordIn(mails[0].text);
    ok(pw1 && pw1.length >= 10 && /[A-Za-z]/.test(pw1) && /[0-9]/.test(pw1), 'the generated password is long and mixes letters and digits');
    ok(mails[0].text.includes('ali@example.org') || mails[0].text.includes('Login'), 'the email tells the representative how to log in');

    r = await admin('POST', '/api/users', { name: 'Dup', centre: 'X', email: 'ali@example.org' }); ok(r.status === 400, 'the same email cannot be added twice');
    r = await admin('POST', '/api/users', { name: 'Bad', centre: 'X', email: 'not-an-email' }); ok(r.status === 400, 'an invalid email is refused');

    console.log('First sign-in forces a password change');
    r = await rep('POST', '/api/login', { loginId: 'ali@example.org', password: 'wrong-guess' }); ok(r.status === 401, 'wrong password refused');
    r = await rep('POST', '/api/login', { loginId: 'ALI@example.org', password: pw1 }); ok(r.status === 200, 'representative signs in with the emailed password (email is not case sensitive)');
    r = await rep('GET', '/api/state'); ok(r.body.me && r.body.me.mustChange === true, 'the app is told the password must be changed');
    r = await rep('GET', '/api/donations'); ok(r.status === 403 && r.body.code === 'must-change', 'until the password is changed, the representative cannot use the app');
    r = await rep('POST', '/api/password', { oldPassword: pw1, newPassword: 'short' }); ok(r.status === 400, 'new password must be at least 8 characters');
    r = await rep('POST', '/api/password', { oldPassword: pw1, newPassword: 'my-own-pass-1' }); ok(r.status === 200, 'representative sets their own password');
    r = await rep('GET', '/api/state'); ok(r.body.me.mustChange === false, 'the forced change is cleared');
    r = await rep('GET', '/api/donations'); ok(r.status === 200, 'representative can now use the app');

    console.log('Admin resets a password');
    const ali = (await admin('GET', '/api/users')).body.find(u => u.loginId === 'ali@example.org');
    failNext = true; r = await admin('PATCH', '/api/users/' + ali.id, { resetPassword: true });
    ok(r.status === 502 && mails.length === 1, 'if the email cannot be sent, the reset is not applied');
    r = await rep('POST', '/api/login', { loginId: 'ali@example.org', password: 'my-own-pass-1' }); ok(r.status === 200, 'old password still works after a failed reset');
    r = await admin('PATCH', '/api/users/' + ali.id, { resetPassword: true });
    ok(r.status === 200 && r.body.emailed === true, 'reset emails a new password');
    const pw2 = passwordIn(mails[mails.length - 1].text);
    ok(pw2 && pw2 !== 'my-own-pass-1', 'the new password is different');
    r = await rep('GET', '/api/donations'); ok(r.status === 401, 'reset signs the representative out everywhere');
    r = await rep('POST', '/api/login', { loginId: 'ali@example.org', password: 'my-own-pass-1' }); ok(r.status === 401, 'old password no longer works');
    r = await rep('POST', '/api/login', { loginId: 'ali@example.org', password: pw2 }); ok(r.status === 200, 'new emailed password works');
    r = await rep('GET', '/api/donations'); ok(r.status === 403 && r.body.code === 'must-change', 'and must be changed again at sign-in');

    console.log('Without email set up, the admin sees the password once');
    mailer._setTransport(null); delete process.env.SMTP_HOST;
    r = await admin('POST', '/api/users', { name: 'Zaid', centre: 'Delhi', email: 'zaid@example.org' });
    ok(r.status === 200 && r.body.emailed === false && /^[A-Za-z0-9]{10,}$/.test(r.body.tempPassword || ''), 'with no email configured, the admin is given the one-time password to hand over');
    const zaidPw = r.body.tempPassword;
    r = await rep('POST', '/api/login', { loginId: 'zaid@example.org', password: zaidPw }); ok(r.status === 200, 'that password works for the new representative');

    console.log('Admin and collector sign-in are separate');
    const zaid = (await admin('GET', '/api/users')).body.find(u => u.loginId === 'zaid@example.org');
    r = await rep('POST', '/api/login', { loginId: 'zaid@example.org', password: zaidPw, role: 'admin' }); ok(r.status === 403, 'a collector account cannot sign in through the Admin entry');
    r = await rep('POST', '/api/login', { loginId: 'zaid@example.org', password: zaidPw, role: 'rep' }); ok(r.status === 200, 'a collector signs in through the Collector entry');
    r = await rep('POST', '/api/login', { loginId: adminId, password: 'longenough1', role: 'rep' }); ok(r.status === 403, 'an admin account cannot sign in through the Collector entry');
    r = await rep('POST', '/api/login', { loginId: adminId, password: 'longenough1', role: 'admin' }); ok(r.status === 200, 'admin signs in through the Admin entry with an email-style login ID');
    r = await rep('POST', '/api/login', { loginId: 'zaid@example.org', password: 'wrong-pass', role: 'admin' }); ok(r.status === 401, 'a wrong password still gets the plain "wrong" message, not a role hint');
    ok(zaid && zaid.role === 'rep', 'collector accounts are role rep');

    console.log('Team list');
    r = await admin('GET', '/api/users'); ok(r.body.every(u => u.role === 'admin' || (u.loginId && u.loginId.includes('@'))), 'representatives are identified by their email');

    console.log(`\nAll ${passed} team checks passed`); process.exitCode = 0;
  } catch (e) { console.error('\n✘ FAILED:', e.message); process.exitCode = 1; }
  server.close();
  setTimeout(() => { try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* Windows keeps SQLite locked until exit */ } process.exit(process.exitCode); }, 100);
})();
