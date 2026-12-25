'use strict';
process.env.TZ = process.env.TZ || 'Asia/Kolkata';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const ExcelJS = require('exceljs');

const { db, getSettings, setSettings, audit, file: dbFile } = require('./lib/db');
const wa = require('./lib/whatsapp');
const mailer = require('./lib/mailer');

/* ---------- config ---------- */
const PORT = process.env.PORT || 3000;
const PROD = process.env.NODE_ENV === 'production';
const TYPES = ['Zakat', 'Sadaqah', 'Nafl', 'Fitrah', 'Fidya', 'General'];
const MODES = ['Cash', 'UPI', 'Bank transfer', 'Cheque'];

function loadSecret() {
  if (process.env.APP_SECRET && process.env.APP_SECRET.length >= 16) return process.env.APP_SECRET;
  const f = path.join(path.dirname(dbFile), 'secret.key');
  try { return fs.readFileSync(f, 'utf8').trim(); } catch (e) { /* create below */ }
  const s = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(f, s, { mode: 0o600 });
  return s;
}
const SECRET = loadSecret();

const app = express();
app.set('trust proxy', 1);
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"],
      // Off locally so a phone can open http://<PC address>:3000; browsers would otherwise force https.
      upgradeInsecureRequests: PROD ? [] : null
    }
  }
}));
app.use(express.json({ limit: '100kb', verify: (req, res, buf) => { req.rawBody = buf; } }));
app.use(cookieParser());

/* ---------- helpers ---------- */
const bad = (res, msg, code = 400) => res.status(code).json({ error: msg });
const str = (v, max = 120) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const hmac = s => crypto.createHmac('sha256', SECRET).update(s).digest('hex').slice(0, 20);
const receiptSig = id => hmac('receipt:' + id);
const baseUrl = req => (process.env.BASE_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
const rupees = n => '₹' + new Intl.NumberFormat('en-IN').format(n);

function normPhone(p, cc) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.length === 11 && d[0] === '0') d = d.slice(1);
  if (d.length === 10) d = cc + d;
  return d;
}
function words(n) {
  n = Math.floor(n); if (!n) return 'Zero';
  const o = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
  const tn = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const two = x => x < 20 ? o[x] : tn[Math.floor(x / 10)] + (x % 10 ? ' ' + o[x % 10] : '');
  const three = x => (x > 99 ? o[Math.floor(x / 100)] + ' Hundred' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : '');
  let r = '';
  const cr = Math.floor(n / 1e7); n %= 1e7; const la = Math.floor(n / 1e5); n %= 1e5; const th = Math.floor(n / 1e3); n %= 1e3;
  if (cr) r += three(cr) + ' Crore '; if (la) r += two(la) + ' Lakh '; if (th) r += two(th) + ' Thousand '; if (n) r += three(n);
  return r.trim();
}
function fill(tpl, d, s) {
  return tpl.replace(/\{name\}/g, d.name).replace(/\{amount\}/g, rupees(d.amount)).replace(/\{type\}/g, d.type).replace(/\{mode\}/g, d.mode)
    .replace(/\{receipt\}/g, d.receipt_no).replace(/\{org\}/g, s.orgName);
}
function sinceFor(range) {
  const n = new Date();
  if (range === 'today') return new Date(n.getFullYear(), n.getMonth(), n.getDate()).getTime();
  if (range === 'month') return new Date(n.getFullYear(), n.getMonth(), 1).getTime();
  if (range === 'year') return new Date(n.getFullYear(), 0, 1).getTime();
  return 0;
}
function publicUser(u) { return { id: u.id, loginId: u.login_id, email: u.email || null, name: u.name, centre: u.centre, code: u.code, role: u.role, active: !!u.active, mustChange: !!u.must_change }; }
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Unique, readable password: letters and digits, always at least one of each. Never shown in logs.
function genPassword() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789';
  let s;
  do { s = Array.from({ length: 10 }, () => A[crypto.randomInt(A.length)]).join(''); } while (!/[A-Za-z]/.test(s) || !/[0-9]/.test(s));
  return s;
}
function donationOut(d, req, s) {
  const o = {
    id: d.id, receiptNo: d.receipt_no, phone: d.phone, name: d.name, city: d.city, amount: d.amount, type: d.type,
    mode: d.mode, notes: d.notes, status: d.status, cancelReason: d.cancel_reason, createdAt: d.created_at,
    repId: d.user_id, repName: d.rep_name, centre: d.centre, waStatus: d.wa_status, waError: d.wa_error
  };
  if (req) {
    o.link = `${baseUrl(req)}/r/${d.id}/${receiptSig(d.id)}`;
    if (s) o.message = fill(s.tpl, d, s);
  }
  return o;
}
const DON_SELECT = `SELECT d.*, u.name AS rep_name, u.centre AS centre FROM donations d JOIN users u ON u.id = d.user_id`;

