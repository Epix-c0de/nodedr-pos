// Daily backup: a consistent copy of the SQLite database (taken online, so the
// till keeps selling) plus the other files in data/ (photos, signatures and the
// secret keys a restore needs), packed into one .tar.gz.
const fs = require('fs');
const path = require('path');
const { execFile } = require('child_process');
const { promisify } = require('util');
const Database = require('better-sqlite3');
const prisma = require('./prisma');
const { getSettings } = require('./settings');

const run = promisify(execFile);
const DATA_DIR = path.join(__dirname, '..', '..', 'data');
const NAME_RE = /^nodedr-backup-\d{8}-\d{9}\.tar\.gz$/;

const backupDir = () => path.resolve(process.env.BACKUP_DIR || path.join(DATA_DIR, 'backups'));
const dbPath = () => path.resolve((process.env.DATABASE_URL || 'file:./data/pos.db').replace(/^file:/, ''));

let lastError = null;
let running = null;

function listBackups() {
  let names = [];
  try {
    names = fs.readdirSync(backupDir()).filter((n) => NAME_RE.test(n));
  } catch {
    return [];
  }
  return names.sort().reverse().map((name) => ({ name, size: fs.statSync(path.join(backupDir(), name)).size }));
}

function stamp(d = new Date()) {
  const p = (n, w = 2) => String(n).padStart(w, '0');
  return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}${p(d.getMilliseconds(), 3)}`;
}

async function build(keep) {
  const dir = backupDir();
  fs.mkdirSync(dir, { recursive: true });
  const staging = fs.mkdtempSync(path.join(dir, '.staging-'));
  const name = `nodedr-backup-${stamp()}.tar.gz`;
  try {
    const db = new Database(dbPath(), { readonly: true });
    try {
      await db.backup(path.join(staging, 'pos.db'));
    } finally {
      db.close();
    }
    const skip = (file) => file === dir || file === dbPath() || /\.db(-wal|-shm|-journal)?($|\.)/.test(path.basename(file));
    if (fs.existsSync(DATA_DIR)) {
      for (const entry of fs.readdirSync(DATA_DIR)) {
        const from = path.join(DATA_DIR, entry);
        if (!skip(from)) fs.cpSync(from, path.join(staging, 'files', entry), { recursive: true, filter: (f) => !skip(f) });
      }
    }
    const tmp = path.join(dir, `.${name}.part`);
    // Relative names: GNU tar reads "C:\..." on Windows as a remote host.
    await run('tar', ['-czf', path.relative(staging, tmp), '.'], { cwd: staging });
    fs.chmodSync(tmp, 0o600);
    fs.renameSync(tmp, path.join(dir, name));
  } finally {
    fs.rmSync(staging, { recursive: true, force: true });
  }
  for (const old of listBackups().slice(Math.max(1, keep))) fs.rmSync(path.join(dir, old.name), { force: true });
  return name;
}

// One backup at a time; a second request joins the one in progress.
function createBackup() {
  running ??= (async () => {
    try {
      const shop = await getSettings();
      const name = await build(shop?.backupKeep ?? 14);
      if (shop) await prisma.shopSettings.update({ where: { id: shop.id }, data: { backupLastAt: new Date() } });
      lastError = null;
      return name;
    } catch (err) {
      lastError = err.message;
      throw err;
    } finally {
      running = null;
    }
  })();
  return running;
}

async function backupIfDue() {
  try {
    const shop = await getSettings();
    if (!shop?.backupEnabled) return;
    // Under 24 h so a shop that opens at the same time each day still gets one.
    if (shop.backupLastAt && Date.now() - shop.backupLastAt.getTime() < 20 * 3600 * 1000) return;
    await createBackup();
  } catch (err) {
    console.error('backup failed:', err.message);
  }
}

function startBackups() {
  setTimeout(backupIfDue, 60 * 1000).unref();
  setInterval(backupIfDue, 30 * 60 * 1000).unref();
}

module.exports = { createBackup, backupIfDue, startBackups, listBackups, backupDir, dbPath, NAME_RE, DATA_DIR, getLastError: () => lastError };
