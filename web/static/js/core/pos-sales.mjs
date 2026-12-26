export const SALES_STORAGE_KEY = 'mk-pos.main-preserved.sales';
const fail = (reason) => ({ ok: false, reason, error: reason });
export function validateQuantity(quantity, unit) { if (!Number.isFinite(quantity) || quantity <= 0) return fail('invalid-quantity'); if (['unit', 'pcs'].includes(String(unit).toLowerCase()) && !Number.isInteger(quantity)) return fail('fractional-unit'); return { ok: true, quantity }; }
export function calculateSubtotal(quantity, unitPrice) { return Math.round(quantity * unitPrice); }
export function buildNota(sale) { return JSON.parse(JSON.stringify({ transactionId: sale.id, outlet: sale.outlet, cashierId: sale.cashierId, customer: sale.customer, createdAt: sale.createdAt, method: sale.method, total: sale.total, lines: sale.lines })); }
export function allocateFIFO(records, quantity, outlet) { if (!Number.isFinite(quantity) || quantity <= 0) return []; const eligible = records.filter((v) => v.outlet === outlet && v.unit === 'kg' && Number(v.availableQuantity) > 0 && (!v.allocationState || ['unallocated', 'partially-sold'].includes(v.allocationState))).sort((a, b) => String(a.receivedAt || '').localeCompare(String(b.receivedAt || ''))); const result = []; let remaining = quantity; for (const record of eligible) { if (remaining <= 0) break; const allocated = Math.min(remaining, Number(record.availableQuantity)); result.push({ pricingId: record.id, quantity: allocated }); remaining -= allocated; } return remaining > 0 ? [] : result; }
export function buildCatalog(source = {}) { const outlet = source.outlet; return (source.prices || []).filter((p) => p.active !== false && p.outlet === outlet && Number(p.availableQuantity ?? p.available ?? 0) > 0).map((p) => ({ id: p.id || p.receiptId, kind: p.kind || 'regular', name: p.itemName || p.name, category: p.category || '', condition: p.condition || '', unit: p.unit || 'unit', price: Number(p.amount ?? p.price), available: Number(p.availableQuantity ?? p.available ?? 0), priceId: p.id, priceSource: p.receiptId || p.sourceReceiptId, sourceReceiptId: p.receiptId || p.sourceReceiptId, assetNumber: p.assetNumber || null, outlet })); }
function parse(storage) { try { const raw = storage?.getItem(SALES_STORAGE_KEY); if (!raw) return { ok: true, data: { version: 1, sales: [] } }; const data = JSON.parse(raw); return data?.version === 1 && Array.isArray(data.sales) ? { ok: true, data } : fail('malformed-sales'); } catch { return fail('storage-unavailable'); } }
export function listSellablePricing(storage, outlet) { try { const raw = storage?.getItem('mk-pos.main-preserved.pricing'); if (!raw) return []; const data = JSON.parse(raw); if (data?.version !== 1 || !Array.isArray(data.prices)) return []; return data.prices.filter((p) => p.outlet === outlet && p.active !== false && Number(p.availableQuantity ?? 0) > 0); } catch { return []; } }
export function saveSale(storage, sale) {
  if (!sale?.id || !['MK2', 'MK5'].includes(sale.outlet) || !Array.isArray(sale.lines) || !sale.lines.length) return fail('invalid-sale');
  const parsed = parse(storage); if (!parsed.ok) return parsed;
  const existing = parsed.data.sales.find((value) => value.id === sale.id); if (existing) return { ok: true, duplicate: true, sale: existing };
  const pricingRaw = storage?.getItem('mk-pos.main-preserved.pricing'); let pricingData = null; let expectedTotal = 0;
  if (pricingRaw) {
    try {
      pricingData = JSON.parse(pricingRaw); if (pricingData?.version !== 1 || !Array.isArray(pricingData.prices)) return fail('malformed-pricing');
      const nextPrices = pricingData.prices.map((price) => ({ ...price })); const snapshotLines = sale.lines.map((line) => ({ ...line }));
      for (const line of snapshotLines) {
        const anchor = nextPrices.find((value) => value.id === (line.priceId || line.itemId) && value.outlet === sale.outlet);
        if (!anchor) return fail('product-unavailable');
        const valid = validateQuantity(Number(line.quantity), line.unit || anchor.unit); if (!valid.ok) return valid;
        const currentPrice = Number(anchor.amount ?? anchor.price); if (!Number.isFinite(Number(line.unitPrice)) || Number(line.unitPrice) !== currentPrice) return fail('stale-price');
        line.subtotal = calculateSubtotal(Number(line.quantity), currentPrice); expectedTotal += line.subtotal;
        if (String(line.unit).toLowerCase() === 'kg') {
          const records = nextPrices.filter((value) => value.outlet === sale.outlet && value.unit === 'kg' && value.itemName === anchor.itemName && value.category === anchor.category && value.condition === anchor.condition && Number(value.amount ?? value.price) === Number(anchor.amount ?? anchor.price));
          const allocations = allocateFIFO(records, line.quantity, sale.outlet); if (!allocations.length) return fail('overselling');
          line.sourceAllocations = allocations;
          for (const allocation of allocations) { const price = nextPrices.find((value) => value.id === allocation.pricingId); if (!price || (price.allocationState && !['unallocated', 'partially-sold'].includes(price.allocationState))) return fail('allocation-unknown'); price.availableQuantity -= allocation.quantity; price.allocationState = price.availableQuantity > 0 ? 'partially-sold' : 'sold'; }
        } else {
          if (anchor.allocationState && !['unallocated', 'partially-sold'].includes(anchor.allocationState)) return fail('allocation-unknown'); if (Number(anchor.availableQuantity ?? 0) < line.quantity) return fail('overselling'); anchor.availableQuantity -= line.quantity; anchor.allocationState = anchor.availableQuantity > 0 ? 'partially-sold' : 'sold'; line.sourceAllocations = [{ pricingId: anchor.id, quantity: line.quantity }];
        }
      }
      sale = { ...sale, lines: snapshotLines }; pricingData = { ...pricingData, prices: nextPrices };
    } catch { return fail('malformed-pricing'); }
  }
  if (pricingRaw && Number(sale.total) !== expectedTotal) return fail('total-mismatch');
  const snapshot = JSON.parse(JSON.stringify({ ...sale, paymentStatus: sale.paymentStatus || (sale.method === 'Tunai' ? 'verified' : 'pending'), createdAt: sale.createdAt || new Date().toISOString() })); const previousSales = storage.getItem(SALES_STORAGE_KEY);
  try { storage.setItem(SALES_STORAGE_KEY, JSON.stringify({ ...parsed.data, sales: [...parsed.data.sales, snapshot] })); if (pricingData) storage.setItem('mk-pos.main-preserved.pricing', JSON.stringify(pricingData)); return { ok: true, sale: snapshot }; }
  catch { try { if (previousSales === null) storage.removeItem?.(SALES_STORAGE_KEY); else storage.setItem(SALES_STORAGE_KEY, previousSales); if (pricingRaw === null) storage.removeItem?.('mk-pos.main-preserved.pricing'); else storage.setItem('mk-pos.main-preserved.pricing', pricingRaw); } catch {} return fail('write-failed'); }
}
export function refreshCartPrices(cart, source) { const current = buildCatalog(source); const changed = []; const issues = []; const next = cart.map((line) => { const item = current.find((value) => value.id === line.priceId || value.id === line.itemId); if (!item) { issues.push({ itemId: line.itemId, reason: 'unavailable' }); return line; } if (item.price !== line.unitPrice) changed.push({ name: line.name, oldPrice: line.unitPrice, newPrice: item.price }); return { ...line, unitPrice: item.price, subtotal: calculateSubtotal(line.quantity, item.price) }; }); return { cart: next, changed, issues }; }