/* ---------- auth ---------- */
function issue(res, u, req) {
  const token = jwt.sign({ uid: u.id, tv: u.token_ver, jti: crypto.randomUUID() }, SECRET, { expiresIn: '30d' });
  res.cookie('sid', token, { httpOnly: true, sameSite: 'lax', secure: PROD || req.secure, maxAge: 30 * 864e5, path: '/' });
}
// Signing out ends that one session on the server (other devices stay signed in).
const sessionId = p => p.jti || `old:${p.uid}:${p.iat}`;   // sessions issued before jti was added
function session(req) {
  let p; try { p = jwt.verify((req.cookies && req.cookies.sid) || '', SECRET); } catch (e) { return null; }
  if (db.prepare('SELECT 1 FROM revoked_sessions WHERE sid = ?').get(sessionId(p))) return null;
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(p.uid);
  return u && u.active && u.token_ver === p.tv ? { u, p } : null;
}
function auth(req, res, next) {
  const ses = session(req);
  if (!ses) return bad(res, 'Please sign in', 401);
  const u = ses.u;
  // A representative who has a temporary password can only change it (or sign out) until they do.
  if (u.must_change && !['/password', '/logout'].includes(req.path)) return res.status(403).json({ error: 'Choose your own password first', code: 'must-change' });
  req.user = u; next();
}
const adminOnly = (req, res, next) => (req.user.role === 'admin' ? next() : bad(res, 'Admin only', 403));

