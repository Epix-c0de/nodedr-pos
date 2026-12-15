// Restores a backup made by the POS. STOP the backend first.
//   node scripts/restore.js <nodedr-backup-....tar.gz>
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const Database = require('better-sqlite3');
const { dbPath, DATA_DIR } = require('../src/lib/backup');

const file = process.argv[2];
if (!file || !fs.existsSync(file)) {
  console.error('Usage: node scripts/restore.js <backup.tar.gz>');
  process.exit(1);
}
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'nodedr-restore-'));
try {
  fs.copyFileSync(file, path.join(tmp, 'backup.tar.gz'));
  fs.mkdirSync(path.join(tmp, 'out'));
  execFileSync('tar', ['-xzf', '../backup.tar.gz'], { cwd: path.join(tmp, 'out') });
  const source = path.join(tmp, 'out', 'pos.db');
  const check = new Database(source, { readonly: true });
  const result = check.pragma('integrity_check', { simple: true });
  check.close();
  if (result !== 'ok') throw new Error(`The database in this backup is damaged: ${result}`);

  const target = dbPath();
  fs.mkdirSync(path.dirname(target), { recursive: true });
  if (fs.existsSync(target)) {
    const kept = `${target}.before-restore-${Date.now()}`;
    const current = new Database(target);
    current.pragma('wal_checkpoint(TRUNCATE)'); // fold recent sales into the file we keep
    current.close();
    fs.copyFileSync(target, kept);
    console.log(`Current database kept as ${kept}`);
  }
  for (const suffix of ['-wal', '-shm']) fs.rmSync(target + suffix, { force: true });
  fs.copyFileSync(source, target);
  const files = path.join(tmp, 'out', 'files');
  if (fs.existsSync(files)) fs.cpSync(files, DATA_DIR, { recursive: true, force: true });
  console.log('Restore complete. Start the POS again.');
} finally {
  fs.rmSync(tmp, { recursive: true, force: true });
}
