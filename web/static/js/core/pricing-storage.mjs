import { getIdentity } from './mock-auth.mjs';
import { getReceiptEligibility, listReceipts } from './receipt-storage.mjs';
export const PRICING_STORAGE_KEY = 'mk-pos.main-preserved.pricing';
const fail = (reason, error = reason) => ({ ok: false, reason, error });
const actor = (identity) => { const resolved = getIdentity({ identityId: identity?.id }); return resolved && identity?.outlet === resolved.outlet && ['MK2', 'MK5'].includes(resolved.outlet) && resolved.permissions.some((p) => p === `pricing.${resolved.outlet.toLowerCase()}.set` || p === 'pricing.manage') ? resolved : null; };
export function allocationTotals(prices, receiptId, approvedQuantity) { const pricedQuantity = prices.filter((p) => p.receiptId === receiptId).reduce((sum, p) => sum + p.quantity, 0); return { pricedQuantity, unpricedQuantity: Math.max(0, approvedQuantity - pricedQuantity) }; }
export function groupPricingLines(lines) {
  const groups = new Map();
  lines.forEach((line, index) => {
    if (String(line.unit).toLowerCase() !== 'kg') {
      groups.set(`${line.receiptId}|${line.sourceItemId}|${line.lineId || index}`, { ...line });
      return;
    }
    const key = [line.receiptId, line.sourceItemId, line.unit, line.condition || '', line.amount].join('|');
    const current = groups.get(key);
    groups.set(key, current ? { ...current, quantity: current.quantity + line.quantity } : { ...line });
  });
  return [...groups.values()];
}
function parse(storage) { try { const raw = storage?.getItem(PRICING_STORAGE_KEY); if (!raw) return { ok: true, data: { version: 1, prices: [], history: [] } }; const data = JSON.parse(raw); return data?.version === 1 && Array.isArray(data.prices) && Array.isArray(data.history) ? { ok: true, data } : fail('malformed-storage'); } catch { return fail('malformed-storage'); } }
function write(storage, data) { try { storage.setItem(PRICING_STORAGE_KEY, JSON.stringify(data)); return { ok: true }; } catch { return fail('write-failed'); } }
export function listPricingQueue(storage, identity) { const a = actor(identity); if (!a) return fail('unauthorized'); const receipts = listReceipts(storage, a); if (!receipts.ok) return receipts; const prices = parse(storage); if (!prices.ok) return prices; const items = receipts.receipts.flatMap((receipt) => { const eligibility = getReceiptEligibility(storage, a, receipt.receiptId); if (!eligibility.ok || !eligibility.eligible) return []; const totals = allocationTotals(prices.data.prices, receipt.receiptId, receipt.approvedQuantity); return [{ receiptId: receipt.receiptId, sourceDocumentId: receipt.sourceDocumentId, sourceItemId: receipt.sourceItemId, outlet: a.outlet, itemName: receipt.itemName, category: receipt.category, unit: receipt.unit, masterItemId: receipt.masterItemId || null, approvedQuantity: receipt.approvedQuantity, ...totals, condition: receipt.condition || null }]; }); return { ok: true, items }; }
export function setPrice(storage, identity, receiptId, amount, quantity, metadata = {}) { const a = actor(identity); if (!a) return fail('unauthorized'); if (!Number.isFinite(amount) || amount <= 0 || !Number.isFinite(quantity) || quantity <= 0) return fail('invalid-price'); const queue = listPricingQueue(storage, a); if (!queue.ok) return queue; const item = queue.items.find((v) => v.receiptId === receiptId); if (!item || quantity > item.unpricedQuantity) return fail('invalid-quantity'); const parsed = parse(storage); if (!parsed.ok) return parsed; if (parsed.data.prices.some((p) => p.receiptId === receiptId && p.quantity + quantity > item.approvedQuantity)) return fail('duplicate-allocation'); const entry = { id: metadata.id || `price-${receiptId}-${Date.now()}`, receiptId, sourceDocumentId: item.sourceDocumentId, sourceItemId: item.sourceItemId, outlet: a.outlet, itemName: item.itemName, category: item.category, unit: item.unit, masterItemId: metadata.masterItemId || item.masterItemId || null, condition: metadata.condition || null, quantity, amount, availableQuantity: quantity, allocationState: 'unallocated', receivedAt: metadata.receivedAt || null, at: new Date().toISOString(), actorId: a.id }; const saved = write(storage, { ...parsed.data, prices: [...parsed.data.prices, entry], history: [...parsed.data.history, { ...entry, type: 'price.set' }] }); return saved.ok ? { ok: true, price: entry } : saved; }
export function setPriceBatch(storage, identity, lines) {
  const a = actor(identity); if (!a) return fail('unauthorized'); if (!Array.isArray(lines) || !lines.length) return fail('invalid-input');
  const queue = listPricingQueue(storage, a); if (!queue.ok) return queue; const parsed = parse(storage); if (!parsed.ok) return parsed;
  const requested = new Map(); for (const line of lines) { if (!Number.isFinite(line.amount) || line.amount <= 0 || !Number.isFinite(line.quantity) || line.quantity <= 0) return fail('invalid-price'); const item = queue.items.find((v) => v.receiptId === line.receiptId); if (!item) return fail('invalid-quantity'); requested.set(line.receiptId, (requested.get(line.receiptId) || 0) + line.quantity); }
  for (const [receiptId, quantity] of requested) { const item = queue.items.find((v) => v.receiptId === receiptId); if (quantity > item.unpricedQuantity) return fail('invalid-quantity'); }
  const now = new Date().toISOString(); const entries = lines.map((line) => ({ ...line, outlet: a.outlet, at: now, actorId: a.id, type: undefined })).map(({ type, ...entry }) => entry); const saved = write(storage, { ...parsed.data, prices: [...parsed.data.prices, ...entries], history: [...parsed.data.history, ...entries.map((entry) => ({ ...entry, type: 'price.set' }))] }); return saved.ok ? { ok: true, prices: entries } : saved;
}
export function listPricedRecords(storage, identity) { const a = actor(identity); if (!a) return fail('unauthorized'); const parsed = parse(storage); return parsed.ok ? { ok: true, records: parsed.data.prices.filter((v) => v.outlet === a.outlet) } : parsed; }
export function correctPrice(storage, identity, priceId, amount, reason) {
  const a = actor(identity); if (!a) return fail('unauthorized');
  if (!Number.isFinite(amount) || amount <= 0) return fail('invalid-price');
  if (!String(reason || '').trim()) return fail('reason-required');
  const parsed = parse(storage); if (!parsed.ok) return parsed;
  const index = parsed.data.prices.findIndex((p) => p.id === priceId || p.receiptId === priceId);
  if (index < 0) return fail('not-found');
  const previous = parsed.data.prices[index];
  if (previous.outlet !== a.outlet) return fail('unauthorized');
  if (previous.allocationState !== 'unallocated' && !(previous.allocationState === 'partially-sold' && Number.isFinite(previous.availableQuantity) && previous.availableQuantity > 0)) return fail('allocation-protected');
  const updated = { ...previous, amount, at: new Date().toISOString(), actorId: a.id };
  const history = { type: 'price.corrected', priceId, receiptId: previous.receiptId, outlet: a.outlet, previousAmount: previous.amount, amount, reason: String(reason).trim(), at: updated.at, actorId: a.id };
  const prices = [...parsed.data.prices]; prices[index] = updated;
  const saved = write(storage, { ...parsed.data, prices, history: [...parsed.data.history, history] });
  return saved.ok ? { ok: true, price: updated, history } : saved;
}
export function listPriceHistory(storage, identity) { const a = actor(identity); if (!a) return fail('unauthorized'); const parsed = parse(storage); return parsed.ok ? { ok: true, history: parsed.data.history.filter((v) => v.outlet === a.outlet) } : parsed; }