// CSRF guard: every state-changing API call must carry this header (a cross-site form cannot set it).
app.use('/api', (req, res, next) => {
  if (req.method !== 'GET' && req.get('X-Requested-With') !== 'donation-app') return bad(res, 'Bad request', 400);
  next();
});
app.use('/api', rateLimit({ windowMs: 60000, limit: 300, standardHeaders: true, legacyHeaders: false }));
const loginLimiter = rateLimit({ windowMs: 15 * 60000, limit: 15, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Try again in 15 minutes.' } });

/* ---------- public ---------- */
app.get('/api/health', (req, res) => res.json({ ok: true }));

app.get('/api/state', (req, res) => {
  const n = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  const s = getSettings();
  const out = { needsSetup: n === 0, settings: { orgName: s.orgName, cc: s.cc }, whatsappApi: wa.configured(), types: TYPES, modes: MODES, me: null };
  const ses = session(req);
  if (ses) { out.me = publicUser(ses.u); out.settings = s; }
  res.json(out);
});

app.post('/api/setup', loginLimiter, (req, res) => {
  if (db.prepare('SELECT COUNT(*) c FROM users').get().c > 0) return bad(res, 'Already set up', 403);
  const name = str(req.body.name), loginId = str(req.body.loginId, 120).toLowerCase().replace(/[^a-z0-9_.@+-]/g, ''), pw = String(req.body.password || '');
  if (!name || !loginId || pw.length < 8) return bad(res, 'Name, login ID and a password of 8+ characters are required');
  const r = db.prepare('INSERT INTO users(login_id,name,centre,code,role,pass_hash,created_at) VALUES(?,?,?,?,?,?,?)')
    .run(loginId, name, 'Head office', 'AD', 'admin', bcrypt.hashSync(pw, 11), Date.now());
  audit(loginId, 'setup', 'admin created');
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(r.lastInsertRowid);
  issue(res, u, req); res.json({ ok: true });
});

app.post('/api/login', loginLimiter, (req, res) => {
  const who = str(req.body.loginId, 120).toLowerCase();   // representatives sign in with their email, admin with login ID
  const u = db.prepare('SELECT * FROM users WHERE login_id = ? OR email = ?').get(who, who);
  const ok = u && bcrypt.compareSync(String(req.body.password || ''), u.pass_hash);
  if (!ok) return bad(res, 'Wrong ID or password', 401);
  if (!u.active) return bad(res, 'This account is disabled. Contact the admin.', 403);
  // The home screen has separate Admin and Collector entries. Checked only after the password is right.
  const entry = req.body.role;
  if (entry && entry !== u.role) return bad(res, u.role === 'admin' ? 'This is an admin account. Use Admin sign-in.' : 'This is a collector account. Use Collector sign-in.', 403);
  audit(u.login_id, 'login'); issue(res, u, req); res.json({ ok: true });
});
app.post('/api/logout', (req, res) => {
  const ses = session(req);
  if (ses) {
    db.prepare('DELETE FROM revoked_sessions WHERE expires_at < ?').run(Date.now());   // expired tokens are refused anyway
    db.prepare('INSERT OR IGNORE INTO revoked_sessions(sid, expires_at) VALUES(?,?)').run(sessionId(ses.p), ses.p.exp * 1000);
    audit(ses.u.login_id, 'logout');
  }
  res.clearCookie('sid', { path: '/' }); res.json({ ok: true });
});

// Public, unguessable receipt link that goes inside the WhatsApp message.
app.get('/r/:id/:sig', (req, res) => {
  const id = +req.params.id;
  if (!id || req.params.sig !== receiptSig(id)) return res.status(404).send('Receipt not found');
  const d = db.prepare(DON_SELECT + ' WHERE d.id = ?').get(id);
  if (!d) return res.status(404).send('Receipt not found');
  const s = getSettings(); const e = x => String(x ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const row = (a, b) => `<tr><td>${e(a)}</td><td>${e(b)}</td></tr>`;
  res.set('Content-Security-Policy', "default-src 'none'; style-src 'unsafe-inline'; script-src 'self'");
  res.type('html').send(`<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Receipt ${e(d.receipt_no)}</title>
<style>body{font-family:system-ui,Arial,sans-serif;background:#f4f7f5;margin:0;padding:16px}.r{max-width:520px;margin:0 auto;background:#fff;border:2px dashed #0f7a4d;border-radius:14px;padding:20px}
h1{font-size:20px;text-align:center;color:#0a5c3a;margin:0}p{text-align:center;margin:4px 0;color:#555}table{width:100%;border-collapse:collapse;margin-top:10px}td{padding:7px 4px;border-bottom:1px dotted #bbb}td:last-child{text-align:right;font-weight:600}
.a{font-size:30px;font-weight:800;text-align:center;color:#0a5c3a;margin:16px 0 2px}.x{background:#fdecea;color:#b42318;text-align:center;padding:8px;border-radius:8px;font-weight:700;margin-top:10px}button{display:block;margin:16px auto 0;padding:12px 22px;border:0;border-radius:10px;background:#0f7a4d;color:#fff;font-size:16px}@media print{button{display:none}body{background:#fff}}</style></head><body><div class="r">
<h1>${e(s.orgName)}</h1><p>${e(s.regLine)}</p><p>${e(s.address)}</p><table>
${row('Receipt No.', d.receipt_no)}${row('Date', new Date(d.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }))}${row('Received from', d.name)}${row('City', d.city)}${row('Type', d.type)}${row('Payment mode', d.mode)}${row('Collected by', d.rep_name + ' (' + d.centre + ')')}</table>
<div class="a">${e(rupees(d.amount))}</div><p>Rupees ${e(words(d.amount))} only</p>${d.status === 'cancelled' ? '<div class="x">CANCELLED</div>' : ''}<p style="margin-top:14px">JazakAllah Khair. Thank you for your support.</p></div>
<button id="p">Print / Save as PDF</button><script src="/receipt.js"></script></body></html>`);
});
app.get('/receipt.js', (req, res) => res.type('js').send("document.getElementById('p').onclick=function(){window.print()}"));

/* ---------- WhatsApp delivery webhook (Meta calls this; no sign-in cookie) ---------- */
// Setup in Meta: Callback URL = <BASE_URL>/webhook/whatsapp, Verify token = WHATSAPP_VERIFY_TOKEN, subscribe to "messages".
app.get('/webhook/whatsapp', (req, res) => {
  const tok = process.env.WHATSAPP_VERIFY_TOKEN;
  if (tok && req.query['hub.mode'] === 'subscribe' && req.query['hub.verify_token'] === tok) return res.status(200).send(String(req.query['hub.challenge'] || ''));
  res.sendStatus(403);
});
const WA_RANK = { sending: 1, sent: 2, delivered: 3, read: 4 };
app.post('/webhook/whatsapp', (req, res) => {
  const secret = process.env.WHATSAPP_APP_SECRET;
  const sig = String(req.get('x-hub-signature-256') || '');
  const want = secret && req.rawBody ? 'sha256=' + crypto.createHmac('sha256', secret).update(req.rawBody).digest('hex') : '';
  if (!want || sig.length !== want.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want))) return res.sendStatus(403);
  try {
    for (const e of (req.body.entry || [])) for (const c of (e.changes || [])) for (const st of ((c.value && c.value.statuses) || [])) {
      const row = db.prepare('SELECT id, wa_status FROM donations WHERE wa_msg_id = ?').get(st.id);
      if (!row) continue;
      if (st.status === 'failed') {
        if (row.wa_status !== 'read') db.prepare("UPDATE donations SET wa_status='failed', wa_error=? WHERE id=?").run(String((st.errors && st.errors[0] && (st.errors[0].title || st.errors[0].message)) || 'Delivery failed').slice(0, 300), row.id);
      } else if ((WA_RANK[st.status] || 0) > (WA_RANK[row.wa_status] || 0)) {
        db.prepare('UPDATE donations SET wa_status=? WHERE id=?').run(st.status, row.id);
      }
    }
  } catch (err) { console.error('webhook', err.message); }
  res.sendStatus(200);
});

/* ---------- everything below needs sign-in ---------- */
app.use('/api', (req, res, next) => (['/health', '/state', '/setup', '/login', '/logout'].includes(req.path) ? next() : auth(req, res, next)));

app.post('/api/password', (req, res) => {
  const pw = String(req.body.newPassword || '');
  if (!bcrypt.compareSync(String(req.body.oldPassword || ''), req.user.pass_hash)) return bad(res, 'Current password is wrong');
  if (pw.length < 8) return bad(res, 'New password needs 8+ characters');
  db.prepare('UPDATE users SET pass_hash=?, must_change=0, token_ver=token_ver+1 WHERE id=?').run(bcrypt.hashSync(pw, 11), req.user.id);
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id); issue(res, u, req);
  audit(req.user.login_id, 'password-change'); res.json({ ok: true });
});

