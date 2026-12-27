import test from 'node:test';
import assert from 'node:assert/strict';
import { load, save, isBroken } from '../js/store.js';

test('名稱都加上 naeba-，讀得回來；壞掉時用預設值並記下來', () => {
  const box = new Map();
  globalThis.localStorage = { getItem: k => (box.has(k) ? box.get(k) : null), setItem: (k, v) => box.set(k, v) };
  assert.deepEqual(load('checks', {}), {});
  assert.equal(save('checks', { a: 1 }), true);
  assert.deepEqual([...box.keys()], ['naeba-checks']);
  assert.deepEqual(load('checks', {}), { a: 1 });
  assert.equal(isBroken(), false);

  box.set('naeba-checks', '{壞掉');
  assert.deepEqual(load('checks', {}), {});
  assert.equal(isBroken(), true);

  globalThis.localStorage = { getItem: () => null, setItem: () => { throw new Error('滿了'); } };
  assert.equal(save('checks', {}), false);
});
