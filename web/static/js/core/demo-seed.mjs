import { createItem, listItems } from './master-items.mjs';
import { directSend } from './mutation-storage.mjs';
import { confirmInitialReceipt, initializeReceiptStore } from './receipt-storage.mjs';
import { setPriceBatch } from './pricing-storage.mjs';
import { IDENTITIES } from './mock-auth.mjs';

const sender = IDENTITIES.pengirim;
const admin = IDENTITIES.admin;

export function seedDusBekasDemo(storage, destinationOutlet = 'MK2') {
  try {
    if (!['MK2', 'MK5'].includes(destinationOutlet)) return { ok: false, reason: 'invalid-outlet' };
    const DEMO_ID = `demo-dus-bekas-mk3-${destinationOutlet.toLowerCase()}`;
    const receiver = destinationOutlet === 'MK5' ? IDENTITIES['penerima-mk5'] : IDENTITIES.penerima;
    const sourceSender = destinationOutlet === 'MK5' ? IDENTITIES['pengirim-mkm6'] : sender;
    const pricingActor = destinationOutlet === 'MK5' ? IDENTITIES['admin-mk5'] : admin;
    const marker = `mk-pos.demo-seed.dus-bekas.${destinationOutlet}`;
    const existing = storage?.getItem(marker);
    if (existing === DEMO_ID) {
      const pricing = JSON.parse(storage.getItem('mk-pos.main-preserved.pricing') || '{}');
      return { ok: true, created: false, prices: pricing.prices || [] };
    }
    const masters = listItems(storage, admin);
    if (!masters.ok) return masters;
    const category = masters.categories.find((value) => value.name === 'Dus / Duplek' && value.active);
    if (!category) return { ok: false, reason: 'category-not-found' };
    let item = masters.items.find((value) => value.name === 'Dus Bekas' && value.categoryId === category.id && value.unit === 'kg' && value.active);
    if (!item) {
      const created = createItem(storage, admin, { name: 'Dus Bekas', categoryId: category.id, unit: 'kg' });
      if (!created.ok) return created;
      item = created.item;
    }
    const sent = directSend(storage, { documentId: DEMO_ID, destinationOutlet, shipmentAt: '2026-12-25T08:00:00.000Z', senderName: sourceSender.displayName, shippingNotes: 'DEMO DATA — Dus Bekas', nominal: null, items: [{ id: 'demo-dus-item', category: 'Dus / Duplek', name: item.name, condition: 'Campuran', quantity: 50, unit: 'kg', customUnit: null, assetNumber: null, bundleInfo: null }] }, sourceSender, () => '2026-12-25T08:00:00.000Z');
    if (!sent.ok) return sent;
    const initialized = initializeReceiptStore(storage);
    if (!initialized.ok) return initialized;
    const receipt = confirmInitialReceipt(storage, receiver, { receiptId: DEMO_ID, eventId: `${DEMO_ID}-receipt`, sourceDocumentId: sent.document.id, sourceItemId: 'demo-dus-item', shippedQuantity: 50, actualQuantity: 50, approvedQuantity: 50, holdQuantity: 0, rejectedQuantity: 0, unit: 'kg', destinationOutlet, itemName: item.name, category: 'Dus / Duplek', originOutlet: sourceSender.outlet });
    if (!receipt.ok && receipt.reason !== 'duplicate') return receipt;
    const priced = setPriceBatch(storage, pricingActor, [{ receiptId: DEMO_ID, sourceDocumentId: sent.document.id, sourceItemId: 'demo-dus-item', itemName: item.name, category: 'Dus / Duplek', unit: 'kg', condition: 'Kering', quantity: 40, amount: 2000 }, { receiptId: DEMO_ID, sourceDocumentId: sent.document.id, sourceItemId: 'demo-dus-item', itemName: item.name, category: 'Dus / Duplek', unit: 'kg', condition: 'Basah', quantity: 10, amount: 800 }]);
    if (!priced.ok && priced.reason !== 'duplicate-allocation') return priced;
    storage.setItem(marker, DEMO_ID);
    const prices = JSON.parse(storage.getItem('mk-pos.main-preserved.pricing') || '{}').prices || [];
    return { ok: true, created: true, prices: prices.filter((value) => value.receiptId === DEMO_ID) };
  } catch (error) { return { ok: false, reason: 'seed-failed', error: error.message }; }
}