/* ----- donations ----- */
app.get('/api/donations', (req, res) => {
  const s = getSettings(); const where = []; const args = [];
  if (req.user.role !== 'admin') { where.push('d.user_id = ?'); args.push(req.user.id); }
  if (TYPES.includes(req.query.type)) { where.push('d.type = ?'); args.push(req.query.type); }
  const q = str(String(req.query.q || ''), 60).toLowerCase();
  if (q) { where.push("(lower(d.name) LIKE ? OR d.phone LIKE ? OR lower(d.receipt_no) LIKE ? OR lower(d.city) LIKE ?)"); const l = `%${q}%`; args.push(l, l, l, l); }
  // Paging: ?limit=100, then ?before=<createdAt>_<id> of the last row. New entries arriving meanwhile cannot shift the pages.
  if (req.query.before !== undefined) {
    const m = /^(\d{1,15})_(\d{1,15})$/.exec(String(req.query.before)); if (!m) return bad(res, 'Bad page');
    where.push('(d.created_at, d.id) < (?, ?)'); args.push(+m[1], +m[2]);
  }
  const limit = Math.min(300, Math.max(1, parseInt(req.query.limit, 10) || 300));
  const rows = db.prepare(`${DON_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY d.created_at DESC, d.id DESC LIMIT ?`).all(...args, limit);
  res.json(rows.map(d => donationOut(d, req, s)));
});

