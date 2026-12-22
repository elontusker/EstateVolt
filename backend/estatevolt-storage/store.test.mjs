import test from 'node:test';
import assert from 'node:assert/strict';
import { openStatementStore } from './store.mjs';

test('saves and updates a monthly statement', () => {
  const store = openStatementStore(':memory:');
  try {
    const statement = { flatId: 'flat-1', month: '2026-12', baseRent: 20000, paymentReceived: 5000 };
    store.saveStatement(statement);
    store.saveStatement({ ...statement, paymentReceived: 7000 });
    assert.equal(store.getStatement('flat-1', '2026-12').paymentReceived, 7000);
    assert.equal(store.listStatements().length, 1);
    assert.equal(store.getStatement('flat-2', '2026-12'), null);
    assert.throws(() => store.saveStatement({ flatId: 'flat-1', month: '2026-99' }));
  } finally {
    store.close();
  }
});

