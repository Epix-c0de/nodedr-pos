// Running costs, and what is left of each day's sales after them.
const express = require('express');
const { z } = require('zod');
const prisma = require('../lib/prisma');
const { requireAuth, requireAdmin, requirePerm } = require('../middleware/auth');
const { parseRange, dayKey } = require('../lib/reports');
const { round2 } = require('../lib/pricing');

const router = express.Router();
router.use(requireAuth, requirePerm('reports'));

const schema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  category: z.string().trim().min(1).max(60),
  amount: z.number().positive().max(100_000_000),
  note: z.string().trim().max(200).optional(),
  paidBy: z.enum(['CASH', 'MPESA', 'BANK']).default('CASH'),
});

// GET /api/expenses?from=&to= — expenses plus a day-by-day profit table.
router.get('/', async (req, res) => {
  let range;
  try {
    range = parseRange(req.query.from, req.query.to, 30);
  } catch (err) {
    return res.status(err.status || 400).json({ error: err.message });
  }
  const { start, end } = range;
  const days = new Map();
  for (let d = new Date(start); d < end; d.setDate(d.getDate() + 1)) days.set(dayKey(d), { date: dayKey(d), sales: 0, grossProfit: 0, expenses: 0, netProfit: 0 });

  const between = { createdAt: { gte: start, lt: end } };
  const [expenses, invoices, returns] = await Promise.all([
    prisma.expense.findMany({ where: { date: { gte: dayKey(start), lte: dayKey(new Date(end.getTime() - 1)) } }, orderBy: [{ date: 'desc' }, { id: 'desc' }] }),
    prisma.invoice.findMany({ where: between, include: { items: true } }),
    prisma.return.findMany({ where: between, include: { items: { include: { invoiceItem: true } } } }),
  ]);
  for (const inv of invoices) {
    const day = days.get(dayKey(inv.createdAt));
    if (!day) continue;
    day.sales += inv.totalAmount;
    day.grossProfit += inv.items.reduce((a, it) => a + it.total - it.taxAmount - it.costPrice * it.quantity, 0) - inv.loyaltyDiscount;
  }
  // Goods brought back undo their sale: less money kept, but the stock is back.
  for (const r of returns) {
    const day = days.get(dayKey(r.createdAt));
    if (!day) continue;
    for (const ri of r.items) {
      const it = ri.invoiceItem;
      const exTax = it.total > 0 ? 1 - it.taxAmount / it.total : 1;
      day.sales -= ri.refundAmount;
      day.grossProfit -= ri.refundAmount * exTax - it.costPrice * ri.quantity;
    }
  }
  for (const e of expenses) {
    const day = days.get(e.date);
    if (day) day.expenses += e.amount;
  }
  const daily = [...days.values()].reverse().map((d) => ({ date: d.date, sales: round2(d.sales), grossProfit: round2(d.grossProfit), expenses: round2(d.expenses), netProfit: round2(d.grossProfit - d.expenses) }));
  const totals = daily.reduce((t, d) => ({ sales: round2(t.sales + d.sales), grossProfit: round2(t.grossProfit + d.grossProfit), expenses: round2(t.expenses + d.expenses), netProfit: round2(t.netProfit + d.netProfit) }), { sales: 0, grossProfit: 0, expenses: 0, netProfit: 0 });
  res.json({ from: dayKey(start), to: dayKey(new Date(end.getTime() - 1)), totals, daily, expenses });
});

router.post('/', async (req, res) => {
  const p = schema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Enter a category and an amount' });
  const row = await prisma.expense.create({ data: { ...p.data, date: p.data.date || dayKey(new Date()), note: p.data.note || null, userName: req.user.name } });
  res.status(201).json(row);
});

router.delete('/:id', requireAdmin, async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });
  await prisma.expense.deleteMany({ where: { id } });
  res.status(204).end();
});

module.exports = router;