app.post('/api/donations', (req, res) => {
  const s = getSettings(), b = req.body;
  const name = str(b.name, 80), city = str(b.city, 60), phone = normPhone(b.phone, s.cc), amount = Math.round(Number(b.amount));
  const notes = str(b.notes, 200), clientRef = str(b.clientRef, 64) || null;
  if (!name || !city) return bad(res, 'Name and city are required');
  if (phone.length < 11 || phone.length > 15) return bad(res, 'Enter a valid mobile number');
  if (!(amount > 0) || amount > 1e9) return bad(res, 'Enter a valid amount');
  if (!TYPES.includes(b.type) || !MODES.includes(b.mode)) return bad(res, 'Choose type and payment mode');
  if (clientRef) { // offline retry: return the same donation, never create a duplicate
    const ex = db.prepare(DON_SELECT + ' WHERE d.client_ref = ?').get(clientRef);
    if (ex) return res.json({ donation: donationOut(ex, req, s), duplicate: true, whatsappApi: wa.configured() });
  }
  const optIn = b.optIn === false ? 0 : 1, now = Date.now();
  const { id, consent } = db.transaction(() => {
    const u = db.prepare('SELECT next_no, code FROM users WHERE id = ?').get(req.user.id);
    db.prepare('UPDATE users SET next_no = next_no + 1 WHERE id = ?').run(req.user.id);
    const no = `${u.code}-${String(u.next_no).padStart(4, '0')}`;
    // Opt-out is sticky: a donor who said no stays opted out until an admin records fresh consent.
    db.prepare(`INSERT INTO donors(phone,name,city,opt_in,created_at,updated_at) VALUES(?,?,?,?,?,?)
      ON CONFLICT(phone) DO UPDATE SET name=excluded.name, city=excluded.city, opt_in=donors.opt_in AND excluded.opt_in, updated_at=excluded.updated_at`).run(phone, name, city, optIn, now, now);
    const consent = !!db.prepare('SELECT opt_in FROM donors WHERE phone = ?').get(phone).opt_in;
    const id = db.prepare(`INSERT INTO donations(receipt_no,phone,name,city,amount,type,mode,notes,user_id,client_ref,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)`)
      .run(no, phone, name, city, amount, b.type, b.mode, notes, req.user.id, clientRef, now).lastInsertRowid;
    return { id, consent };
  })();
  const d = db.prepare(DON_SELECT + ' WHERE d.id = ?').get(id);
  audit(req.user.login_id, 'donation', `${d.receipt_no} ${amount}`);
  const out = donationOut(d, req, s);
  if (wa.configured() && consent) {
    db.prepare("UPDATE donations SET wa_status='sending' WHERE id=?").run(id); out.waStatus = 'sending';
    wa.sendThanks(phone, { name, amountText: rupees(amount), type: b.type, mode: b.mode, receiptNo: d.receipt_no, link: out.link })
      .then(mid => db.prepare("UPDATE donations SET wa_status='sent', wa_msg_id=? WHERE id=? AND wa_status IN ('sending','sent')").run(mid, id))
      .catch(e => db.prepare("UPDATE donations SET wa_status='failed', wa_error=? WHERE id=?").run(String(e.message).slice(0, 300), id));
  }
  res.json({ donation: out, whatsappApi: wa.configured() });
});

app.post('/api/donations/:id/cancel', adminOnly, (req, res) => {
  const reason = str(req.body.reason, 200); if (!reason) return bad(res, 'Reason is required');
  const r = db.prepare("UPDATE donations SET status='cancelled', cancel_reason=?, cancelled_by=?, cancelled_at=? WHERE id=? AND status<>'cancelled'").run(reason, req.user.name, Date.now(), +req.params.id);
  if (!r.changes) return bad(res, 'Not found or already cancelled', 404);
  audit(req.user.login_id, 'cancel', `#${req.params.id} ${reason}`); res.json({ ok: true });
});

app.post('/api/donations/:id/resend', (req, res) => {
  if (!wa.configured()) return bad(res, 'WhatsApp API is not set up');
  const s = getSettings(); const d = db.prepare(DON_SELECT + ' WHERE d.id = ?').get(+req.params.id);
  if (!d || (req.user.role !== 'admin' && d.user_id !== req.user.id)) return bad(res, 'Not found', 404);
  const o = donationOut(d, req, s);
  wa.sendThanks(d.phone, { name: d.name, amountText: rupees(d.amount), type: d.type, mode: d.mode, receiptNo: d.receipt_no, link: o.link })
    .then(mid => { db.prepare("UPDATE donations SET wa_status='sent', wa_error=NULL, wa_msg_id=? WHERE id=?").run(mid, d.id); res.json({ ok: true }); })
    .catch(e => { db.prepare("UPDATE donations SET wa_status='failed', wa_error=? WHERE id=?").run(String(e.message).slice(0, 300), d.id); bad(res, e.message, 502); });
});

/* ----- stats ----- */
function groupBy(rows, key) { const m = {}; rows.forEach(r => { const k = r[key] || '—'; m[k] = (m[k] || 0) + r.amount; }); return Object.entries(m).sort((a, b) => b[1] - a[1]); }
app.get('/api/stats', (req, res) => {
  const since = sinceFor(req.query.range), admin = req.user.role === 'admin';
  const rows = db.prepare(`${DON_SELECT} WHERE d.status='ok' AND d.created_at >= ? ${admin ? '' : 'AND d.user_id = ?'}`).all(...(admin ? [since] : [since, req.user.id]));
  rows.forEach(r => { r.rep = r.rep_name + ' · ' + r.centre; });
  const sum = l => l.reduce((a, r) => a + r.amount, 0);
  const users = admin ? db.prepare('SELECT * FROM users ORDER BY name').all() : [req.user];
  const cash = users.map(u => {
    const c = db.prepare("SELECT COALESCE(SUM(amount),0) s FROM donations WHERE user_id=? AND mode='Cash' AND status='ok'").get(u.id).s;
    const g = db.prepare('SELECT COALESCE(SUM(amount),0) s FROM handovers WHERE user_id=?').get(u.id).s;
    return { id: u.id, name: u.name, collected: c, handed: g, pending: c - g };
  });
  res.json({
    total: sum(rows), count: rows.length, zakat: sum(rows.filter(r => r.type === 'Zakat')), cash: sum(rows.filter(r => r.mode === 'Cash')),
    byRep: admin ? groupBy(rows, 'rep') : [], byType: groupBy(rows, 'type'), byMode: groupBy(rows, 'mode'), cashTable: cash
  });
});

