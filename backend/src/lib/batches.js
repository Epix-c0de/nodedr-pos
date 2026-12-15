// Expiry tracking. Product.stock stays the single source of truth; a batch only
// records "this many arrived with this expiry date". Shops sell the earliest
// expiry first, so what is still on the shelf is the latest-expiring stock:
// hand the current stock out to batches from the latest expiry backwards.
// Nothing has to hook into sales, returns or stock edits, so it cannot drift.
const r3 = (n) => Math.round(n * 1000) / 1000;

// -> batches (earliest expiry first) each with `remaining`.
function allocate(stock, batches) {
  let left = Math.max(0, stock);
  return [...batches]
    .sort((a, b) => b.expiryDate.localeCompare(a.expiryDate) || b.id - a.id)
    .map((batch) => {
      const remaining = r3(Math.min(batch.quantity, left));
      left = r3(left - remaining);
      return { ...batch, remaining };
    })
    .reverse();
}

// Writes what is left back into the batches and drops the sold-out ones. Done
// before anything adds or removes a batch, so old history cannot resurface.
async function settle(tx, productId) {
  const product = await tx.product.findUnique({ where: { id: productId }, include: { batches: true } });
  const batches = allocate(product.stock, product.batches);
  for (const b of batches) {
    if (b.remaining <= 0) await tx.batch.delete({ where: { id: b.id } });
    else if (b.remaining !== b.quantity) await tx.batch.update({ where: { id: b.id }, data: { quantity: b.remaining } });
  }
  return { product, batches: batches.filter((b) => b.remaining > 0) };
}

module.exports = { allocate, settle, r3 };
