'use strict';
// Safe online backup of the SQLite database.  Usage: node scripts/backup.js [folder]
// Run it daily from cron and copy the file somewhere else (Google Drive, another server, your laptop).
const fs = require('fs'), path = require('path');
const { db } = require('../lib/db');
const dir = process.argv[2] || path.join(__dirname, '..', 'backups');
fs.mkdirSync(dir, { recursive: true });
const out = path.join(dir, `donations-${new Date().toISOString().replace(/[:.]/g, '-')}.db`);
db.backup(out).then(() => {
  console.log('Backup written:', out);
  const old = fs.readdirSync(dir).filter(f => f.endsWith('.db')).sort().slice(0, -30);   // keep the newest 30
  old.forEach(f => fs.unlinkSync(path.join(dir, f)));
  process.exit(0);
}).catch(e => { console.error('Backup failed:', e.message); process.exit(1); });