/* ----- team ----- */
app.get('/api/users', adminOnly, (req, res) => res.json(db.prepare('SELECT * FROM users ORDER BY name').all().map(publicUser)));
// Sends the generated password by email. If email is not set up, the password is returned once so the admin can hand it over.
async function issuePassword(req, to, name, loginId) {
  const pw = genPassword();
  if (!mailer.configured()) return { pw, emailed: false };
  try { await mailer.sendPassword({ to, name, org: getSettings().orgName, loginId, password: pw, url: baseUrl(req) }); return { pw, emailed: true }; }
  catch (e) { console.error('mail', e.message); return null; }
}
// Admin adds a representative by email. Their login ID is their email. They must choose their own password at first sign-in.
app.post('/api/users', adminOnly, async (req, res) => {
  const name = str(req.body.name, 80), centre = str(req.body.centre, 60), email = str(req.body.email, 120).toLowerCase();
  if (!name || !centre || !EMAIL_RE.test(email)) return bad(res, 'Enter name, centre and a valid email address');
  if (db.prepare('SELECT 1 FROM users WHERE login_id=? OR email=?').get(email, email)) return bad(res, 'That email already has an account');
  const issued = await issuePassword(req, email, name, email);
  if (!issued) return bad(res, 'The password email could not be sent. Check the email settings and try again. Nobody was added.', 502);
  const n = db.prepare('SELECT COUNT(*) c FROM users').get().c;
  let code = (centre.replace(/[^A-Za-z]/g, '').slice(0, 2) || 'XX').toUpperCase() + String(n + 1).padStart(2, '0');
  while (db.prepare('SELECT 1 FROM users WHERE code=?').get(code)) code = code.slice(0, 2) + String(Math.floor(Math.random() * 900) + 100);
  db.prepare('INSERT INTO users(login_id,email,name,centre,code,role,pass_hash,must_change,created_at) VALUES(?,?,?,?,?,?,?,1,?)')
    .run(email, email, name, centre, code, 'rep', bcrypt.hashSync(issued.pw, 11), Date.now());
  audit(req.user.login_id, 'user-add', email);
  res.json({ ok: true, emailed: issued.emailed, tempPassword: issued.emailed ? undefined : issued.pw });
});
app.patch('/api/users/:id', adminOnly, async (req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(+req.params.id); if (!u) return bad(res, 'Not found', 404);
  if ('active' in req.body) {
    if (u.id === req.user.id) return bad(res, 'You cannot disable yourself');
    db.prepare('UPDATE users SET active=?, token_ver=token_ver+1 WHERE id=?').run(req.body.active ? 1 : 0, u.id);
    audit(req.user.login_id, req.body.active ? 'user-enable' : 'user-disable', u.login_id);
  }
  if (req.body.resetPassword) {
    if (u.id === req.user.id) return bad(res, 'To change your own password, use Settings > Change my password');
    // Email first: if it fails, the old password keeps working and nothing changes.
    const issued = await issuePassword(req, u.email || u.login_id, u.name, u.login_id);
    if (!issued) return bad(res, 'The password email could not be sent. The password was not changed.', 502);
    db.prepare('UPDATE users SET pass_hash=?, must_change=1, token_ver=token_ver+1 WHERE id=?').run(bcrypt.hashSync(issued.pw, 11), u.id);
    audit(req.user.login_id, 'user-password-reset', u.login_id);
    return res.json({ ok: true, emailed: issued.emailed, tempPassword: issued.emailed ? undefined : issued.pw });
  }
  res.json({ ok: true });
});
app.post('/api/handovers', adminOnly, (req, res) => {
  const amount = Math.round(Number(req.body.amount)), uid = +req.body.userId;
  if (!(amount > 0) || !db.prepare('SELECT 1 FROM users WHERE id=?').get(uid)) return bad(res, 'Enter a valid amount');
  db.prepare('INSERT INTO handovers(user_id,amount,note,by_name,created_at) VALUES(?,?,?,?,?)').run(uid, amount, str(req.body.note, 120), req.user.name, Date.now());
  audit(req.user.login_id, 'handover', `user ${uid} ${amount}`); res.json({ ok: true });
});

