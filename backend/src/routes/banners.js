// Timed customer-display banners ("Happy hour 5-7pm", "Black Friday").
const express = require('express');
const { z } = require('zod');
const prisma = require('../lib/prisma');
const { requireAuth, requireAdmin } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

const THEMES = ['classic', 'glass', 'glass-sunset', 'glass-pearl', 'glass-brand', 'glass-festive', 'glass-blackfriday'];
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const schema = z.object({
  title: z.string().trim().min(1).max(80),
  subtitle: z.string().trim().max(160).nullable().optional(),
  startTime: time.default('00:00'),
  endTime: time.default('23:59'),
  days: z.string().regex(/^[0-6]{1,7}$/).default('0123456'),
  startDate: date.nullable().optional(),
  endDate: date.nullable().optional(),
  theme: z.enum(THEMES).nullable().optional(),
  active: z.boolean().default(true),
});

const clean = (d) => ({ ...d, days: [...new Set(d.days)].sort().join(''), subtitle: d.subtitle || null, startDate: d.startDate || null, endDate: d.endDate || null, theme: d.theme || null });

router.get('/', async (_req, res) => {
  res.json(await prisma.displayBanner.findMany({ orderBy: { id: 'desc' } }));
});

router.post('/', requireAdmin, async (req, res) => {
  const p = schema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid banner', details: p.error.flatten() });
  res.status(201).json(await prisma.displayBanner.create({ data: clean(p.data) }));
});

router.put('/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  const p = schema.partial().safeParse(req.body);
  if (!Number.isInteger(id) || !p.success) return res.status(400).json({ error: 'Invalid banner' });
  const data = { ...p.data };
  if (data.days) data.days = [...new Set(data.days)].sort().join('');
  try {
    res.json(await prisma.displayBanner.update({ where: { id }, data }));
  } catch {
    res.status(404).json({ error: 'Banner not found' });
  }
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });
  await prisma.displayBanner.deleteMany({ where: { id } });
  res.status(204).end();
});

module.exports = router;
