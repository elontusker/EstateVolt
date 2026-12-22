import test from 'node:test';
import assert from 'node:assert/strict';
import { openSnapshotStore } from './snapshot.mjs';

test('snapshot persists revisions and rejects stale writes', () => {
  const store = openSnapshotStore(':memory:');
  try {
    assert.equal(store.read(), null);
    assert.equal(store.write({ statements: [] }, 0), 1);
    assert.equal(store.write({ statements: [{ flatId: 'A' }] }, 1), 2);
    assert.equal(store.write({ statements: [] }, 1), null);
    assert.deepEqual(store.read(), { revision: 2, data: { statements: [{ flatId: 'A' }] } });
  } finally { store.close(); }
});