/* ----- donors, settings, broadcast ----- */
// Lets a representative auto-fill a returning donor (name + city only) and suggests known cities.
app.get('/api/donors/lookup', (req, res) => {
  const p = db.prepare('SELECT name, city, opt_in AS optIn FROM donors WHERE phone = ?').get(normPhone(req.query.phone, getSettings().cc));
  res.json(p ? { name: p.name, city: p.city, optIn: !!p.optIn } : null);
});
// Only an admin can record fresh consent after a donor has opted out. Audited.
app.post('/api/donors/:phone/opt-in', adminOnly, (req, res) => {
  const phone = normPhone(req.params.phone, getSettings().cc);
  const r = db.prepare('UPDATE donors SET opt_in = 1, updated_at = ? WHERE phone = ?').run(Date.now(), phone);
  if (!r.changes) return bad(res, 'Donor not found', 404);
  audit(req.user.login_id, 'donor-consent', phone); res.json({ ok: true });
});
app.get('/api/cities', (req, res) => res.json(db.prepare('SELECT city FROM donors GROUP BY city ORDER BY COUNT(*) DESC LIMIT 100').all().map(r => r.city)));
app.get('/api/donors', adminOnly, (req, res) => {
  res.json(db.prepare(`SELECT p.phone, p.name, p.city, p.opt_in AS optIn, COALESCE(SUM(CASE WHEN d.status='ok' THEN d.amount END),0) AS total
    FROM donors p LEFT JOIN donations d ON d.phone=p.phone GROUP BY p.phone ORDER BY total DESC`).all().map(r => ({ ...r, optIn: !!r.optIn })));
});
app.get('/api/settings', adminOnly, (req, res) => res.json({ ...getSettings(), whatsappApi: wa.configured(), broadcastApi: wa.broadcastConfigured(),
  webhookUrl: baseUrl(req) + '/webhook/whatsapp', webhookReady: !!(process.env.WHATSAPP_VERIFY_TOKEN && process.env.WHATSAPP_APP_SECRET) }));
// Sends the real thank-you template to one number so the admin can check the WhatsApp connection.
app.post('/api/whatsapp/test', adminOnly, async (req, res) => {
  if (!wa.configured()) return bad(res, 'WhatsApp API is not set up yet. See the README, section 3.');
  const phone = normPhone(req.body.phone, getSettings().cc);
  if (phone.length < 11 || phone.length > 15) return bad(res, 'Enter a valid mobile number');
  try { await wa.sendThanks(phone, { name: 'Test donor', amountText: rupees(100), type: 'Zakat', mode: 'UPI', receiptNo: 'TEST-0001', link: baseUrl(req) }); audit(req.user.login_id, 'whatsapp-test', phone); res.json({ ok: true }); }
  catch (e) { bad(res, e.message, 502); }
});
app.put('/api/settings', adminOnly, (req, res) => {
  const b = req.body, o = {};
  if ('orgName' in b) o.orgName = str(b.orgName, 80) || 'Your NGO Name';
  if ('regLine' in b) o.regLine = str(b.regLine, 160);
  if ('address' in b) o.address = str(b.address, 200);
  if ('cc' in b) o.cc = String(b.cc).replace(/\D/g, '').slice(0, 4) || '91';
  if ('tpl' in b) o.tpl = str(b.tpl, 500) || getSettings().tpl;
  setSettings(o); audit(req.user.login_id, 'settings'); res.json({ ok: true });
});

let broadcasting = false;
app.post('/api/broadcast', adminOnly, (req, res) => {
  if (!wa.broadcastConfigured()) return bad(res, 'WhatsApp broadcast template is not set up. Use the tap-to-send list instead.');
  if (broadcasting) return bad(res, 'A broadcast is already running');
  const message = str(req.body.message, 600).replace(/\s+/g, ' '); if (!message) return bad(res, 'Write a message');
  const where = ['p.opt_in = 1']; const args = [];
  if (req.body.city) { where.push('p.city = ?'); args.push(str(req.body.city, 60)); }
  if (TYPES.includes(req.body.type)) { where.push("EXISTS (SELECT 1 FROM donations d WHERE d.phone=p.phone AND d.type=? AND d.status='ok')"); args.push(req.body.type); }
  const list = db.prepare(`SELECT phone, name FROM donors p WHERE ${where.join(' AND ')}`).all(...args);
  broadcasting = true; audit(req.user.login_id, 'broadcast', `${list.length} donors`);
  (async () => { for (const p of list) { try { await wa.sendBroadcast(p.phone, p.name, message); } catch (e) { /* continue */ } await new Promise(r => setTimeout(r, 120)); } broadcasting = false; })();
  res.json({ queued: list.length });
});

