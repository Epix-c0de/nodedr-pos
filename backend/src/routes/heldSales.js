// Held (parked) sales — a cashier parks a cart, serves another customer,
// then resumes it. Each held bill belongs to the user who parked it.
// Cart payload is an opaque JSON blob: the client owns its shape.
const express = require('express');
const { z } = require('zod');
const prisma = require('../lib/prisma');
const { requireAuth } = require('../middleware/auth');
const { httpError } = require('../lib/http');

const router = express.Router();
router.use(requireAuth);

const holdSchema = z.object({
  cart: z.string().min(2).max(64_000), // JSON string
  holdName: z.string().trim().max(80).optional().or(z.literal('')),
});

// POST /api/held-sales — park the current cart.
router.post('/', async (req, res) => {
  const p = holdSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid input' });
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000); // auto-expire after 24 h
  const held = await prisma.heldSale.create({
    data: {
      userId: req.user.id,
      cart: p.data.cart,
      holdName: p.data.holdName || null,
      expiresAt,
    },
  });
  res.status(201).json(held);
});

// GET /api/held-sales — list this cashier's held bills, freshest first.
// Expired ones are cleaned up here rather than by a background job, so
// no scheduler is needed.
router.get('/', async (req, res) => {
  // Clean up expired entries for this user silently before returning.
  await prisma.heldSale.deleteMany({
    where: { userId: req.user.id, expiresAt: { lt: new Date() } },
  });
  const held = await prisma.heldSale.findMany({
    where: { userId: req.user.id },
    orderBy: { createdAt: 'desc' },
    // Return cart so the client can preview the first few items.
    select: { id: true, holdName: true, createdAt: true, cart: true },
  });
  res.json(held);
});

// DELETE /api/held-sales/:id — discard a held bill.
router.delete('/:id', async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id)) return res.status(400).json({ error: 'Invalid id' });
  const existing = await prisma.heldSale.findUnique({ where: { id } });
  if (!existing) return res.status(404).json({ error: 'Held bill not found' });
  if (existing.userId !== req.user.id) return res.status(403).json({ error: 'Not your held bill' });
  await prisma.heldSale.delete({ where: { id } });
  res.status(204).end();
});

module.exports = router;
