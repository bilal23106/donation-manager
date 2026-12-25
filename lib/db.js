'use strict';
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const file = process.env.DB_PATH || path.join(__dirname, '..', 'data', 'donations.db');
fs.mkdirSync(path.dirname(file), { recursive: true });

const db = new Database(file);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  login_id TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  centre TEXT NOT NULL,
  code TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','rep')),
  pass_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1,
  next_no INTEGER NOT NULL DEFAULT 1,
  token_ver INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS donors (
  phone TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  opt_in INTEGER NOT NULL DEFAULT 1,
  created_at INTEGER NOT NULL,
  updated_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS donations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  receipt_no TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL REFERENCES donors(phone),
  name TEXT NOT NULL,
  city TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount > 0),
  type TEXT NOT NULL,
  mode TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  user_id INTEGER NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'ok',
  cancel_reason TEXT,
  cancelled_by TEXT,
  cancelled_at INTEGER,
  wa_status TEXT NOT NULL DEFAULT 'none',
  wa_error TEXT,
  wa_msg_id TEXT,
  client_ref TEXT UNIQUE,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_don_user ON donations(user_id, created_at);
CREATE INDEX IF NOT EXISTS idx_don_time ON donations(created_at);
CREATE INDEX IF NOT EXISTS idx_don_phone ON donations(phone);
CREATE TABLE IF NOT EXISTS handovers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  amount INTEGER NOT NULL CHECK (amount > 0),
  note TEXT NOT NULL DEFAULT '',
  by_name TEXT NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS revoked_sessions (sid TEXT PRIMARY KEY, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at INTEGER NOT NULL,
  actor TEXT NOT NULL,
  action TEXT NOT NULL,
  detail TEXT NOT NULL DEFAULT ''
);
`);

// small migration for databases created by an earlier version
const cols = db.prepare("PRAGMA table_info(donations)").all().map(c => c.name);
if (!cols.includes('wa_msg_id')) db.exec('ALTER TABLE donations ADD COLUMN wa_msg_id TEXT');
db.exec('CREATE INDEX IF NOT EXISTS idx_don_wamsg ON donations(wa_msg_id)');

// representatives: email (their login) and must_change (must choose their own password at next sign-in)
const ucols = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
if (!ucols.includes('email')) db.exec('ALTER TABLE users ADD COLUMN email TEXT');
if (!ucols.includes('must_change')) db.exec('ALTER TABLE users ADD COLUMN must_change INTEGER NOT NULL DEFAULT 0');
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email ON users(email)');

const DEFAULT_SETTINGS = {
  orgName: 'Allama Abul Hasan Ali Nadwi Educational and Welfare Foundation',
  regLine: '',
  address: '',
  cc: '91',
  tpl: 'JazakAllah Khair, {name}. We have received your {type} of {amount} via {mode} (Receipt No. {receipt}). May Allah accept it. We hope you will keep supporting our educational work. — {org}'
};

function getSettings() {
  const out = { ...DEFAULT_SETTINGS };
  for (const r of db.prepare('SELECT key, value FROM settings').all()) out[r.key] = r.value;
  return out;
}
function setSettings(obj) {
  const st = db.prepare('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value');
  db.transaction(() => { for (const k of Object.keys(DEFAULT_SETTINGS)) if (k in obj) st.run(k, String(obj[k])); })();
}
function audit(actor, action, detail = '') {
  db.prepare('INSERT INTO audit(at,actor,action,detail) VALUES(?,?,?,?)').run(Date.now(), actor, action, String(detail).slice(0, 500));
}

module.exports = { db, getSettings, setSettings, audit, DEFAULT_SETTINGS, file };
