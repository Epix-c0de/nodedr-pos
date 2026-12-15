const express = require('express');
const path = require('path');
const { z } = require('zod');
const prisma = require('../lib/prisma');
const { requireAuth, requireAdmin, requirePasswordConfirm } = require('../middleware/auth');
const { getSettings } = require('../lib/settings');
const backup = require('../lib/backup');

const router = express.Router();
router.use(requireAuth, requireAdmin);

router.get('/', async (req, res) => {
  const shop = await getSettings();
  res.json({
    enabled: shop?.backupEnabled ?? true,
    keep: shop?.backupKeep ?? 14,
    lastAt: shop?.backupLastAt ?? null,
    folder: backup.backupDir(),
    lastError: backup.getLastError(),
    files: backup.listBackups(),
  });
});

router.put('/', async (req, res) => {
  const parsed = z.object({ enabled: z.boolean(), keep: z.number().int().min(1).max(365) }).safeParse(req.body);
  const shop = await getSettings();
  if (!parsed.success || !shop) return res.status(400).json({ error: 'Invalid input' });
  await prisma.shopSettings.update({ where: { id: shop.id }, data: { backupEnabled: parsed.data.enabled, backupKeep: parsed.data.keep } });
  res.json({ ok: true });
});

router.post('/run', async (req, res) => {
  try {
    res.status(201).json({ name: await backup.createBackup() });
  } catch (err) {
    console.error('backup failed', err);
    res.status(500).json({ error: `Backup failed: ${err.message}` });
  }
});

// The file holds every record and the server's secret keys, so ask again.
router.post('/download', requirePasswordConfirm, (req, res) => {
  const name = String(req.body?.name || '');
  if (!backup.NAME_RE.test(name) || !backup.listBackups().some((f) => f.name === name)) return res.status(404).json({ error: 'Not found' });
  res.download(path.join(backup.backupDir(), name), name, { dotfiles: 'allow' });
});

module.exports = router;
