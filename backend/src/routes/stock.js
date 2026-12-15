// Expiry batches and break-bulk.
const express = require('express');
const { z } = require('zod');
const prisma = require('../lib/prisma');
const { requireAuth, requirePerm } = require('../middleware/auth');
const { allocate, settle, r3 } = require('../lib/batches');
const { dayKey } = require('../lib/reports');
const { httpError } = require('../lib/http');
const { notifyStockChange } = require('../lib/webhooks');
const { round2 } = require('../lib/pricing');

const router = express.Router();
router.use(requireAuth);

const wrap = (fn) => async (req, res) => {
  try {
    await fn(req, res);
  } catch (err) {
    if (!err.status) console.error(err);
    res.status(err.status || 500).json({ error: err.status ? err.message : 'Something went wrong' });
  }
};
const announce = (products) => notifyStockChange(products.filter((p) => p.sku).map((p) => ({ sku: p.sku, stock: p.stock })));

// GET /api/stock/expiry?days=60 — what is still on the shelf and expires soon.
router.get('/expiry', wrap(async (req, res) => {
  const days = Math.min(3650, Math.max(0, Number(req.query.days ?? 60) || 0));
  const limit = new Date();
  limit.setDate(limit.getDate() + days);
  const today = dayKey(new Date());
  const products = await prisma.product.findMany({ where: { batches: { some: {} } }, include: { batches: true } });
  const items = products.flatMap((p) =>
    allocate(p.stock, p.batches)
      .filter((b) => b.remaining > 0 && b.expiryDate <= dayKey(limit))
      .map((b) => ({ batchId: b.id, productId: p.id, name: p.name, unit: p.unit, code: b.code, expiryDate: b.expiryDate, remaining: b.remaining, expired: b.expiryDate < today }))
  );
  res.json(items.sort((a, b) => a.expiryDate.localeCompare(b.expiryDate)));
}));

const batchSchema = z.object({
  productId: z.number().int().positive(),
  expiryDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((d) => !Number.isNaN(Date.parse(d)), 'Invalid date'),
  quantity: z.number().positive().max(1_000_000),
  code: z.string().trim().max(40).optional(),
  // true = a new delivery (stock goes up); false = date stock already counted.
  addStock: z.boolean(),
});
router.post('/batches', requirePerm('inventory'), wrap(async (req, res) => {
  const p = batchSchema.safeParse(req.body);
  if (!p.success) throw httpError('Check the product, quantity and expiry date', 400);
  const { productId, expiryDate, quantity, code, addStock } = p.data;
  const product = await prisma.$transaction(async (tx) => {
    if (!(await tx.product.findUnique({ where: { id: productId } }))) throw httpError('Product not found', 404);
    const { product: before, batches } = await settle(tx, productId);
    if (!addStock) {
      const undated = r3(before.stock - batches.reduce((a, b) => a + b.remaining, 0));
      if (quantity > undated + 1e-9) throw httpError(`Only ${Math.max(0, undated)} in stock has no date yet`, 409);
    }
    await tx.batch.create({ data: { productId, expiryDate, quantity, code: code || null } });
    return addStock ? tx.product.update({ where: { id: productId }, data: { stock: { increment: quantity } } }) : before;
  });
  if (addStock) announce([product]);
  res.status(201).json({ ok: true, stock: product.stock });
}));

// Removes expired (or damaged) stock and books its cost as a loss.
router.post('/batches/:id/write-off', requirePerm('inventory'), wrap(async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) throw httpError('Invalid batch', 400);
  const product = await prisma.$transaction(async (tx) => {
    const row = await tx.batch.findUnique({ where: { id } });
    if (!row) throw httpError('Batch not found', 404);
    const { product: before, batches } = await settle(tx, row.productId);
    const batch = batches.find((b) => b.id === id);
    if (!batch) return before; // already sold out
    await tx.batch.delete({ where: { id } });
    const loss = round2(batch.remaining * before.purchasePrice);
    if (loss > 0) {
      await tx.expense.create({ data: { date: dayKey(new Date()), category: 'Stock written off', amount: loss, paidBy: 'STOCK', note: `${batch.remaining} x ${before.name} (exp ${batch.expiryDate})`, userName: req.user.name } });
    }
    return tx.product.update({ where: { id: before.id }, data: { stock: r3(before.stock - batch.remaining) } });
  });
  announce([product]);
  res.json({ ok: true, stock: product.stock });
}));

// GET /api/stock/bulk — every product that can be refilled from a bulk pack.
router.get('/bulk', wrap(async (req, res) => {
  const rows = await prisma.product.findMany({ where: { bulkParentId: { not: null } }, include: { bulkParent: true }, orderBy: { name: 'asc' } });
  res.json(rows.map((c) => ({ id: c.id, name: c.name, unit: c.unit, stock: c.stock, unitsPerParent: c.unitsPerParent, parent: { id: c.bulkParent.id, name: c.bulkParent.name, unit: c.bulkParent.unit, stock: c.bulkParent.stock } })));
}));

router.post('/convert', requirePerm('inventory'), wrap(async (req, res) => {
  const p = z.object({ childId: z.number().int().positive(), packs: z.number().positive().max(100_000) }).safeParse(req.body);
  if (!p.success) throw httpError('Enter how many packs to open', 400);
  const { childId, packs } = p.data;
  const out = await prisma.$transaction(async (tx) => {
    const link = await tx.product.findUnique({ where: { id: childId } });
    if (!link?.bulkParentId || !link.unitsPerParent) throw httpError('This product is not linked to a bulk pack', 409);
    const source = await settle(tx, link.bulkParentId);
    const target = await settle(tx, childId);
    const parent = source.product;
    const child = target.product;
    if (parent.stock + 1e-9 < packs) throw httpError(`Only ${parent.stock} of "${parent.name}" in stock`, 409);
    const units = r3(packs * child.unitsPerParent);

    // Expiry dates travel with the goods: the earliest packs are the ones opened.
    let left = packs;
    for (const b of source.batches) {
      const take = r3(Math.min(left, b.remaining));
      if (take <= 0) break;
      left = r3(left - take);
      await tx.batch.create({ data: { productId: childId, expiryDate: b.expiryDate, quantity: r3(take * child.unitsPerParent), code: b.code } });
      if (take >= b.remaining) await tx.batch.delete({ where: { id: b.id } });
      else await tx.batch.update({ where: { id: b.id }, data: { quantity: r3(b.remaining - take) } });
    }

    // Cost per small unit, averaged with what is already on the shelf.
    const held = Math.max(0, child.stock);
    const cost = round2((held * child.purchasePrice + packs * parent.purchasePrice) / (held + units));
    const newParent = await tx.product.update({ where: { id: parent.id }, data: { stock: r3(parent.stock - packs) } });
    const newChild = await tx.product.update({ where: { id: childId }, data: { stock: r3(child.stock + units), purchasePrice: cost } });
    await tx.stockConversion.create({ data: { parentId: parent.id, childId, parentQuantity: packs, childQuantity: units, userName: req.user.name } });
    return { parent: newParent, child: newChild, units };
  });
  announce([out.parent, out.child]);
  res.json({ units: out.units, parentStock: out.parent.stock, childStock: out.child.stock });
}));

module.exports = router;