/* ----- Excel export ----- */
async function sendXlsx(res, name, sheet, cols, rows) {
  const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet(sheet);
  ws.columns = cols.map(c => ({ header: c[0], key: c[1], width: c[2] || 16 }));
  ws.getRow(1).font = { bold: true }; ws.views = [{ state: 'frozen', ySplit: 1 }];
  rows.forEach(r => ws.addRow(r)); ws.autoFilter = { from: 'A1', to: String.fromCharCode(64 + cols.length) + '1' };
  res.set('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.set('Content-Disposition', `attachment; filename="${name}"`);
  await wb.xlsx.write(res); res.end();
}
app.get('/api/export/:kind', adminOnly, async (req, res) => {
  const k = req.params.kind, stamp = new Date().toISOString().slice(0, 10);
  if (k === 'donations') {
    const rows = db.prepare(`${DON_SELECT} ORDER BY d.created_at DESC`).all().map(d => ({ no: d.receipt_no, date: new Date(d.created_at), name: d.name, phone: '+' + d.phone, city: d.city, amount: d.amount, type: d.type, mode: d.mode, rep: d.rep_name, centre: d.centre, status: d.status === 'ok' ? 'OK' : 'Cancelled', wa: d.wa_status }));
    return sendXlsx(res, `donations-${stamp}.xlsx`, 'Donations', [['Receipt', 'no', 12], ['Date', 'date', 20], ['Donor', 'name', 24], ['Mobile', 'phone', 16], ['City', 'city', 16], ['Amount', 'amount', 12], ['Type', 'type', 12], ['Mode', 'mode', 14], ['Representative', 'rep', 20], ['Centre', 'centre', 16], ['Status', 'status', 12], ['WhatsApp', 'wa', 12]], rows);
  }
  if (k === 'donors') {
    const rows = db.prepare(`SELECT p.*, COALESCE(SUM(CASE WHEN d.status='ok' THEN d.amount END),0) total FROM donors p LEFT JOIN donations d ON d.phone=p.phone GROUP BY p.phone ORDER BY total DESC`).all().map(p => ({ name: p.name, phone: '+' + p.phone, city: p.city, opt: p.opt_in ? 'Yes' : 'No', total: p.total }));
    return sendXlsx(res, `donors-${stamp}.xlsx`, 'Donors', [['Name', 'name', 24], ['Mobile', 'phone', 16], ['City', 'city', 16], ['Agreed to messages', 'opt', 18], ['Total given', 'total', 14]], rows);
  }
  if (k === 'team') {
    const rows = db.prepare('SELECT * FROM users ORDER BY name').all().map(u => {
      const l = db.prepare("SELECT COUNT(*) n, COALESCE(SUM(amount),0) s, COALESCE(SUM(CASE WHEN type='Zakat' THEN amount END),0) z, COALESCE(SUM(CASE WHEN mode='Cash' THEN amount END),0) c FROM donations WHERE user_id=? AND status='ok'").get(u.id);
      const g = db.prepare('SELECT COALESCE(SUM(amount),0) s FROM handovers WHERE user_id=?').get(u.id).s;
      return { name: u.name, centre: u.centre, n: l.n, total: l.s, zakat: l.z, cash: l.c, handed: g, pending: l.c - g };
    });
    return sendXlsx(res, `representatives-${stamp}.xlsx`, 'Representatives', [['Representative', 'name', 22], ['Centre', 'centre', 18], ['Donations', 'n', 11], ['Total', 'total', 14], ['Zakat', 'zakat', 14], ['Cash collected', 'cash', 15], ['Cash handed over', 'handed', 16], ['Cash pending', 'pending', 14]], rows);
  }
  bad(res, 'Unknown export', 404);
});
app.get('/api/audit', adminOnly, (req, res) => res.json(db.prepare('SELECT * FROM audit ORDER BY id DESC LIMIT 200').all()));

/* ---------- static app ---------- */
app.use('/api', (req, res) => bad(res, 'Not found', 404));
app.use(express.static(path.join(__dirname, 'public'), { maxAge: 0, setHeaders: r => r.setHeader('Cache-Control', 'no-cache') }));
app.use((err, req, res, next) => { console.error(err); res.status(500).json({ error: 'Server error' }); });

if (require.main === module) app.listen(PORT, () => console.log(`Donation app running on http://localhost:${PORT}  (timezone ${process.env.TZ}, db ${dbFile})`));
module.exports = app;
