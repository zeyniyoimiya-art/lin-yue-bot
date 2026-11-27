import test from 'node:test';
import assert from 'node:assert';
import { calc } from '../commands/tools.js';

test('calc: operaciones básicas', () => {
  assert.strictEqual(calc('2+2'), 4);
  assert.strictEqual(calc('2+2*3'), 8);
  assert.strictEqual(calc('(10-4)/3'), 2);
  assert.strictEqual(calc('10%3'), 1);
  assert.strictEqual(calc('1.5*2'), 3);
});

test('calc: rechaza código peligroso', () => {
  assert.throws(() => calc('alert(1)'), /solo números/);
  assert.throws(() => calc('process.exit()'), /solo números/);
  assert.throws(() => calc('constructor'), /solo números/);
  assert.throws(() => calc(''), /vacía/);
  assert.throws(() => calc('1/0') === Infinity ? null : calc('1/0'), /inválido|Infinity|vacía|números/);
});
