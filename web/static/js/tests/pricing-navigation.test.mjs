import test from 'node:test';
import assert from 'node:assert/strict';
import { pricingActionVisibility, pricingActionVisibilityFromPermissions } from '../pages/pricing-landing.js';

test('pricing action visibility is isolated by outlet and action', () => {
  assert.deepEqual(pricingActionVisibility({ identityId: 'admin' }, 'mk2'), { canSet: true, canCorrect: true, canDeactivate: true, canHistory: true });
  assert.deepEqual(pricingActionVisibility({ identityId: 'admin' }, 'mk5'), { canSet: true, canCorrect: true, canDeactivate: true, canHistory: true });
});

test('read-only and history-only pricing access exposes no mutation actions', () => {
  assert.deepEqual(pricingActionVisibilityFromPermissions(['pricing.mk2.read'], 'mk2'), { canSet: false, canCorrect: false, canDeactivate: false, canHistory: false });
  assert.deepEqual(pricingActionVisibilityFromPermissions(['pricing.mk2.history'], 'mk2'), { canSet: false, canCorrect: false, canDeactivate: false, canHistory: true });
});

test('single-action grants do not leak to the other action or outlet', () => {
  assert.deepEqual(pricingActionVisibilityFromPermissions(['pricing.mk2.set'], 'mk2'), { canSet: true, canCorrect: false, canDeactivate: false, canHistory: false });
  assert.deepEqual(pricingActionVisibilityFromPermissions(['pricing.mk2.set'], 'mk5'), { canSet: false, canCorrect: false, canDeactivate: false, canHistory: false });
});
